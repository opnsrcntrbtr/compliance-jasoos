import { describe, expect, it } from 'vitest';
import { CASES, ruleById } from '../src/content';
import { MOMENT_LINES, SCREEN_LINES } from '../src/learning/guide';
import { GOOGLE_VOICE_NAMES, RATES, Speaker, bindStops, chunkText, resolveRef, type SpeechPort, type SpeechRef, type Utterance, type VoiceLike } from '../src/audio/speech';

const voice = (name: string, lang: string, localService: boolean, def = false): VoiceLike => ({ name, lang, localService, default: def, voiceURI: name });
const RISHI = voice('Rishi', 'en-IN', true);
const SAM = voice('Samantha', 'en-US', true);
const HINDI_LOCAL = voice('Lekha', 'hi-IN', true);
const G_US = voice('Google US English', 'en-US', false, true);
const G_UK = voice('Google UK English Female', 'en-GB', false);
const EDGE = voice('Microsoft Neerja Online (Natural) - English (India)', 'en-IN', false);
const ALL = [G_US, G_UK, RISHI, SAM, HINDI_LOCAL, EDGE];

class Fake implements SpeechPort {
  voices: VoiceLike[];
  spoken: Utterance[] = [];
  cancels = 0;
  timers: { id: number; at: number; fn: () => void }[] = [];
  now = 0;
  private seq = 0;
  constructor(voices: VoiceLike[] = ALL) { this.voices = voices; }
  getVoices() { return this.voices; }
  speak(u: Utterance) { this.spoken.push(u); }
  cancel() { this.cancels++; }
  setTimer(fn: () => void, ms: number) { const id = ++this.seq; this.timers.push({ id, at: this.now + ms, fn }); return id; }
  clearTimer(id: number) { this.timers = this.timers.filter((t) => t.id !== id); }
  tick(ms: number) { this.now += ms; for (const t of this.timers.filter((x) => x.at <= this.now)) { this.clearTimer(t.id); t.fn(); } }
  last() { return this.spoken[this.spoken.length - 1]; }
  /** Play every queued chunk to the end. */
  drain(limit = 200) { for (let i = 0; i < limit; i++) { const n = this.spoken.length; this.last()?.onstart?.(); this.last()?.onend?.(); if (this.spoken.length === n) return; } }
}

const make = (opts: { voices?: VoiceLike[]; google?: boolean; ua?: string; enabled?: boolean } = {}) => {
  const port = new Fake(opts.voices);
  let google = opts.google ?? false;
  const states: string[] = [];
  const speaker = new Speaker(port, { userAgent: opts.ua ?? 'Mozilla/5.0 (Macintosh) Chrome/157', enabled: () => opts.enabled ?? true, google: () => google, rate: () => 1 });
  speaker.onState((s) => states.push(s.state));
  return { port, speaker, states, setGoogle: (v: boolean) => { google = v; } };
};

const c = CASES[0];
const w = c.witnesses[0];
const scripted: SpeechRef = { kind: 'witness', caseId: c.id, witnessId: w.id, line: 0 };
const brief: SpeechRef = { kind: 'brief', caseId: c.id };

describe('content references', () => {
  it('resolves authored text itself', () => {
    expect(resolveRef(scripted)).toBe(w.script[0].a);
    expect(resolveRef({ kind: 'witness', caseId: c.id, witnessId: w.id, line: 'opener' })).toBe(w.opener);
    expect(resolveRef(brief)).toBe(c.brief.join(' '));
    expect(resolveRef({ kind: 'debrief', caseId: c.id, part: 'summary' })).toBe(c.debrief.summary);
    expect(resolveRef({ kind: 'rule', ruleId: 'rbi-vcip' })).toContain(ruleById('rbi-vcip')!.notice!);
  });
  it('returns null for unknown ids', () => {
    expect(resolveRef({ kind: 'witness', caseId: c.id, witnessId: 'nobody', line: 0 })).toBeNull();
    expect(resolveRef({ kind: 'rule', ruleId: 'nope' })).toBeNull();
  });
});

