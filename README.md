# Geliospace

The website and the Telegram bot of [Geliospace](https://gelio.space), a hackerspace in a hangar on the
outskirts of Yerevan. The site is in English, Russian and Armenian.

## Run it

You need Node 24 and pnpm. `corepack enable` installs the right pnpm.

```sh
pnpm install
pnpm --filter @geliospace/web dev   # http://localhost:3000
```

That is the whole website. It works without a database: the hangar's status and temperature just do not
show.

To see them too, run the keeper and the bot next to it:

1. In `apps/keeper` and `apps/bot`, copy `.env.example` to `.env` and fill it in. Take a separate test bot
   from [@BotFather](https://t.me/BotFather): starting the bot locally removes the webhook of the bot
   whose token it gets.
2. Put `DATABASE_PATH=../../geliospace.db` into `apps/web/.env.local`. All three apps share that file.
3. Start `pnpm --filter @geliospace/keeper dev` first, since it creates the database, then
   `pnpm --filter @geliospace/bot dev`.

Before a pull request run `pnpm check`: types, tests, lint and formatting, the same as CI.

## What is where

| Folder                                   | What it is                                                                 |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| [`apps/web`](apps/web)                   | The website: Next.js, next-intl, Tailwind, shadcn                          |
| [`apps/bot`](apps/bot)                   | The Telegram bot that knows who is in the hangar: grammY                   |
| [`apps/keeper`](apps/keeper)             | Looks after the database and brings in the temperature from Home Assistant |
| [`packages/database`](packages/database) | The SQLite database the apps share: Drizzle                                |
| `packages/space`                         | Facts that are the same in every language: address, hours, links           |
| `packages/i18n`                          | The languages and the wording the apps share                               |
| `packages/service`                       | Settings and error reports for the apps that run without stopping          |
| `packages/typescript-config`             | The TypeScript settings every package extends                              |
| [`deploy`](deploy)                       | How to run it all on a server                                              |

Apps import the packages as TypeScript source, so the packages have no build step. The folders with a
link have a README on how that part works.

## Where it runs

A push to `main` that passes CI goes live. GitHub builds a new image only for the apps that changed, and
our server picks it up by itself within two minutes. Setting up the server is in
[deploy/README.md](deploy/README.md).

The same code also runs on Cloudflare Workers, and the website on Vercel:

|         | Own server                                   | Cloudflare Workers                                                 | Vercel                    |
| ------- | -------------------------------------------- | ------------------------------------------------------------------ | ------------------------- |
| Website | `docker compose up -d --build`               | `pnpm --filter @geliospace/web build:worker`, then `deploy:worker` | root directory `apps/web` |
| Keeper  | the same command starts it                   | `pnpm --filter @geliospace/keeper deploy:worker`                   | use one of the other two  |
| Bot     | `docker compose --profile bot up -d --build` | `pnpm --filter @geliospace/bot deploy:worker`                      | use one of the other two  |

On Linux, make the database folder before the first `docker compose up`, or the keeper cannot write to
it: `mkdir -p data && sudo chown 65532:65532 data`. Docker Desktop on a Mac does not need this.

On Workers the apps share one D1 database: create it first, as
[apps/keeper](apps/keeper/README.md#on-cloudflare-workers) says. Nothing runs on Workers yet, and Vercel
is the one host we have not tried a build on.

## Contributing

Fixes, bug reports and better photos are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Report
security problems privately, as [SECURITY.md](.github/SECURITY.md) says.

## License

The code is under the [GNU Affero General Public License, version 3 only](LICENSE). That license does not
cover:

- the photos and other pictures in `apps/web/src/images`, the logo (also in `apps/web/src/app`,
  `apps/web/src/components/logo.tsx` and `apps/web/src/terminal/logo.ts`) and the texts of the website in
  `apps/web/messages`: all rights reserved;
- the map data in `apps/web/src/components/home/directions/map/data.json`: © OpenStreetMap contributors,
  under the [ODbL](https://www.openstreetmap.org/copyright).
