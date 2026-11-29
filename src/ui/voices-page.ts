// Shows which voices this browser offers and which the game would use. Speaks one fixed sentence, only on a button press.
import { speaker } from '../audio/app';
import { GOOGLE_NOTICE } from '../audio/notice';
import { UI_TEXT, type VoiceLike } from '../audio/speech';
import { loadPrefs } from '../store';
import { canListen, listenControl } from './listen';
import { h, link } from './dom';

export function renderVoices(root: HTMLElement, onExit: () => void): void {
  const summary = h('p', { role: 'status' });
  const table = h('div', { class: 'tbl-wrap' });
  let seen = '';
  const row = (v: VoiceLike, usable: boolean) => h('tr', {},
    h('td', {}, v.name),
    h('td', {}, v.lang),
    h('td', {}, v.localService === true ? 'On this device' : 'Network'),
    h('td', {}, usable ? 'Yes' : 'No'),
    h('td', {}, usable && canListen() ? listenControl(`voice-${v.name}`, `the test sentence in ${v.name}`, () => ({ ref: { kind: 'ui', id: 'voice-test' }, opts: { voiceName: v.name } })) : null));
  const draw = () => {
    if (!speaker) { summary.textContent = 'This browser has no speech engine.'; return; }
    const all = speaker.allVoices();
    const usable = new Set(speaker.usableVoices().map((v) => v.name));
    const signature = JSON.stringify(all.map((v) => [v.name, v.localService, usable.has(v.name)]));
    if (signature === seen) return; // redraw only on change, so keyboard focus stays put
    seen = signature;
    const isUsed = (v: VoiceLike) => usable.has(v.name) && /^en/i.test(v.lang);
    const rows = [...all].sort((a, b) => Number(isUsed(b)) - Number(isUsed(a)) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
    summary.textContent = all.length ? `${all.length} voices listed; the game would use ${usable.size}.` : 'No voices listed yet. Some browsers load them late; some have none.';
    table.replaceChildren(all.length ? h('table', { class: 'voice-table' },
      h('thead', {}, h('tr', {}, ...['Voice', 'Language', 'Where it runs, as the browser reports it', 'Game would use it', 'Test'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, ...rows.map((v) => row(v, isUsed(v))))) : '');
  };
  const prefs = loadPrefs();
  root.replaceChildren(h('main', { class: 'voices-page' },
    h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, '← Case files'),
    h('p', { class: 'kicker' }, 'Read aloud'),
    h('h1', {}, 'Voice test'),
    h('p', {}, `Each Test button reads one fixed sentence: “${UI_TEXT['voice-test']}”`),
    speaker?.android ? h('p', { class: 'callout small' }, 'Read aloud is off here: on Android (and on touch devices that look like it) Chrome cannot confirm that a voice runs on your device.')
      : !prefs.readAloud ? h('p', { class: 'callout small' }, 'Read aloud is off, so there are no Test buttons. ', h('a', { href: '#/settings' }, 'Turn it on in Settings'), '.') : null,
    prefs.readAloud && prefs.googleVoices && !speaker?.android
      ? h('div', { class: 'google-notice' }, h('p', {}, h('strong', {}, 'Google online voices are on.')), h('p', {}, 'While this is on, Chrome sends the game text being read to Google’s servers. Full notice in Settings.'), h('p', {}, GOOGLE_NOTICE.limits), h('p', {}, link(GOOGLE_NOTICE.policyUrl, 'Google Privacy Policy')))
      : h('p', { class: 'muted small' }, 'Google online voices are off, so no network voice can be tested or used.'),
    h('p', { class: 'muted small' }, 'On the one computer checked while building this (Chrome 157 on a Mac), the Google voices included US and UK English and Hindi, but no Indian English. “On this device” is what the browser reports; the game cannot observe where audio is actually made.'),
    summary, table,
  ));
  draw();
  const unwatch = speaker?.watchVoices(draw);
  window.addEventListener('hashchange', () => unwatch?.(), { once: true });
}
