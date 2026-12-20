// Facts about the place that hold in every language. Wording lives in messages.

export const siteUrl = 'https://gelio.space';

export const name = 'Geliospace';

/** Other spellings people use for it, in the chat and on maps. */
export const alternateNames = ['GelioSpace', 'Гелиоспейс'] as const;

export const links = {
  chat: 'https://t.me/hackthesun',
  live: 'https://t.me/geliospacelife',
  lore: 'https://lore.gelio.space',
  github: 'https://github.com/GelioSpace',
} as const;

/** For those who are not on Telegram. A member reads it. */
export const email = 'keimoger@gmail.com';

export const coordinates = { latitude: 40.145953, longitude: 44.479086 } as const;

const { latitude, longitude } = coordinates;

export const maps = {
  openStreetMap: `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`,
  openStreetMapNode: 'https://www.openstreetmap.org/node/13335973201',
  yandex: 'https://yandex.com/maps/org/6719218940',
  /** From wherever the reader is to the gate on Manandyan Street. */
  yandexRoute: 'https://yandex.com/maps/?rtext=~40.146765,44.479631',
} as const;

/** Where a guest can walk to for food. */
export const food = {
  nearest: 'https://yandex.com/maps/-/CXdOYCJZ',
  zovq: 'https://yandex.com/maps/org/79349444112',
  yerevanCity: 'https://yandex.com/maps/org/yerevan_city/115483870911',
  kfc: 'https://yandex.com/maps/-/CXdOqL1q',
} as const;

export const countryCode = 'AM';

export const timeZone = 'Asia/Yerevan';

/** Open day is Sunday, Yerevan time. */
export const openDay = { opens: '15:00', closes: '22:00' } as const;

/** Walk from Garegin Nzhdeh Square metro station. */
export const walkFromMetroMinutes = 10;
