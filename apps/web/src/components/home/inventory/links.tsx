import type { ReactNode } from 'react';

import { ExternalLink } from '@/components/external-link';

/**
 * Pages the inventory details link to, by the tag that marks the phrase in messages.
 * Where the Internet Archive has a copy, its address is noted for the day the page dies.
 */
const pages = {
  newspaper:
    'https://search.nla.am/document/13bd74a220dc1a02ce56aeffa1e8576066f51cb63a8c86c1a62dc5c534cd84e9?page=1',
  // The plant's own domain, armelectromash.am, no longer exists.
  plant: 'https://web.archive.org/web/20251220011039/https://armelectromash.am/',
  // https://web.archive.org/web/20250713052341/https://mirmetro.net/yerevan/cruise/18_garegin_hzhde_hraparak
  formerName: 'https://mirmetro.net/yerevan/cruise/18_garegin_hzhde_hraparak',
  // https://web.archive.org/web/20260613182930/https://balkanskoecho.com/catalogues/en/Balkansko-Echo_EN_Katalog_T.pdf
  hoistCatalogue: 'https://balkanskoecho.com/catalogues/en/Balkansko-Echo_EN_Katalog_T.pdf',
  // https://web.archive.org/web/20260711175455/https://gabrovomuseum.bg/podemcrane/
  gabrovo: 'https://gabrovomuseum.bg/podemcrane/',
  register: 'https://media.belgim.by/sssr/03761-73.pdf',
  loreWelding: 'https://lore.gelio.space/s/main/doc/welding-gnWFFOh92h',
  loreSewing: 'https://lore.gelio.space/s/main/doc/sewing-7KoHHg1zNL',
  // https://web.archive.org/web/20261219132253/https://www.manualslib.com/products/Pfaff-563-11955754.html
  pfaffManual: 'https://www.manualslib.com/products/Pfaff-563-11955754.html',
  overlockerShop: 'https://www.muziker.ua/minerva-ml-3345',
  lorePrinting: 'https://lore.gelio.space/s/main/doc/3d-printing-v3meO8TjO5',
  // https://web.archive.org/web/20261030115215/https://docs.duet3d.com/en/Duet3D_hardware/Duet_2_family/Duet_2_WiFi_Ethernet_Hardware_Overview
  duetBoard:
    'https://docs.duet3d.com/en/Duet3D_hardware/Duet_2_family/Duet_2_WiFi_Ethernet_Hardware_Overview',
  halot: 'https://www.creality.com/products/halot-mage-3d-printer',
  // https://web.archive.org/web/20250807135139/https://www.staatenhousecoffee.com/OscarBrochure2008.pdf
  oscarBrochure: 'https://www.staatenhousecoffee.com/OscarBrochure2008.pdf',
} as const;

function linkTo(href: string) {
  return function PhraseLink(phrase: ReactNode) {
    return (
      <ExternalLink href={href} className="underline">
        {phrase}
      </ExternalLink>
    );
  };
}

export const linkTags = Object.fromEntries(
  Object.entries(pages).map(([tag, href]) => [tag, linkTo(href)]),
);
