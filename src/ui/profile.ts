import { loadLearning } from '../learning/record';
import { CASES } from '../content';
import { fetchPlayer } from '../leaderboard';
import { deleteFirstTries, exportFirstTries, loadFirstTries, skillSummary, legacy, loadHistory, loadProfile, loadProgress, loadRuns, totalScore, unposted } from '../store';
import { rankFor, RANKS, rankInitials } from '../engine/codename';
import { MAX_CASE_SCORE } from '../engine/engine';
import { BADGES, bestStreak, cleanStreak, earnedBadges } from '../engine/badges';
import { h, fill } from './dom';
import { badgeSeal, s } from './art';

/** Your detective profile: rank, stats, badges, per-case results and rank history. */
export async function renderProfile(root: HTMLElement, onExit: () => void, openCase: (id: string) => void, onBoard: () => void): Promise<void> {
  const profile = loadProfile();
  const p = loadProgress();
  const runs = loadRuns();
  const total = totalScore(p);
  const rank = rankFor(total);
  const solved = CASES.filter((c) => p[c.id]?.solved);
  const finished = runs.length;
  const firstTry = runs.filter((r) => r.solved && r.clean).length;
  const earned = earnedBadges(p, runs, CASES.length);
  const old = new Set(legacy(p));
  const waiting = new Set(unposted(p));

  const serverLine = h('p', { class: 'muted small' }, 'Checking the leaderboard…');
  const caseRanks: Record<string, number | null> = {};

  const stat = (label: string, value: string, sub?: string) => h('div', { class: 'stat' }, h('span', { class: 'stat-val' }, value), h('span', { class: 'stat-label' }, label), sub ? h('span', { class: 'muted small' }, sub) : null);

  // rank ladder
  const ladder = h('ol', { class: 'ladder', 'aria-label': 'Rank ladder' }, ...RANKS.map((r) => h('li', { class: total >= r.min ? 'reached' : '' }, h('span', {}, r.title), h('span', { class: 'muted small' }, `${r.min}+`))));

  // history sparkline
  const hist = loadHistory();
  const spark = (() => {
    if (hist.length < 2) return h('p', { class: 'muted small' }, 'Your points over time appear here after a few solves.');
    const max = Math.max(...hist.map((x) => x.total), 110), W = 320, H = 70;
    const pts = hist.map((x, i) => `${(i / (hist.length - 1)) * W},${H - (x.total / max) * (H - 6) - 3}`).join(' ');
    return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'spark', role: 'img', 'aria-label': `Points rose from ${hist[0].total} to ${hist.at(-1)!.total}` },
      s('polyline', { points: pts, class: 'spark-line' }));
  })();

  const caseTable = h('table', { class: 'case-table' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Case'), h('th', { scope: 'col' }, 'Best'), h('th', { scope: 'col' }, 'Board'), h('th', { scope: 'col' }, ''))),
    h('tbody', {}, ...CASES.map((c) => {
      const r = p[c.id];
      const rk = h('td', { class: 'muted small', 'data-case': c.id }, '');
      return h('tr', {},
        h('td', {}, h('button', { class: 'linkish', type: 'button', onclick: () => openCase(c.id) }, `${String(c.number).padStart(2, '0')} · ${c.title}`)),
        h('td', {}, r?.solved ? `${r.score} / ${MAX_CASE_SCORE}` : r ? 'Unsolved' : '—'),
        rk,
        h('td', { class: 'small' }, r?.clean ? '✦ clean' : old.has(c.id) ? 'Replay to post' : waiting.has(c.id) ? 'Waiting to post' : ''),
      );
    })));

  // learning record: first tries only, kept in this browser
  const skills = h('section', { class: 'skills-practised' });
  const drawSkills = (done = '') => {
    const k = skillSummary(loadFirstTries(), CASES);
    const title = h('h2', {}, 'Skills practised');
    const note = h('p', { class: 'muted small' }, 'Counted from your first accusation on each case and kept only in this browser; the record itself is never sent. It also keeps your practice answers, if you do any: exporting or deleting the record covers them too. (Posting a score still sends that play\'s case log, which lists its accusations.) Cases you finished before this record existed are not counted. This is practice data, not a certificate or a measure of what you have learned.');
    const save = () => {
      const url = URL.createObjectURL(new Blob([exportFirstTries()], { type: 'application/json' }));
      h('a', { href: url, download: 'compliance-jasoos-learning-record.json' }).click();
      URL.revokeObjectURL(url);
    };
    let armed = false;
    const del = h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
      if (!armed) { armed = true; del.textContent = 'Press again to delete'; return; }
      deleteFirstTries(); drawSkills('Learning record deleted.');
    } }, 'Delete record');
    const status = h('p', { class: 'small', role: 'status' }, done);
    // A player may have practice answers without any first try, so Export and Delete must still be offered.
    const practised = Object.keys(loadLearning().cases).length > 0;
    fill(skills, title, note, ...(k.cases ? [
      h('ul', {},
        h('li', {}, `Right party first time: ${k.culpritRight} of ${k.cases}`),
        h('li', {}, `Right rule first time: ${k.ruleRight} of ${k.cases}`),
        h('li', {}, `Key evidence pinned first time: ${k.keyPinned} of ${k.keyTotal} cards, with ${k.extraPinned} other card${k.extraPinned === 1 ? '' : 's'} pinned`),
        h('li', {}, `First tries made after taking a hint: ${k.withHints} of ${k.cases}`)),
      h('div', { class: 'actions' }, h('button', { class: 'btn ghost small', type: 'button', onclick: save }, 'Export record'), del),
    ] : [h('p', { class: 'small' }, 'No first tries recorded yet.'), practised ? h('div', { class: 'actions' }, h('button', { class: 'btn ghost small', type: 'button', onclick: save }, 'Export record'), del) : null]), status);
    if (done) { title.tabIndex = -1; title.focus(); }
  };
  drawSkills();

  root.replaceChildren(h('main', { class: 'profile-page' },
    h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, '← Case files'),
    h('section', { class: 'profile-hero' },
      h('div', { class: 'badge-rank big', 'aria-hidden': 'true' }, rankInitials(rank.title)),
      h('div', {}, h('p', { class: 'kicker' }, rank.title), h('h1', {}, profile.codename), serverLine),
      h('button', { class: 'btn small', type: 'button', onclick: onBoard }, 'Leaderboard'),
    ),
    h('div', { class: 'stats' },
      stat('Points', `${total}`, `of ${CASES.length * MAX_CASE_SCORE}`),
      stat('Cases solved', `${solved.length}/${CASES.length}`),
      stat('Clean solves', `${firstTry}`, finished ? `${Math.round((firstTry / finished) * 100)}% of ${finished} finished` : undefined),
      stat('Clean streak', `${cleanStreak(runs)}`, `best ${bestStreak(runs)}`),
    ),
    h('div', { class: 'two' },
      h('section', {}, h('h2', {}, 'Rank'), ladder, rank.next ? h('p', { class: 'small' }, `${rank.next.at - total} points to ${rank.next.title}.`) : h('p', { class: 'small' }, 'Top rank reached.')),
      h('section', {}, h('h2', {}, 'Points over time'), spark),
    ),
    skills,
    h('section', {}, h('h2', {}, 'Badges'), h('div', { class: 'badge-grid' }, ...BADGES.map((b) =>
      h('div', { class: `badge ${earned.has(b.id) ? 'earned' : 'locked'}` }, badgeSeal(earned.has(b.id)), h('div', {}, h('strong', {}, b.title), h('span', { class: 'muted small' }, b.how), earned.has(b.id) ? null : h('span', { class: 'visually-hidden' }, 'Not earned yet')))))),
    h('section', {}, h('h2', {}, 'Cases'), h('div', { class: 'tbl-wrap' }, caseTable)),
  ));

  const pl = await fetchPlayer(profile.codename);
  if (!pl) { serverLine.textContent = 'Leaderboard not reachable right now; showing what is saved on this device.'; return; }
  serverLine.textContent = pl.total.rank ? `#${pl.total.rank} of ${pl.total.of} all-time · ${pl.weekly.rank ? `#${pl.weekly.rank} of ${pl.weekly.of} this week` : 'no score this week yet'}` : 'Not on the leaderboard yet.';
  Object.assign(caseRanks, pl.caseRanks);
  root.querySelectorAll<HTMLElement>('td[data-case]').forEach((td) => { const r = caseRanks[td.dataset.case!]; td.textContent = r ? `#${r}` : ''; });
}
