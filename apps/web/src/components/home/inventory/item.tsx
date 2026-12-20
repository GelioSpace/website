import type { LucideIcon } from 'lucide-react';
import type { StaticImageData } from 'next/image';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { Details } from './details';
import { Photo } from '@/components/photo';

interface Spec {
  icon: LucideIcon;
  text: string;
}

export interface Item {
  id: string;
  name: string;
  specs?: Spec[];
  note?: string;
  details?: ReactNode;
  invitation?: string[];
  photos?: { src: StaticImageData; alt: string; large?: boolean }[];
}

export const rowGrid =
  'grid gap-x-10 gap-y-1 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-start';

export function Specs({ specs }: { specs: Spec[] }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-x-8 gap-y-2 text-lg text-foreground">
      {specs.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-2.5">
          <Icon className="size-5 shrink-0 text-(--sun)" />
          {text}
        </li>
      ))}
    </ul>
  );
}

export function Description({ item }: { item: Item }) {
  const t = useTranslations('Home');

  return (
    <>
      {item.specs && <Specs specs={item.specs} />}
      {item.note && <p>{item.note}</p>}
      {item.details && <Details name={item.name}>{item.details}</Details>}
      {item.invitation && (
        <div className="mt-2 mb-4 max-w-[38rem] space-y-3 text-lg text-foreground">
          {item.invitation.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      {item.photos && (
        <div className="mt-4 mb-2 flex flex-wrap gap-2">
          {item.photos.map((photo) => (
            <Photo
              key={photo.src.src}
              src={photo.src}
              alt={photo.alt}
              closeLabel={t('closePhoto')}
              thumbnail={!photo.large}
            />
          ))}
        </div>
      )}
    </>
  );
}
