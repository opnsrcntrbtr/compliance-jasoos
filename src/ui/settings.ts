import { exportProgress, loadPrefs, loadProfile, rerollCodename, resetProgress, savePrefs } from '../store';
import { nanoAvailability } from '../ai/nano';
import { h, announce } from './dom';

/** One place for codename, leaderboard posting, animations, Gemini Nano, tutorial and your data. */
export async function renderSettings(root: HTMLElement, onExit: () => void): Promise<void> {
  const prefs = loadPrefs();
  let profile = loadProfile();
  const avail = await nanoAvailability();
  const status = h('p', { class: 'small', role: 'status' });

  const toggle = (label: string, help: string, on: boolean, set: (v: boolean) => void, disabled = false) => {
    const input = h('input', { type: 'checkbox', role: 'switch', ...(on ? { checked: true } : {}), ...(disabled ? { disabled: true } : {}) });
    input.addEventListener('change', () => { set(input.checked); status.textContent = `${label}: ${input.checked ? 'on' : 'off'}`; announce(status.textContent); });
    return h('label', { class: 'setting' }, h('span', {}, h('strong', {}, label), h('span', { class: 'muted small' }, help)), input);
  };

  const nameEl = h('strong', { class: 'codename' }, profile.codename);
  const reroll = h('button', { class: 'btn ghost small', type: 'button' }, 'New codename');
  reroll.addEventListener('click', () => { profile = rerollCodename(); nameEl.textContent = profile.codename; status.textContent = `Codename is now ${profile.codename}`; });

  const exportBtn = h('button', { class: 'btn ghost small', type: 'button' }, 'Download my data');
  exportBtn.addEventListener('click', () => {
    const blob = new Blob([exportProgress()], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'compliance-detective-progress.json' });
    document.body.append(a); a.click(); a.remove();
    status.textContent = 'Saved compliance-detective-progress.json';
  });
  let armed = false;
  const reset = h('button', { class: 'btn ghost small danger', type: 'button' }, 'Reset progress on this device');
  reset.addEventListener('click', () => {
    if (!armed) { armed = true; reset.textContent = 'Click again to erase scores, runs and history'; return; }
    resetProgress(); armed = false; reset.textContent = 'Reset progress on this device';
    status.textContent = 'Progress erased on this device. Scores already on the leaderboard stay there.';
  });
  const replay = h('button', { class: 'btn ghost small', type: 'button' }, 'Show the tour again');
  replay.addEventListener('click', () => { savePrefs({ tutorialDone: false }); status.textContent = 'The tour will run when you next open a case.'; });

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
      toggle('Witnesses voiced by Gemini Nano', avail === 'available' ? 'On-device model is ready.' : 'Needs desktop Chrome 148+ with the model downloaded; written answers are used otherwise.', prefs.useNano, (v) => savePrefs({ useNano: v })),
      toggle('Animations', 'Stamps, typewriter evidence and string. Also off when your device asks for reduced motion.', prefs.motion, (v) => { savePrefs({ motion: v }); document.body.classList.toggle('no-motion', !v); }),
      h('div', { class: 'setting' }, h('span', {}, h('strong', {}, 'First-case tour'), h('span', { class: 'muted small' }, 'A 60-second walkthrough of asking, pinning and accusing.')), replay),
    ),
    h('section', { class: 'panel' },
      h('h2', {}, 'Your data'),
      h('p', { class: 'muted small' }, 'Scores, runs and settings live in this browser. The leaderboard stores only your codename and best scores.'),
      h('div', { class: 'actions' }, exportBtn, reset),
    ),
    status,
  ));
}
