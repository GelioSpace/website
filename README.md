# Geliospace

Website and Telegram bot of [Geliospace](https://gelio.space), a hangar workshop on the outskirts of Yerevan.

The code is licensed under the [GNU Affero General Public License, version 3 only](LICENSE). That license
does not cover:

- the photos and other pictures in `apps/web/src/images`, the logo (also in `apps/web/src/app`,
  `apps/web/src/components/logo.tsx` and `apps/web/src/terminal/logo.ts`) and the texts of the website in
  `apps/web/messages`: all rights reserved;
- the map data in `apps/web/src/components/home/directions/map/data.json`: © OpenStreetMap contributors,
  under the [ODbL](https://www.openstreetmap.org/copyright).

You need Node 24 and pnpm (`corepack enable` picks the right version of pnpm).

```sh
pnpm install
pnpm --filter @geliospace/web dev   # the website, http://localhost:3000
pnpm check                          # types, tests, lint, formatting
```

The website runs without anything else. To see the hangar's status and temperature on it, run the keeper
and the bot too:

1. Copy `.env.example` to `.env` in `apps/keeper` and `apps/bot` and fill them in. Take a separate test
   bot from @BotFather: starting the bot locally removes the webhook of the bot whose token it gets.
2. Put `DATABASE_PATH=../../geliospace.db` into `apps/web/.env.local`. All three share that file.
3. `pnpm --filter @geliospace/keeper dev` first (it creates the database), then
   `pnpm --filter @geliospace/bot dev`.

CI runs `pnpm check`, then builds the Workers bundles and the containers and tests the running site. A
push to `main` that passes goes live. Only apps whose files changed get a new image
(`.github/images.sh`): each image is built from its app cut out with `turbo prune`, and an image made
from the same files is taken from the registry as it is, so the server leaves that app running.

## Layout

- `apps/web`: Next.js, next-intl, Tailwind, shadcn (Base UI)
- `apps/bot`: grammY. `bot.ts` is the bot, `polling.ts` and `worker.ts` are two ways to run it
- `apps/keeper`: owns the database (migrations, daily copies) and brings in what the hangar's devices say.
  Each device has its own directory in `src/vendor`; nothing else knows their names
- `packages/service`: settings and error reports, for the apps that run without stopping
- `packages/typescript-config`: the TypeScript settings every package extends. A package, not a root file,
  so that `turbo prune` takes it along into the images
- `packages/database`: the database shared by the apps
- `packages/space`: facts that are the same in every language: coordinates, hours, links
- `packages/i18n`: the list of languages, language matching, wording shared by the apps

Apps import packages as TypeScript source, so packages have no build step.

## Hosting

|         | Own server                                   | Cloudflare Workers                                                 | Vercel                    |
| ------- | -------------------------------------------- | ------------------------------------------------------------------ | ------------------------- |
| Website | `docker compose up -d --build`               | `pnpm --filter @geliospace/web build:worker`, then `deploy:worker` | root directory `apps/web` |
| Keeper  | the same command starts it                   | `pnpm --filter @geliospace/keeper deploy:worker`                   | use one of the other two  |
| Bot     | `docker compose --profile bot up -d --build` | `pnpm --filter @geliospace/bot deploy:worker`                      | use one of the other two  |

Our server builds nothing: GitHub makes the images and the server takes them by itself. How to set it
up is in [deploy/README.md](deploy/README.md). Nothing is deployed yet, and Vercel is the one host we
have not tried a build on.

On Linux, make the folder for the database before the first `docker compose up`, or the keeper cannot
write to it: `mkdir -p data && sudo chown 65532:65532 data`. Docker Desktop on a Mac does not need this.

On Workers the three apps share one D1 database. Make it first, in `apps/keeper`:

```sh
pnpm wrangler d1 create geliospace   # put the database_id it prints into wrangler.jsonc of all apps
pnpm migrate:worker                  # again after every new migration, before deploying
```

Then deploy the apps. Each takes its secrets with `pnpm wrangler secret put <NAME>` in its folder:

- website: no secrets, the commands are in the table above.
- keeper: `HASS_HOST` and `HASS_TOKEN`, then `pnpm deploy:worker`. Only needed for the temperature.
- bot: `BOT_TOKEN`, `WEBHOOK_SECRET` and `SUPERADMIN_IDS`, then `pnpm deploy:worker`. Then
  `pnpm webhook:set` points Telegram at it; it reads `BOT_TOKEN`, `WEBHOOK_URL` and `WEBHOOK_SECRET`
  from `apps/bot/.env`.

On our own server the database is a SQLite file in the `data` directory beside `compose.yaml`. The
keeper migrates it when it starts, and the bot waits for that.

To keep every host working:

- No `proxy.ts`. OpenNext supports it only experimentally. The language is picked in `app/route.ts`.
- No host-only APIs (Vercel KV, Cloudflare bindings) in page code. `apps/web/src/lib/site-data.ts` is the one
  place that knows where the database is.
- Security headers are set in `next.config.ts`, not at the host.
- `node scripts/smoke.ts <url>` checks a running site the same way wherever it runs.

## The database

The keeper owns it: it alone migrates and copies it. The keeper and the bot write, each into its own tables;
the website only reads.

- The tables are described in `packages/database/src/schema.ts` (Drizzle), and the types come from there.
- After a change run `pnpm migration --name what_changed` in `packages/database` and add `STRICT` to every
  new table in the file it writes: Drizzle cannot, and without it SQLite would take text where the types
  promise a number. A test compares the migrations with the schema and catches both mistakes.
- The website gets only what `packages/database/src/site` gives out, because the tables hold names and invite
  links. The linter keeps it from importing anything else.
- On our own server the keeper copies the database once a day (`packages/database/src/backup.ts`); D1 has its
  own Time Travel.
- The website has to work without the database: the keeper may not have run yet, and Vercel has none.
- Drizzle is pinned to a release candidate of 1.0, the first version with a driver for Node's own SQLite.

## The temperature

Every minute the keeper copies two readings from the hangar's Home Assistant into the database, and the
website reads them there. A sensor silent for an hour is not shown.

The first screen asks `/now.json` whether the hangar is open and how warm it is (`components/home/now.tsx`).
The pages themselves are prerendered, so without an answer they keep the advice that is true on any day.

- The sensors are listed in `apps/keeper/src/vendor/home-assistant`. The rest of the keeper knows only places
  and readings, so another source replaces it without touching anything else.
- `HASS_TOKEN` is a long-lived token of the Home Assistant user `website`, who is in the group
  `system-read-only`. The interface does not show that group, so check after editing the user there that the
  token still cannot switch anything. It can read everything, cameras and people included, so it stays
  with the keeper and never goes to the website.

## Without a browser

- The page works in lynx and w3m as it is: all the text is in the HTML, in reading order.
- `curl gelio.space` gets one screen of text instead of a redirect (`apps/web/src/terminal`), and
  `/en/txt`, `/ru/txt` and `/hy/txt` show the same in any program.
- curl starts with plain `http://` and does not follow redirects. A host that sends everything to HTTPS
  answers it with nothing, so `deploy/Caddyfile` makes an exception for curl. Elsewhere leave
  `http://gelio.space/` without that redirect, or tell people `curl -L`.

## Being found

- `apps/web/src/seo`: titles, link previews and structured data. Structured data repeats only what the page says.
- `/spaceapi.json` is the entry for the [SpaceAPI](https://spaceapi.io) directory of hackerspaces.
  It also says whether the hangar is open and how warm it is, the same as the first screen.
- Preview pictures are committed, because the hosts have no browser to draw them with. When they fall
  behind the timeline, the titles or the photo, `pnpm check` fails; redraw them with
  `pnpm --filter @geliospace/web og` (needs Google Chrome).
- No `llms.txt`: Google says it does nothing. Facts go into the visible text instead.

## Who is in the hangar

Everyone can say `/coming` or `/coming 19:00`, `/bye`, and ask `/who`. Residents also have `/here` and
`/open`, and all of it is on buttons.

- Superadmins are the Telegram ids in `SUPERADMIN_IDS`. They keep the list of residents with
  `/residents` in private. The list lives in the database, and the residents' chat follows it.
- To set the bot up, a superadmin makes it an administrator and writes `/board` in the public chat
  (right to pin) and `/link` in the residents' chat (rights to invite and ban). In a chat with topics
  the board appears in the topic where it was asked for.
- A sticker at the door with `t.me/<bot>?start=here` checks a resident in and tells a guest whether
  anyone is inside.
- Being there and being open for guests are two different things. Closing for guests checks nobody out,
  and when the last person leaves, it closes by itself.
- Names are shown only in the residents' chat and to residents in private or in a pop-up. Everyone else
  learns how many are coming and whether somebody is there, but not until when: the chat is public, and
  an empty hangar is nobody's business.
- Nobody is tracked: people check in themselves, marks expire, expired marks are deleted.

## The walking map

`apps/web/src/components/home/directions/map/data.json` is cut out of OpenStreetMap once and committed:
`pnpm --filter @geliospace/web route` refreshes it. Visitors' browsers ask no map or routing service
for anything, and the position of a visitor who asks to be led stays in their browser.

Next to the map are photos of the stretch from the gate to the hangar (`directions/walk`). `shots.ts`
says where each was taken and which way the camera looked, so the map can show it, and so the right
photo comes up by itself while the map leads a person. To replace a photo, put a 4:3 picture without
readable number plates into `images/walk` and correct its line there.

## The hoist on the first photo

Whoever takes the remote can drive the real hoist around the photo (`components/home/hoist`).

- `camera.ts` is the camera that took the photo, worked out from the straight lines in it. It turns
  metres in the hangar into pixels, so a new photo needs new numbers there.
- `physics.ts` swings the hook and `cable/physics.ts` the cable of the remote, both with `solver.ts`.
  They know nothing about the picture and are tested without it.
- The hoist itself is a model of the one in the hangar, a Balkancar T10442 of 1982, two tonnes, with sizes
  from the factory table. It and the remote are rendered once, and the pictures are committed. After a
  change in `apps/web/render` redraw them with `pnpm --filter @geliospace/web crane` or `remote`
  (needs a Mac with Google Chrome, a few minutes each). `crane/picture.ts` lays the pictures over a
  rough body, so the hoist turns as it rides.
- `images/hoist` holds what was cut out of the photo and what was painted in behind it. The pieces load
  only when someone presses the button, and giving the remote back shows the untouched photo.

## The 404 page

Our tensile machine, an R-50, tears the number apart (`components/tensile`). The load indicator stays at
zero because the real one does not work; when it is repaired, the joke has to change.

- `machine.ts` holds the sizes and the camera, shared with the model in `apps/web/render/tensile`. The
  camera is infinitely far away, so the moving part is one picture that slides up behind the crosshead.
- Parts that change their shape are drawn at several stages of the pull, all on one sheet (`sheet.ts`);
  between stages the picture is drawn slightly longer, so it keeps up with the frame. They are the
  number, a painted steel plate (`specimen.ts`), and the bellows over the plunger (`bellows.ts`).
- Every picture keeps its own layer for good (`layers.tsx`). Making one at the moment of the tear makes
  Safari drop the others for a frame.
- After a change in the model redraw it with `pnpm --filter @geliospace/web tensile`;
  add `machine`, `frame`, `bellows` or `specimen` to redraw only that.

## Voice

Dry, specific and honest about what is broken: "2 tonne hoist, though we're not sure about the
2 tonnes". The [lore](https://lore.gelio.space) is the reference. No mission statements, no
"community of enthusiasts", no terminal cosplay.

- A guest should leave the page knowing what this place is, what people they will meet and what is
  expected of them. Say it with facts, not with words about community.
- One or two jokes per section at most, plain facts around them. A joke has to work for someone who
  has never read the chat; memes from the lore and the chat stay there.
- Funny because it is true: nothing invented, nothing exaggerated.
- The members' own words beat a polished retelling.
- The site speaks as "we", and that includes the members. Never "members say, but we".
- Guests are addressed politely ("вы" in Russian, "դուք" in Armenian).
- Each language is written the way people speak it, not translated word for word.
- No names or recognisable details of members without their consent.