describe('on-device only (Google off)', () => {
  it('sets an explicit local voice on every chunk, preferring Indian English, even when the default voice is remote', () => {
    const { port, speaker } = make();
    expect(speaker.speak(brief).ok).toBe(true);
    port.drain();
    expect(port.spoken.length).toBeGreaterThan(1);
    for (const u of port.spoken) expect(u.voice).toMatchObject({ name: 'Rishi', localService: true });
  });
  it('stays silent when there is no usable local voice', () => {
    for (const voices of [[], [G_US, EDGE], [HINDI_LOCAL, G_US]]) {
      const { port, speaker } = make({ voices });
      expect(speaker.speak(brief)).toMatchObject({ ok: false, reason: 'no-local-voice' });
      expect(port.spoken).toHaveLength(0);
    }
  });
  it('rejects a local voice that shares its name with a remote voice', () => {
    const { port, speaker } = make({ voices: [voice('Twin', 'en-IN', true), voice('Twin', 'en-IN', false)] });
    expect(speaker.speak(brief).ok).toBe(false);
    expect(port.spoken).toHaveLength(0);
  });
  it('is unavailable on Android and when read-aloud is off', () => {
    const a = make({ ua: 'Mozilla/5.0 (Linux; Android 15) Chrome/157 Mobile', google: true });
    expect(a.speaker.speak(brief)).toMatchObject({ ok: false, reason: 'android' });
    const off = make({ enabled: false });
    expect(off.speaker.speak(brief)).toMatchObject({ ok: false, reason: 'off' });
    expect(a.port.spoken.length + off.port.spoken.length).toBe(0);
  });
});

describe('Google voices (switched on)', () => {
  it('reads authored text with a listed Google voice, never another remote voice', () => {
    const { port, speaker } = make({ google: true });
    speaker.speak(brief);
    port.drain();
    for (const u of port.spoken) expect(GOOGLE_VOICE_NAMES.has(u.voice.name)).toBe(true);
    const edgeOnly = make({ google: true, voices: [EDGE, RISHI] });
    edgeOnly.speaker.speak(brief);
    expect(edgeOnly.port.last().voice.name).toBe('Rishi');
  });
  it('does not trust a local voice that only borrows a Google name', () => {
    const { speaker } = make({ google: true, voices: [voice('Google US English', 'en-US', true), RISHI] });
    expect(speaker.canUseGoogle()).toBe(false);
  });
  it('keeps typed and AI-written text on the device, even when it matches authored text', () => {
    for (const text of ['my PAN is ABCDE1234F', w.script[0].a, c.brief.join(' ')]) {
      const { port, speaker } = make({ google: true });
      speaker.speak({ kind: 'generated', text });
      port.drain();
      for (const u of port.spoken) expect(u.voice.localService).toBe(true);
    }
  });
  it('is silent for generated text with no local voice', () => {
    const { port, speaker } = make({ google: true, voices: [G_US] });
    expect(speaker.speak({ kind: 'generated', text: 'hello there' }).ok).toBe(false);
    expect(port.spoken).toHaveLength(0);
  });
  it('uses a local voice for every witness line in an AI interview, and by default when the mode is not stated', () => {
    for (const opts of [{ interview: 'ai' as const }, {}]) {
      const { port, speaker } = make({ google: true });
      speaker.speak(scripted, opts);
      expect(port.last().voice.localService).toBe(true);
    }
    const written = make({ google: true });
    written.speaker.speak(scripted, { interview: 'written' });
    expect(written.port.last().voice.localService).toBe(false);
  });
  it('sends a network voice only pieces of the resolved authored text', () => {
    const refs: SpeechRef[] = CASES.flatMap((k) => [{ kind: 'brief', caseId: k.id } as SpeechRef, { kind: 'debrief', caseId: k.id, part: 'fixes' } as SpeechRef]);
    for (const ref of refs) {
      const { port, speaker } = make({ google: true });
      speaker.speak(ref);
      port.drain();
      for (const u of port.spoken) expect(resolveRef(ref)).toContain(u.text);
    }
  });
  it('drops queued Google chunks when the switch is turned off', () => {
    const t = make({ google: true });
    t.speaker.speak(brief);
    t.setGoogle(false);
    t.port.drain();
    expect(t.port.spoken.slice(1).every((u) => u.voice.localService)).toBe(true);
  });
  it('re-reads the voice list before each chunk', () => {
    const { port, speaker } = make({ google: true });
    speaker.speak(brief);
    port.voices = [RISHI]; // went offline: remote voices vanish
    port.drain();
    expect(port.spoken.slice(1).every((u) => u.voice.name === 'Rishi')).toBe(true);
  });
});

