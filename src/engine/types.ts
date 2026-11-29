// Case and rule data model. Cases are content; the engine never asks the model who is guilty.

export interface Rule {
  id: string;
  short: string; // one line shown in the accusation picker
  title: string; // instrument name
  summary: string; // plain-English paraphrase of the operative requirement
  inForce: string; // e.g. "In force since 10 Feb 2025" or "Applies from 13 May 2027"
  url: string; // official source where one was verified
  secondary?: { label: string; url: string };
  checkedOn: string; // ISO date the summary was checked against the source
  notice?: string; // shown to players while a citation is being re-checked
}

export interface Fact {
  id: string;
  title: string;
  text: string;
  /** Words in a free-typed question that make this fact relevant (lower case). */
  triggers: string[];
}

export interface ScriptLine {
  q: string; // question chip text
  a: string; // scripted answer, used when Nano is off and as the fallback
  reveals: string[]; // fact ids unlocked by asking this
}

export interface Witness {
  id: string;
  name: string;
  role: string;
  persona: string; // how they talk
  knows: string; // what they know, written for the model's system prompt
  hides: string; // what they are reluctant to say until pressed
  facts: string[]; // fact ids this witness can reveal
  opener: string;
  deflect: string; // reply to off-topic questions
  script: ScriptLine[];
}

export interface Suspect { id: string; name: string; note: string; why?: string /* wrong options only: shown after choosing them */ }

export interface Case {
  id: string;
  number: number;
  title: string;
  tagline: string;
  firm: string;
  date: string; // in-game date
  brief: string[];
  exhibits: string[]; // fact ids visible from the start
  facts: Fact[];
  witnesses: Witness[];
  suspects: Suspect[];
  rules: string[]; // rule ids offered in the accusation (includes distractors)
  ruleWhy?: Record<string, string>; // for each wrong rule: why it does not fit, without naming the answer
  solution: { culprit: string; rule: string; altRules?: string[]; proof: string[]; minProof: number };
  /** `reflect`: authored changes the player picks from before reading the answer. Ungraded and never scored. */
  debrief: { summary: string; wrong: string; fixes: string[]; reflect: { text: string; fits: boolean; note: string }[]; lesson: string };
}
