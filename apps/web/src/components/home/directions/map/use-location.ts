import { useEffect, useState } from 'react';

import type { Place } from './progress';

export type Location =
  | { kind: 'off' }
  | { kind: 'searching' }
  | { kind: 'denied' }
  | { kind: 'unavailable' }
  | { kind: 'found'; place: Place; accuracy: number };

/** Follows the device while switched on. The position never leaves the page. */
export function useLocation() {
  const [location, setLocation] = useState<Location>({ kind: 'off' });
  const [watching, setWatching] = useState(false);

  useEffect(() => {
    if (!watching) return;
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setLocation({
          kind: 'found',
          place: [coords.latitude, coords.longitude],
          accuracy: coords.accuracy,
        });
      },
      ({ code, PERMISSION_DENIED }) => {
        setLocation({ kind: code === PERMISSION_DENIED ? 'denied' : 'unavailable' });
        // A lost signal may come back; a refusal will not, so the button offers to ask again.
        if (code === PERMISSION_DENIED) setWatching(false);
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    );
    return () => {
      navigator.geolocation.clearWatch(watch);
    };
  }, [watching]);

  const toggle = () => {
    setLocation({ kind: watching ? 'off' : 'searching' });
    setWatching(!watching);
  };

  return { location, watching, toggle };
}
