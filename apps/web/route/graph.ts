export type Point = readonly [latitude: number, longitude: number];

const metresPerDegree = 111_200;

function distance(a: Point, b: Point): number {
  const shrink = Math.cos((a[0] * Math.PI) / 180);
  return Math.hypot(a[0] - b[0], (a[1] - b[1]) * shrink) * metresPerDegree;
}

export function length(path: readonly Point[]): number {
  return path.reduce((total, point, index) => {
    const previous = path[index - 1];
    return previous ? total + distance(previous, point) : total;
  }, 0);
}

const keyOf = (point: Point) => point.join(',');

/** Paths as a graph: two paths are connected where they share a point. */
export class Graph {
  readonly #points = new Map<string, Point>();
  readonly #neighbours = new Map<string, Map<string, number>>();

  constructor(paths: readonly (readonly Point[])[]) {
    for (const path of paths) {
      path.forEach((point, index) => {
        this.#points.set(keyOf(point), point);
        const previous = path[index - 1];
        if (previous) {
          this.#connect(previous, point);
          this.#connect(point, previous);
        }
      });
    }
  }

  #connect(from: Point, to: Point) {
    const neighbours = this.#neighbours.get(keyOf(from)) ?? new Map<string, number>();
    neighbours.set(keyOf(to), distance(from, to));
    this.#neighbours.set(keyOf(from), neighbours);
  }

  /** The graph point next to a place. Fails when the nearest one is suspiciously far. */
  nearest(place: Point, withinMetres = 10): Point {
    const [closest] = [...this.#points.values()].sort(
      (a, b) => distance(a, place) - distance(b, place),
    );
    if (!closest || distance(closest, place) > withinMetres) {
      throw new Error(`No path within ${withinMetres} m of ${keyOf(place)}`);
    }
    return closest;
  }

  /** Dijkstra. The graph has a few thousand points, so a plain scan is fast enough. */
  shortest(from: Point, to: Point): Point[] {
    const open = new Map([[keyOf(from), 0]]);
    const cameFrom = new Map<string, string>();
    const best = new Map(open);

    while (open.size > 0) {
      const [current, travelled] = [...open].reduce((a, b) => (b[1] < a[1] ? b : a));
      if (current === keyOf(to)) return this.#trace(cameFrom, current);
      open.delete(current);
      for (const [next, length] of this.#neighbours.get(current) ?? []) {
        const total = travelled + length;
        if (total < (best.get(next) ?? Infinity)) {
          best.set(next, total);
          open.set(next, total);
          cameFrom.set(next, current);
        }
      }
    }
    throw new Error(`No way from ${keyOf(from)} to ${keyOf(to)}`);
  }

  #trace(cameFrom: ReadonlyMap<string, string>, end: string): Point[] {
    const path: Point[] = [];
    for (let key: string | undefined = end; key !== undefined; key = cameFrom.get(key)) {
      const point = this.#points.get(key);
      if (!point) throw new Error(`Unknown point ${key}`);
      path.unshift(point);
    }
    return path;
  }
}