describe('failures and control', () => {
  it('falls back to a local voice, never another network voice, when a Google chunk errors or never starts', () => {
    for (const fail of [(p: Fake) => p.last().onerror?.({ error: 'synthesis-failed' }), (p: Fake) => p.tick(20000)]) {
      const { port, speaker } = make({ google: true });
      speaker.speak(brief);
      const first = port.last().text;
      fail(port);
      expect(port.last().voice.localService).toBe(true);
      expect(port.last().text).toBe(first);
      port.drain();
      expect(port.spoken.slice(1).every((u) => u.voice.localService)).toBe(true);
    }
  });
  it('gives up with a failed state when the local voice also fails', () => {
    const { port, speaker, states } = make();
    speaker.speak(brief);
    port.last().onerror?.({ error: 'synthesis-failed' });
    expect(states.at(-1)).toBe('failed');
    expect(port.spoken).toHaveLength(1);
  });
  it('recovers when a chunk starts but never ends', () => {
    const { port, speaker, states } = make();
    speaker.speak({ kind: 'ui', id: 'voice-test' });
    port.last().onstart?.();
    port.tick(120000);
    expect(states.at(-1)).toBe('failed');
  });
  it('ignores late events from cancelled speech', () => {
    const { port, speaker, states } = make();
    speaker.speak(brief);
    const old = port.last();
    speaker.stop();
    const count = port.spoken.length;
    old.onend?.();
    old.onerror?.({ error: 'interrupted' });
    expect(port.spoken).toHaveLength(count);
    expect(states.at(-1)).toBe('idle');
    expect(port.timers).toHaveLength(0);
  });
  it('pause cancels and resume replays the current chunk', () => {
    const { port, speaker } = make();
    speaker.speak(brief);
    port.last().onend?.();
    const current = port.last().text;
    speaker.pause();
    speaker.resume();
    expect(port.last().text).toBe(current);
  });
});

describe('chunks, rates and witness voices', () => {
  it('keeps chunks short without losing words', () => {
    for (const k of CASES) {
      const text = [...k.brief, k.debrief.summary].join(' ');
      const chunks = chunkText(text);
      for (const part of chunks) expect(part.length).toBeLessThanOrEqual(160);
      expect(chunks.join(' ').replace(/\s+/g, ' ')).toBe(text.replace(/\s+/g, ' '));
    }
  });
  it('offers fixed rates', () => { expect(RATES).toEqual([0.75, 0.9, 1, 1.25, 1.5]); });
});

describe('automatic stops', () => {
  it.each(['hashchange', 'pagehide', 'visibilitychange'])('stops speaking on %s', (event) => {
    const { speaker, states } = make();
    const win = new EventTarget(), doc = Object.assign(new EventTarget(), { hidden: true });
    bindStops(speaker, win as unknown as Window, doc as unknown as Document);
    speaker.speak(brief);
    (event === 'visibilitychange' ? doc : win).dispatchEvent(new Event(event));
    expect(states.at(-1)).toBe('idle');
  });
  it('keeps speaking when the tab becomes visible again', () => {
    const { speaker, states } = make();
    const doc = Object.assign(new EventTarget(), { hidden: false });
    bindStops(speaker, new EventTarget() as unknown as Window, doc as unknown as Document);
    speaker.speak(brief);
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(states.at(-1)).toBe('speaking');
  });
});

