import type { Ambience } from "./world.ts";

/**
 * The sound of a world, made in code from noise and a few oscillators. It is
 * off until the visitor turns it on, and nothing in the atlas depends on it.
 */
export class Soundscape {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private layers: { stop(): void }[] = [];
  private sounds: readonly Ambience[] = [];
  private on = false;

  setOn(on: boolean) {
    this.on = on;
    if (on && !this.context) {
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0;
      this.out.connect(this.context.destination);
      this.play(this.sounds);
    }
    if (!this.context || !this.out) return;
    if (on) void this.context.resume();
    this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.3);
  }

  /** Browsers only start sound after a tap or a key. */
  wake() {
    if (this.on && this.context?.state === "suspended") {
      void this.context.resume();
    }
  }

  /** Nothing is heard while the page is in the background. */
  setHidden(hidden: boolean) {
    if (!this.context || !this.on) return;
    void (hidden ? this.context.suspend() : this.context.resume());
  }

  play(sounds: readonly Ambience[]) {
    this.sounds = sounds;
    for (const layer of this.layers) layer.stop();
    this.layers = [];
    const { context, out } = this;
    if (!context || !out) return;
    this.layers = sounds.map((sound) => {
      switch (sound) {
        case "wind":
          return breeze(context, out, 380, 0.16, 0.07, 0.5);
        case "waves":
          return breeze(context, out, 620, 0.22, 0.12, 0.95);
        case "birds":
          return calls(context, out, 1.1, 4.5, chirp);
        case "gulls":
          return calls(context, out, 3.5, 9, gull);
        case "crickets":
          return calls(context, out, 0.7, 1.6, cricket);
      }
    });
  }
}

/** Filtered noise that swells and fades. */
function breeze(
  context: AudioContext,
  out: AudioNode,
  pitch: number,
  loud: number,
  rate: number,
  depth: number,
) {
  const length = context.sampleRate * 4;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    last = last * 0.96 + (Math.random() * 2 - 1) * 0.18;
    // Fades at both ends, so that the loop can't be heard
    data[i] = last * Math.min(1, i / 4000, (length - i) / 4000);
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = pitch;
  const gain = context.createGain();
  gain.gain.value = loud;
  const swell = context.createOscillator();
  swell.frequency.value = rate;
  const swellDepth = context.createGain();
  swellDepth.gain.value = loud * depth;
  swell.connect(swellDepth).connect(gain.gain);
  source.connect(filter).connect(gain).connect(out);
  source.start();
  swell.start();
  return {
    stop() {
      source.stop();
      swell.stop();
      gain.disconnect();
    },
  };
}

type Call = (context: AudioContext, out: AudioNode) => void;

/** Repeats a call after a random pause. */
function calls(
  context: AudioContext,
  out: AudioNode,
  min: number,
  max: number,
  call: Call,
) {
  let timer = 0;
  const next = () => {
    timer = window.setTimeout(
      () => {
        if (context.state === "running") call(context, out);
        next();
      },
      (min + Math.random() * (max - min)) * 1000,
    );
  };
  next();
  return { stop: () => window.clearTimeout(timer) };
}

function whistle(
  context: AudioContext,
  out: AudioNode,
  after: number,
  seconds: number,
  from: number,
  to: number,
  loud: number,
  wave: OscillatorType = "sine",
) {
  const at = context.currentTime + after;
  const tone = context.createOscillator();
  tone.type = wave;
  tone.frequency.setValueAtTime(from, at);
  tone.frequency.exponentialRampToValueAtTime(to, at + seconds);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(loud, at + seconds * 0.25);
  gain.gain.linearRampToValueAtTime(0, at + seconds);
  tone.connect(gain).connect(out);
  tone.start(at);
  tone.stop(at + seconds);
}

const chirp: Call = (context, out) => {
  const pitch = 2200 + Math.random() * 1800;
  const notes = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < notes; i++) {
    const bend = 0.8 + Math.random() * 0.5;
    whistle(context, out, i * 0.13, 0.1, pitch, pitch * bend, 0.035);
  }
};

const gull: Call = (context, out) => {
  const notes = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < notes; i++) {
    whistle(context, out, i * 0.42, 0.36, 1250, 820, 0.02, "triangle");
  }
};

const cricket: Call = (context, out) => {
  for (let i = 0; i < 4; i++) {
    whistle(context, out, i * 0.06, 0.04, 4300, 4350, 0.012);
  }
};
