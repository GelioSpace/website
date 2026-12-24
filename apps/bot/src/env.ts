/** Where the app is on the internet. Telegram opens nothing but https. */
export function parseAppUrl(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (!URL.canParse(value) || new URL(value).protocol !== 'https:') {
    throw new Error(`APP_URL is not an https address: "${value}"`);
  }
  return value;
}

/** Telegram's ids of people are positive whole numbers. Here they are separated by commas. */
export function parseSuperadmins(value: string): number[] {
  return value.split(',').map((part) => {
    const id = Number(part);
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new Error(`SUPERADMIN_IDS has something that is not a person's id: "${part}"`);
    }
    return id;
  });
}
