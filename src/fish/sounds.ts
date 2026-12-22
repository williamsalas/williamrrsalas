import { BUBBLE_SECONDS, DASH_SECONDS } from "./fights.ts";
import type { Beat, Fight } from "./fights.ts";
import type { Rarity } from "./species.ts";
import { BURN_SECONDS } from "./tank.ts";
import type { Reaction } from "./tank.ts";

/**
 * Every sound in the game, made from oscillators and noise like an old console
 * would. Nothing here is needed to play: each sound repeats what can be seen.
 */
export interface Stage {
  context: BaseAudioContext;
  out: AudioNode;
  /** When the sound starts, on the clock of the context. */
  at: number;
}

export type Sound = (stage: Stage) => void;

interface Shape {
  /** Seconds after the start of the sound. */
  after?: number;
  seconds: number;
  gain: number;
  attack?: number;
  /** Stays loud until the end, instead of fading from the start. */
  held?: boolean;
}

interface Tone extends Shape {
  from: number;
  to?: number;
  wave?: OscillatorType;
}

interface Hiss extends Shape {
  filter: BiquadFilterType;
  from: number;
  to?: number;
  q?: number;
}

function shaped(
  { context, out, at }: Stage,
  { after = 0, seconds, gain, attack = 0.004, held }: Shape,
) {
  const start = at + after;
  const end = start + seconds;
  const volume = context.createGain();
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(gain, start + attack);
  if (held) volume.gain.setValueAtTime(gain, end - Math.min(0.08, seconds / 3));
  // An exponential ramp can't reach 0
  if (held) volume.gain.linearRampToValueAtTime(0, end);
  else volume.gain.exponentialRampToValueAtTime(gain / 1000, end);
  volume.connect(out);
  return { volume, start, end };
}

function slide(param: AudioParam, from: number, to: number, times: number[]) {
  param.setValueAtTime(from, times[0]);
  if (to !== from) param.exponentialRampToValueAtTime(to, times[1]);
}

function tone(stage: Stage, shape: Tone) {
  const { from, to = from, wave = "square" } = shape;
  const { volume, start, end } = shaped(stage, shape);
  const oscillator = stage.context.createOscillator();
  oscillator.type = wave;
  slide(oscillator.frequency, from, to, [start, end]);
  oscillator.connect(volume);
  oscillator.start(start);
  oscillator.stop(end);
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
const NOISE_SECONDS = 4;
/** Repeating each value makes the noise crunchy, like it was on old consoles. */
const NOISE_REPEAT = 3;

function noise(context: BaseAudioContext): AudioBuffer {
  const known = noises.get(context);
  if (known) return known;
  const { sampleRate } = context;
  const buffer = context.createBuffer(
    1,
    sampleRate * NOISE_SECONDS,
    sampleRate,
  );
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = i % NOISE_REPEAT ? samples[i - 1] : Math.random() * 2 - 1;
  }
  noises.set(context, buffer);
  return buffer;
}

function hiss(stage: Stage, shape: Hiss) {
  const { context } = stage;
  const { filter: type, from, to = from, q = 0.7 } = shape;
  const { volume, start, end } = shaped(stage, shape);
  const source = context.createBufferSource();
  source.buffer = noise(context);
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  slide(filter.frequency, from, to, [start, end]);
  source.connect(filter).connect(volume);
  source.start(start, Math.random() * NOISE_SECONDS);
  source.stop(end);
}

