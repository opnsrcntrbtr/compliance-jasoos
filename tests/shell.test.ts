// index.html carries a static copy of the home header so the first large text paints before the script runs.
/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import shell from '../index.html?raw';
import home from '../src/ui/home.ts?raw';

describe('static home shell', () => {
  it.each(['A game for aspiring AI product managers', 'AI features at Indian financial firms are breaking real rules. Question the witnesses, link the evidence, and name who is accountable, which rule they broke, and the proof.'])('matches the rendered header: %s', (text) => {
    expect(home).toContain(text);
    expect(shell).toContain(text);
  });
  it('keeps the recovery link', () => {
    expect(shell).toContain('href="./?fresh=1"');
  });
});
