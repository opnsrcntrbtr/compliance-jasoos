import type { Case, Rule } from './engine/types';
import rulesJson from '../rules/rules.json';
import c1 from '../cases/01-guaranteed-return-bot.json';
import c2 from '../cases/02-avatar-guru.json';
import c3 from '../cases/03-consent-shortcut.json';
import c4 from '../cases/04-silent-leak.json';
import c5 from '../cases/05-readiness-review.json';
import c6 from '../cases/06-borrowed-face.json';
import c7 from '../cases/07-autopilot-strategy.json';

export const RULES: Rule[] = rulesJson as Rule[];
export const CASES: Case[] = ([c1, c2, c3, c4, c5, c6, c7] as Case[]).sort((a, b) => a.number - b.number);
export const ruleById = (id: string) => RULES.find((r) => r.id === id);

import { caseOfWeekIndex, isoWeekIST } from './engine/week';
/** This week's featured case (rotates every Monday, India time). */
export const caseOfWeek = (now: Date = new Date()): Case => CASES[caseOfWeekIndex(isoWeekIST(now), CASES.length)];
