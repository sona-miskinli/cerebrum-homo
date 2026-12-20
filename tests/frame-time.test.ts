import { Clock } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { limitFrameTime, MAX_FRAME_SECONDS } from '../src/scene/frameTime.ts';

describe('limitFrameTime', () => {
  afterEach(() => vi.restoreAllMocks());

  /** A clock whose time we set by hand, in milliseconds. */
  function clockAt(start: number) {
    let now = start;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const clock = new Clock();
    clock.getDelta(); // starts the clock
    return { clock, setNow: (ms: number) => (now = ms) };
  }

  it('reports the first frame after a long pause as a short step', () => {
    const { clock, setNow } = clockAt(0);
    limitFrameTime(clock);
    setNow(5000); // 5 seconds with nothing drawn
    expect(clock.getDelta()).toBe(MAX_FRAME_SECONDS);
  });

  it('leaves normal frames alone', () => {
    const { clock, setNow } = clockAt(0);
    limitFrameTime(clock);
    setNow(16);
    expect(clock.getDelta()).toBeCloseTo(0.016);
  });

  it('can be undone', () => {
    const { clock, setNow } = clockAt(0);
    limitFrameTime(clock)();
    setNow(5000);
    expect(clock.getDelta()).toBeCloseTo(5);
  });
});
