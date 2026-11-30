// The guide's words and its decisions. Pure: no DOM, no storage, no model.
// Lines say what to do, never which person, rule or card.
import type { Case, Rule } from '../engine/types';

export type Moment = 'welcome' | 'start' | 'wrong' | 'linking' | 'fixes' | 'review';
export type GuideScreen = 'case' | 'results' | 'review' | 'home';
export interface CaseSnapshot { asked: number; pinned: number; culprit: boolean; rule: boolean }

/** The only place the guide's name is written. */
export const GUIDE_NAME = 'Rimjha';

export const MOMENT_LINES: Record<Moment, string> = {
  welcome: `I’m ${GUIDE_NAME}. I can show you around the desk, or you can explore and tap me when you want help.`,
  start: 'New case. Question a witness first: pick a question or type your own.',
  wrong: 'Not that one yet. Read the note by your accusation, then check the rule book against your pinned cards.',
  linking: 'Take one card at a time. Pick the part of the rule it shows, or say that it shows none of them.',
  fixes: 'Look for changes that deal with the cause. A change can sound careful and still leave the cause in place.',
  review: 'A short question on a case you finished. Answering after a gap helps you check what stayed with you.',
};

export const SCREEN_LINES: Record<GuideScreen, string> = {
  case: 'The case file and rule book, the evidence board and the witnesses are your desk. Your accusation goes at the bottom.',
  results: 'This is what the file says about the case. Nothing here changes your score.',
  review: 'One question at a time, with the reason and the source after you answer.',
  home: 'Pick a case folder to investigate. A review card appears when one is due.',
};

export const NEXT_LINES = {
  ask: 'Start by questioning a witness. Pick a question or type your own.',
  pin: 'Pin the cards that show what went wrong. You can ask more questions at any time.',
  name: 'When your proof is ready, choose who is accountable.',
  rule: 'Now choose the rule that was broken. Open the rule book to compare.',
  accuse: 'You have what an accusation needs. Check your pins, then press Accuse.',
};

/** Menu wording. The hint label also carries its price. */
export const MENU_LINES = {
  prompt: 'What would help?', next: 'What do I do now?', screen: 'What is this screen?', hint: 'Take a hint', hintFrom: 'The case file says:',
};

export function whatNow(s: CaseSnapshot): keyof typeof NEXT_LINES {
  if (!s.asked) return 'ask';
  if (!s.pinned) return 'pin';
  if (!s.culprit) return 'name';
  if (!s.rule) return 'rule';
  return 'accuse';
}

export function shouldSpeak(m: Moment, prefs: { guide: boolean; guideSeen: string[]; tutorialDone: boolean }, shownThisVisit: ReadonlySet<Moment>): boolean {
  if (!prefs.guide || shownThisVisit.has(m) || prefs.guideSeen.includes(m)) return false;
  return !(m === 'welcome' && prefs.tutorialDone); // players who had the old tour are not welcomed again
}

const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const says = (line: string, phrase: string) => new RegExp(`(^|[^a-z0-9])${escape(phrase)}($|[^a-z0-9])`, 'i').test(line);
const LEGAL: [string, RegExp][] = [
  ['regulator name', /\b(sebi|rbi|cert-?in|dpdp|meity|irdai)\b/i],
  ['legal reference', /\b(section|regulation|para|paragraph|circular|directions?)\b/i],
  ['legal reference', /\b(the|an) Act\b/],
];

/** Why a guide line is not safe to show: it names an answer, states law or a number, or runs long. */
export function lineProblems(line: string, cases: Case[], rules: Rule[]): string[] {
  const problems: string[] = [];
  const names = cases.flatMap((c) => [...c.suspects.map((x) => x.name), ...c.witnesses.map((w) => w.name), ...c.facts.map((f) => f.title)]);
  for (const name of [...names, ...rules.flatMap((r) => [r.short, r.id])]) if (says(line, name)) problems.push(`names “${name}”`);
  for (const [what, re] of LEGAL) if (re.test(line)) problems.push(what);
  if ((line.match(/\d+/g) ?? []).some((n) => n !== '10')) problems.push('a number other than the hint cost');
  if ((line.match(/[.!?](\s|$)/g) ?? []).length > 2) problems.push('more than two sentences');
  return problems;
}

export function welcomeActions(show: () => void, explore: () => void): { label: string; run: () => void; primary?: boolean }[] {
  return [{ label: 'Show me around', run: show, primary: true }, { label: 'I\'ll explore', run: explore }];
}
