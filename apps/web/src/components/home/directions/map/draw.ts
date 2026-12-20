import * as L from 'leaflet';

import { stillness } from '@/lib/stillness';
import { building37, buildings, driveways, gateBar, hangar, places, steps, streets } from './data';

export interface Labels {
  metro: string;
  street: string;
  building: string;
  gate: string;
  zoomIn: string;
  zoomOut: string;
  newTab: string;
}

const colours = {
  building: '#3d3a33',
  corner: '#6b6452',
  road: '#57534a',
  bulb: '#ffcc00',
  gate: '#f4f0e6',
} as const;

/** Room on the left for the name of building 37. */
const fit = { paddingTopLeft: [64, 44], paddingBottomRight: [36, 40] } satisfies L.FitBoundsOptions;

const widths = { street: 9, driveway: 4 } as const;

function pixelsPerMetre(map: L.Map): number {
  const centre = map.getCenter();
  const across = map.containerPointToLatLng(map.latLngToContainerPoint(centre).add([100, 0]));
  return 100 / centre.distanceTo(across);
}

/** Draws the map and returns what the page needs to steer it. */
export function draw(container: HTMLElement, labels: Labels) {
  const whole = L.latLngBounds(steps.flat());
  const area = whole.pad(0.35);
  const map = L.map(container, {
    attributionControl: false,
    zoomControl: false,
    // The page has to keep scrolling: the wheel and one finger belong to it.
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile,
    zoomSnap: 0.25,
    maxZoom: 20,
    maxBounds: area,
    maxBoundsViscosity: 1,
  });
  L.control.zoom({ zoomInTitle: labels.zoomIn, zoomOutTitle: labels.zoomOut }).addTo(map);
  L.control
    .attribution({ prefix: false })
    .addAttribution(
      `<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap<span class="sr-only"> (${labels.newTab})</span></a>`,
    )
    .addTo(map);

  const still = { interactive: false } as const;
  const roads = (lines: L.LatLngTuple[][]) =>
    L.polyline(lines, { ...still, color: colours.road }).addTo(map);
  const block = (outlines: L.LatLngTuple[][], fillColor: string) =>
    L.polygon(
      outlines.map((outline) => [outline]),
      { ...still, stroke: false, fillColor, fillOpacity: 1 },
    ).addTo(map);

  map.fitBounds(whole, { ...fit, animate: false });
  map.setMinZoom(map.getZoom() - 0.5);

  const smallRoads = roads(driveways);
  const bigRoads = roads(streets);
  block(buildings, colours.building);
  block([building37], colours.corner);
  block([hangar], colours.bulb);

  const route = steps.map((step) =>
    L.polyline(step, { ...still, color: colours.bulb, weight: 7, dashArray: '0 13' }).addTo(map),
  );

  const bar = L.polyline([], { ...still, color: colours.gate, weight: 6, lineCap: 'butt' }).addTo(
    map,
  );

  const texts = { ...labels, hangar: places.hangar.name };
  for (const key of ['metro', 'street', 'building', 'gate', 'hangar'] as const) {
    const { at, side } = places[key];
    L.tooltip(at, {
      content: texts[key],
      permanent: true,
      direction: side,
      className: `route-label route-label-${key}`,
      opacity: 1,
    }).addTo(map);
  }

  const widen = () => {
    const scale = pixelsPerMetre(map);
    bigRoads.setStyle({ weight: widths.street * scale });
    smallRoads.setStyle({ weight: widths.driveway * scale });
    // As wide as the driveway needs, but never too small to notice.
    bar.setLatLngs(gateBar(Math.max(5, 11 / scale)));
  };
  map.on('zoomend', widen);
  widen();

  return {
    map,
    /** Shows one step, or the whole way. */
    show(step: number | undefined) {
      map.stop();
      route.forEach((line, index) => {
        line.setStyle({ opacity: step === undefined || step === index ? 1 : 0.3 });
      });
      const chosen = step === undefined ? undefined : route[step];
      map.flyToBounds(chosen ? chosen.getBounds() : whole, {
        ...fit,
        maxZoom: 19,
        duration: 0.8,
        animate: !stillness(),
      });
    },
    /** Dims the route, so that the part still ahead of the person stands out. */
    dim() {
      for (const line of route) line.setStyle({ opacity: 0.3 });
    },
    remove() {
      map.remove();
    },
  };
}
