import type { Case } from '../engine/types';
import { breakdown, factById, MAX_CASE_SCORE, type CaseState } from '../engine/engine';
import { ruleById, CASES } from '../content';
import { h, link, announce } from './dom';
import { loadPrefs, loadProfile, loadProgress, loadRuns, savePrefs, totalScore } from '../store';
import { postCase } from '../leaderboard';
import { rankFor } from '../engine/codename';
import { BADGES, cleanStreak, earnedBadges } from '../engine/badges';
import { sharePanel } from './share';
import { listenTo } from './listen';
import { badgeSeal } from './art';
import { plainRule } from './plain';
import { mountGuide } from './guide';
import { usablePack } from '../learning/check';
import { practice } from '../learning/bundle';
import { loadLearning, markFinished, recordFixes, recordLink } from '../learning/record';
import { compareProof } from '../engine/feedback';

export function renderDebrief(root: HTMLElement, c: Case, state: CaseState, solved: boolean, note: string | undefined, onExit: () => void, onNext: (() => void) | null, best = false, onBoard?: () => void, mainRule = true, firstPlay = false): void {
  const r = ruleById(c.solution.rule)!;
  const missed = c.facts.filter((f) => !state.found.includes(f.id));
  const progress = loadProgress();
  const runs = loadRuns();
  const total = totalScore(progress);
  const rank = rankFor(total);
  const profile = loadProfile();
  const prefs = loadPrefs();

  // ---------- badges earned by this run ----------
  const earned = earnedBadges(progress, runs, CASES.length);
  const fresh = BADGES.filter((b) => earned.has(b.id) && !prefs.seenBadges.includes(b.id));
  savePrefs({ seenBadges: [...earned] });
  const streak = cleanStreak(runs);

  // ---------- verdict tally ----------
  const lastProof = state.attempts.at(-1)?.proof ?? [];
  const b = breakdown(c, state, lastProof, solved && !mainRule);
  const rows: [string, number][] = [['Base', b.base], ['Wrong accusations', b.strikes], ['Hints', b.hints], ['Partial-credit rule', b.altRule], ['Only key cards pinned', b.tight], ['Every key card pinned', b.full]];
  const tally = h('ol', { class: 'tally', 'aria-label': 'How your score was worked out' },
    ...rows.filter(([, v], i) => i === 0 || v !== 0).map(([k, v], i) => h('li', { style: `--i:${i}` }, h('span', {}, k), h('span', { class: v < 0 ? 'neg' : v > 0 && i > 0 ? 'pos' : '' }, i === 0 ? `${v}` : v > 0 ? `+${v}` : `${v}`))),
    h('li', { class: 'sum', style: `--i:${rows.length}` }, h('span', {}, 'Case score'), h('span', {}, `${state.score} / ${MAX_CASE_SCORE}`)),
  );

  // ---------- leaderboard posting (automatic unless switched off) ----------
  const status = h('p', { class: 'small post-status', role: 'status' });
  const saved = progress[c.id];
  const manual = h('button', { class: 'btn small', type: 'button' }, `Post ${saved?.score ?? state.score} as ${profile.codename}`);
  const doPost = async () => {
    manual.disabled = true;
    status.textContent = 'Posting your best score; the server replays your case log first…';
    const res = await postCase(c.id);
    if (!res) { status.textContent = 'Your best for this case is already on the leaderboard.'; status.className = 'small post-status ok'; return; }
    if (res.ok) {
      status.textContent = `On the leaderboard: #${res.rank} on this case, #${res.totalRank} overall (${res.total} pts), #${res.weekRank} this week.`;
      status.className = 'small post-status ok';
      rankLine.textContent = `#${res.totalRank} overall · #${res.weekRank} this week`;
      if (shareSlot) shareSlot.replaceChildren(makeShare(res.totalRank));
    } else {
      status.textContent = `Not posted yet: ${res.error}. It will retry next time you open the game.`;
      status.className = 'small post-status bad'; manual.disabled = false;
    }
    announce(status.textContent);
  };
  manual.addEventListener('click', doPost);
  const rankLine = h('p', { class: 'muted small' }, `${rank.title} · ${total} points overall${rank.next ? ` · ${rank.next.at - total} to ${rank.next.title}` : ''}`);
  const thisBest = solved && saved && saved.score === state.score;
  const makeShare = (boardRank?: number) => sharePanel({ c, score: state.score, codename: profile.codename, rankTitle: rank.title, boardRank, badges: BADGES.filter((x) => earned.has(x.id)).map((x) => x.title), clean: state.strikes === 0 && state.hints === 0, attempts: state.attempts, hints: state.hints, asked: state.asked, keyPinned: lastProof.filter((id) => c.solution.proof.includes(id)).length, keyTotal: c.solution.proof.length });
  const shareSlot = solved ? h('div', {}, makeShare()) : null;

  const scoreBox = solved ? h('section', { class: 'score-box' },
    h('div', {},
      h('p', { class: 'kicker' }, best ? 'New personal best' : thisBest ? 'Matches your best' : `Your best here is ${saved?.score}`),
      h('p', { class: 'big' }, `${state.score}`),
      rankLine,
      streak >= 2 ? h('p', { class: 'streak' }, `Clean streak: ${streak} in a row`) : null),
    tally,
    h('div', { class: 'submit' },
      prefs.autoPost ? null : manual,
      status,
      onBoard ? h('button', { class: 'btn ghost small', type: 'button', onclick: onBoard }, 'View leaderboard') : null),
  ) : null;

  const badgeBox = fresh.length ? h('section', { class: 'badges-new', 'aria-label': 'Badges earned' },
    ...fresh.map((x) => h('div', { class: 'badge earned' }, badgeSeal(true), h('div', {}, h('strong', {}, x.title), h('span', { class: 'muted small' }, x.how))))) : null;

  // ---------- practice, when this case has approved material (or in a local drafts build) ----------
  const pack = usablePack(c, practice());
  const guide = mountGuide('results', () => []);
  if (pack) markFinished(c.id, new Date());

  // ---------- stage 1: commit to a change before reading (skippable, ungraded, never stored or sent) ----------
  const cmp = compareProof(c, lastProof);
  const titles = (ids: string[]) => ids.map((id) => factById(c, id)!.title);
  const proofCol = (heading: string, ids: string[], empty: string) => h('div', {}, h('h3', {}, heading), ids.length ? h('ul', {}, ...titles(ids).map((x) => h('li', {}, x))) : h('p', { class: 'muted small' }, empty));
  const yours = h('p', { class: 'reflect-note' });
  const reveal = h('div', { class: 'reveal', hidden: true });
  const compareBtn = h('button', { class: 'btn', type: 'submit', disabled: true }, 'Compare with the file');
  const radios = c.debrief.reflect.map((o, i) => h('input', { type: 'radio', name: 'reflect', value: String(i), onchange: () => { compareBtn.disabled = false; } }));
  const show = (choice: number | null) => {
    const o = choice === null ? null : c.debrief.reflect[choice];
    if (o) yours.replaceChildren(h('strong', {}, o.fits ? 'Your change goes at the cause. ' : 'Your change leaves the cause in place. '), `You chose: ${o.text}. ${o.note}`);
    yours.hidden = !o;
    ask.remove();
    stage.remove();
    reveal.hidden = false;
    const first = reveal.querySelector<HTMLElement>('h2')!;
    first.tabIndex = -1; first.focus();
  };
  const ask = h('form', { class: 'reflect', onsubmit: ((e: Event) => { e.preventDefault(); const picked = radios.find((r) => r.checked); if (picked) show(Number(picked.value)); }) as EventListener },
    h('fieldset', {},
      h('legend', {}, 'Before you read the file: which one change would you make?'),
      ...c.debrief.reflect.map((o, i) => h('label', {}, radios[i], h('span', {}, o.text)))),
    h('p', { class: 'muted small' }, 'Not scored. Your choice is not saved or sent.'),
    h('div', { class: 'actions' }, compareBtn, h('button', { class: 'btn ghost', type: 'button', onclick: () => show(null) }, 'Skip to the file')));

  // With a pack, practice takes the place of the pick-one question. Answers are explained as they are given.
  const stage = h('div', { class: 'practice-stage' });
  const saveNote = h('p', { class: 'muted small' });
  // Linking first (when the case has a fair one), then the fixes. Returns the first step shown.
  // The practice screens are loaded only when a case has practice, to keep the first download small.
  const startPractice = async (host: HTMLElement, done: () => void): Promise<HTMLElement | null> => {
    let ui: typeof import('./practice');
    try { ui = await import('./practice'); } catch { // offline before it was cached
      if (solved) done(); // the file was waiting behind practice: show it
      else {
        const note = h('p', { class: 'practice-summary', tabindex: -1 }, 'Practice could not load. It needs a connection the first time.');
        host.replaceChildren(note); note.focus();
      }
      return null;
    }
    if (!host.isConnected) return null; // the player left while it loaded
    const { fixesStep, focusStep, linkStep } = ui;
    const before = loadLearning().cases[c.id];
    saveNote.textContent = before?.link || before?.fixes ? 'Not scored. Only your first try is saved, on this device.' : 'Not scored. Your first try is saved on this device only.';
    const showFixes = () => {
      const step = fixesStep(pack!, (picked) => { recordFixes(c.id, picked, new Date()); }, done);
      host.replaceChildren(step, saveNote);
      guide?.moment('fixes');
      return step;
    };
    if (!pack!.link) return showFixes();
    const linking = linkStep(c, pack!, r, (picks) => { recordLink(c.id, picks, new Date()); }, () => focusStep(showFixes()));
    host.replaceChildren(linking, saveNote);
    guide?.moment('linking');
    return linking;
  };

  // ---------- stage 2: your pins beside the answer, one take-away, the explanation, then the score ----------
  // Listen buttons cover fixed case text only. Nothing built from how the player played gets one.
  const hear = (part: 'summary' | 'wrong' | 'fixes' | 'lesson', label: string) => listenTo(`debrief-${part}`, label, { kind: 'debrief', caseId: c.id, part });
  reveal.append(...[
    h('h2', {}, 'Your proof and the file'),
    h('p', { class: 'muted small' }, firstPlay ? 'Your first accusation on this case is saved in your learning record, on this device only (see Profile).' : 'Practice run: your learning record keeps only your first try.'),
    yours,
    h('div', { class: 'proof-compare' },
      proofCol('Key cards you pinned', cmp.key, 'None.'),
      proofCol('Key cards you did not pin', cmp.missed, 'None. You had every key card.'),
      proofCol('Pinned, but not proof', cmp.extra, 'None.')),
    h('section', { class: 'takeaway', 'aria-label': 'Take this with you' },
      h('p', { class: 'kicker' }, 'Take this with you'),
      h('p', { class: 'lesson' }, c.debrief.lesson),
      hear('lesson', 'the take-away'),
    ),
    h('p', { class: 'lede' }, c.debrief.summary),
    hear('summary', 'the case summary'),
    h('section', { class: 'rule-card' },
      h('p', { class: 'kicker' }, 'The real rule'),
      h('h2', {}, r.title),
      r.notice ? h('p', { class: 'rule-notice' }, r.notice) : null,
      plainRule(c, r.id),
      listenTo('debrief-rule', 'the real rule', { kind: 'rule', ruleId: r.id }),
      h('p', {}, r.summary),
      h('p', { class: 'muted small' }, `${r.inForce} · checked ${r.checkedOn}`),
      h('p', {}, link(r.url, 'Read the source'), r.secondary ? ' · ' : '', r.secondary ? link(r.secondary.url, r.secondary.label) : ''),
    ),
    h('div', { class: 'two' },
      h('section', {}, h('h2', {}, 'What went wrong'), h('p', {}, c.debrief.wrong), hear('wrong', 'what went wrong')),
      h('section', {}, h('h2', {}, 'What the team should have built'), h('ul', {}, ...c.debrief.fixes.map((f) => h('li', {}, f))), hear('fixes', 'what the team should have built')),
    ),
    h('p', { class: 'muted small' }, `You asked ${state.asked} question${state.asked === 1 ? '' : 's'} and found ${state.found.length} of ${c.facts.length} pieces of evidence.${missed.length ? ` Missed: ${missed.map((f) => factById(c, f.id)!.title).join(', ')}.` : ''}`),
    solved ? h('h2', { class: 'score-title' }, `Your score: ${state.score} points`) : null,
    scoreBox,
    badgeBox,
    shareSlot,
  ].filter((x): x is Exclude<typeof x, null> => x !== null));

  // Solved: practise before reading the file, with a way past it at every step.
  // Unsolved: the file comes first (it holds the answer they missed), then practice is offered.
  const unsolvedOffer = pack && !solved ? h('section', { class: 'practice-offer' }) : null;
  const skipToFile = h('button', { class: 'btn ghost', type: 'button', onclick: () => show(null) }, 'Skip to the file');
  const skipRow = h('div', { class: 'actions' }, skipToFile);
  if (pack && solved) {
    const slot = h('div', {});
    stage.append(slot, skipRow);
    void startPractice(slot, () => show(null));
  }
  if (pack && !solved) {
    ask.remove();
    yours.hidden = true;
    reveal.hidden = false;
    const begin = h('button', { class: 'btn', type: 'button' }, 'Practise this case');
    begin.addEventListener('click', () => {
      const slot = h('div', {});
      unsolvedOffer!.replaceChildren(slot);
      void startPractice(slot, () => { unsolvedOffer!.replaceChildren(h('p', { class: 'practice-summary', tabindex: -1 }, 'Practice finished.')); (unsolvedOffer!.firstChild as HTMLElement).focus(); })
        .then(async (step) => { if (step) (await import('./practice')).focusStep(step); });
    });
    unsolvedOffer!.append(begin);
  }

  root.replaceChildren(
    h('main', { class: 'debrief' },
      h('header', { class: 'verdict' },
      guide ? h('div', { class: 'verdict-guide' }, guide.opener()) : null,
      h('div', { class: `stamp ${solved ? 'ok' : 'bad'}`, role: 'img', 'aria-label': solved ? 'Breach confirmed' : 'Case closed unsolved' }, solved ? (state.strikes === 0 && state.hints === 0 ? 'CLEAN SOLVE' : 'BREACH CONFIRMED') : 'CLOSED UNSOLVED'),
      h('p', { class: 'case-no' }, `Case ${String(c.number).padStart(2, '0')} · ${c.title}`),
      h('h1', {}, solved ? 'Case solved' : 'Out of accusations'),
      ),
      guide?.panel ?? null,
      note ? h('p', { class: 'callout' }, note) : null,
      pack ? stage : ask,
      reveal,
      unsolvedOffer,
      h('div', { class: 'actions' },
        h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, 'Case files'),
        onNext ? h('button', { class: 'btn', type: 'button', onclick: onNext }, 'Next case →') : null,
      ),
      h('p', { class: 'muted small' }, 'For learning, not legal advice. Want to go deeper? ', link('https://ainpm.in/work/compliance-jasoos/', 'How this game was built'), ' · ', link('https://ainpm.in/articles/india-ai-regulation-for-product-managers/', 'India AI regulation for PMs')),
    ),
  );
  root.querySelector('h1')?.setAttribute('tabindex', '-1');
  (root.querySelector('h1') as HTMLElement | null)?.focus();
  if (solved && prefs.autoPost) void doPost();
}
