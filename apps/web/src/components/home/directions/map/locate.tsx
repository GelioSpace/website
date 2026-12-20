import { maps } from '@geliospace/space';
import { Locate, LocateFixed } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';

import { chatTag } from '@/components/chat-tag';
import { ExternalLink } from '@/components/external-link';
import { cn } from '@/lib/utils';

import type { Whereabouts } from './progress';
import type { Location } from './use-location';

const stepNames = ['metro', 'turn', 'gate', 'hangar'] as const;

const round = (metres: number) => Math.max(10, Math.round(metres / 10) * 10);

function Instructions({ whereabouts }: { whereabouts: Whereabouts }) {
  const t = useTranslations();
  const format = useFormatter();

  if (whereabouts.kind === 'arrived') {
    return <strong className="text-xl">{t('RouteMap.arrived')}</strong>;
  }
  if (whereabouts.kind === 'far') {
    const { metres } = whereabouts;
    const distance =
      metres < 1000
        ? format.number(round(metres), { style: 'unit', unit: 'meter' })
        : format.number(metres / 1000, {
            style: 'unit',
            unit: 'kilometer',
            maximumFractionDigits: 1,
          });
    return (
      <>
        {t('RouteMap.far', { distance })}{' '}
        <ExternalLink href={maps.yandexRoute} className="underline">
          {t('RouteMap.toGate')}
        </ExternalLink>
      </>
    );
  }

  const { kind, aside, left, step } = whereabouts;
  if (kind === 'aside') return t('RouteMap.aside', { metres: round(aside) });

  const name = stepNames[step];
  if (!name) throw new Error(`The route has no step ${step}`);
  return (
    <>
      <strong className="block text-xl">{t('RouteMap.left', { metres: round(left) })}</strong>
      <span className="text-lg">{t.rich(`Route.${name}`, chatTag)}</span>
    </>
  );
}

/** The only words about the person's position: what to do next, or why there is no advice. */
export function Advice({
  location,
  whereabouts,
}: {
  location: Location;
  whereabouts: Whereabouts | undefined;
}) {
  const t = useTranslations('RouteMap');

  return (
    // Announced when the advice changes, not every time the distance does.
    <div aria-live={whereabouts?.kind === 'onRoute' ? 'off' : 'polite'} className="text-base">
      {whereabouts && <Instructions whereabouts={whereabouts} />}
      {location.kind === 'off' && t('hint')}
      {location.kind !== 'found' && location.kind !== 'off' && t(location.kind)}
    </div>
  );
}

interface ButtonProps {
  watching: boolean;
  /** The person is on the map, but the map looks elsewhere. */
  lost: boolean;
  onClick: () => void;
}

/** Sits right under the zoom buttons and looks like one of them. */
export function LocateButton({ watching, lost, onClick }: ButtonProps) {
  const t = useTranslations('RouteMap');
  const label = t(lost ? 'follow' : watching ? 'stop' : 'lead');
  const Icon = watching && !lost ? LocateFixed : Locate;

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'absolute top-[calc(5.5rem+21px)] left-[10px] flex size-11 cursor-pointer items-center justify-center bg-(--sun) text-(--charcoal)',
        watching && !lost && 'bg-(--person)',
      )}
    >
      <Icon aria-hidden className="size-6" />
    </button>
  );
}
