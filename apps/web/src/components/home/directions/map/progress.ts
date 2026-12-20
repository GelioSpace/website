/** Leaflet allows a height as the third number; nothing here uses it. */
export type Place = readonly [latitude: number, longitude: number, altitude?: number];

const metresPerDegree = 111_200;

/** Metres east and north of the origin. Flat, which is exact enough for one neighbourhood. */
function offset(origin: Place, place: Place) {
  const shrink = Math.cos((origin[0] * Math.PI) / 180);
  return {
    x: (place[1] - origin[1]) * shrink * metresPerDegree,
    y: (place[0] - origin[0]) * metresPerDegree,
  };
}

export function metresBetween(a: Place, b: Place): number {
  const { x, y } = offset(a, b);
  return Math.hypot(x, y);
}

/** Wider than a street plus the usual error of a phone between buildings. */
const onRouteWithin = 40;
/** Farther than this the map has nothing to show. */
const asideWithin = 150;
const arrivedWithin = 25;

interface Spot {
  /** Index of the step the person is on. */
  step: number;
  /** Metres left to walk along the route. */
  left: number;
  /** Metres between the person and the route. */
  aside: number;
  /** The rest of the route, from the spot closest to the person. */
  ahead: Place[];
}

export type Whereabouts =
  { kind: 'far'; metres: number } | ({ kind: 'aside' | 'onRoute' | 'arrived' } & Spot);

function closestSpot(steps: readonly (readonly Place[])[], person: Place): Spot {
  let best: { step: number; end: number; at: Place; aside: number } | undefined;

  steps.forEach((path, step) => {
    path.forEach((end, index) => {
      const start = path[index - 1];
      if (!start) return;
      const line = offset(start, end);
      const at = offset(start, person);
      const square = line.x ** 2 + line.y ** 2;
      if (square === 0) return;
      const share = Math.min(1, Math.max(0, (at.x * line.x + at.y * line.y) / square));
      const aside = Math.hypot(at.x - share * line.x, at.y - share * line.y);
      // On a tie, at the joint of two steps, the later one is what the person does next.
      if (best && aside > best.aside) return;
      const spot: Place = [
        start[0] + share * (end[0] - start[0]),
        start[1] + share * (end[1] - start[1]),
      ];
      best = { step, end: index, at: spot, aside };
    });
  });
  if (!best) throw new Error('The route is empty');

  const { step, end, at, aside } = best;
  const ahead = [at, ...(steps[step]?.slice(end) ?? []), ...steps.slice(step + 1).flat()];
  const left = ahead.reduce((total, place, index) => {
    const previous = ahead[index - 1];
    return previous ? total + metresBetween(previous, place) : total;
  }, 0);
  return { step, left, aside, ahead };
}

/** Where the person is as far as the route is concerned. */
export function whereabouts(
  steps: readonly (readonly Place[])[],
  person: Place,
  accuracy: number,
): Whereabouts {
  const spot = closestSpot(steps, person);
  if (spot.aside > asideWithin) {
    const hangar = spot.ahead.at(-1);
    if (!hangar) throw new Error('The route has no end');
    return { kind: 'far', metres: metresBetween(person, hangar) };
  }
  // A blurry position is not a reason to say the person has lost the way.
  if (spot.aside > Math.max(onRouteWithin, accuracy)) return { kind: 'aside', ...spot };
  return { kind: spot.left <= arrivedWithin ? 'arrived' : 'onRoute', ...spot };
}

/** The heading is in degrees from north, clockwise. */
export function movedBy(from: Place, heading: number, metres: number): Place {
  const angle = (heading * Math.PI) / 180;
  const shrink = Math.cos((from[0] * Math.PI) / 180);
  return [
    from[0] + (Math.cos(angle) * metres) / metresPerDegree,
    from[1] + (Math.sin(angle) * metres) / (metresPerDegree * shrink),
  ];
}

/** The place with so many metres left to walk to the end of the route. */
export function placeWithLeft(steps: readonly (readonly Place[])[], left: number): Place {
  const route = steps.flat();
  let rest = left;
  for (let index = route.length - 1; index > 0; index -= 1) {
    const end = route[index];
    const start = route[index - 1];
    if (!end || !start) break;
    const length = metresBetween(start, end);
    if (length > 0 && rest <= length) {
      const share = rest / length;
      return [end[0] + (start[0] - end[0]) * share, end[1] + (start[1] - end[1]) * share];
    }
    rest -= length;
  }
  throw new Error(`The route is shorter than ${left} m`);
}
