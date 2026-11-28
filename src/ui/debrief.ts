import type { Case } from '../engine/types';
import { breakdown, factById, MAX_CASE_SCORE, type CaseState } from '../engine/engine';
import { ruleById, CASES } from '../content';
import { h, link, announce } from './dom';
import { loadPrefs, loadProfile, loadProgress, loadRuns, savePrefs, totalScore } from '../store';
import { postCase } from '../leaderboard';
import { rankFor } from '../engine/codename';
import { BADGES, cleanStreak, earnedBadges } from '../engine/badges';
import { sharePanel } from './share';

export function renderDebrief(root: HTMLElement, c: Case, state: CaseState, solved: boolean, note: string | undefined, onExit: () => void, onNext: (() => void) | null, best = false, onBoard?: () => void, mainRule = true): void {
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
    ...fresh.map((x) => h('div', { class: 'badge earned' }, h('span', { class: 'badge-seal', 'aria-hidden': 'true' }, '★'), h('div', {}, h('strong', {}, x.title), h('span', { class: 'muted small' }, x.how))))) : null;

  root.replaceChildren(
    h('main', { class: 'debrief' },
      h('div', { class: `stamp ${solved ? 'ok' : 'bad'}`, role: 'img', 'aria-label': solved ? 'Breach confirmed' : 'Case closed unsolved' }, solved ? (state.strikes === 0 && state.hints === 0 ? 'CLEAN SOLVE' : 'BREACH CONFIRMED') : 'CLOSED UNSOLVED'),
      h('p', { class: 'case-no' }, `Case ${String(c.number).padStart(2, '0')} · ${c.title}`),
      h('h1', {}, solved ? `Solved: ${state.score} points` : 'Out of accusations'),
      note ? h('p', { class: 'callout' }, note) : null,
      scoreBox,
      badgeBox,
      h('p', { class: 'lede' }, c.debrief.summary),
      h('section', { class: 'rule-card' },
        h('p', { class: 'kicker' }, 'The real rule'),
        h('h2', {}, r.title),
        h('p', {}, r.summary),
        h('p', { class: 'muted small' }, `${r.inForce} · checked ${r.checkedOn}`),
        h('p', {}, link(r.url, 'Read the source'), r.secondary ? ' · ' : '', r.secondary ? link(r.secondary.url, r.secondary.label) : ''),
      ),
      h('div', { class: 'two' },
        h('section', {}, h('h2', {}, 'What went wrong'), h('p', {}, c.debrief.wrong)),
        h('section', {}, h('h2', {}, 'What the team should have built'), h('ul', {}, ...c.debrief.fixes.map((f) => h('li', {}, f)))),
      ),
      h('p', { class: 'lesson' }, c.debrief.lesson),
      h('p', { class: 'muted small' }, `You asked ${state.asked} question${state.asked === 1 ? '' : 's'} and found ${state.found.length} of ${c.facts.length} pieces of evidence.${missed.length ? ` Missed: ${missed.map((f) => factById(c, f.id)!.title).join(', ')}.` : ''}`),
      shareSlot,
      h('div', { class: 'actions' },
        h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, 'Case files'),
        onNext ? h('button', { class: 'btn', type: 'button', onclick: onNext }, 'Next case →') : null,
      ),
      h('p', { class: 'muted small' }, 'For learning, not legal advice. Want to go deeper? ', link('https://ainpm.in/work/compliance-detective/', 'How this game was built'), ' · ', link('https://ainpm.in/articles/india-ai-regulation-for-product-managers/', 'India AI regulation for PMs')),
    ),
  );
  root.querySelector('h1')?.setAttribute('tabindex', '-1');
  (root.querySelector('h1') as HTMLElement | null)?.focus();
  if (solved && prefs.autoPost) void doPost();
}
