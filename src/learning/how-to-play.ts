// What the optional AI help knows, and the written lines shown in its place. No imports, so the review script can
// read it and it stays out of the first download.
export const HOW_TO_PLAY = {
  ask: 'Question witnesses by picking a question or typing your own. Some hold things back until you ask directly.',
  pin: 'New evidence lands on the board. Pin only the cards that show what went wrong, because tight proof earns a bonus.',
  accuse: 'To accuse, choose who is accountable, choose a rule and pin a card. Accusations are limited, and each wrong one lowers your score.',
  hint: 'A hint costs 10 points. The button for it is in the case file.',
  results: 'After a case, the results screen explains what happened. A review card on the home page appears when a review is due.',
  only: 'I can only help with how to play. Try “What do I do now?”.',
} as const;

export const AI_NOTE = 'AI answer, on this device. It can be wrong.';