describe('Android cannot slip through desktop-site mode', () => {
  const DESKTOP_SITE = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/157.0.0.0 Safari/537.36';
  const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/157.0.0.0';
  const build = (userAgent: string, extra: { maxTouchPoints?: number; uaPlatform?: string }) => {
    const port = new Fake();
    return { port, speaker: new Speaker(port, { userAgent, ...extra, enabled: () => true, google: () => true, rate: () => 1 }) };
  };
  it.each([
    ['a Linux-like browser string with touch', DESKTOP_SITE, { maxTouchPoints: 5 }],
    ['an Android platform hint', DESKTOP_SITE, { uaPlatform: 'Android', maxTouchPoints: 0 }],
    ['an Android browser string', 'Mozilla/5.0 (Linux; Android 10; K) Chrome/157', { maxTouchPoints: 0 }],
  ])('blocks %s, including generated text', (_name, ua, extra) => {
    const { port, speaker } = build(ua, extra);
    for (const ref of [brief, { kind: 'generated', text: 'typed words' } as SpeechRef]) expect(speaker.speak(ref)).toMatchObject({ ok: false, reason: 'android' });
    expect(speaker.canUseGoogle()).toBe(false);
    expect(speaker.voiceFor(brief)).toBeNull();
    expect(port.spoken).toHaveLength(0);
  });
  it.each([
    ['desktop Linux without touch', DESKTOP_SITE, { maxTouchPoints: 0, uaPlatform: 'Linux' }],
    ['a Mac', MAC, { maxTouchPoints: 0, uaPlatform: 'macOS' }],
    ['a Windows touch laptop', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/157', { maxTouchPoints: 10, uaPlatform: 'Windows' }],
    ['a touch Chromebook', 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) Chrome/157', { maxTouchPoints: 10, uaPlatform: 'Chrome OS' }],
  ])('allows %s', (_name, ua, extra) => {
    expect(build(ua, extra).speaker.speak(brief).ok).toBe(true);
  });
  it('will not resume once the platform looks like Android', () => {
    const port = new Fake();
    let touch = 0;
    const speaker = new Speaker(port, { userAgent: DESKTOP_SITE, get maxTouchPoints() { return touch; }, enabled: () => true, google: () => false, rate: () => 1 });
    speaker.speak(brief);
    speaker.pause();
    touch = 5;
    const before = port.spoken.length;
    speaker.resume();
    expect(port.spoken).toHaveLength(before);
  });
});

describe('every listenable part of every case resolves', () => {
  it.each(CASES.map((k) => [k.id, k] as const))('%s', (_id, k) => {
    expect(resolveRef({ kind: 'brief', caseId: k.id })).toBeTruthy();
    for (const part of ['summary', 'wrong', 'fixes', 'lesson'] as const) expect(resolveRef({ kind: 'debrief', caseId: k.id, part })).toBeTruthy();
    for (const ruleId of k.rules) {
      const r = ruleById(ruleId)!;
      const text = resolveRef({ kind: 'rule', ruleId })!;
      for (const piece of [r.title, r.summary, r.inForce, r.notice]) if (piece) expect(text).toContain(piece.replace(/[.\s]*$/, ''));
    }
  });
});

describe('testing one chosen voice', () => {
  const sample: SpeechRef = { kind: 'ui', id: 'voice-test' };
  it('speaks with exactly that voice', () => {
    const { port, speaker } = make({ google: true });
    for (const name of ['Samantha', 'Google UK English Female']) {
      speaker.speak(sample, { voiceName: name });
      expect(port.last().voice.name).toBe(name);
    }
  });
  it('cannot reach a network voice with the Google switch off, or an unlisted one with it on', () => {
    const off = make();
    expect(off.speaker.speak(sample, { voiceName: 'Google US English' }).ok).toBe(false);
    const on = make({ google: true });
    expect(on.speaker.speak(sample, { voiceName: EDGE.name }).ok).toBe(false);
    expect(off.port.spoken.length + on.port.spoken.length).toBe(0);
  });
  it('does not let a chosen voice override the rules for generated text or AI interviews', () => {
    const { port, speaker } = make({ google: true });
    expect(speaker.speak({ kind: 'generated', text: 'typed' }, { voiceName: 'Google US English' }).ok).toBe(false);
    expect(speaker.speak(scripted, { voiceName: 'Google US English', interview: 'ai' }).ok).toBe(false);
    expect(port.spoken).toHaveLength(0);
  });
  it('reports failure instead of quietly switching to another voice', () => {
    const { port, speaker, states } = make({ google: true });
    speaker.speak(sample, { voiceName: 'Google US English' });
    port.last().onerror?.({ error: 'synthesis-failed' });
    expect(states.at(-1)).toBe('failed');
    expect(port.spoken).toHaveLength(1);
  });
  it('lists which voices the game would use', () => {
    expect(make().speaker.usableVoices().map((v) => v.name)).toEqual(['Rishi', 'Samantha']);
    expect(make({ google: true }).speaker.usableVoices().map((v) => v.name)).toEqual(['Google US English', 'Google UK English Female', 'Rishi', 'Samantha']);
    expect(make({ voices: [] }).speaker.usableVoices()).toEqual([]);
    expect(make({ ua: 'Android' }).speaker.usableVoices()).toEqual([]);
  });
});

// The order Chrome 157 gave on the Mac where the second witness sounded unreal (29 Nov 2026).
const MAC = ['Rishi/en-IN', 'Albert/en-US', 'Bad News/en-US', 'Bahh/en-US', 'Bells/en-US', 'Boing/en-US', 'Bubbles/en-US', 'Cellos/en-US', 'Daniel/en-GB',
  'Eddy (English (United States))/en-US', 'Flo (English (United Kingdom))/en-GB', 'Fred/en-US', 'Good News/en-US', 'Grandma (English (United States))/en-US', 'Grandpa (English (United Kingdom))/en-GB',
  'Jester/en-US', 'Junior/en-US', 'Karen/en-AU', 'Kathy/en-US', 'Moira/en-IE', 'Organ/en-US', 'Ralph/en-US', 'Reed (English (United States))/en-US', 'Rocko (English (United States))/en-US',
  'Samantha/en-US', 'Sandy (English (United States))/en-US', 'Shelley (English (United States))/en-US', 'Superstar/en-US', 'Tessa/en-ZA', 'Trinoids/en-US', 'Whisper/en-US', 'Wobble/en-US', 'Zarvox/en-US']
  .map((x) => voice(x.split('/')[0], x.split('/')[1], true, x.startsWith('Rishi')));

describe('one natural voice by default (the unreal second witness)', () => {
  const choose = (voices: VoiceLike[], opts: { google?: boolean; chosen?: string } = {}) => {
    const port = new Fake(voices);
    const speaker = new Speaker(port, { userAgent: 'Mozilla/5.0 (Macintosh)', enabled: () => true, google: () => opts.google ?? false, rate: () => 1, voiceChoice: () => opts.chosen ?? '' });
    return { port, speaker };
  };
  it('reads every witness in every case with the same best voice at normal pitch', () => {
    for (const k of CASES) for (const x of k.witnesses) {
      const { port, speaker } = choose(MAC);
      speaker.speak({ kind: 'witness', caseId: k.id, witnessId: x.id, line: 'opener' }, { interview: 'ai' });
      expect([port.last().voice.name, port.last().pitch]).toEqual(['Rishi', 1]);
    }
  });
  it('never offers novelty or robotic voices', () => {
    expect(choose(MAC).speaker.usableVoices().map((v) => v.name)).toEqual(['Rishi', 'Daniel', 'Karen', 'Moira', 'Samantha', 'Tessa']);
  });
  it('stays silent rather than use only novelty voices', () => {
    const { port, speaker } = choose(MAC.filter((v) => ['Albert', 'Bad News', 'Zarvox'].includes(v.name)));
    expect(speaker.speak(brief)).toMatchObject({ ok: false, reason: 'no-local-voice' });
    expect(port.spoken).toHaveLength(0);
  });
  it('prefers a higher-quality download, then Indian English, then well-known natural voices', () => {
    expect(choose([...MAC, voice('Samantha (Enhanced)', 'en-US', true)]).speaker.usableVoices()[0].name).toBe('Samantha (Enhanced)');
    expect(choose(MAC.filter((v) => v.name !== 'Rishi')).speaker.usableVoices()[0].name).toBe('Daniel');
    expect(choose([voice('Zed', 'en-US', true), voice('Samantha', 'en-US', true)]).speaker.usableVoices()[0].name).toBe('Samantha');
  });
  it('uses the voice the player chose', () => {
    const { port, speaker } = choose(MAC, { chosen: 'Samantha' });
    speaker.speak(brief);
    expect(port.last().voice.name).toBe('Samantha');
  });
  it('falls back to the best voice if the choice is gone or is not allowed', () => {
    for (const chosen of ['No Such Voice', 'Albert']) {
      const { port, speaker } = choose(MAC, { chosen });
      speaker.speak(brief);
      expect(port.last().voice.name).toBe('Rishi');
    }
  });
  it('keeps an on-device choice even with Google on', () => {
    const { port, speaker } = choose([G_US, ...MAC], { google: true, chosen: 'Samantha' });
    speaker.speak(brief);
    expect(port.last().voice.name).toBe('Samantha');
  });
  it('uses a chosen Google voice only for fixed text with the switch on; everything else gets the best local voice', () => {
    const on = choose([G_US, G_UK, ...MAC], { google: true, chosen: G_UK.name });
    on.speaker.speak(brief);
    expect(on.port.last().voice.name).toBe(G_UK.name);
    for (const [ref, opts] of [[{ kind: 'generated', text: 'typed' }, {}], [scripted, { interview: 'ai' }]] as const) {
      on.speaker.speak(ref, opts);
      expect(on.port.last().voice.name).toBe('Rishi');
    }
    const off = choose([G_UK, ...MAC], { google: false, chosen: G_UK.name });
    off.speaker.speak(brief);
    expect(off.port.last().voice.name).toBe('Rishi');
  });
  it('picks Google US English by default when Google is on', () => {
    const { port, speaker } = choose([G_UK, G_US, ...MAC], { google: true });
    speaker.speak(brief);
    expect(port.last().voice.name).toBe('Google US English');
  });
});

describe('the guide’s lines', () => {
  const welcome: SpeechRef = { kind: 'guide', group: 'moment', id: 'welcome' };
  it('resolve to the written line, and nothing else', () => {
    expect(resolveRef(welcome)).toBe(MOMENT_LINES.welcome);
    expect(resolveRef({ kind: 'guide', group: 'screen', id: 'case' })).toBe(SCREEN_LINES.case);
    expect(resolveRef({ kind: 'guide', group: 'moment', id: 'nope' })).toBeNull();
    expect(resolveRef({ kind: 'guide', group: 'screen', id: 'toString' })).toBeNull();
  });
  const speakerFor = (guideConsent: boolean | undefined) => new Speaker(new Fake(), { userAgent: 'Mozilla/5.0 (Macintosh) Chrome/157', enabled: () => true, google: () => true, rate: () => 1, ...(guideConsent === undefined ? {} : { googleGuide: () => guideConsent }) });
  const screens = ['case', 'results', 'review', 'home'].map((id): SpeechRef => ({ kind: 'guide', group: 'screen', id }));
  it('may use a Google voice for the welcome and screen lines, once the notice naming the guide was accepted', () => {
    for (const ref of [welcome, ...screens]) expect(speakerFor(true).voiceFor(ref)?.name).toBe('Google US English');
    expect(speakerFor(true).voiceFor({ kind: 'generated', text: 'An AI answer.' })?.localService).toBe(true);
  });
  it('stay on the device for players who accepted the older notice', () => {
    for (const consent of [false, undefined]) for (const ref of [welcome, ...screens]) expect(speakerFor(consent).voiceFor(ref)?.localService).toBe(true);
    expect(speakerFor(false).voiceFor(brief)?.name).toBe('Google US English'); // what they did agree to still works
  });
  it.each(Object.keys(MOMENT_LINES).filter((id) => id !== 'welcome'))('keeps the “%s” line on the device, because when it appears says how the player played', (id) => {
    expect(speakerFor(true).voiceFor({ kind: 'guide', group: 'moment', id })?.localService).toBe(true);
  });
});
