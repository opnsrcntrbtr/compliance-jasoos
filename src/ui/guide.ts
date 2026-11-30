// The guide on screen: a bird button and a speech bubble that sits in the page, so it never covers a control.
// Text is written in advance (src/learning/guide.ts). The bubble is announced politely and is not a dialog.
import { GUIDE_NAME, MENU_LINES, MOMENT_LINES, SCREEN_LINES, shouldSpeak, type GuideScreen, type Moment } from '../learning/guide';
import { loadPrefs, savePrefs } from '../store';
import { h } from './dom';
import { mascot } from './art';

export interface GuideAction { label: string; run: () => void; primary?: boolean }
export interface GuideHandle {
  /** The bubble; place it where content may be pushed down. */
  panel: HTMLElement;
  /** A new bird button that opens the tap menu. A screen may place more than one (desktop and phone). */
  opener(): HTMLButtonElement;
  say(line: string, actions?: GuideAction[], opts?: { focus?: boolean }): void;
  moment(m: Moment, actions?: GuideAction[], opts?: { focus?: boolean }): boolean;
  close(): void;
  destroy(): void;
}

// Kept in memory too, so a moment never repeats within a visit when storage is blocked.
const shown = new Set<Moment>();
/** Lets a moment speak again, for "Show the tour again" in Settings. */
export function forgetMoment(m: Moment): void {
  shown.delete(m);
  savePrefs({ guideSeen: loadPrefs().guideSeen.filter((x) => x !== m) });
}

/** Returns null when the guide is muted. */
export function mountGuide(screen: GuideScreen, menu: () => GuideAction[]): GuideHandle | null {
  if (!loadPrefs().guide) return null;
  const panel = h('div', { class: 'guide-panel', role: 'status' });
  const openers: HTMLButtonElement[] = [];
  let returnTo: HTMLElement | null = null;
  const fresh = () => openers.forEach((o) => o.classList.remove('has-tip'));
  const close = () => {
    const hadFocus = panel.contains(document.activeElement);
    panel.replaceChildren();
    fresh();
    if (hadFocus) (returnTo?.isConnected ? returnTo : openers.find((o) => o.offsetParent !== null))?.focus();
  };
  const destroy = () => { panel.replaceChildren(); panel.remove(); openers.splice(0).forEach((o) => o.remove()); document.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', destroy); };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && panel.firstChild) close(); };
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', destroy);

  const button = (a: GuideAction) => {
    const b = h('button', { class: `btn small ${a.primary ? '' : 'ghost'}`, type: 'button' }, a.label);
    b.addEventListener('click', a.run);
    return b;
  };
  const say: GuideHandle['say'] = (line, actions = [], opts = {}) => {
    const mute = h('button', { class: 'guide-quiet', type: 'button' }, 'Mute guide');
    mute.addEventListener('click', () => { savePrefs({ guide: false }); destroy(); });
    const shut = h('button', { class: 'guide-quiet', type: 'button' }, 'Close');
    shut.addEventListener('click', close);
    const acts = actions.map(button);
    panel.replaceChildren(h('div', { class: 'guide-bubble' }, mascot('talk', 44),
      h('div', { class: 'guide-body' }, h('p', {}, h('strong', {}, `${GUIDE_NAME}: `), line),
        h('div', { class: 'guide-actions' }, ...acts, shut, mute))));
    if (opts.focus) (acts[0] ?? shut).focus();
  };
  return {
    panel,
    say,
    close,
    destroy,
    opener() {
      const o = h('button', { class: 'guide-open', type: 'button', 'aria-label': `Ask ${GUIDE_NAME}, the guide` }, mascot('idle', 36));
      o.addEventListener('click', () => {
        returnTo = o; fresh();
        say(MENU_LINES.prompt, [...menu(), { label: MENU_LINES.screen, run: () => say(SCREEN_LINES[screen]) }]);
        panel.scrollIntoView({ block: 'nearest' });
        (panel.querySelector('button') as HTMLButtonElement | null)?.focus();
      });
      openers.push(o);
      return o;
    },
    moment(m, actions = [], opts = {}) {
      const prefs = loadPrefs();
      if (!shouldSpeak(m, prefs, shown)) return false;
      shown.add(m);
      savePrefs({ guideSeen: [...prefs.guideSeen, m] });
      say(MOMENT_LINES[m], actions, opts);
      // Do not scroll the player away from what they are doing: mark the bird instead (not needed when focus moves to the bubble).
      if (!opts.focus) openers.forEach((o) => o.classList.add('has-tip'));
      return true;
    },
  };
}
