// Practice material. Kept apart from the case files and engine types, which are copied into the leaderboard server.
import type { Rule } from '../engine/types';

/** A rule as the game shows it: `inShort` is written into rules.json only by the owner's approve command. */
export type PlainRule = Rule & { inShort?: string };
/** A short label for one part of a rule, and the exact words of the rule summary it stands for. */
export interface RulePart { id: string; label: string; span: string }
export interface LinkCard { factId: string; /** a part id, or 'none' */ answer: string; why: string }
export interface FixOption { id: string; text: string; fixes: boolean; why: string }
export interface Option { text: string; right: boolean; why: string }
export interface Question { id: string; q: string; options: Option[] }
/** New facts for the same rule, shown beside the case the player finished. */
export interface Scenario extends Question { story: string; same: string }
export interface CasePack {
  caseId: string;
  /** null when the case cannot give a fair linking step. */
  link: { parts: RulePart[]; cards: LinkCard[] } | null;
  fixes: FixOption[];
  recall: [Question, Question];
  scenario: Scenario;
}
/** What the game is built with: approved packs only, unless it is a local drafts build. */
export interface LearningBundle { packs: Record<string, CasePack & { draft: boolean }>; draftLines: Record<string, string> }
