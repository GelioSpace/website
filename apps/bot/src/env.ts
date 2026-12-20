export function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing environment variable ${name}`);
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
