// The guide on screen: a bird button and a speech bubble that sits in the page, so it never covers a control.
// Its own lines are written in advance (src/learning/guide.ts). Optional answers from the on-device model
// are handled in ./guide-ask. The bubble is announced politely and is not a dialog.
import { speaker } from '../audio/app';
import type { SpeechRef } from '../audio/speech';
import { nanoAvailability } from '../ai/nano';
import { GUIDE_NAME, MENU_LINES, MOMENT_LINES, SCREEN_LINES, shouldSpeak, type CaseSnapshot, type GuideScreen, type Moment } from '../learning/guide';
import { loadPrefs, savePrefs } from '../store';
import { h } from './dom';
import { mascot } from './art';
import { canListen, listen, listenControl } from './listen';
import type { AskContext } from './guide-ask';

export interface GuideAction { label: string; run: () => void; primary?: boolean }
export interface SayOptions { focus?: boolean; /** What may read the line aloud. Unstated means on-device voices only. */ ref?: SpeechRef; note?: string | null }
export interface GuideHandle {
  /** The bubble; place it where content may be pushed down. */
  panel: HTMLElement;
  /** A new bird button that opens the tap menu. */
  opener(): HTMLButtonElement;
  say(line: string, actions?: GuideAction[], opts?: SayOptions): void;
  /** With `keep`, the moment returns on later visits until the player closes it or done() is called. */
  moment(m: Moment, actions?: GuideAction[], opts?: { focus?: boolean; keep?: boolean }): boolean;
  /** Marks a moment as no longer needed, and closes its bubble if it is showing. */
  done(m: Moment): void;
  close(): void;
  destroy(): void;
}

// Kept in memory too, so a moment never repeats within a visit when storage is blocked.
const shown = new Set<Moment>();
const remember = (m: Moment) => {
  shown.add(m);
  const { guideSeen } = loadPrefs();
  if (!guideSeen.includes(m)) savePrefs({ guideSeen: [...guideSeen, m] });
};
/** Lets a moment speak again, for "Show the tour again" in Settings. */
export function forgetMoment(m: Moment): void {
  shown.delete(m);
  savePrefs({ guideSeen: loadPrefs().guideSeen.filter((x) => x !== m) });
}

// The tip after a wrong accusation says how the player is doing, so Google never reads it (see speech.ts).
const momentRef = (m: Moment): SpeechRef => ({ kind: 'guide', group: 'moment', id: m });
const LISTEN_KEY = 'guide';
const BEAK_MS = 180;