function between(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** The lake itself. It never stops. */
export const water: Sound = ({ context, out, at }) => {
  // Slow waves that never line up, so it doesn't sound like a loop
  const layers = [
    { pitch: 420, gain: 0.055, rate: 0.5, waves: [0.13, 0.31] },
    { pitch: 1100, gain: 0.014, rate: 0.83, waves: [0.23, 0.41] },
  ];
  for (const { pitch, gain, rate, waves } of layers) {
    const source = context.createBufferSource();
    source.buffer = noise(context);
    source.loop = true;
    source.playbackRate.value = rate;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = pitch;
    const volume = context.createGain();
    volume.gain.value = gain;
    for (const frequency of waves) {
      const wave = context.createOscillator();
      wave.frequency.value = frequency;
      const depth = context.createGain();
      depth.gain.value = gain * 0.4;
      wave.connect(depth).connect(volume.gain);
      wave.start(at);
    }
    source.connect(filter).connect(volume).connect(out);
    source.start(at);
  }
};

export const cast: Sound = (stage) => {
  hiss(stage, {
    after: 0.2,
    seconds: 0.3,
    filter: "bandpass",
    from: 600,
    to: 2800,
    q: 1.4,
    gain: 0.4,
    attack: 0.1,
  });
};

/** `size` is 1 for a big fish. */
export function splash(size: number, after = 0): Sound {
  return (stage) => {
    hiss(stage, {
      after,
      seconds: 0.2 + size * 0.3,
      filter: "lowpass",
      from: 4200,
      to: 500,
      gain: 0.12 + size * 0.2,
    });
    tone(stage, {
      after,
      seconds: 0.13,
      wave: "sine",
      from: 520 - size * 160,
      to: 130,
      gain: 0.22,
    });
    // Drops that fall back in
    [0.14, 0.22, 0.27].forEach((wait, i) => {
      tone(stage, {
        after: after + wait * (0.7 + size * 0.5),
        seconds: 0.05,
        wave: "sine",
        from: between(800, 1100) + i * 160,
        to: 1900,
        gain: 0.05,
      });
    });
  };
}

export const bite: Sound = (stage) => {
  // The bobber goes under
  tone(stage, {
    seconds: 0.1,
    wave: "sine",
    from: 620,
    to: 170,
    gain: 0.35,
  });
  for (const [after, from] of [
    [0.05, 1175],
    [0.15, 1568],
  ]) {
    tone(stage, { after, seconds: 0.09, from, gain: 0.13, held: true });
  }
};

/** Climbs while the fish comes closer. */
export function reel(progress: number): Sound {
  return (stage) => {
    for (const after of [0, 0.032, 0.064]) {
      hiss(stage, {
        after,
        seconds: 0.018,
        filter: "highpass",
        from: 2600,
        gain: 0.2,
        attack: 0.001,
      });
      tone(stage, {
        after,
        seconds: 0.022,
        from: 330 + progress * 440,
        gain: 0.1,
        attack: 0.001,
      });
    }
  };
}

/** Line that is pulled off the reel, for as long as the fish pulls. */
function drag(seconds: number): Sound {
  return (stage) => {
    let after = 0;
    let gap = 0.024;
    while (after < seconds) {
      hiss(stage, {
        after,
        seconds: 0.03,
        filter: "bandpass",
        from: 2300,
        q: 2,
        gain: 0.6,
        attack: 0.001,
      });
      after += gap;
      // It gets tired
      gap *= 1.012;
    }
  };
}

export const strain: Sound = (stage) => {
  for (const after of [0, 0.13]) {
    tone(stage, {
      after,
      seconds: 0.11,
      from: 247,
      to: 185,
      gain: 0.13,
      held: true,
    });
    tone(stage, {
      after,
      seconds: 0.11,
      wave: "sawtooth",
      from: 349,
      to: 262,
      gain: 0.12,
      held: true,
    });
  }
};

/** Two sad notes for the one that got away. */
function aww(stage: Stage, after: number) {
  [494, 392].forEach((from, i) => {
    tone(stage, {
      after: after + i * 0.17,
      seconds: i ? 0.4 : 0.16,
      wave: "triangle",
      from,
      to: i ? from * 0.94 : from,
      gain: 0.22,
    });
  });
}

export const snap: Sound = (stage) => {
  hiss(stage, {
    seconds: 0.06,
    filter: "highpass",
    from: 1600,
    gain: 0.55,
    attack: 0.001,
  });
  tone(stage, {
    seconds: 0.3,
    wave: "triangle",
    from: 1300,
    to: 140,
    gain: 0.3,
  });
  aww(stage, 0.3);
};

export const slipped: Sound = (stage) => {
  splash(0.2)(stage);
  aww(stage, 0.18);
};

export const bark: Sound = (stage) => {
  const { context } = stage;
  const pitch = between(0.93, 1.07);
  const { volume, start, end } = shaped(stage, {
    seconds: 0.34,
    gain: 0.75,
    attack: 0.012,
  });
  // The mouth opens and closes, which is what turns a tone into a "woof"
  const mouth = context.createBiquadFilter();
  mouth.type = "lowpass";
  mouth.frequency.setValueAtTime(450, start);
  mouth.frequency.exponentialRampToValueAtTime(3000, start + 0.06);
  mouth.frequency.exponentialRampToValueAtTime(420, end);
  mouth.connect(volume);
  const throat = context.createOscillator();
  throat.type = "sawtooth";
  throat.frequency.setValueAtTime(270 * pitch, start);
  throat.frequency.exponentialRampToValueAtTime(460 * pitch, start + 0.06);
  throat.frequency.exponentialRampToValueAtTime(190 * pitch, end);
  throat.start(start);
  throat.stop(end);
  for (const [frequency, gain] of [
    [780, 1.5],
    [1650, 1],
  ]) {
    const resonance = context.createBiquadFilter();
    resonance.type = "bandpass";
    resonance.frequency.value = frequency * pitch;
    resonance.Q.value = 3;
    const level = context.createGain();
    level.gain.value = gain;
    throat.connect(resonance).connect(level).connect(mouth);
  }
  hiss(stage, {
    seconds: 0.13,
    filter: "bandpass",
    from: 1500,
    to: 700,
    q: 0.8,
    gain: 0.3,
    attack: 0.01,
  });
};

function bubble(stage: Stage, after: number, i: number) {
  const from = 380 * 1.2 ** i;
  tone(stage, {
    after,
    seconds: 0.11,
    wave: "sine",
    from,
    to: from * 2.4,
    gain: 0.3,
    attack: 0.015,
  });
}

/** A blade rings with tones that don't fit together. */
function ring(stage: Stage, pitch: number, seconds: number, attack: number) {
  [1, 1.51, 2.12, 2.73].forEach((ratio, i) => {
    tone(stage, {
      seconds: seconds * (1 - i * 0.15),
      wave: i ? "sine" : "triangle",
      from: pitch * ratio,
      to: pitch * ratio * 1.015,
      gain: 0.11 - i * 0.015,
      attack,
    });
  });
}

function burn(seconds: number): Sound {
  return (stage) => {
    hiss(stage, {
      seconds,
      filter: "lowpass",
      from: 700,
      to: 1200,
      gain: 0.3,
      attack: 0.12,
      held: true,
    });
    tone(stage, {
      seconds,
      wave: "sawtooth",
      from: 82,
      to: 98,
      gain: 0.09,
      attack: 0.12,
      held: true,
    });
  };
}

/** The engine coughs, later and later. */
const sputter: Sound = (stage) => {
  [0, 0.12, 0.29, 0.52, 0.86].forEach((after, i) => {
    hiss(stage, {
      after,
      seconds: 0.09,
      filter: "lowpass",
      from: 1500 - i * 180,
      to: 300,
      gain: 0.42 - i * 0.06,
    });
    tone(stage, {
      after,
      seconds: 0.08,
      from: 150 - i * 12,
      to: 70,
      gain: 0.1,
    });
  });
};

function chitter(seconds: number, pitch: number, rise = 1): Sound {
  return (stage) => {
    for (let after = 0; after < seconds; after += DASH_SECONDS / 2) {
      const from = pitch * rise ** (after / seconds) * between(0.92, 1.08);
      for (const later of [0, 0.045]) {
        tone(stage, {
          after: after + later,
          seconds: 0.035,
          from,
          to: from * 1.35,
          gain: 0.17,
        });
      }
    }
  };
}

function growl(seconds: number): Sound {
  return (stage) => {
    for (let after = 0; after < seconds; after += 0.055) {
      tone(stage, {
        after,
        seconds: 0.05,
        wave: "sawtooth",
        from: between(150, 172),
        gain: 0.3,
      });
    }
  };
}

function simmer(seconds: number): Sound {
  return (stage) => {
    tone(stage, {
      seconds,
      wave: "triangle",
      from: 370,
      to: 831,
      gain: 0.17,
      attack: 0.1,
      held: true,
    });
  };
}

function garble(seconds: number): Sound {
  return (stage) => {
    for (let after = 0; after < seconds; after += 0.05) {
      tone(stage, {
        after,
        seconds: 0.045,
        from: 110 * 2 ** (Math.floor(Math.random() * 16) / 4),
        gain: 0.1,
        held: true,
      });
    }
  };
}

function coin(load: number): Sound {
  return (stage) => {
    const from = 1319 + (1 - load) * 440;
    tone(stage, { seconds: 0.05, from, gain: 0.05, held: true });
    tone(stage, {
      after: 0.05,
      seconds: 0.22,
      wave: "triangle",
      from: from * 1.5,
      gain: 0.16,
    });
  };
}

/** What the fish on the line does when a beat starts, if it can be heard. */
export function beatSound({ beat, step }: Fight, broken: boolean) {
  const { seconds = 0, taps = 0 } = step;
  switch (beat) {
    case "pull":
      return broken ? garble(seconds) : drag(seconds);
    case "chase":
    case "dive":
      return drag(seconds);
    case "flush":
      return simmer(seconds);
    case "ask":
      return (stage: Stage) => {
        for (let i = 0; i < taps; i++) bubble(stage, i * BUBBLE_SECONDS, i);
      };
    case "flash":
      return (stage: Stage) => ring(stage, 2093, 0.7, 0.03);
    case "leap":
      // Out of the water, and back in
      return (stage: Stage) => {
        splash(0.7)(stage);
        splash(0.9, seconds * 0.9)(stage);
      };
    case "burn":
      return burn(seconds);
    case "sputter":
      return sputter;
    case "dart":
      return chitter(seconds, 1500);
    case "fake":
      return growl(seconds);
    case "rush":
      return chitter(seconds, 1200, 1.9);
    default:
      return null;
  }
}

/** A tap that the fish asked for. There is no fight left after the last one. */
export function tapSound(beat: Beat, fight: Fight | null): Sound {
  const progress = fight?.progress ?? 1;
  switch (beat) {
    case "answer":
      // The last bubble already moved the fight on, so it has no taps left
      return (stage) => bubble(stage, 0, fight?.taps ? fight.taps + 1 : 5);
    case "flash":
      return (stage) => {
        ring(stage, 1245, 0.4, 0.002);
        hiss(stage, {
          seconds: 0.05,
          filter: "highpass",
          from: 3000,
          gain: 0.3,
          attack: 0.001,
        });
      };
    case "heavy":
      return (stage) => {
        reel(progress)(stage);
        coin(fight?.step.load ?? 0)(stage);
      };
    case "climb":
      return bark;
    default:
      return reel(progress);
  }
}

/** A quick swish under water, with a few bubbles after it. */
function dash(after: number): Sound {
  return (stage) => {
    hiss(stage, {
      after,
      seconds: 0.28,
      filter: "bandpass",
      from: 500,
      to: 1500,
      q: 1.2,
      gain: 0.3,
      attack: 0.05,
    });
    for (let i = 0; i < 3; i++) bubble(stage, after + 0.1 + i * 0.07, i + 1);
  };
}

/** A tap on the water of the aquarium. */
export const ripple: Sound = (stage) => {
  bubble(stage, 0, 0);
  bubble(stage, 0.09, 2);
};

/** What a fish in the aquarium does after a tap. */
export function reactionSound(
  id: string,
  { seconds, boltAt, bubbles }: Reaction,
): Sound {
  return (stage) => {
    if (boltAt !== null) dash(boltAt)(stage);
    switch (id) {
      case "red-snapper":
        return simmer(0.6)(stage);
      case "bluegill":
        return tone(stage, {
          seconds: 0.35,
          wave: "triangle",
          from: 140,
          to: 420,
          gain: 0.25,
          attack: 0.05,
        });
      case "raider-swordfish":
        return ring(stage, 2093, 0.7, 0.03);
      case "tutor-tuna":
        for (let i = 0; i < bubbles; i++) {
          bubble(stage, i * BUBBLE_SECONDS, i);
        }
        return;
      case "goldfin-sacks":
        return coin(0.5)(stage);
      case "rocket-fish":
        burn(BURN_SECONDS)(stage);
        return sputter({ ...stage, at: stage.at + BURN_SECONDS });
      case "rabid-squirrel-fish":
        return growl(boltAt ?? seconds)(stage);
      case "missingno-fish":
        return garble(seconds)(stage);
    }
  };
}

/** A tune is a list of notes: how many half steps above A4, and how long. */
type Tune = [halfSteps: number, length: number][];

const JINGLES: Record<Rarity, Tune> = {
  common: [
    [-2, 1],
    [2, 1],
    [5, 1],
    [10, 4],
  ],
  rare: [
    [-2, 1],
    [5, 1],
    [2, 1],
    [5, 1],
    [10, 1],
    [14, 5],
  ],
  legendary: [
    [-7, 1],
    [-2, 1],
    [2, 1],
    [5, 1],
    [2, 1],
    [5, 1],
    [10, 1],
    [14, 1],
    [17, 7],
  ],
  // The same tune as a rare fish, but it falls apart
  glitch: [
    [-2, 1],
    [6, 1],
    [-10, 0.5],
    [5, 1.5],
    [22, 0.5],
    [9, 1],
    [14, 0.5],
    [14, 0.5],
    [14, 0.5],
    [-3, 3],
  ],
};

const FANFARE: Tune = [
  [-2, 1],
  [-2, 0.5],
  [2, 0.5],
  [5, 1],
  [2, 1],
  [5, 1],
  [10, 2],
  [7, 1],
  [10, 1],
  [12, 1],
  [14, 6],
];
const FANFARE_BASS: Tune = [
  [-14, 5],
  [-9, 4],
  [-7, 1],
  [-14, 6],
];

function pitchOf(halfSteps: number): number {
  return 440 * 2 ** (halfSteps / 12);
}

function sing(
  stage: Stage,
  tune: Tune,
  beat: number,
  voice: { wave: OscillatorType; gain: number; after?: number },
) {
  const { wave, gain, after: wait = 0 } = voice;
  let after = wait;
  for (const [halfSteps, length] of tune) {
    tone(stage, {
      after,
      // Long notes ring out, short ones stay apart
      seconds: beat * length * (length > 2 ? 1 : 0.92),
      held: length <= 2,
      from: pitchOf(halfSteps),
      wave,
      gain,
    });
    after += beat * length;
  }
  return after;
}

const JINGLE_BEAT = 0.095;
const FANFARE_BEAT = 0.13;

/** `special` is for a new species, a new record or a golden fish. */
export function jingle(rarity: Rarity, special: boolean): Sound {
  return (stage) => {
    const tune = JINGLES[rarity];
    const low = tune.map(([note, length]): Tune[0] => [note - 12, length]);
    const end = sing(stage, tune, JINGLE_BEAT, { wave: "square", gain: 0.09 });
    sing(stage, low, JINGLE_BEAT, { wave: "triangle", gain: 0.2 });
    // A quiet copy that comes a little late, which is how old consoles did echo
    sing(stage, tune, JINGLE_BEAT, {
      wave: "square",
      gain: 0.025,
      after: 0.11,
    });
    if (!special) return;
    const last = tune[tune.length - 1][0];
    [12, 16, 19].forEach((step, i) => {
      tone(stage, {
        after: end - 0.24 + i * 0.06,
        seconds: 0.2,
        wave: "triangle",
        from: pitchOf(last + step),
        gain: 0.07,
      });
    });
  };
}

/** For the parade. */
export const fanfare: Sound = (stage) => {
  sing(stage, FANFARE, FANFARE_BEAT, { wave: "square", gain: 0.09 });
  sing(stage, FANFARE, FANFARE_BEAT, {
    wave: "square",
    gain: 0.025,
    after: 0.17,
  });
  sing(stage, FANFARE_BASS, FANFARE_BEAT, { wave: "triangle", gain: 0.24 });
};
