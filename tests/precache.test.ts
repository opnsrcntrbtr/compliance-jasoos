/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { withPrecache } from '../scripts/vite-precache';
import sw from '../public/sw.js?raw';

describe('offline cache list', () => {
  it('puts the built files into the worker, so screens loaded on demand still open offline', () => {
    const out = withPrecache(sw, ['assets/main-a.js', 'assets/case-b.js', 'assets/main-c.css']);
    expect(out).toContain(`const ASSETS = ["assets/case-b.js","assets/main-a.js","assets/main-c.css"];`);
  });
  it('names the cache after the file list, so a release never mixes old and new files', () => {
    const a = withPrecache(sw, ['assets/main-a.js']), b = withPrecache(sw, ['assets/main-b.js']);
    const name = (s: string) => s.match(/const CACHE = '([^']+)'/)![1];
    expect(name(a)).not.toBe(name(b));
    expect(name(a)).toMatch(/^cd-v\d+\.\d+\.\d+-/);
  });
  it('fails loudly if the worker no longer has the places to fill', () => {
    expect(() => withPrecache('const X = 1;', [])).toThrow(/sw\.js/);
  });
});