/** Returns null when the guide is muted. `snapshot` tells the optional AI help how far the player has got. */
export function mountGuide(screen: GuideScreen, menu: () => GuideAction[], snapshot: () => CaseSnapshot | null = () => null): GuideHandle | null {
  if (!loadPrefs().guide) return null;
  const panel = h('div', { class: 'guide-panel', role: 'status' });
  const openers: HTMLButtonElement[] = [];
  const session: AskContext['session'] = { current: null };
  let returnTo: HTMLElement | null = null;
  let kept: Moment | null = null; // a bubble that comes back until it is dismissed
  let stopAsk = () => {};
  let turn = 0; // changes whenever the bubble's content does

  // Only the guide's own reading is stopped: closing the bubble must not cut off a witness.
  const hush = () => { if (speaker?.state.key === LISTEN_KEY) speaker.stop(); };
  let beak: ReturnType<typeof setInterval> | undefined;
  const mouth = (pose: 'idle' | 'talk') => openers.forEach((o) => o.replaceChildren(mascot(pose, 40)));
  const still = () => !loadPrefs().motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const unwatch = speaker?.onState((s) => {
    const talking = s.key === LISTEN_KEY && s.state === 'speaking';
    if (talking && beak === undefined && !still()) { let open = false; beak = setInterval(() => mouth((open = !open) ? 'talk' : 'idle'), BEAK_MS); }
    else if (!talking && beak !== undefined) { clearInterval(beak); beak = undefined; mouth('idle'); }
  });

  const fresh = () => openers.forEach((o) => o.classList.remove('has-tip', 'hop'));
  const reset = () => { turn++; kept = null; stopAsk(); stopAsk = () => {}; hush(); };
  const close = () => {
    const hadFocus = panel.contains(document.activeElement);
    reset();
    panel.replaceChildren();
    fresh();
    if (hadFocus) (returnTo?.isConnected ? returnTo : openers.find((o) => o.offsetParent !== null))?.focus();
  };
  /** The player closed the bubble: a kept moment has been seen. */
  const dismiss = () => { if (kept) remember(kept); close(); };
  const destroy = () => {
    reset(); session.current?.destroy(); session.current = null;
    clearInterval(beak); unwatch?.();
    panel.replaceChildren(); panel.remove(); openers.splice(0).forEach((o) => o.remove());
    document.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', destroy);
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && panel.firstChild) dismiss(); };
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', destroy);

  const button = (a: GuideAction) => {
    const b = h('button', { class: `btn small ${a.primary ? '' : 'ghost'}`, type: 'button' }, a.label);
    b.addEventListener('click', a.run);
    return b;
  };
  /** Adds the AI question box under the current line, when the on-device model is ready. Never delays the bubble. */
  const offerAsk = (body: HTMLElement, refocus = false) => {
    if (!loadPrefs().useNano) return;
    const mine = turn;
    void nanoAvailability().then(async (a) => {
      if (a !== 'available') return;
      const { mountAsk } = await import('./guide-ask');
      if (mine !== turn || !body.isConnected) return;
      stopAsk = mountAsk(body, {
        screen, snapshot, session,
        show: (reply, note) => {
          say(reply.text, [], { ref: reply.ref, note });
          const next = panel.querySelector<HTMLElement>('.guide-body');
          if (next) offerAsk(next, true);
        },
      });
      // The answer replaced the bubble, button and all: put keyboard users back in the box. The status region reads the answer.
      if (refocus) body.querySelector('input')?.focus({ preventScroll: true });
    }).catch(() => undefined); // offline before the box was cached: the guide still works without it
  };
  const say: GuideHandle['say'] = (line, actions = [], opts = {}) => {
    reset();
    const ref: SpeechRef = opts.ref ?? { kind: 'generated', text: line };
    const mute = h('button', { class: 'guide-quiet', type: 'button' }, 'Mute guide');
    mute.addEventListener('click', () => { savePrefs({ guide: false }); destroy(); });
    const shut = h('button', { class: 'guide-quiet', type: 'button' }, 'Close');
    shut.addEventListener('click', dismiss);
    const acts = actions.map(button);
    const hear = canListen() ? listenControl(LISTEN_KEY, `${GUIDE_NAME}’s message`, () => ({ ref })) : null;
    panel.replaceChildren(h('div', { class: 'guide-bubble' }, mascot('talk', 44),
      h('div', { class: 'guide-body' }, h('p', {}, h('strong', {}, `${GUIDE_NAME}: `), line),
        opts.note ? h('p', { class: 'guide-note' }, opts.note) : null,
        h('div', { class: 'guide-actions' }, ...acts, hear, shut, mute))));
    if (opts.focus) (acts[0] ?? shut).focus();
    // Browsers block speech before the first click or key press. Something already being read is not interrupted.
    if (hear && loadPrefs().autoRead && navigator.userActivation?.hasBeenActive !== false && speaker?.state.state !== 'speaking' && speaker?.state.state !== 'paused') listen(LISTEN_KEY, ref);
  };
  return {
    panel,
    say,
    close,
    destroy,
    opener() {
      const o = h('button', { class: 'guide-open', type: 'button', 'aria-label': `Ask ${GUIDE_NAME}, the guide` }, mascot('idle', 40));
      o.addEventListener('click', () => {
        returnTo = o; fresh();
        say(MENU_LINES.prompt, [...menu(), { label: MENU_LINES.screen, run: () => say(SCREEN_LINES[screen], [], { ref: { kind: 'guide', group: 'screen', id: screen } }) }]);
        const body = panel.querySelector<HTMLElement>('.guide-body');
        if (body) offerAsk(body);
        panel.scrollIntoView({ block: 'nearest' });
        (panel.querySelector('.guide-actions button') as HTMLButtonElement | null)?.focus();
      });
      openers.push(o);
      return o;
    },
    moment(m, actions = [], opts = {}) {
      if (!shouldSpeak(m, loadPrefs(), shown)) return false;
      if (!opts.keep) remember(m);
      say(MOMENT_LINES[m], actions, { focus: opts.focus, ref: momentRef(m) });
      if (opts.keep) kept = m;
      // The bird hops to be noticed. The player is not scrolled away from what they are doing.
      openers.forEach((o) => o.classList.add('hop', ...(opts.focus ? [] : ['has-tip'])));
      return true;
    },
    done(m) {
      const showing = kept === m;
      remember(m);
      if (showing) close();
    },
  };
}
