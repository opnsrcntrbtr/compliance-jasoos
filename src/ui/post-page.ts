import { CASES } from '../content';
import { getMe, postToLinkedIn, signInUrl } from '../account';
import { fetchPlayer } from '../leaderboard';
import { loadProfile, loadProgress, loadRuns, totalScore } from '../store';
import { rankFor } from '../engine/codename';
import { BADGES, earnedBadges } from '../engine/badges';
import { drawCarousel, firstComment, postText, resultLine, type ShareInfo } from './share';
import { h, fill, announce } from './dom';
import { liButton } from './account-page';

/** Compose and publish the case file to LinkedIn directly. Nothing posts until the player presses Publish. */
export async function renderPost(root: HTMLElement, caseId: string, onExit: () => void): Promise<void> {
  const c = CASES.find((x) => x.id === caseId);
  const r = loadProgress()[caseId];
  const main = h('main', { class: 'settings-page post-page' });
  root.replaceChildren(main);
  const back = h('button', { class: 'btn ghost', type: 'button', onclick: onExit }, '← Case files');
  if (!c || !r?.solved || !r.attempts) { fill(main, back, h('p', { class: 'feedback bad' }, 'Solve this case first; then you can post your case file.')); return; }

  const p = loadProgress(), runs = loadRuns(), total = totalScore(p), profile = loadProfile();
  const earned = earnedBadges(p, runs, CASES.length);
  const last = r.attempts.at(-1)?.proof ?? [];
  const player = await fetchPlayer(profile.codename);
  const s: ShareInfo = {
    c, score: r.score, codename: profile.codename, rankTitle: rankFor(total).title, boardRank: player?.total.rank ?? undefined,
    badges: BADGES.filter((b) => earned.has(b.id)).map((b) => b.title), clean: !!r.clean, attempts: r.attempts, hints: r.hints ?? 0,
    asked: 0, keyPinned: last.filter((id) => c.solution.proof.includes(id)).length, keyTotal: c.solution.proof.length,
  };
  const me = await getMe(true);
  const strip = h('div', { class: 'slides', role: 'list', 'aria-label': 'Carousel slides' });
  const status = h('p', { class: 'small', role: 'status' });
  let pdf: Blob | null = null;
  void drawCarousel(s).then((x) => { pdf = x.pdf; strip.replaceChildren(...x.previews.map((u, i) => h('img', { src: u, role: 'listitem', alt: `Slide ${i + 1}` }))); });

  const text = h('textarea', { class: 'share-text', rows: 10, maxlength: 3000, 'aria-label': 'Post text' }); text.value = postText(s);
  const comment = h('textarea', { class: 'share-text', rows: 3, maxlength: 1250, 'aria-label': 'First comment' }); comment.value = firstComment();
  const count = h('span', { class: 'muted small' });
  const upd = () => { count.textContent = `${text.value.length}/3000 · first 150 characters show before "see more"`; };
  text.addEventListener('input', upd); upd();

  const publish = h('button', { class: 'btn li-btn', type: 'button' }, 'Publish to my LinkedIn');
  publish.addEventListener('click', async () => {
    if (!pdf) { status.textContent = 'Still drawing the case file…'; return; }
    publish.disabled = true; status.textContent = 'Uploading your case file to LinkedIn. This takes up to half a minute while LinkedIn processes the carousel…';
    const res = await postToLinkedIn(caseId, pdf, text.value, comment.value);
    if (res.ok && res.url) {
      fill(main, back, h('p', { class: 'kicker' }, 'Posted'), h('h1', {}, 'Your case file is on LinkedIn'),
        h('p', {}, res.commented ? 'The links were added as the first comment.' : 'Add the links as the first comment (copied below), since LinkedIn did not accept the comment from the game.'),
        res.processing ? h('p', { class: 'muted small' }, 'LinkedIn is still processing the carousel. If the post says “not found”, give it a minute and refresh.') : null,
        res.commented ? null : h('textarea', { class: 'share-text', readonly: true, rows: 3 }, firstComment()),
        h('div', { class: 'actions' }, h('a', { class: 'btn', href: res.url, target: '_blank', rel: 'noopener' }, 'View your post')));
      announce('Posted to LinkedIn');
      return;
    }
    publish.disabled = false;
    if (res.reauth) { status.replaceChildren('LinkedIn needs your permission to post. ', liButton('Allow posting', signInUrl('post', `#/post/${caseId}`))); return; }
    status.textContent = `Not posted: ${res.error}. You can still download the carousel from the debrief and post it by hand.`;
  });

  const gate = !me.enabled
    ? h('p', { class: 'callout small' }, 'Direct posting switches on with Sign in with LinkedIn. Meanwhile, use Download carousel on the debrief.')
    : !me.signedIn ? h('div', {}, h('p', { class: 'small' }, 'Sign in and allow posting to publish from here.'), liButton('Sign in and allow posting', signInUrl('post', `#/post/${caseId}`)))
    : !me.canPost ? h('div', {}, h('p', { class: 'small' }, 'One more step: allow the game to publish this post on your behalf. It never posts without your click.'), liButton('Allow posting on LinkedIn', signInUrl('post', `#/post/${caseId}`)))
    : h('div', { class: 'actions' }, publish);

  fill(main, back,
    h('p', { class: 'kicker' }, `Case ${String(c.number).padStart(2, '0')} · ${c.title}`),
    h('h1', {}, 'Post your case file'),
    h('p', { class: 'muted small' }, `Spoiler-free: ${resultLine(s)}. Publishes as a document post (swipeable carousel) on ${me.name ? `${me.name}’s` : 'your'} profile, visible to anyone.`),
    strip,
    h('label', { class: 'field' }, h('strong', {}, 'Post text'), text, count),
    h('label', { class: 'field' }, h('strong', {}, 'First comment (links)'), comment),
    gate,
    status,
  );
}
