// Random — a small deterministic generator (SplitMix32).
// One seed always gives the same stream, so a match can be replayed
// exactly. No Math.random anywhere in the simulation.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    z = (z ^ (z >>> 15)) >>> 0;
    return z / 4294967296;
  };
}

/** Integer in [lo, hi). */
export function int(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo));
}

/** True with probability p (0..1). */
export function chance(rng, p) {
  return rng() < p;
}

/** One element from a list, uniformly. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** Clamp a number into [lo, hi]. */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
