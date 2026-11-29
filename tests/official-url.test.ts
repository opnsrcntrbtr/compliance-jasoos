import { describe, expect, it } from 'vitest';
import rules from '../rules/rules.json';
import { isOfficialUrl } from '../scripts/official-url';

describe('official rule sources (golden rule 2)', () => {
  it('accepts official hosts and their real subdomains', () => {
    expect(isOfficialUrl('https://www.sebi.gov.in/legal/x.html')).toBe(true);
    expect(isOfficialUrl('https://rbidocs.rbi.org.in/x.pdf')).toBe(true);
    expect(isOfficialUrl('https://meity.gov.in/x.pdf')).toBe(true);
  });

  it.each([
    'https://www.lkslaw.com/insights/articles/x',
    'https://www.azbpartners.com/bank/x',
    'https://sebi.gov.in.example.com/x',
    'https://notsebi.gov.in/x',
    'https://example.com/?u=https://sebi.gov.in',
    'https://sebi.gov.in@example.com/x',
    'http://www.sebi.gov.in/x',
    'not a url',
  ])('rejects %s', (url) => {
    expect(isOfficialUrl(url)).toBe(false);
  });

  it('every rule in the rule book has an official primary url', () => {
    expect(rules.filter((r) => !isOfficialUrl(r.url)).map((r) => r.id)).toEqual([]);
  });
});
