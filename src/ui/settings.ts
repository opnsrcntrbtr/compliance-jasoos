import { GUIDE_NAME } from '../learning/guide';
import { forgetMoment } from './guide';
import { exportProgress, loadPrefs, loadProfile, rerollCodename, resetProgress, savePrefs, voiceRate } from '../store';
import { knownAvailability, nanoAvailability, type Availability } from '../ai/nano';
import { h, link, announce } from './dom';
import { speaker } from '../audio/app';
import { canListen, listenControl } from './listen';
import { GOOGLE_NOTICE } from '../audio/notice';
import { RATES } from '../audio/speech';

/** One place for codename, leaderboard posting, animations, Gemini Nano, tutorial and your data. */
export async function renderSettings(root: HTMLElement, onExit: () => void): Promise<void> {
  const prefs = loadPrefs();
  let profile = loadProfile();
  const status = h('p', { class: 'small', role: 'status' });

  const toggle = (label: string, help: string, on: boolean, set: (v: boolean) => void, disabled = false) => {
    const input = h('input', { type: 'checkbox', role: 'switch', ...(on ? { checked: true } : {}), ...(disabled ? { disabled: true } : {}) });
    input.addEventListener('change', () => { set(input.checked); status.textContent = `${label}: ${input.checked ? 'on' : 'off'}`; announce(status.textContent); });
    return h('label', { class: 'setting' }, h('span', {}, h('strong', {}, label), h('span', { class: 'muted small' }, help)), input);
  };

  // Filled in when Chrome answers, so the page does not wait for it.
  const nanoHelp = (a: Availability | null) => a === 'available' ? `On-device model is ready. It also lets ${GUIDE_NAME} answer questions about how to play.` : `Needs desktop Chrome 148+ with the model downloaded; written answers are used otherwise. It also powers ${GUIDE_NAME}’s optional question box.`;
  const nanoToggle = toggle('Witnesses voiced by Gemini Nano', nanoHelp(knownAvailability()), prefs.useNano, (v) => savePrefs({ useNano: v }));
  void nanoAvailability().then((a) => { nanoToggle.querySelector('.muted')!.textContent = nanoHelp(a); });

  const nameEl = h('strong', { class: 'codename' }, profile.codename);
  const reroll = h('button', { class: 'btn ghost small', type: 'button' }, 'New codename');
  reroll.addEventListener('click', () => { profile = rerollCodename(); nameEl.textContent = profile.codename; status.textContent = `Codename is now ${profile.codename}`; });

  const exportBtn = h('button', { class: 'btn ghost small', type: 'button' }, 'Download my data');
  exportBtn.addEventListener('click', () => {
    const blob = new Blob([exportProgress()], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'compliance-jasoos-progress.json' });
    document.body.append(a); a.click(); a.remove();
    status.textContent = 'Saved compliance-jasoos-progress.json';
  });
  let armed = false;
  const reset = h('button', { class: 'btn ghost small danger', type: 'button' }, 'Reset progress on this device');
  reset.addEventListener('click', () => {
    if (!armed) { armed = true; reset.textContent = 'Click again to erase scores, runs and history'; return; }
    resetProgress(); armed = false; reset.textContent = 'Reset progress on this device';
    status.textContent = 'Progress erased on this device. Scores already on the leaderboard stay there.';
  });
  const replay = h('button', { class: 'btn ghost small', type: 'button' }, 'Show the tour again');
  replay.addEventListener('click', () => {
    savePrefs({ tutorialDone: false }); forgetMoment('welcome');
    status.textContent = loadPrefs().guide ? `${GUIDE_NAME} will offer the tour when you next open a case.` : 'Switch the guide on, then open a case to see the tour.';
  });

  // ---------- read aloud ----------
  const unavailable = !speaker ? 'This browser has no speech engine.' : speaker.android ? 'Read aloud is off here: on Android (and on touch devices that look like it) Chrome cannot confirm that a voice runs on your device.' : '';
  const rate = h('select', { 'aria-label': 'Reading speed', onchange: ((e: Event) => { savePrefs({ rate: Number((e.target as HTMLSelectElement).value) }); speaker?.stop(); }) as EventListener },
    ...RATES.map((r) => h('option', { value: String(r), ...(voiceRate() === r ? { selected: true } : {}) }, `${r}×`)));
  const local = h('p', { class: 'muted small' });
  // ---------- which voice ----------
  const pick = h('select', { 'aria-label': 'Voice', onchange: ((e: Event) => { speaker?.stop(); savePrefs({ voiceName: (e.target as HTMLSelectElement).value }); drawPicker(); }) as EventListener });
  const pickNote = h('span', { class: 'muted small' });
  const sample = h('span', {});
  let pickSignature = '';
  let sampleShown: boolean | null = null;
  const drawPicker = () => {
    if (!speaker) return;
    const usable = speaker.usableVoices();
    const chosen = loadPrefs().voiceName;
    const kept = usable.some((v) => v.name === chosen) ? chosen : '';
    const signature = JSON.stringify([usable.map((v) => v.name), kept]);
    if (signature !== pickSignature) { // rebuild only on change, so an open list is not reset
      pickSignature = signature;
      const group = (label: string, online: boolean) => {
        const list = usable.filter((v) => (v.localService !== true) === online);
        return list.length ? h('optgroup', { label }, ...list.map((v) => h('option', { value: v.name, ...(v.name === kept ? { selected: true } : {}) }, `${v.name} (${v.lang})`))) : null;
      };
      pick.replaceChildren(h('option', { value: '', ...(kept ? {} : { selected: true }) }, usable.length ? `Best available: ${usable[0].name}` : 'Best available: none found yet'),
        ...[group('Google online voices', true), group('Voices on this device', false)].filter((x): x is HTMLOptGroupElement => x !== null));
    }
    const current = usable.find((v) => v.name === kept) ?? usable[0];
    pickNote.textContent = current && current.localService !== true
      ? 'One voice for every witness. A Google voice reads only fixed game text; AI replies, AI interviews and text about your play use the best voice on this device.'
      : 'One voice for every witness. Novelty and robotic voices are left out.';
    if (sampleShown !== canListen()) {
      sampleShown = canListen();
      sample.replaceChildren(...(sampleShown ? [listenControl('settings-sample', 'a sample of the chosen voice', () => ({ ref: { kind: 'ui', id: 'voice-test' } }))] : []));
    }
  };
  const google = h('div', { class: 'google-voices' });
  let googleShown: boolean | null = null;
  const drawVoices = () => {
    if (unavailable || !speaker) return;
    local.textContent = speaker.usableVoices().some((v) => v.localService === true) ? '' : 'No natural English voice found on this device yet. Without one, AI replies are never read.';
    drawPicker();
    const can = speaker.canUseGoogle();
    if (can === googleShown) return; // redraw only when it changes, so focus is not lost
    googleShown = can;
    // The switch exists only where a listed Google voice exists, and always sits under its notice.
    google.replaceChildren(...(can ? [
      h('h3', {}, GOOGLE_NOTICE.title),
      h('div', { class: 'google-notice', id: 'google-notice' },
        h('p', {}, GOOGLE_NOTICE.purpose), h('p', {}, GOOGLE_NOTICE.what), h('p', {}, GOOGLE_NOTICE.limits),
        h('p', {}, link(GOOGLE_NOTICE.policyUrl, 'Google Privacy Policy'), ' · ', link('privacy.html', 'Game privacy page'), ' · Questions: contact Ian through ', link('https://ainpm.in', 'ainpm.in'), '.')),
      toggle('Google online voices', `Off unless you switch it on. Used only while Read aloud is on. In AI-voiced interviews, witnesses always use a voice on your device.${loadPrefs().googleVoices && !loadPrefs().googleGuide ? ` The notice above now includes ${GUIDE_NAME}. To let Google read ${GUIDE_NAME}’s welcome and screen help, switch this off and on again.` : ''}`, loadPrefs().googleVoices, (v) => { speaker?.stop(); savePrefs({ googleVoices: v, googleGuide: v }); drawPicker(); }),
    ] : []));
    google.querySelector('input')?.setAttribute('aria-describedby', 'google-notice');
  };
  const voicePanel = h('section', { class: 'panel' },
    h('h2', {}, 'Read aloud'),
    unavailable ? h('p', { class: 'small' }, unavailable) : null,
    toggle('Read aloud', 'Adds Listen buttons. The text always stays on screen. If you use a screen reader, leave this off so the two do not talk over each other.', prefs.readAloud && !unavailable, (v) => { if (!v) speaker?.stop(); savePrefs({ readAloud: v }); drawPicker(); }, Boolean(unavailable)),
    unavailable ? null : toggle(`Read new witness replies and ${GUIDE_NAME}’s messages automatically`, 'Off: they are read only when you press Listen.', prefs.autoRead, (v) => { if (!v) speaker?.stop(); savePrefs({ autoRead: v }); }),
    unavailable ? null : h('div', { class: 'setting voice-choice' }, h('span', {}, h('strong', {}, 'Voice'), pickNote), pick),
    unavailable ? null : sample,
    unavailable ? null : h('div', { class: 'setting' }, h('span', {}, h('strong', {}, 'Reading speed')), rate),
    unavailable ? null : local,
    unavailable ? null : google,
    h('p', { class: 'small' }, h('a', { href: '#/voices' }, 'Test the voices on this device')),
  );
  drawVoices();
  const unwatch = speaker?.watchVoices(drawVoices);
  window.addEventListener('hashchange', () => unwatch?.(), { once: true });

  root.replaceChildren(h('main', { class: 'settings-page' },
    h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, '← Case files'),
    h('p', { class: 'kicker' }, 'Settings'),
    h('h1', {}, 'Your desk'),
    h('section', { class: 'panel' },
      h('h2', {}, 'Codename'),
      h('div', { class: 'row-between' }, nameEl, profile.locked ? h('span', { class: 'muted small' }, 'Locked: it is on the leaderboard') : reroll),
      h('p', { class: 'muted small' }, 'Codenames come from word lists, so nobody can type a name onto the board. Yours locks once a score is posted.'),
    ),
    h('section', { class: 'panel' },
      h('h2', {}, 'LinkedIn (optional)'),
      h('div', { class: 'setting' }, h('span', {}, h('strong', {}, 'Account, name on boards, leagues, posting'), h('span', { class: 'muted small' }, 'Sign in with LinkedIn to show your name, compete in leagues with connections and post in one click.')),
        h('a', { class: 'btn small', href: '#/account' }, 'Open'))),
    h('section', { class: 'panel' },
      h('h2', {}, 'Play'),
      toggle('Post best scores automatically', 'Each new personal best goes to the leaderboard under your codename. Off: scores stay on this device until you post them.', prefs.autoPost, (v) => savePrefs({ autoPost: v })),
      nanoToggle,
      toggle('Guide', `${GUIDE_NAME} gives tips at a few moments and when you tap.`, prefs.guide, (v) => savePrefs({ guide: v })),
      toggle('Animations', 'Stamps, typewriter evidence and string. Also off when your device asks for reduced motion.', prefs.motion, (v) => { savePrefs({ motion: v }); document.body.classList.toggle('no-motion', !v); }),
      h('div', { class: 'setting' }, h('span', {}, h('strong', {}, 'First-case tour'), h('span', { class: 'muted small' }, 'A 60-second walkthrough of asking, pinning and accusing.')), replay),
    ),
    voicePanel,
    h('section', { class: 'panel' },
      h('h2', {}, 'Your data'),
      h('p', { class: 'muted small' }, 'Scores, runs and settings live in this browser. The leaderboard stores only your codename and best scores.'),
      h('div', { class: 'actions' }, exportBtn, reset),
    ),
    status,
  ));
}
