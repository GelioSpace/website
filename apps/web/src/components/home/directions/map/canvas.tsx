'use client';

import 'leaflet/dist/leaflet.css';
import './map.css';

import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

import { steps } from './data';
import { draw } from './draw';
import { Advice, LocateButton } from './locate';
import { createNavigator } from './navigator';
import { placeWithLeft, whereabouts } from './progress';
import { useLocation } from './use-location';
import { createViewpoint } from './viewpoint';

interface Props {
  step: number | undefined;
  /** Where the chosen photo was taken, by the metres left to the hangar, and which way it looks. */
  photo: { left: number; heading: number } | undefined;
  /** Called when the map starts to follow the person instead of showing a step. */
  onFollow: () => void;
  /** Called with the metres left to walk while the map follows the person. */
  onWalk: (left: number) => void;
}

export default function MapCanvas({ step, photo, onFollow, onWalk }: Props) {
  const t = useTranslations('RouteMap');
  const links = useTranslations('Links');
  const container = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<
    ReturnType<typeof draw> & {
      person: ReturnType<typeof createNavigator>;
      viewpoint: ReturnType<typeof createViewpoint>;
    }
  >();
  const { location, watching, toggle } = useLocation();
  // Looking around by hand lets go of the person until they ask to be followed again.
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    const route = draw(container.current, {
      metro: t('metro'),
      street: t('street'),
      building: t('building'),
      gate: t('gate'),
      zoomIn: t('zoomIn'),
      zoomOut: t('zoomOut'),
      newTab: links('newTab'),
    });
    route.map.on('dragstart', () => {
      setFollowing(false);
    });
    setDrawn({
      ...route,
      person: createNavigator(route.map),
      viewpoint: createViewpoint(route.map),
    });
    return () => {
      route.remove();
    };
  }, [t, links]);

  const person = useMemo(() => {
    if (location.kind !== 'found') return undefined;
    const { place, accuracy } = location;
    return { place, accuracy, whereabouts: whereabouts(steps, place, accuracy) };
  }, [location]);
  const nearby = useMemo(
    () =>
      person && person.whereabouts.kind !== 'far'
        ? { ...person, whereabouts: person.whereabouts }
        : undefined,
    [person],
  );
  const led = nearby !== undefined && following && step === undefined;

  useEffect(() => {
    if (!drawn) return;
    if (nearby) drawn.person.place(nearby);
    else drawn.person.hide();
  }, [drawn, nearby]);

  useEffect(() => {
    if (drawn && !led) drawn.show(step);
  }, [drawn, led, step]);

  useEffect(() => {
    if (!drawn || !led) return;
    drawn.dim();
    drawn.person.follow(nearby);
  }, [drawn, led, nearby]);

  useEffect(() => {
    if (!drawn) return;
    if (!photo || led) drawn.viewpoint.hide();
    else drawn.viewpoint.show(placeWithLeft(steps, photo.left), photo.heading);
  }, [drawn, led, photo]);

  const left = led ? nearby.whereabouts.left : undefined;
  useEffect(() => {
    if (left !== undefined) onWalk(left);
  }, [left, onWalk]);

  const lost = nearby !== undefined && !led;

  const press = () => {
    if (!lost) toggle();
    if (lost || !watching) {
      setFollowing(true);
      onFollow();
    }
  };

  return (
    <>
      <div className="night relative h-[min(34rem,65svh)] bg-background xl:h-[min(40rem,65svh)]">
        <div
          ref={container}
          role="region"
          aria-label={t('label')}
          className="route-map size-full"
        />
        <LocateButton watching={watching} lost={lost} onClick={press} />
      </div>
      <Advice location={location} whereabouts={person?.whereabouts} />
    </>
  );
}
