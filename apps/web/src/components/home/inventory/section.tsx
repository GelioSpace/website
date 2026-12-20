import { Droplet, Wifi, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { chatTag } from '@/components/chat-tag';
import { cn } from '@/lib/utils';

import { Ground } from './ground';
import { Description, rowGrid, Specs } from './item';
import { useRooms } from './rooms';

export function Inventory() {
  const t = useTranslations();
  const rooms = useRooms();

  return (
    <section
      id="inventory"
      className="night bg-background px-5 py-20 text-foreground sm:px-10 sm:py-28"
    >
      <h2 className="bulbs text-[min(3.75rem,18vw)] text-(--sun) sm:text-8xl">
        {t('Home.inventory')}
      </h2>
      <div className="mt-8 max-w-6xl">
        <Specs
          specs={[
            { icon: Zap, text: t('Inventory.building.power') },
            { icon: Ground, text: t('Inventory.building.grounding') },
            { icon: Droplet, text: t('Inventory.building.water') },
            { icon: Wifi, text: t('Inventory.building.wifi') },
          ]}
        />
        {rooms.map((room) => (
          <section key={room.id} aria-labelledby={room.id} className="mt-16">
            <div className={cn(rowGrid, 'gap-y-3 pb-6')}>
              <h3 id={room.id} className="text-3xl font-bold text-balance sm:text-4xl">
                {room.name}
              </h3>
              <div className="text-muted-foreground md:pt-2">
                <Description item={room} />
              </div>
            </div>
            <dl>
              {room.items.map((item) => (
                <div key={item.id} id={item.id} className={cn(rowGrid, 'border-t py-4')}>
                  <dt className="text-xl sm:text-2xl md:sticky md:top-6">{item.name}</dt>
                  <dd className="text-muted-foreground md:pt-1">
                    <Description item={item} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p className="mt-8 text-xl">{t.rich('Inventory.ask', chatTag)}</p>
    </section>
  );
}
