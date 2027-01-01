export type Rng = () => number;

/** The same text always gives the same numbers, so a world never changes. */
export function seeded(text: string): Rng {
  let state = 2166136261;
  for (const char of text) {
    state = Math.imul(state ^ char.codePointAt(0)!, 16777619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function smooth(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export type Noise = (x: number, z: number) => number;

/** Smooth noise from -1 to 1, with a second, finer layer. */
export function makeNoise(rng: Rng): Noise {
  const size = 64;
  const grid = Float32Array.from({ length: size * size }, () => rng() * 2 - 1);
  const wrap = (n: number) => ((n % size) + size) % size;
  const layer = (x: number, z: number) => {
    const x0 = Math.floor(x);
    const z0 = Math.floor(z);
    const tx = smooth(0, 1, x - x0);
    const tz = smooth(0, 1, z - z0);
    const at = (i: number, j: number) =>
      grid[wrap(z0 + j) * size + wrap(x0 + i)];
    return mix(mix(at(0, 0), at(1, 0), tx), mix(at(0, 1), at(1, 1), tx), tz);
  };
  return (x, z) => layer(x, z) * 0.7 + layer(x * 2.3 + 17, z * 2.3 + 5) * 0.3;
}
