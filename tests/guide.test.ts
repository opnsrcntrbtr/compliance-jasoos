import { describe, expect, it } from 'vitest';
import { CASES, RULES } from '../src/content';
import { GUIDE_NAME, MENU_LINES, MOMENT_LINES, NEXT_LINES, SCREEN_LINES, lineProblems, shouldSpeak, welcomeActions, whatNow, type CaseSnapshot } from '../src/learning/guide';

const s = (o: Partial<CaseSnapshot> = {}): CaseSnapshot => ({ asked: 0, pinned: 0, culprit: false, rule: false, ...o });

describe('what the player can do next', () => {
  it('walks through the case in order', () => {
    expect(whatNow(s())).toBe('ask');
    expect(whatNow(s({ asked: 1 }))).toBe('pin');
    expect(whatNow(s({ asked: 1, pinned: 1 }))).toBe('name');
    expect(whatNow(s({ asked: 1, pinned: 1, culprit: true }))).toBe('rule');
    expect(whatNow(s({ asked: 1, pinned: 1, culprit: true, rule: true }))).toBe('accuse');
  });
});

describe('when the guide speaks on its own', () => {
  const p = { guide: true, guideSeen: [] as string[], tutorialDone: false };
  it('speaks at a moment once', () => {
    expect(shouldSpeak('welcome', p, new Set())).toBe(true);
    expect(shouldSpeak('wrong', { ...p, guideSeen: ['wrong'] }, new Set())).toBe(false);
  });
  it('does not welcome players who already had the tour', () => {
    expect(shouldSpeak('welcome', { ...p, tutorialDone: true }, new Set())).toBe(false);
    expect(shouldSpeak('wrong', { ...p, tutorialDone: true }, new Set())).toBe(true);
  });
  it('tells even players who had the tour how to start a case, until they have been told', () => {
    expect(shouldSpeak('start', { ...p, tutorialDone: true }, new Set())).toBe(true);
    expect(shouldSpeak('start', { ...p, guideSeen: ['start'] }, new Set())).toBe(false);
    expect(shouldSpeak('start', { ...p, guide: false }, new Set())).toBe(false);
  });
  it('stays quiet when muted', () => {
    expect(shouldSpeak('wrong', { ...p, guide: false }, new Set())).toBe(false);
  });
  it('does not repeat within a visit when storage is blocked', () => {
    expect(shouldSpeak('wrong', p, new Set(['wrong']))).toBe(false);
  });
});

describe('guide lines never give the answer away', () => {
  const all = [...Object.values(MENU_LINES), ...Object.values(MOMENT_LINES), ...Object.values(SCREEN_LINES), ...Object.values(NEXT_LINES)];
  it.each(all)('is safe: %s', (line) => {
    expect(lineProblems(line, CASES, RULES)).toEqual([]);
  });
  it.each([
    `Ask about ${CASES[0].suspects[0].name}.`,
    `Look for the ${CASES[0].facts[0].title}.`,
    `Pick ${RULES[0].short}.`,
    'The SEBI one fits.',
    'Read section four.',
    'That breaks the Act.',
    'You have 3 tries.',
    'One. Two. Three.',
  ])('flags: %s', (line) => {
    expect(lineProblems(line, CASES, RULES)).not.toEqual([]);
  });
  it('allows the hint cost', () => {
    expect(lineProblems('A hint costs 10 points.', CASES, RULES)).toEqual([]);
  });
  it('has a name', () => {
    expect(GUIDE_NAME.length).toBeGreaterThan(2);
  });
});

describe('welcome', () => {
  it('offers a walk-round or to explore, and runs the one chosen', () => {
    const ran: string[] = [];
    const actions = welcomeActions(() => ran.push('show'), () => ran.push('explore'));
    expect(actions.map((a) => a.label)).toEqual(['Show me around', 'I\'ll explore']);
    actions[1].run();
    expect(ran).toEqual(['explore']);
  });
});
