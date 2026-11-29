/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import auth from '../server/lib/auth.ts?raw';
import home from '../src/ui/home.ts?raw';
import share from '../src/ui/share.ts?raw';
import shell from '../index.html?raw';
import manifest from '../public/manifest.webmanifest?raw';

const files = import.meta.glob(['../src/**/*.{ts,css}', '../server/**/*.{ts,json}', '!../server/node_modules/**', '../public/**/*.{html,js,webmanifest,txt,svg}', '!../public/fonts/**',
  '../evals/**/*.{ts,html,md}', '../docs/**/*.md', '../reports/**/*.md', '../index.html', '../README.md', '../CLAUDE.md', '../package.json', '../server/README.md'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

// Part of the key that decrypts stored LinkedIn tokens: changing it would make them unreadable.
const KEPT = 'compliance-detective:token-key:';

describe('product name', () => {
  it('is Compliance Jasoos everywhere a person can see it', () => {
    const left = Object.entries(files).filter(([, text]) => /compliance[\s\-_]*(<em>\s*)?detective|Compliance ', h\('em', \{\}, 'Detective/i.test(text.split(KEPT).join(''))).map(([path]) => path);
    expect(left).toEqual([]);
    expect(Object.keys(files).filter((p) => /detective/i.test(p))).toEqual([]);
  });
  it('shows the new name in the page shell, home title, share cards and installed app', () => {
    expect(shell).toContain('<h1>Compliance <em>Jasoos</em></h1>');
    expect(home).toContain("h('h1', {}, 'Compliance ', h('em', {}, 'Jasoos'))");
    expect(share).toContain('COMPLIANCE JASOOS');
    expect(JSON.parse(manifest).name).toBe('Compliance Jasoos');
  });
  it('does not change the stored-token key', () => {
    expect(auth).toContain(KEPT);
  });
});
