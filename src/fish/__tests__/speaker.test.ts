import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Speaker, loadSound, storeSound } from "../speaker.ts";

/** Stands in for every kind of audio node and parameter. */
function anything(): unknown {
  return new Proxy(() => {}, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : anything()),
    set: () => true,
    apply: () => anything(),
  });
}

const contexts: FakeContext[] = [];

class FakeContext {
  state = "suspended";
  currentTime = 1;
  sampleRate = 8000;
  destination = {};
  createBufferSource = anything;
  createBiquadFilter = anything;
  createOscillator = anything;
  createGain = anything;
  createBuffer = (_channels: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  });
  resume = vi.fn(async () => {
    this.state = "running";
  });
  suspend = vi.fn(async () => {
    this.state = "suspended";
  });
  close = vi.fn(async () => {});

  constructor() {
    contexts.push(this);
  }
}

beforeEach(() => {
  contexts.length = 0;
  localStorage.clear();
  vi.stubGlobal("AudioContext", FakeContext);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("the choice", () => {
  it("is off until the visitor turns it on", () => {
    expect(loadSound()).toBe(false);
    storeSound(true);
    expect(loadSound()).toBe(true);
    storeSound(false);
    expect(loadSound()).toBe(false);
  });
});

describe("Speaker", () => {
  it("does nothing at all while it is off", () => {
    const speaker = new Speaker(false);
    const sound = vi.fn();
    speaker.wake();
    speaker.play(sound);
    speaker.playBeat(sound);
    expect(contexts).toHaveLength(0);
    expect(sound).not.toHaveBeenCalled();
  });

  it("confirms that it was turned on with a sound", async () => {
    const speaker = new Speaker(false);
    const first = vi.fn();
    speaker.turnOn(first);
    await vi.waitFor(() => expect(first).toHaveBeenCalledOnce());
  });

  it("waits for a tap when it was left on", async () => {
    const speaker = new Speaker(true);
    const sound = vi.fn();
    speaker.play(sound);
    expect(sound).not.toHaveBeenCalled();
    await speaker.wake();
    speaker.play(sound, 0.5);
    expect(sound).toHaveBeenCalledOnce();
    expect(sound.mock.calls[0][0].at).toBeCloseTo(1.505);
  });

  it("drops sounds while the tab is hidden, and only uses one context", async () => {
    const speaker = new Speaker(true);
    await speaker.wake();
    speaker.sleep();
    const sound = vi.fn();
    speaker.play(sound);
    expect(sound).not.toHaveBeenCalled();
    await speaker.wake();
    speaker.play(sound);
    expect(sound).toHaveBeenCalledOnce();
    expect(contexts).toHaveLength(1);
  });

  it("comes back when the visitor returns before Safari has paused", async () => {
    const speaker = new Speaker(true);
    await speaker.wake();
    const [context] = contexts;
    let paused = () => {};
    context.suspend.mockImplementation(
      () =>
        new Promise((resolve) => {
          paused = () => {
            context.state = "suspended";
            resolve();
          };
        }),
    );
    speaker.sleep();
    await speaker.wake();
    paused();
    await vi.waitFor(() => expect(context.state).toBe("running"));
  });

  it("stays paused while the visitor is away", async () => {
    const speaker = new Speaker(true);
    await speaker.wake();
    speaker.sleep();
    await new Promise((resolve) => setTimeout(resolve));
    expect(contexts[0].state).toBe("suspended");
  });

  it("starts over at a tap when the audio is stuck", async () => {
    vi.useFakeTimers();
    const speaker = new Speaker(true);
    await speaker.wake();
    // Tapping quickly may not hide that the clock stands still
    for (let i = 0; i < 6; i++) {
      vi.advanceTimersByTime(300);
      await speaker.wake();
    }
    expect(contexts).toHaveLength(2);
    expect(contexts[0].close).toHaveBeenCalledOnce();
    const sound = vi.fn();
    speaker.play(sound);
    expect(sound).toHaveBeenCalledOnce();
  });

  it("keeps the same audio after a long time away", async () => {
    vi.useFakeTimers();
    const speaker = new Speaker(true);
    await speaker.wake();
    // Back for a moment, too short for the clock to move
    speaker.sleep();
    await speaker.wake();
    speaker.sleep();
    vi.advanceTimersByTime(60_000);
    await speaker.wake();
    expect(contexts).toHaveLength(1);
  });

  it("keeps the same audio while its clock runs", async () => {
    vi.useFakeTimers();
    const speaker = new Speaker(true);
    await speaker.wake();
    for (let i = 0; i < 6; i++) {
      vi.advanceTimersByTime(3000);
      contexts[0].currentTime += 3;
      await speaker.wake();
    }
    expect(contexts).toHaveLength(1);
  });

  it("stops using the processor once it is off", async () => {
    vi.useFakeTimers();
    const speaker = new Speaker(true);
    await speaker.wake();
    speaker.turnOff();
    vi.advanceTimersByTime(1000);
    expect(contexts[0].suspend).toHaveBeenCalledOnce();
  });

  it("stays on when it is turned off and on again quickly", async () => {
    vi.useFakeTimers();
    const speaker = new Speaker(true);
    await speaker.wake();
    speaker.turnOff();
    speaker.turnOn(vi.fn());
    vi.advanceTimersByTime(1000);
    expect(contexts[0].suspend).not.toHaveBeenCalled();
  });

  it("stays quiet in a browser without audio", () => {
    vi.stubGlobal("AudioContext", undefined);
    const speaker = new Speaker(false);
    expect(() => speaker.turnOn(vi.fn())).not.toThrow();
    expect(() => speaker.play(vi.fn())).not.toThrow();
  });
});
