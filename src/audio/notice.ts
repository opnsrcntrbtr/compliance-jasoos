// The wording shown before Google voices can be switched on. Claims only what the research report supports.
export const GOOGLE_NOTICE = {
  title: 'Use Google online voices? (optional)',
  purpose: "Purpose: to read the game's written text aloud in a Google voice.",
  what: "If you turn this on, Chrome sends the game's written text that is being read (witness lines, case files, rules, debriefs and the guide’s welcome and screen help), with language and voice settings, to Google's servers to create the audio. Google also receives network details such as your IP address and browser information, and handles them under its Google Privacy Policy, which says server logs may include cookies.",
  limits: 'The game never sends what you type or any AI-generated text to these voices, and you can turn them off at any time in Settings (this does not delete anything already sent).',
  policyUrl: 'https://policies.google.com/privacy',
} as const;
