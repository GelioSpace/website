# The keeper

Owns the database: it alone migrates it and copies it once a day. Every minute it also brings in what the
hangar's devices say. `pnpm --filter @geliospace/keeper dev` starts it; start it before the bot, since it
creates the database.

Each device has its own folder in `src/vendor`, and nothing else knows their names. The rest of the keeper
knows only places and readings, so another source replaces one without touching anything else.

## The temperature

Every minute the keeper copies two readings from the hangar's Home Assistant into the database, and the
website reads them there. The sensors are listed in `src/vendor/home-assistant`.

`HASS_TOKEN` is a long-lived token of the Home Assistant user `website`, who is in the group
`system-read-only`. The interface does not show that group, so check after editing the user there that
the token still cannot switch anything. It can read everything, cameras and people included, so it stays
with the keeper and never goes to the website.

Without `HASS_HOST` and `HASS_TOKEN` the keeper runs as usual and the site shows no temperature.

## On Cloudflare Workers

All the apps share one D1 database. Create it here:

```sh
pnpm wrangler d1 create geliospace   # put the database_id it prints into wrangler.jsonc of all apps
pnpm migrate:worker                  # again after every new migration, before deploying
```

Then give the keeper its secrets and deploy it. It is needed only for the temperature:

```sh
pnpm wrangler secret put HASS_HOST
pnpm wrangler secret put HASS_TOKEN
pnpm deploy:worker
```

D1 keeps its own history (Time Travel), so the keeper makes no daily copies there.
