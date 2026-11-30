/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { statSync } from 'node:fs';
import css from '../src/styles.css?raw';
import shell from '../index.html?raw';

// Fonts are the largest part of the first download. Inter and the mono carry weights 400 to 900 (mono to 800) only.
// Source Serif is shipped as received: its font file reserves the name “Source”, so we do not make our own version.
describe('fonts stay small', () => {
  it.each([['inter', 40_000], ['jetbrains-mono', 33_000]])('%s is under %i bytes', (name, limit) => {
    expect(statSync(`public/fonts/${name}.woff2`).size).toBeLessThan(limit);
  });
  it('asks for no weight below 400, which the trimmed files no longer hold', () => {
    expect(css).not.toMatch(/font-weight:\s*[123]00/);
    expect(css).not.toMatch(/font:\s*(italic\s+)?[123]00\b/);
  });
  it('preloads the heading and body fonts, so text does not move when they arrive, and nothing else', () => {
    expect([...shell.matchAll(/rel="preload" href="([^"]+)"/g)].map((m) => m[1])).toEqual(['fonts/source-serif-4.woff2', 'fonts/inter.woff2']);
  });
});
