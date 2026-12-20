import * as L from 'leaflet';

import { movedBy, type Place } from './progress';

const colour = '#f4f0e6';
/** Half of what the camera of the photos takes in, in degrees. */
const halfAngle = 28;
/** How far the cone reaches on the map, in metres. */
const reach = 22;

/** Where a photo was taken and which way it looks. */
export function createViewpoint(map: L.Map) {
  const still = { interactive: false } as const;
  const layers = L.layerGroup();
  const cone = L.polygon([], {
    ...still,
    stroke: false,
    fillColor: colour,
    fillOpacity: 0.45,
  }).addTo(layers);
  const dot = L.circleMarker([0, 0], {
    ...still,
    radius: 7,
    color: '#2b2b2b',
    weight: 3,
    fillColor: colour,
    fillOpacity: 1,
  }).addTo(layers);

  return {
    show(place: Place, heading: number) {
      const [latitude, longitude] = place;
      const edge = [-1, -0.5, 0, 0.5, 1].map((side) => {
        const [north, east] = movedBy(place, heading + side * halfAngle, reach);
        return L.latLng(north, east);
      });
      cone.setLatLngs([L.latLng(latitude, longitude), ...edge]);
      dot.setLatLng([latitude, longitude]);
      if (!map.hasLayer(layers)) layers.addTo(map);
    },
    hide() {
      layers.remove();
    },
  };
}
