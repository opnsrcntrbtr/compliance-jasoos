// Listen / Stop buttons. A button's name changes with its state, so it does not also use aria-pressed.
import { speaker } from '../audio/app';
import { loadPrefs } from '../store';
import type { SpeakOptions, SpeechRef, SpeechState, Unavailable } from '../audio/speech';
import { h } from './dom';

const WHY: Record<Unavailable | 'failed', string> = {
  off: 'Read aloud is off. Turn it on in Settings.',
  android: 'Read aloud is off on this device.',
  'no-local-voice': 'No voice on this device can read this. Some lines, including AI replies, are never sent to Google, so they need a voice on your device.',
  'no-text': 'There is nothing to read here.',
  failed: 'The voice stopped before finishing. Press Listen to try again.',
};

/** Whether Listen controls should appear at all. */
export const canListen = (): boolean => Boolean(speaker) && !speaker!.android && loadPrefs().readAloud;

interface Entry { button: HTMLButtonElement; status: HTMLElement; note: HTMLElement; label: string }
const entries = new Map<string, Entry>();
let subscribed = false;

function paint(e: Entry, on: boolean) {
  e.button.textContent = on ? '■ Stop' : '▶ Listen';
  e.button.setAttribute('aria-label', `${on ? 'Stop reading' : 'Listen to'} ${e.label}`);
  if (!on) e.note.textContent = '';
}
function onState(s: SpeechState) {
  for (const [key, e] of entries) {
    const mine = s.key === key;
    paint(e, mine && s.state === 'speaking');
    if (mine && s.state === 'speaking') e.note.textContent = s.online ? 'Google online voice' : 'Voice on this device';
    if (mine && s.state === 'failed') e.status.textContent = WHY.failed;
  }
}

/** Speak for a button: shows the reason in its status line if nothing can be read. */
export function listen(key: string, ref: SpeechRef, opts: SpeakOptions = {}): void {
  if (!speaker) return;
  const e = entries.get(key);
  if (e) e.status.textContent = '';
  const r = speaker.speak(ref, { ...opts, key });
  if (!r.ok && e) e.status.textContent = WHY[r.reason];
}

/** A Listen button for fixed game text, or nothing when read aloud is off. */
export const listenTo = (key: string, label: string, ref: SpeechRef): HTMLElement | null => (canListen() ? listenControl(key, label, () => ({ ref })) : null);

/** A Listen button with a quiet note of the voice in use and a status line for problems. */
export function listenControl(key: string, label: string, get: () => { ref: SpeechRef; opts?: SpeakOptions }): HTMLElement {
  if (!subscribed && speaker) { speaker.onState(onState); subscribed = true; }
  const button = h('button', { class: 'btn ghost small listen', type: 'button' });
  const note = h('span', { class: 'muted small listen-voice' });
  const status = h('span', { class: 'small listen-status', role: 'status' });
  const entry = { button, status, note, label };
  entries.set(key, entry);
  paint(entry, false);
  button.addEventListener('click', () => {
    if (speaker?.state.state === 'speaking' && speaker.state.key === key) { speaker.stop(); return; }
    const { ref, opts } = get();
    listen(key, ref, opts);
  });
  return h('span', { class: 'listen-control' }, button, note, status);
}
