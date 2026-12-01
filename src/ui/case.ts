import type { Case, Witness } from '../engine/types';
import { accuse, breakdown, discover, factById, MAX_HINTS, MAX_STRIKES, newState, SCORE, takeHint, type CaseState } from '../engine/engine';
import { hintText } from '../engine/hints';
import { wrongWhy } from '../engine/feedback';
import { speaker } from '../audio/app';
import { interviewState, replyRef } from '../audio/witness';
import type { SpeechRef } from '../audio/speech';
import { canListen, listen, listenControl, listenTo } from './listen';
import { startTutorial } from './tutorial';
import { mountGuide } from './guide';
import { plainRule } from './plain';
import { loadPractice } from '../learning/bundle';
import { MENU_LINES, NEXT_LINES, welcomeActions, whatNow } from '../learning/guide';
import { ruleById } from '../content';
import { WitnessVoice } from '../ai/voice';
import { knownAvailability, nanoAvailability } from '../ai/nano';
import { loadPrefs, loadProgress, recordFirstTry, saveResult, savePrefs } from '../store';
import { h, link, announce, tabIndexForKey, proofTrayText, boardStatusText, accuseStatusText } from './dom';
import { renderDebrief } from './debrief';
import { paperFor, portrait, setMood } from './art';

const WRONG = {
  culprit: 'The file does not support blaming them. Ask who was responsible for what reached the customer.',
  rule: 'Right party, but that rule does not fit what happened. Read the rule book again.',
  proof: 'Right idea, but the pinned cards do not prove it. Pin at least two cards that show the breach.',
};

