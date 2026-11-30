/// <reference types="vite/client" />
import { beforeEach, describe, expect, it } from 'vitest';
import privacy from '../public/privacy.html?raw';
import readme from '../README.md?raw';
import rules from '../CLAUDE.md?raw';
import { GOOGLE_NOTICE } from '../src/audio/notice';

const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { loadPrefs, savePrefs, voiceRate } = await import('../src/store');
beforeEach(() => mem.clear());

describe('voice settings', () => {
  it('are all off, at normal speed, by default', () => {
    expect(loadPrefs()).toMatchObject({ readAloud: false, googleVoices: false, autoRead: false, rate: 1 });
  });
  it('stay off when older saved settings have no voice fields', () => {
    mem.set('cd-prefs-v1', JSON.stringify({ motion: false }));
    expect(loadPrefs()).toMatchObject({ readAloud: false, googleVoices: false });
  });
  it('let Google read the guide only after consent was given under the notice that names it', () => {
    mem.set('cd-prefs-v1', JSON.stringify({ googleVoices: true }));
    expect(loadPrefs()).toMatchObject({ googleVoices: true, googleGuide: false });
    mem.set('cd-prefs-v1', JSON.stringify({ googleVoices: true, googleGuide: 'yes' }));
    expect(loadPrefs().googleGuide).toBe(false);
    savePrefs({ googleGuide: true });
    expect(loadPrefs().googleGuide).toBe(true);
  });
  it('only treat a real true as consent and only accept the offered rates', () => {
    mem.set('cd-prefs-v1', JSON.stringify({ googleVoices: 'yes', readAloud: 1, autoRead: 'true', rate: 9 }));
    expect(loadPrefs()).toMatchObject({ readAloud: false, googleVoices: false, autoRead: false });
    expect(voiceRate()).toBe(1);
    savePrefs({ rate: 0.75 });
    expect(voiceRate()).toBe(0.75);
  });
  it('start on the automatic voice and ignore a saved choice that is not text', () => {
    expect(loadPrefs().voiceName).toBe('');
    mem.set('cd-prefs-v1', JSON.stringify({ voiceName: 42 }));
    expect(loadPrefs().voiceName).toBe('');
    savePrefs({ voiceName: 'Samantha' });
    expect(loadPrefs().voiceName).toBe('Samantha');
  });
});

describe('what the game says about Google voices', () => {
  const text = `${GOOGLE_NOTICE.what} ${GOOGLE_NOTICE.limits} ${GOOGLE_NOTICE.purpose}`;
  it('says what goes to Google, that cookies may be logged, and that sent text cannot be recalled', () => {
    for (const part of [/Google's servers/, /IP address/, /cookies/, /never sends what you type or any AI-generated text/, /does not delete anything already sent/]) expect(text).toMatch(part);
  });
  it('names the guide’s lines among the text that can go to Google, in the notice and on the privacy page', () => {
    expect(text).toMatch(/guide’s welcome and screen help/);
    expect(privacy).toMatch(/guide’s welcome and screen help/);
  });
  it('does not claim the voices are free, private or anonymous, or that nothing is stored', () => {
    expect(text).not.toMatch(/\bfree\b|\bprivate\b|anonymous|nothing is stored|no cookies|processor/i);
  });
  it('keeps the typed-questions promise on the privacy page', () => {
    expect(privacy).toContain('<td>Questions you type to witnesses or the guide</td><td>Your device only (on-device AI)</td><td>To voice the witnesses and answer questions about how to play. Never sent to a server, and not saved.</td>');
  });
  it('states the Google exception on the privacy page, in the README and in the project rule', () => {
    for (const doc of [privacy, readme, rules]) expect(doc).toMatch(/Google (online )?voices/);
    expect(privacy).not.toContain('no selling or sharing of data');
    expect(rules).toMatch(/4\. \*\*Nothing leaves the device during play.*Google/);
  });
});
