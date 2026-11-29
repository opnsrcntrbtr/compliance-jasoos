import { describe, expect, it } from 'vitest';
import { ruleById } from '../src/content';

describe('citation under re-check', () => {
  it('the video-KYC rule tells players its citation is unconfirmed and keeps its old check date', () => {
    const r = ruleById('rbi-vcip')!;
    expect(r.notice).toMatch(/unconfirmed/i);
    expect(r.checkedOn).toBe('2026-11-28');
  });
});
