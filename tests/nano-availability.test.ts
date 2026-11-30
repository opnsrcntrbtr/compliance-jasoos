import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A browser's availability() can stay pending for a long time. Screens await it, so it must not block them.
const load = async () => (await import('../src/ai/nano'));
const stub = (availability: () => Promise<string>) => vi.stubGlobal('LanguageModel', { availability });

beforeEach(() => { vi.resetModules(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('nanoAvailability with a slow or silent browser', () => {
  it('answers "checking" when availability() never resolves', async () => {
    stub(() => new Promise(() => {}));
    const { nanoAvailability, AVAILABILITY_WAIT_MS } = await load();
    const got = nanoAvailability(true);
    await vi.advanceTimersByTimeAsync(AVAILABILITY_WAIT_MS);
    await expect(got).resolves.toBe('checking');
  });

  it('uses a late "available" on the next call, even if the browser is slow every time', async () => {
    stub(() => new Promise((r) => setTimeout(() => r('available'), 5000)));
    const { nanoAvailability, AVAILABILITY_WAIT_MS } = await load();
    const first = nanoAvailability(true);
    await vi.advanceTimersByTimeAsync(AVAILABILITY_WAIT_MS);
    await expect(first).resolves.toBe('checking');
    await vi.advanceTimersByTimeAsync(5000);
    const second = nanoAvailability(true);
    await vi.advanceTimersByTimeAsync(AVAILABILITY_WAIT_MS);
    await expect(second).resolves.toBe('available');
  });

  it('does not start a second check while one is still pending', async () => {
    const spy = vi.fn(() => new Promise<string>(() => {}));
    stub(spy);
    const { nanoAvailability, AVAILABILITY_WAIT_MS } = await load();
    void nanoAvailability(true);
    void nanoAvailability(true);
    await vi.advanceTimersByTimeAsync(AVAILABILITY_WAIT_MS);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('still returns a quick answer unchanged', async () => {
    stub(async () => 'downloadable');
    const { nanoAvailability } = await load();
    await expect(nanoAvailability(true)).resolves.toBe('downloadable');
  });
});

describe('knownAvailability: what can be drawn without waiting', () => {
  it('knows at once that there is no built-in AI', async () => {
    vi.stubGlobal('LanguageModel', undefined);
    const { knownAvailability } = await load();
    expect(knownAvailability()).toBe('unsupported');
  });
  it('is null until the browser answers, then returns the last answer however old', async () => {
    stub(() => new Promise((r) => setTimeout(() => r('available'), 5000)));
    const { knownAvailability, nanoAvailability, AVAILABILITY_WAIT_MS } = await load();
    expect(knownAvailability()).toBeNull();
    const first = nanoAvailability(true);
    await vi.advanceTimersByTimeAsync(AVAILABILITY_WAIT_MS);
    await first;
    expect(knownAvailability()).toBeNull(); // giving up is not an answer
    await vi.advanceTimersByTimeAsync(60_000);
    expect(knownAvailability()).toBe('available');
  });
});
