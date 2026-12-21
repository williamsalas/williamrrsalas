import { water } from "./sounds.ts";
import type { Sound } from "./sounds.ts";

const SOUND_KEY = "gone-fishing-sound";
const VOLUME = 0.65;
/** Long enough to not click, short enough to feel instant. */
const FADE_SECONDS = 0.03;
/** Audio whose clock stands still for this long while it should play is stuck. */
const STUCK_MS = 1000;

/** The game is silent until the visitor turns the sound on. */
export function loadSound(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === "on";
  } catch {
    return false;
  }
}

export function storeSound(on: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    // It will be silent again next time
  }
}

/**
 * Plays the sounds. It makes no audio context until there is something to hear,
 * because browsers only allow that from a tap or a key press.
 */
export class Speaker {
  on: boolean;
  private context: AudioContext | null = null;
  private volume: GainNode | null = null;
  /** The sound that lasts as long as the current beat of a fight. */
  private beat: GainNode | null = null;
  /** Whether the visitor is somewhere else. */
  private away = false;
  /** The last new time on the audio's clock, and when that was. */
  private clock = { time: -1, seen: 0 };

  constructor(on: boolean) {
    this.on = on;
  }

  /** Call this from a tap or a key press. `first` plays as a confirmation. */
  turnOn(first: Sound) {
    this.on = true;
    // The volume needs a moment to come up
    void this.wake()?.then(() => this.play(first, FADE_SECONDS * 4));
  }

  turnOff() {
    this.on = false;
    this.beat = null;
    const { context, volume } = this;
    if (!context || !volume) return;
    volume.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS);
    // The lake would keep the processor busy for nothing
    setTimeout(() => {
      if (!this.on) this.pause();
    }, FADE_SECONDS * 8000);
  }

  /**
   * Starts the audio, or restarts it after the phone took it away for a call.
   * Does nothing while the sound is off or already running.
   */
  wake(): Promise<void> | null {
    if (!this.on || typeof AudioContext === "undefined") return null;
    this.away = false;
    if (this.isStuck()) {
      void this.context!.close().catch(() => {});
      this.context = null;
      this.beat = null;
    }
    if (!this.context) this.start();
    const context = this.context!;
    const { gain } = this.volume!;
    gain.cancelScheduledValues(context.currentTime);
    gain.setTargetAtTime(VOLUME, context.currentTime, FADE_SECONDS);
    if (context.state === "running") return Promise.resolve();
    // A phone can refuse this until the next tap, which tries again
    return context.resume().catch(() => {});
  }

  /** While the tab is hidden. */
  sleep() {
    this.away = true;
    this.pause();
  }

  private pause() {
    // Its clock is meant to stand still from here
    this.clock = { time: -1, seen: 0 };
    this.context?.suspend().then(
      () => {
        // Safari takes a moment to pause. Whoever is back by then found the
        // audio still running, so nothing else would start it again.
        if (this.on && !this.away) void this.wake();
      },
      () => {},
    );
  }

  /** Phones can leave the audio dead after another app, whatever it says. */
  private isStuck(): boolean {
    if (!this.context) return false;
    const { currentTime } = this.context;
    const now = performance.now();
    if (currentTime !== this.clock.time) {
      this.clock = { time: currentTime, seen: now };
      return false;
    }
    return now - this.clock.seen > STUCK_MS;
  }

  /** `delay` is in seconds. */
  play(sound: Sound, delay = 0) {
    this.begin(sound, delay);
  }

  /** Replaces the sound of the previous beat, or only ends it. */
  playBeat(sound: Sound | null) {
    if (this.beat && this.context) {
      const { currentTime } = this.context;
      this.beat.gain.setTargetAtTime(0, currentTime, FADE_SECONDS);
    }
    this.beat = sound && this.begin(sound, 0);
  }

  private begin(sound: Sound, delay: number): GainNode | null {
    const { context, volume } = this;
    // Sounds for a sleeping context would all come out at once when it wakes
    if (!this.on || !context || !volume || context.state !== "running") {
      return null;
    }
    const out = context.createGain();
    out.connect(volume);
    sound({ context, out, at: context.currentTime + 0.005 + delay });
    return out;
  }

  private start() {
    // Mixes with the visitor's own music, and obeys the switch on an iPhone
    const { audioSession } = navigator as { audioSession?: { type: string } };
    if (audioSession) audioSession.type = "ambient";
    this.context = new AudioContext();
    this.clock = { time: -1, seen: 0 };
    this.volume = this.context.createGain();
    this.volume.gain.value = 0;
    this.volume.connect(this.context.destination);
    water({ context: this.context, out: this.volume, at: 0 });
  }
}
