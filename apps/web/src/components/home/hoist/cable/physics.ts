// The cable of the remote: it hangs off the hoist, rides along with it and ends in the remote.
import type { Place } from '../camera';
import { distance, fly, isResting, massAt, settle, step, tie, type Mass } from '../solver';

const pieces = 44;
const passes = 24;
/** Rubber in the air stops swinging much sooner than a heavy hook. */
const damping = 2.5;
/** Longer than the farthest trip of the hoist by this much. */
const slack = 1.03;
/** Seconds after which a new cable hangs still, or as good as still. */
export const settling = 4;
/** Four copper cores in rubber do not bend any tighter, metres. */
const tightestBend = 0.03;
/**
 * Parts of the whole length, from the hoist to the remote. The pieces at the remote are short: they
 * are right in front of the camera, and the cable bends the most there.
 */
const parts = shares(
  Array.from({ length: pieces }, (_, index) => 1 - 0.9 * Math.sqrt(index / (pieces - 1))),
);

/** The last two points of the cable: the rubber sleeve holds both, and so its direction too. */
export interface Sleeve {
  mouth: Place;
  inside: Place;
}

export class Cable {
  readonly #beads: Mass[];
  /** Of every piece. It never changes: the cable only sags more as the hoist comes nearer. */
  readonly #lengths: readonly number[];

  /**
   * It starts out straight and has to hang for `settling` seconds before anyone sees it.
   * `farthest` is where the upper end is when the hoist is as far from the remote as it goes.
   */
  constructor(upper: Place, { mouth, inside }: Sleeve, farthest: Place) {
    const whole = distance(farthest, mouth) * slack;
    this.#lengths = parts.map((part) => part * whole);
    let passed = 0;
    this.#beads = [0, ...parts].map((part) => {
      passed += part;
      return massAt(
        {
          along: upper.along + (mouth.along - upper.along) * passed,
          side: upper.side + (mouth.side - upper.side) * passed,
          down: upper.down + (mouth.down - upper.down) * passed,
        },
        1,
      );
    });
    this.#beads.push(massAt(inside, 1));
    for (const end of [this.#beads[0], ...this.#beads.slice(-2)]) {
      if (end !== undefined) end.ease = 0;
    }
  }

  get places(): readonly Place[] {
    return this.#beads;
  }

  get isStill(): boolean {
    return this.#beads.every(isResting);
  }

  advance({ along, side, down }: Place, seconds: number): void {
    const [upper] = this.#beads;
    const mouth = this.#beads.at(-2);
    if (upper === undefined || mouth === undefined) throw new Error('The cable has no ends');
    Object.assign(upper, { along, side, down });
    const free = this.#beads.slice(1, -2);
    for (let left = Math.round(seconds / step); left > 0; left -= 1) {
      const before = free.map(fly);
      for (let pass = 0; pass < passes; pass += 1) this.#hold();
      for (const [index, place] of before.entries()) {
        const bead = free[index];
        if (bead !== undefined) settle(bead, place, damping);
      }
    }
  }

  #hold(): void {
    const lengths = this.#lengths;
    for (const [index, bead] of this.#beads.entries()) {
      const next = this.#beads[index + 1];
      const afterNext = this.#beads[index + 2];
      const length = lengths[index];
      if (next === undefined || length === undefined) continue;
      tie(bead, next, length, 'rope');
      if (afterNext === undefined) continue;
      tie(
        bead,
        afterNext,
        chord(length + (lengths[index + 1] ?? distance(next, afterNext))),
        'prop',
      );
    }
  }
}

/** How near the ends of a piece this long can come when it is bent as tightly as it goes. */
function chord(length: number): number {
  const turn = length / (2 * tightestBend);
  return turn >= Math.PI / 2 ? 0 : 2 * tightestBend * Math.sin(turn);
}

function shares(weights: readonly number[]): number[] {
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => weight / all);
}
