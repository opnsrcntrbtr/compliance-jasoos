import { describe, expect, it } from 'vitest';
import { interviewState } from '../src/audio/witness';

// In an AI-voiced interview witnesses use on-device voices only. The case screen is drawn before Chrome says
// whether its AI is ready, so "written" must never be claimed while, or after, the model may have been used.
describe('whether an interview counts as AI-voiced', () => {
  it('counts as AI while Chrome has not answered', () => {
    expect(interviewState({ wanted: true, known: null }).kind()).toBe('ai');
  });
  it('is written at once when the player has AI off, or Chrome has already said no', () => {
    expect(interviewState({ wanted: false, known: null }).kind()).toBe('written');
    expect(interviewState({ wanted: true, known: 'unavailable' }).kind()).toBe('written');
  });
  it('becomes written when Chrome says no and the model was never tried', () => {
    const s = interviewState({ wanted: true, known: null });
    s.settle('unavailable');
    expect([s.kind(), s.live, s.unsure]).toEqual(['written', false, false]);
  });
  it('stays AI for good once a question may have used the model, even if the screen then gave up waiting', () => {
    const s = interviewState({ wanted: true, known: null });
    expect(s.beforeQuestion()).toBe(true); // the question may try the model
    s.settle('checking'); // the screen's own wait timed out
    expect(s.kind()).toBe('ai');
    s.settle('unavailable');
    expect(s.kind()).toBe('ai');
  });
  it('is live and AI when Chrome says the model is ready', () => {
    const s = interviewState({ wanted: true, known: null });
    s.settle('available');
    expect([s.kind(), s.live, s.beforeQuestion()]).toEqual(['ai', true, true]);
  });
  it('does not try the model after Chrome has said no', () => {
    const s = interviewState({ wanted: true, known: null });
    s.settle('unavailable');
    expect(s.beforeQuestion()).toBe(false);
    expect(s.kind()).toBe('written');
  });
});
