// Read-aloud. This is the only module that uses window.speechSynthesis.
//
// Privacy rule: a "Google ..." network voice sends the text to Google. Only text written into the game may
// reach one. So callers never pass text that could be sent: they pass an id (a SpeechRef) and the text is
// resolved here. Anything the player typed, the AI wrote, or that depends on how the player played goes in
// as `generated`, which is only ever read by an on-device voice, or not at all.
// This controls which voice is asked for. It cannot observe what the browser or the operating system then do.
import { CASES, ruleById } from '../content';
import { MOMENT_LINES, SCREEN_LINES } from '../learning/guide';

export interface VoiceLike { name: string; lang: string; localService: boolean; default: boolean; voiceURI: string }
export interface Utterance {
  text: string; voice: VoiceLike; lang: string; rate: number; pitch: number;
  onstart: (() => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
}
export interface SpeechPort {
  getVoices(): VoiceLike[];
  speak(u: Utterance): void;
  cancel(): void;
  onVoicesChanged?(fn: () => void): () => void;
  setTimer(fn: () => void, ms: number): number;
  clearTimer(id: number): void;
}

/** Fixed interface sentences that may be spoken. */
export const UI_TEXT = {
  'voice-test': 'This is a voice test for Compliance Jasoos. Read the case file, question the witnesses, and pin the proof.',
} as const;

export type SpeechRef =
  | { kind: 'witness'; caseId: string; witnessId: string; line: 'opener' | 'deflect' | number }
  | { kind: 'brief'; caseId: string }
  | { kind: 'debrief'; caseId: string; part: 'summary' | 'wrong' | 'fixes' | 'lesson' }
  | { kind: 'rule'; ruleId: string }
  | { kind: 'ui'; id: keyof typeof UI_TEXT }
  /** The guide's written lines. Only the welcome and screen help may reach a network voice (guideMayGoOnline). */
  | { kind: 'guide'; group: 'moment' | 'screen'; id: string }
  /** AI-written, typed, or built from the player's play. Never sent to a network voice. */
  | { kind: 'generated'; text: string };

/**
 * An allow-list, so a new guide line stays on the device unless someone adds it here. Every other moment appears
 * because of something the player did, so having Google read it would say how they played.
 */
const guideMayGoOnline = (ref: { group: 'moment' | 'screen'; id: string }): boolean => ref.group === 'screen' || ref.id === 'welcome';

/** The authored text behind a reference, or null if there is no such text. */
export function resolveRef(ref: SpeechRef): string | null {
  if (ref.kind === 'generated') return ref.text.trim() || null;
  if (ref.kind === 'ui') return UI_TEXT[ref.id] ?? null;
  if (ref.kind === 'guide') {
    const table: Record<string, string> = ref.group === 'moment' ? MOMENT_LINES : SCREEN_LINES;
    return Object.hasOwn(table, ref.id) ? table[ref.id] : null;
  }
  if (ref.kind === 'rule') {
    const r = ruleById(ref.ruleId);
    return r ? [r.title, r.summary, r.inForce, r.notice].filter(Boolean).map((x) => x!.replace(/[.\s]*$/, '.')).join(' ') : null;
  }
  const c = CASES.find((x) => x.id === ref.caseId);
  if (!c) return null;
  if (ref.kind === 'brief') return c.brief.join(' ');
  if (ref.kind === 'debrief') return ref.part === 'fixes' ? c.debrief.fixes.map((f) => f.replace(/[.\s]*$/, '.')).join(' ') : c.debrief[ref.part];
  const w = c.witnesses.find((x) => x.id === ref.witnessId);
  if (!w) return null;
  return (typeof ref.line === 'number' ? w.script[ref.line]?.a : w[ref.line]) ?? null;
}

/** The only network voices the game will use: the names Chrome's Google speech extension lists. */
export const GOOGLE_VOICE_NAMES: ReadonlySet<string> = new Set([
  'Google Deutsch', 'Google US English', 'Google UK English Female', 'Google UK English Male', 'Google español',
  'Google español de Estados Unidos', 'Google français', 'Google हिन्दी', 'Google Bahasa Indonesia', 'Google italiano',
  'Google 日本語', 'Google 한국의', 'Google Nederlands', 'Google polski', 'Google português do Brasil', 'Google русский',
  'Google\u00a0普通话（中国大陆）', 'Google\u00a0粤語（香港）', 'Google 國語（臺灣）',
]);

export const RATES = [0.75, 0.9, 1, 1.25, 1.5] as const;
const MAX_CHUNK = 160; // short pieces: long network utterances are reported to stop after about 15 seconds
const START_MS = 8000;
const endMs = (text: string, rate: number) => 6000 + (text.length * 120) / rate;

/** Split into sentences, then at commas or spaces, so each piece is short. Keeps every word. */
export function chunkText(text: string): string[] {
  const out: string[] = [];
  for (let s of text.split(/(?<=[.!?]["”’)]?)\s+/)) {
    while (s.length > MAX_CHUNK) {
      const head = s.slice(0, MAX_CHUNK + 1);
      let at = Math.max(head.lastIndexOf(', '), head.lastIndexOf('; '), head.lastIndexOf(': '));
      at = at > 40 ? at + 1 : head.lastIndexOf(' ');
      if (at <= 0) at = MAX_CHUNK;
      out.push(s.slice(0, at).trim());
      s = s.slice(at).trim();
    }
    if (s.trim()) out.push(s.trim());
  }
  return out;
}

const english = (v: VoiceLike) => /^en([-_]|$)/i.test(v.lang);

/**
 * Voices that report themselves as ordinary English voices but sound unreal: Apple's novelty voices (singing,
 * bells, robots, whispers), its old synthetic voices, and the very synthetic "Eddy, Flo, Grandma…" family.
 * Matched on the name before any " (". A name we do not know is kept, ranked below the ones we do.
 */
const UNNATURAL: ReadonlySet<string> = new Set([
  'Albert', 'Bad News', 'Bahh', 'Bells', 'Boing', 'Bubbles', 'Cellos', 'Deranged', 'Good News', 'Hysterical', 'Jester', 'Organ',
  'Pipe Organ', 'Superstar', 'Trinoids', 'Whisper', 'Wobble', 'Zarvox', 'Agnes', 'Bruce', 'Fred', 'Junior', 'Kathy', 'Princess', 'Ralph',
  'Eddy', 'Flo', 'Grandma', 'Grandpa', 'Reed', 'Rocko', 'Sandy', 'Shelley',
]);
const baseName = (v: VoiceLike) => v.name.split(' (')[0].trim();
const natural = (v: VoiceLike) => !UNNATURAL.has(baseName(v));
/** Well-known natural voices on macOS and Windows. */
const KNOWN_GOOD = /^(Rishi|Veena|Samantha|Daniel|Karen|Moira|Tessa|Microsoft (Heera|Ravi|Zira|David|Mark|Hazel|George|Susan))\b/;

/** Higher is better: a downloaded higher-quality voice, then Indian English, then a known natural voice. */
const score = (v: VoiceLike) => (/premium|enhanced|natural|neural/i.test(v.name) ? 100 : 0) + (/^en[-_]IN/i.test(v.lang) ? 50 : 0) + (KNOWN_GOOD.test(v.name) ? 20 : 0) + (v.default ? 5 : 0);
const bestFirst = (a: VoiceLike, b: VoiceLike) => score(b) - score(a) || a.name.localeCompare(b.name);
const GOOGLE_ORDER = ['Google US English', 'Google UK English Female', 'Google UK English Male'];
const googleFirst = (a: VoiceLike, b: VoiceLike) => GOOGLE_ORDER.indexOf(a.name) - GOOGLE_ORDER.indexOf(b.name);

export type Unavailable = 'off' | 'android' | 'no-local-voice' | 'no-text';
export type SpeakResult = { ok: true } | { ok: false; reason: Unavailable };
export interface SpeechState { state: 'speaking' | 'idle' | 'paused' | 'failed'; key: string | null; voice?: string; online?: boolean }
export interface SpeakOptions {
  /** Witness lines may use a Google voice only in a written-answer interview. Unstated counts as AI. */
  interview?: 'ai' | 'written';
  /** Identifies the button that asked, so it can show Stop. */
  key?: string;
  /** For the voice test page: use exactly this voice, only if the rules would allow it anyway. */
  voiceName?: string;
}
export interface SpeakerConfig extends PlatformSignals {
  enabled: () => boolean; google: () => boolean; rate: () => number;
  /** True only if Google voices were switched on under the notice that names the guide's lines. Unstated is no. */
  googleGuide?: () => boolean;
  /** The voice name the player picked, or '' for the best available. Used only where the rules allow that voice. */
  voiceChoice?: () => string;
}

export interface PlatformSignals { userAgent: string; uaPlatform?: string; maxTouchPoints?: number }

/**
 * Android, or something that could be Android. There the phone's speech engine decides how audio is made, so
 * a voice's "local" flag proves nothing. "Desktop site" mode sends a Linux browser string with no mention of
 * Android, so a Linux string on a touch device counts too. That also blocks touchscreen Linux computers.
 */
export function maybeAndroid(s: PlatformSignals): boolean {
  if (/Android/i.test(s.userAgent) || /Android/i.test(s.uaPlatform ?? '')) return true;
  return /Linux/i.test(s.userAgent) && (s.maxTouchPoints ?? 0) > 0;
}

interface Job { ref: SpeechRef; chunks: string[]; at: number; opts: SpeakOptions; localOnly: boolean }

export class Speaker {
  private gen = 0;
  private job: Job | null = null;
  private timer: number | null = null;
  private current: Utterance | null = null; // held so the browser cannot garbage-collect it mid-line
  private listeners = new Set<(s: SpeechState) => void>();
  state: SpeechState = { state: 'idle', key: null };

  constructor(private port: SpeechPort, private config: SpeakerConfig) {}

  onState(fn: (s: SpeechState) => void): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  private emit(s: SpeechState) { this.state = s; this.listeners.forEach((fn) => fn(s)); }

  /** Calls back when the voice list may have changed. Lists can arrive late, and some engines never announce it. */
  watchVoices(fn: () => void): () => void {
    const timers = [250, 1000, 3000].map((ms) => this.port.setTimer(fn, ms));
    const off = this.port.onVoicesChanged?.(fn);
    return () => { timers.forEach((t) => this.port.clearTimer(t)); off?.(); };
  }

  get android(): boolean { return maybeAndroid(this.config); }

  /** On-device voices. A local voice that shares a name with a remote one is dropped: Chrome selects by name. */
  localVoices(): VoiceLike[] {
    const all = this.port.getVoices();
    const remote = new Set(all.filter((v) => v.localService !== true).map((v) => v.name));
    return all.filter((v) => v.localService === true && !remote.has(v.name));
  }
  googleVoices(): VoiceLike[] {
    return this.port.getVoices().filter((v) => v.localService === false && GOOGLE_VOICE_NAMES.has(v.name));
  }
  /** The voices the game would use right now: English Google voices when switched on, and English on-device ones. */
  usableVoices(): VoiceLike[] {
    if (this.android) return [];
    return [...(this.config.google() ? this.englishGoogle() : []), ...this.naturalLocal()];
  }
  /** Everything the browser lists, for the voice test page. */
  allVoices(): VoiceLike[] { return this.port.getVoices(); }
  canUseGoogle(): boolean { return !this.android && this.googleVoices().some(english); }

  /**
   * The voice for one chunk, chosen afresh from the current list. Null means stay silent.
   * Every witness gets the same voice: the player's choice if the rules allow it here, otherwise the best one.
   */
  voiceFor(ref: SpeechRef, opts: SpeakOptions = {}, localOnly = false): VoiceLike | null {
    if (this.android) return null; // checked here so every chunk, including a resumed one, passes through it
    const witnessLocal = ref.kind === 'witness' && opts.interview !== 'written';
    const guideLocal = ref.kind === 'guide' && !(guideMayGoOnline(ref) && this.config.googleGuide?.() === true);
    const google = !localOnly && !witnessLocal && !guideLocal && ref.kind !== 'generated' && this.config.google() ? this.englishGoogle() : [];
    const local = this.naturalLocal();
    const allowed = [...google, ...local];
    if (opts.voiceName !== undefined) return allowed.find((v) => v.name === opts.voiceName) ?? null;
    const chosen = this.config.voiceChoice?.();
    return allowed.find((v) => v.name === chosen) ?? google[0] ?? local[0] ?? null;
  }
  private englishGoogle(): VoiceLike[] { return this.googleVoices().filter(english).sort(googleFirst); }
  private naturalLocal(): VoiceLike[] { return this.localVoices().filter((v) => english(v) && natural(v)).sort(bestFirst); }

  speak(ref: SpeechRef, opts: SpeakOptions = {}): SpeakResult {
    this.stop();
    if (!this.config.enabled()) return { ok: false, reason: 'off' };
    if (this.android) return { ok: false, reason: 'android' };
    const text = resolveRef(ref);
    if (!text) return { ok: false, reason: 'no-text' };
    if (!this.voiceFor(ref, opts)) return { ok: false, reason: 'no-local-voice' };
    this.job = { ref, chunks: chunkText(text), at: 0, opts, localOnly: false };
    this.next();
    return { ok: true };
  }

  stop(): void {
    const was = this.job;
    this.halt();
    this.job = null;
    if (was || this.state.state !== 'idle') this.emit({ state: 'idle', key: null });
  }
  pause(): void {
    if (!this.job) return;
    this.halt();
    this.emit({ state: 'paused', key: this.job.opts.key ?? null });
  }
  resume(): void { if (this.job && this.state.state === 'paused') this.next(); }

  private halt() {
    this.gen++; // late events from the cancelled utterance are ignored
    this.disarm();
    if (this.current) { this.current = null; this.port.cancel(); }
  }
  private disarm() { if (this.timer !== null) { this.port.clearTimer(this.timer); this.timer = null; } }
  private arm(ms: number, fn: () => void) { this.disarm(); this.timer = this.port.setTimer(fn, ms); }

  private next(): void {
    const job = this.job;
    if (!job) return;
    if (job.at >= job.chunks.length || !this.config.enabled()) { this.job = null; this.current = null; this.emit({ state: 'idle', key: null }); return; }
    const voice = this.voiceFor(job.ref, job.opts, job.localOnly);
    if (!voice) return this.fail();
    const gen = ++this.gen;
    const online = voice.localService !== true;
    const live = () => gen === this.gen;
    const rate = this.config.rate();
    const text = job.chunks[job.at];
    const u: Utterance = {
      text, voice, lang: voice.lang, rate,
      pitch: 1, // never altered: shifted pitch sounds unreal
      onstart: () => { if (live()) this.arm(endMs(text, rate), () => { if (live()) this.broke(online); }); },
      onend: () => { if (!live()) return; this.disarm(); this.current = null; job.at++; this.next(); },
      onerror: () => { if (live()) this.broke(online); },
    };
    this.current = u;
    this.emit({ state: 'speaking', key: job.opts.key ?? null, voice: voice.name, online });
    this.arm(START_MS, () => { if (live()) this.broke(online); });
    this.port.speak(u);
  }

  /** A chunk failed. A network failure retries on-device (never another network voice); otherwise give up. */
  private broke(online: boolean): void {
    this.halt();
    if (online && this.job && this.job.opts.voiceName === undefined) { this.job.localOnly = true; this.next(); } else this.fail();
  }
  private fail(): void {
    const key = this.job?.opts.key ?? null;
    this.halt();
    this.job = null;
    this.emit({ state: 'failed', key });
  }
}

/** The browser's speech engine as a SpeechPort, or null where there is none. */
export function browserPort(win: Window & typeof globalThis = window): SpeechPort | null {
  const synth = win.speechSynthesis;
  if (!synth || typeof win.SpeechSynthesisUtterance !== 'function') return null;
  return {
    getVoices: () => synth.getVoices(),
    speak: (u) => {
      const s = new win.SpeechSynthesisUtterance(u.text);
      s.voice = u.voice as SpeechSynthesisVoice; // always explicit: the browser's default voice may be remote
      s.lang = u.lang; s.rate = u.rate; s.pitch = u.pitch;
      s.onstart = () => u.onstart?.(); s.onend = () => u.onend?.(); s.onerror = (e) => u.onerror?.({ error: e.error });
      synth.speak(s);
    },
    cancel: () => synth.cancel(),
    onVoicesChanged: (fn) => { synth.addEventListener?.('voiceschanged', fn); return () => synth.removeEventListener?.('voiceschanged', fn); },
    setTimer: (fn, ms) => win.setTimeout(fn, ms),
    clearTimer: (id) => win.clearTimeout(id),
  };
}

/** Stop on screen changes, when the tab is hidden and when the page is left. */
export function bindStops(speaker: Speaker, win: Window = window, doc: Document = document): void {
  win.addEventListener('hashchange', () => speaker.stop());
  win.addEventListener('pagehide', () => speaker.stop());
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) speaker.stop(); });
}
