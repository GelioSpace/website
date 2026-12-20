import type { Direction } from './physics';

const opposite: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

/**
 * The buttons of the remote. As on the real one, the buttons of a pair block each other.
 *
 * The first time, "down" goes up. That is what happened to the real hoist: the power company had
 * swapped two phases upstream, see the timeline.
 */
export class Controls {
  readonly #pressed = new Set<Direction>();
  #phases: 'swapped' | 'found' | 'fixed' = 'swapped';

  get phases() {
    return this.#phases;
  }

  get pressed(): ReadonlySet<Direction> {
    return this.#pressed;
  }

  press(button: Direction): void {
    if (this.#pressed.has(opposite[button])) return;
    this.#pressed.add(button);
    if (button === 'down' && this.#phases === 'swapped') this.#phases = 'found';
  }

  release(button: Direction): void {
    this.#pressed.delete(button);
  }

  releaseAll(): void {
    this.#pressed.clear();
  }

  fixPhases(): void {
    if (this.#phases === 'found') this.#phases = 'fixed';
  }

  /** Where the motors are told to go, which is not always what the buttons say. */
  get motors(): ReadonlySet<Direction> {
    if (this.#phases !== 'found' || !this.#pressed.has('down')) return this.#pressed;
    return new Set([...this.#pressed].map((button) => (button === 'down' ? 'up' : button)));
  }
}
