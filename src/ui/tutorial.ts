// A 60-second guided walkthrough on the first case a player opens. Skippable; replay from Settings.
import { savePrefs } from '../store';
import { h, focusHeading } from './dom';

const STEPS = [
  { sel: '.rail', title: 'Read the case file', text: 'Start here: what happened, and the real rules in play. Stuck later? Hints cost 10 points each.' },
  { sel: '.chat', title: 'Question the witnesses', text: 'Pick a question or type your own. Witnesses hold back what makes them look bad, so ask directly.' },
  { sel: '.board', title: 'Pin the proof', text: 'New evidence lands on the board. Pin only the cards that prove the breach: tight proof earns a bonus.' },
  { sel: '.meter', title: 'Watch what it is worth', text: 'This is your score if the next accusation is right. Each wrong accusation costs 25; three and the case closes.' },
  { sel: '.accuse-bar', title: 'Make the accusation', text: 'Name who is accountable and which rule they broke. Your best score posts to the leaderboard under your codename.' },
];

export function startTutorial(root: HTMLElement): void {
  let i = 0;
  const ring = h('div', { class: 'coach-ring', 'aria-hidden': 'true' });
  const title = h('h2', { id: 'coach-title' });
  const text = h('p', {});
  const count = h('span', { class: 'muted small' });
  const next = h('button', { class: 'btn small', type: 'button' }, 'Next');
  const skip = h('button', { class: 'btn ghost small', type: 'button' }, 'Skip tour');
  const card = h('div', { class: 'coach-card', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'coach-title' }, count, title, text, h('div', { class: 'actions' }, skip, next));
  const layer = h('div', { class: 'coach' }, ring, card);

  const before = document.activeElement as HTMLElement | null;
  const done = () => {
    savePrefs({ tutorialDone: true }); layer.remove(); window.removeEventListener('resize', place); document.removeEventListener('keydown', onKey);
    if (before && before !== document.body && before.isConnected) before.focus();
    else focusHeading(root);
  };
  const place = () => {
    const el = root.querySelector<HTMLElement>(STEPS[i].sel);
    const r = el?.getBoundingClientRect();
    if (!el || !r || r.width === 0) { // hidden on phones (one pane at a time): centre the card instead
      ring.style.display = 'none';
      Object.assign(card.style, { top: `${Math.max(12, innerHeight / 2 - 110)}px`, left: `${Math.max(12, innerWidth / 2 - 160)}px` });
      return;
    }
    ring.style.display = '';
    el.scrollIntoView({ block: 'nearest' });
    Object.assign(ring.style, { top: `${r.top - 6}px`, left: `${r.left - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
    const below = r.bottom + 200 < innerHeight;
    const top = below ? r.bottom + 14 : Math.max(12, r.top - 190);
    const left = Math.min(Math.max(12, r.left), innerWidth - 340);
    Object.assign(card.style, { top: `${top}px`, left: `${left}px` });
  };
  const show = () => {
    const s = STEPS[i];
    count.textContent = `Step ${i + 1} of ${STEPS.length}`;
    title.textContent = s.title; text.textContent = s.text;
    next.textContent = i === STEPS.length - 1 ? 'Start investigating' : 'Next';
    place(); next.focus();
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') done(); };
  next.addEventListener('click', () => { if (++i >= STEPS.length) done(); else show(); });
  skip.addEventListener('click', done);
  window.addEventListener('resize', place);
  document.addEventListener('keydown', onKey);
  root.append(layer);
  requestAnimationFrame(show);
}