export async function renderCase(root: HTMLElement, c: Case, onExit: () => void, onNext: (() => void) | null, onBoard?: () => void): Promise<void> {
  const state: CaseState = newState(c);
  const pinned = new Set<string>();
  const voices = new Map<string, WitnessVoice>();
  const prefs = loadPrefs();
  let current: Witness = c.witnesses[0];
  await loadPractice();
  // The desk is drawn without waiting for Chrome to say whether its AI is ready (see interviewState).
  const ai = interviewState({ wanted: prefs.useNano, known: knownAvailability() });

  // ---------- header ----------
  const strikes = h('span', { class: 'strikes', role: 'img', 'aria-label': '' });
  const drawStrikes = () => {
    strikes.replaceChildren(...Array.from({ length: MAX_STRIKES }, (_, i) => h('span', { class: `strike ${i < state.strikes ? 'used' : ''}`, 'aria-hidden': 'true' })));
    strikes.setAttribute('aria-label', `${MAX_STRIKES - state.strikes} of ${MAX_STRIKES} accusations left`);
  };
  drawStrikes();
  // ---------- live score meter ----------
  const meterVal = h('strong', { class: 'meter-val' });
  const meterParts = h('span', { class: 'meter-parts' });
  const meter = h('div', { class: 'meter', role: 'status', 'aria-live': 'polite', title: 'Points if your next accusation is right' }, h('span', { class: 'meter-label' }, 'Worth now'), meterVal, meterParts);
  const drawMeter = () => {
    const b = breakdown(c, state, [...pinned]);
    meterVal.textContent = `${b.total}`;
    // --n sizes the chip from its length, so it is the same size before and after the score font arrives (styles.css).
    const chip = (t: string, cls: string) => h('span', { class: `mchip ${cls}`, style: `--n:${t.length}` }, t);
    meterParts.replaceChildren(...[
      chip(`${SCORE.base} base`, ''),
      state.strikes ? chip(`${b.strikes} strikes`, 'neg') : null,
      state.hints ? chip(`${b.hints} hints`, 'neg') : null,
      chip(b.tight ? `+${b.tight} tight proof` : `+${SCORE.tightProof} if only key cards`, b.tight ? 'pos' : 'ghost'),
      chip(b.full ? `+${b.full} full proof` : `+${SCORE.fullProof} if every key card`, b.full ? 'pos' : 'ghost'),
    ].filter((x): x is HTMLSpanElement => x !== null));
  };

  const mode = h('span', {});
  const drawMode = () => {
    mode.className = `mode ${ai.live ? 'on' : 'off'}`;
    mode.title = ai.live ? 'Witnesses are voiced by Gemini Nano on this device' : ai.unsure ? 'Checking for Chrome’s built-in AI' : 'Witnesses use written answers';
    mode.replaceChildren(h('span', { class: `light ${ai.live ? 'on' : 'off'}`, 'aria-hidden': 'true' }), ai.live ? 'Gemini Nano' : ai.unsure ? 'Checking AI…' : 'Written answers');
  };
  drawMode();

  // ---------- rail: brief + rule book ----------
  const hintBox = h('div', { class: 'hints', 'aria-live': 'polite' });
  const hintBtn = h('button', { class: 'btn ghost small hint-btn', type: 'button' });
  const drawHintBtn = () => {
    const left = MAX_HINTS - state.hints;
    hintBtn.textContent = left ? `Ask the case file for a hint (−${SCORE.hint}) · ${left} left` : 'No hints left';
    hintBtn.disabled = !left || state.finished;
  };
  hintBtn.addEventListener('click', () => {
    if (!takeHint(state)) return;
    hintBox.append(h('p', { class: 'hint' }, h('strong', {}, `Hint ${state.hints}: `), hintText(c, state.hints, state.found)));
    drawHintBtn(); drawMeter(); if (hintBtn.disabled) { const last = hintBox.lastElementChild as HTMLElement; last.tabIndex = -1; last.focus(); } announce(`Hint ${state.hints} taken, minus ${SCORE.hint} points`);
  });
  drawHintBtn();
  const rail = h('aside', { class: 'rail', 'aria-label': 'Case file and rule book' },
    h('div', { class: 'folder' },
      h('h2', {}, 'Case file'),
      ...c.brief.map((p) => h('p', {}, p)),
      listenTo(`brief-${c.id}`, 'the case file', { kind: 'brief', caseId: c.id }),
    ),
    hintBtn, hintBox,
    h('h2', {}, 'Rule book'),
    h('p', { class: 'muted small' }, 'Real rules, paraphrased. Open a rule to read it and follow the source.'),
    ...c.rules.map((id) => {
      const r = ruleById(id)!;
      return h('details', { class: 'rule' },
        h('summary', {}, r.short),
        plainRule(c, id),
        h('p', { class: 'rule-title' }, r.title),
        r.notice ? h('p', { class: 'rule-notice' }, r.notice) : null,
        listenTo(`rule-${id}`, `the rule: ${r.short}`, { kind: 'rule', ruleId: id }),
        h('p', {}, r.summary),
        h('p', { class: 'muted small' }, `${r.inForce} · checked ${r.checkedOn}`),
        h('p', { class: 'small' }, link(r.url, 'Source'), r.secondary ? ' · ' : '', r.secondary ? link(r.secondary.url, r.secondary.label) : ''),
      );
    }),
  );

  // ---------- board ----------
  const cards = h('div', { class: 'cards', role: 'list', 'aria-label': 'Evidence found' });
  const strings = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  strings.setAttribute('class', 'strings');
  strings.setAttribute('aria-hidden', 'true');
  const slot = h('div', { class: 'proof-slot' }, proofTrayText(0));
  const boardStatus = h('p', { class: 'board-status' });
  const boardInner = h('div', { class: 'board-inner' }, boardStatus, cards, slot);
  const board = h('section', { class: 'board', 'aria-label': 'Evidence board' }, strings, boardInner);

  const drawCards = (fresh: string[] = []) => {
    cards.replaceChildren(...state.found.map((id) => {
      const f = factById(c, id)!;
      const on = pinned.has(id);
      return h('div', { class: `card ${paperFor(f.title)} ${on ? 'pinned' : ''} ${fresh.includes(id) ? 'fresh' : ''}`, role: 'listitem', 'data-id': id },
        on ? h('span', { class: 'pin-tag', 'aria-hidden': 'true' }, 'Pinned') : null,
        h('h3', {}, f.title),
        h('p', { class: 'evidence' }, f.text),
        h('button', { class: 'pin', type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick: () => { on ? pinned.delete(id) : pinned.add(id); drawCards(); drawAccuse(); cards.querySelector<HTMLElement>(`[data-id="${id}"] button`)?.focus(); } }, on ? 'Unpin' : 'Pin as proof'),
      );
    }));
    slot.textContent = proofTrayText(pinned.size);
    boardStatus.textContent = boardStatusText(state.found.length, c.facts.length);
    requestAnimationFrame(drawStrings);
  };
  const drawStrings = () => {
    const box = board.getBoundingClientRect();
    const height = Math.max(box.height, boardInner.offsetTop + boardInner.offsetHeight);
    const dy = board.scrollTop - box.top;
    strings.setAttribute('viewBox', `0 0 ${box.width} ${height}`);
    strings.setAttribute('width', String(box.width));
    strings.setAttribute('height', String(height));
    const s = slot.getBoundingClientRect();
    const tx = s.left - box.left + s.width / 2, ty = s.top + dy;
    strings.replaceChildren(...[...pinned].map((id) => {
      const el = cards.querySelector<HTMLElement>(`[data-id="${id}"]`);
      if (!el) return document.createComment('');
      const r = el.getBoundingClientRect();
      const x = r.left - box.left + r.width / 2, y = r.top + dy + 10;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', `M${x} ${y} C ${x} ${(y + ty) / 2}, ${tx} ${(y + ty) / 2}, ${tx} ${ty}`);
      p.setAttribute('class', 'string');
      return p;
    }));
  };
  new ResizeObserver(() => drawStrings()).observe(board);
  // The tray is sticky, so its end of each string moves while the board (or, on phones, the page) scrolls.
  let redraw = 0;
  const onScroll = () => { redraw ||= requestAnimationFrame(() => { redraw = 0; drawStrings(); }); };
  board.addEventListener('scroll', onScroll, { passive: true });
  const onPageScroll = () => { if (board.isConnected) onScroll(); else window.removeEventListener('scroll', onPageScroll); };
  window.addEventListener('scroll', onPageScroll, { passive: true });

  // ---------- chat ----------
  const log = h('div', { class: 'log', role: 'log', 'aria-live': 'polite', 'aria-label': 'Interview transcript' });
  const chips = h('div', { class: 'chips' });
  const input = h('input', { type: 'text', placeholder: ai.live ? 'Ask anything…' : 'Ask, or pick a question below…', 'aria-label': 'Your question', maxlength: 200 });
  const send = h('button', { class: 'btn', type: 'submit' }, 'Ask');
  const form = h('form', { class: 'ask' }, input, send);
  const tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Witnesses' });
  const who = h('div', { class: 'who' });
  const panel = h('div', { class: 'chat-panel', role: 'tabpanel', id: 'witness-panel' });
  const moods = new Map<string, string>();
  const transcripts = new Map<string, HTMLElement[]>();
  // ---------- read aloud: one control under the transcript, so nothing is added to the announced chat log ----------
  const spoken = new Map<string, { label: string; ref: SpeechRef }[]>();
  const picker = h('select', { class: 'reply-pick', 'aria-label': 'Reply to read aloud', onchange: () => speaker?.stop() });
  const replyKey = `reply-${c.id}`;
  const speechFor = (i: number) => {
    const list = spoken.get(current.id)!;
    return { ref: list[i].ref, opts: { interview: ai.kind() } };
  };
  const listenBar = canListen() ? h('div', { class: 'listen-bar' }, picker, listenControl(replyKey, 'the chosen reply', () => speechFor(Number(picker.value)))) : null;
  const repliesOf = (w: Witness) => {
    if (!spoken.has(w.id)) spoken.set(w.id, [{ label: 'Opening line', ref: { kind: 'witness', caseId: c.id, witnessId: w.id, line: 'opener' } }]);
    return spoken.get(w.id)!;
  };
  const drawPicker = () => {
    const list = repliesOf(current);
    picker.replaceChildren(...list.map((x, i) => h('option', { value: String(i) }, x.label)));
    picker.value = String(list.length - 1);
  };

  const bubble = (cls: string, text: string, meta?: string) => h('div', { class: `msg ${cls}` }, h('p', {}, text), meta ? h('span', { class: 'meta' }, meta) : null);
  const drawWitness = () => {
    tabs.replaceChildren(...c.witnesses.map((w, i) => h('button', { role: 'tab', type: 'button', id: `tab-${w.id}`, 'aria-controls': 'witness-panel', 'aria-selected': w.id === current.id ? 'true' : 'false', tabindex: w.id === current.id ? 0 : -1,
      onclick: () => selectWitness(i),
      onkeydown: ((e: KeyboardEvent) => { const to = tabIndexForKey(e.key, i, c.witnesses.length); if (to !== null) { e.preventDefault(); selectWitness(to); } }) as EventListener }, portrait(w.id, moods.get(w.id), 22), w.name.split(' ')[0])));
    panel.setAttribute('aria-labelledby', `tab-${current.id}`);
    who.replaceChildren(portrait(current.id, moods.get(current.id) ?? 'calm', 64), h('div', {}, h('strong', {}, current.name), h('span', { class: 'muted small' }, current.role)));
    if (!transcripts.has(current.id)) transcripts.set(current.id, [bubble('them', current.opener)]);
    log.replaceChildren(...transcripts.get(current.id)!);
    drawPicker();
    chips.replaceChildren(...current.script.map((line) => h('button', { class: 'chip', type: 'button', onclick: () => ask(line.q, line) }, line.q)));
    log.scrollTop = log.scrollHeight;
    if (ai.live) { const v = voices.get(current.id) ?? new WitnessVoice(c, current); voices.set(current.id, v); v.warm(); }
  };

  const selectWitness = (i: number) => {
    speaker?.stop();
    current = c.witnesses[i];
    drawWitness();
    (tabs.children[i] as HTMLElement).focus();
  };

  let busy = false;
  const ask = async (q: string, chip?: { a: string; reveals: string[] }) => {
    if (busy || !q.trim()) return;
    busy = true; send.disabled = true;
    speaker?.stop();
    const t = transcripts.get(current.id)!;
    const mine = bubble('me', q);
    const wait = bubble('them thinking', '…');
    t.push(mine, wait); log.append(mine, wait); log.scrollTop = log.scrollHeight;
    const w = current;
    const v = voices.get(w.id) ?? new WitnessVoice(c, w);
    voices.set(w.id, v);
    const r = await v.ask(q, chip, ai.beforeQuestion());
    state.asked += 1;
    guide?.done('start'); // they know how to begin
    const fresh = discover(state, r.reveals);
    const meta = r.source === 'nano' ? `Gemini Nano · ${(r.ms / 1000).toFixed(1)} s` : r.fellBack ? `Written answer (Nano reply rejected: ${r.fellBack})` : 'Written answer';
    const reply = bubble('them', r.line, meta);
    wait.replaceWith(reply); t[t.indexOf(wait)] = reply;
    const said = repliesOf(w);
    said.push({ label: `Reply ${said.length}`, ref: replyRef(c.id, w, r) });
    if (w.id === current.id) {
      drawPicker();
      // Only after the player has acted (asked), and only if they chose it.
      if (listenBar && loadPrefs().autoRead) { const s = speechFor(said.length - 1); listen(replyKey, s.ref, s.opts); }
    }
    // Mood: Nano reports its own; written answers turn guarded when they give something away.
    const mood = r.mood ?? (fresh.length ? 'defensive' : 'calm');
    moods.set(w.id, mood);
    if (w.id === current.id) setMood(who.querySelector('.portrait'), mood);
    if (fresh.length) {
      const note = bubble('found', `New evidence: ${fresh.map((id) => factById(c, id)!.title).join(', ')}`);
      t.push(note); if (w.id === current.id) log.append(note);
      drawCards(fresh); announce(`New evidence found: ${fresh.length}`);
      if (pane !== 'board') { unseen += fresh.length; drawPanes(); }
    }
    log.scrollTop = log.scrollHeight;
    busy = false; send.disabled = false; input.value = ''; input.focus();
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });

  panel.append(who, log, h('div', { class: 'chat-foot' }, listenBar, chips), form);
  const chat = h('section', { class: 'chat', 'aria-label': 'Interrogation' }, tabs, panel);

  // ---------- accusation ----------
  const culprit = h('select', { 'aria-label': 'Who is accountable' }, h('option', { value: '' }, 'Choose a name…'), ...c.suspects.map((s) => h('option', { value: s.id }, s.name)));
  const rule = h('select', { 'aria-label': 'Which rule was broken' }, h('option', { value: '' }, 'Choose a rule…'), ...c.rules.map((id) => h('option', { value: id }, ruleById(id)!.short)));
  const proofCount = h('span', { class: 'accuse-status small', id: 'accuse-status' });
  const accuseBtn = h('button', { class: 'btn accuse', type: 'button', 'aria-describedby': 'accuse-status' }, 'Accuse');
  const feedback = h('p', { class: 'feedback', role: 'status' });
  const drawAccuse = () => {
    proofCount.textContent = accuseStatusText(culprit.value, rule.value, pinned.size);
    accuseBtn.disabled = !culprit.value || !rule.value || pinned.size < 1 || state.finished;
    drawMeter();
  };
  culprit.addEventListener('change', drawAccuse);
  rule.addEventListener('change', drawAccuse);
  let firstPlay = false; // true only if this play set the learning record
  accuseBtn.addEventListener('click', () => {
    const v = accuse(c, state, culprit.value, rule.value, [...pinned]);
    if (v.kind === 'wrong') guide?.moment('wrong');
    if (state.attempts.length === 1) firstPlay = recordFirstTry(c.id, { ...state.attempts[0], hints: state.hints });
    drawStrikes(); drawMeter();
    if (v.kind === 'wrong') {
      const why = wrongWhy(c, v.reason, culprit.value, rule.value);
      const text = why ? `${v.reason === 'rule' ? 'Right party; wrong rule. ' : ''}${why}` : WRONG[v.reason];
      feedback.textContent = `${text} ${v.strikesLeft} accusation${v.strikesLeft === 1 ? '' : 's'} left.`;
      feedback.className = 'feedback bad';
      announce(feedback.textContent);
      return;
    }
    const solved = v.kind === 'solved';
    speaker?.stop();
    const { best } = saveResult(c.id, { solved, score: solved ? v.score : 0, strikes: state.strikes, hints: state.hints, mainRule: solved && rule.value === c.solution.rule, found: [...state.found], attempts: state.attempts });
    voices.forEach((x) => x.destroy());
    guide?.destroy();
    renderDebrief(root, c, state, solved, solved ? v.note : undefined, onExit, onNext, best, onBoard, rule.value === c.solution.rule, firstPlay);
  });
  // ---------- guide ----------
  const progress = () => ({ asked: state.asked, pinned: pinned.size, culprit: Boolean(culprit.value), rule: Boolean(rule.value) });
  const guide = mountGuide('case', () => [
    { label: MENU_LINES.next, run: () => guide?.say(NEXT_LINES[whatNow(progress())]) },
    // The same hint, at the same price, as the button in the case file.
    ...(hintBtn.disabled ? [] : [{ label: `${MENU_LINES.hint} (−${SCORE.hint})`, run: () => { hintBtn.click(); guide?.say(`${MENU_LINES.hintFrom} ${hintBox.lastElementChild?.textContent ?? ''}`); } }]),
  ], progress);

  // ---------- phone layout: one pane at a time, switched from a bottom tab bar ----------
  const paneTabs = h('nav', { class: 'pane-tabs', 'aria-label': 'Case sections' });
  let pane: 'rail' | 'board' | 'chat' = 'chat';
  let unseen = 0;
  const drawPanes = () => {
    screen.dataset.pane = pane;
    paneTabs.replaceChildren(...([['rail', 'Case file'], ['board', 'Evidence'], ['chat', 'Witnesses']] as const).map(([id, label]) =>
      h('button', { type: 'button', 'aria-pressed': pane === id ? 'true' : 'false', onclick: () => { pane = id; if (id === 'board') unseen = 0; drawPanes(); (paneTabs.querySelector('[aria-pressed="true"]') as HTMLElement).focus({ preventScroll: true }); window.scrollTo(0, 0); } },
        label, id === 'board' && unseen ? h('span', { class: 'dot', 'aria-label': `${unseen} new` }, String(unseen)) : null)));
  };
  const accuseBar = h('section', { class: 'accuse-bar', 'aria-label': 'Accusation' },
    h('span', { class: 'label' }, 'Your accusation'),
    h('label', { class: 'charge' }, h('span', { 'aria-hidden': 'true' }, '1. Who is accountable'), culprit),
    h('label', { class: 'charge' }, h('span', { 'aria-hidden': 'true' }, '2. Which rule was broken'), rule),
    h('div', { class: 'charge-go' }, proofCount, accuseBtn), feedback);

  // Skip links are buttons: a real #anchor would be read by the hash router.
  const skipTo = (label: string, show: 'board' | 'chat' | null, target: () => HTMLElement | null) =>
    h('button', { class: 'skip', type: 'button', onclick: () => { if (show) { pane = show; drawPanes(); } target()?.focus(); } }, label);
  const skips = h('div', { class: 'skips' },
    skipTo('Skip to evidence', 'board', () => { board.tabIndex = -1; return board; }),
    skipTo('Skip to witnesses', 'chat', () => tabs.querySelector<HTMLElement>('[aria-selected="true"]')),
    skipTo('Skip to accusation', null, () => culprit));

  const screen = h('div', { class: 'case-screen' },
      skips,
      h('div', { class: 'case-top' },
      h('header', { class: 'case-head' },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => { speaker?.stop(); voices.forEach((x) => x.destroy()); guide?.destroy(); onExit(); } }, h('span', { 'aria-hidden': 'true' }, '← '), h('span', { class: 'back-label' }, 'Case files')),
        guide?.opener() ?? null,
        h('div', { class: 'case-heading' }, h('span', { class: 'case-no' }, `Case ${String(c.number).padStart(2, '0')}`), h('h1', {}, c.title), h('span', { class: 'muted small' }, `${c.firm} · ${c.date}`)),
        meter, mode,
        h('div', { class: 'strikes-box' }, h('span', { class: 'strikes-label', 'aria-hidden': 'true' }, 'Accusations left'), strikes),
      ),
        guide?.panel ?? null),
      h('div', { class: 'case-grid' }, rail, board, chat),
      accuseBar,
      paneTabs,
  );
  root.replaceChildren(screen);
  drawPanes();
  drawCards(); drawWitness(); drawAccuse();
  void nanoAvailability(true).then((a) => {
    const was = ai.live;
    ai.settle(a);
    if (!screen.isConnected) return;
    drawMode();
    input.placeholder = ai.live ? 'Ask anything…' : 'Ask, or pick a question below…';
    if (ai.live && !was) { const v = voices.get(current.id) ?? new WitnessVoice(c, current); voices.set(current.id, v); v.warm(); }
  });
  // First case: the guide's welcome takes the place of the old five-step tour, which it can still run.
  const welcomed = () => { savePrefs({ tutorialDone: true }); guide?.close(); };
  // On any other case not yet finished, the guide says how to begin until the player has asked something.
  if (guide?.moment('welcome', welcomeActions(() => { welcomed(); startTutorial(root); }, welcomed), { focus: true })) guide.done('start');
  else if (!loadProgress()[c.id]) guide?.moment('start', [], { keep: true });
}
