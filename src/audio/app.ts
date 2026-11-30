// The one speaker the interface uses, wired to the player's settings. Null where the browser has no speech engine.
import { loadPrefs, voiceRate } from '../store';
import { Speaker, bindStops, browserPort } from './speech';

const port = typeof window === 'undefined' ? null : browserPort(window);
export const speaker = port ? new Speaker(port, {
  userAgent: navigator.userAgent,
  uaPlatform: (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform,
  maxTouchPoints: navigator.maxTouchPoints,
  enabled: () => loadPrefs().readAloud,
  google: () => loadPrefs().googleVoices,
  googleGuide: () => loadPrefs().googleGuide,
  rate: voiceRate,
  voiceChoice: () => loadPrefs().voiceName,
}) : null;
if (speaker) bindStops(speaker);
