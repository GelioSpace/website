import * as L from 'leaflet';

import type { Place, Whereabouts } from './progress';
import { stillness } from '@/lib/stillness';

const colours = { person: '#6fd3ff', outline: '#2b2b2b', ahead: '#ffcc00' } as const;

/** Close enough to see the next turn. */
const walkingZoom = 18.5;

export interface Person {
  place: Place;
  accuracy: number;
  whereabouts: Exclude<Whereabouts, { kind: 'far' }>;
}

const latLng = ([latitude, longitude]: Place) => L.latLng(latitude, longitude);

/** The person on the map: a dot, the way still ahead and, off the route, a line back to it. */
export function createNavigator(map: L.Map) {
  const still = { interactive: false } as const;
  const layers = L.layerGroup();
  const halo = L.circle([0, 0], {
    ...still,
    radius: 0,
    stroke: false,
    fillColor: colours.person,
    fillOpacity: 0.2,
  }).addTo(layers);
  const ahead = L.polyline([], {
    ...still,
    color: colours.ahead,
    weight: 8,
    dashArray: '0 13',
  }).addTo(layers);
  const back = L.polyline([], {
    ...still,
    color: colours.person,
    weight: 4,
    dashArray: '2 9',
  }).addTo(layers);
  const dot = L.circleMarker([0, 0], {
    ...still,
    radius: 10,
    color: colours.outline,
    weight: 3,
    fillColor: colours.person,
    fillOpacity: 1,
  }).addTo(layers);

  return {
    place({ place, accuracy, whereabouts }: Person) {
      const at = latLng(place);
      const way = whereabouts.ahead.map(latLng);
      const [nearest] = way;
      halo.setLatLng(at).setRadius(accuracy);
      dot.setLatLng(at);
      ahead.setLatLngs(way);
      back.setLatLngs(whereabouts.kind === 'aside' && nearest ? [at, nearest] : []);
      if (!map.hasLayer(layers)) layers.addTo(map);
    },
    /** Keeps the person in the middle, at walking zoom unless they have zoomed in further. */
    follow({ place }: Person) {
      map.setView(latLng(place), Math.max(map.getZoom(), walkingZoom), { animate: !stillness() });
    },
    hide() {
      layers.remove();
    },
  };
}
