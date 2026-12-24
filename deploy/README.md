# Running it on a server

GitHub checks every push to `main`, builds an image for each app and marks it as the live release. The
server checks for a new release every two minutes and starts it. So updating takes a push, not access to
the server, and GitHub holds no key to the server.

What runs:

- **web**, the website. Always on.
- **keeper** looks after the database and fetches the temperature. Always on, needs no settings.
- **bot**, the Telegram bot. Off until it is given a token.

## First time

Any Linux with Docker and its compose plugin. Everything as root.

1. Put [compose.yaml](../compose.yaml) and [update.sh](update.sh) into `/srv/geliospace`. Nothing else
   from the repository is needed. The keeper makes the folder `data` there by itself.

2. Log in to GitHub's image registry. While the images are private, this needs a GitHub token (classic)
   with only the `read:packages` right, from somebody who can read this repository:

   ```sh
   docker login ghcr.io --username <github name>   # asks for the token
   ```

   Sadly, a personal token is the only key GitHub's registry takes for now: there is no read-only key
   for an organisation. To keep the server from depending on one person, the token can come from a
   separate GitHub account made for the server, with read access to this repository only. Make the
   token without an expiry date, or the server quietly stops updating when it runs out.

3. Start it and check:

   ```sh
   /srv/geliospace/update.sh
   curl -sI http://127.0.0.1:3000/en | head -1   # HTTP/1.1 200 OK
   ```

   If port 3000 is taken, put `WEB_PORT=3001` into `/srv/geliospace/.env` and use 3001 below.

4. Make it update by itself. With cron, in `/etc/cron.d/geliospace`:

   ```
   PATH=/usr/local/bin:/usr/bin:/bin
   */2 * * * * root flock -n /run/geliospace.lock /srv/geliospace/update.sh 2>&1 | logger -t geliospace
   ```

   On NixOS (geliofront is one) skip cron: copy [geliospace.nix](geliospace.nix) into `modules/` of
   GelioSpace/infra, import it in the node's `configuration.nix` and deploy as usual. It runs the same
   `update.sh` every two minutes as a systemd timer.

5. Point the web server at `127.0.0.1:3000`. For Caddy add [Caddyfile](Caddyfile) with the right domain
   to the server's Caddyfile. On geliofront that is `/var/lib/caddy/Caddyfile`, applied with
   `systemctl reload caddy`; on a NixOS with Caddy configured in Nix, put it into
   `services.caddy.extraConfig`.

The website is up now. The temperature and the bot are optional, see below.

## Secrets

A secret is a file of its own, holding only the value, in `/srv/geliospace/secrets/<app>/`. Each app sees
its own folder, read-only. Unlike a variable, a file does not show in `docker inspect`. The apps run as
user 65532, so after adding a file give the folder to that user:

```sh
chown -R 65532 /srv/geliospace/secrets && chmod -R go= /srv/geliospace/secrets
```

Hand secrets over through a password manager or a one-time link, never through a chat or the repository.

## The temperature

The website shows the temperature in the hangar if the keeper can read it from Home Assistant:

```sh
cd /srv/geliospace
echo HASS_HOST=home.example.org > keeper.env   # only the name, no https://
mkdir -p secrets/keeper
nano secrets/keeper/hass_token                 # paste the token, save
chown -R 65532 secrets && chmod -R go= secrets
./update.sh
```

The token belongs to the Home Assistant user `website`, who may only read: see
[apps/keeper](../apps/keeper/README.md#the-temperature).

## The bot

```sh
cd /srv/geliospace
echo SUPERADMIN_IDS=123456789,987654321 > bot.env   # Telegram ids of the superadmins, not usernames
mkdir -p secrets/bot
nano secrets/bot/bot_token                          # the token from @BotFather
chown -R 65532 secrets && chmod -R go= secrets
echo COMPOSE_PROFILES=bot >> .env
./update.sh
```

Then set it up in Telegram, see [apps/bot](../apps/bot/README.md#what-it-does).

### The app

The bot also has an app that opens inside Telegram. The bot hands it out itself, so it needs an address of
its own, with HTTPS:

1. Point `app.gelio.space` at the server in DNS.
2. If `compose.yaml` on the server has no `APP_PORT` in it yet, copy the new one, see
   [Updating](#updating).
3. Add the part for `app.gelio.space` from [Caddyfile](Caddyfile) to the server's Caddyfile and reload
   Caddy.
4. Tell the bot its address and check:

   ```sh
   cd /srv/geliospace
   echo APP_URL=https://app.gelio.space >> bot.env
   ./update.sh
   curl -sI https://app.gelio.space | head -1   # HTTP/2 200
   ```

   The button "Open the app" is now in private chats with the bot.

5. For the button on the board, which has to work in a group: in @BotFather set up the bot's
   Main Mini App with the same address. Then `docker compose restart bot`, because the
   bot asks Telegram about itself only when it starts. The button comes with the next change on the board,
   or at once with `/board`.

## All settings

Paths are inside `/srv/geliospace`.

| Name               | Where                            | What                                         |
| ------------------ | -------------------------------- | -------------------------------------------- |
| `BOT_TOKEN`        | file `secrets/bot/bot_token`     | Secret. From @BotFather                      |
| `SUPERADMIN_IDS`   | `bot.env`                        | Telegram ids, separated by commas            |
| `APP_URL`          | `bot.env`                        | The app's address, with `https://`           |
| `HASS_HOST`        | `keeper.env`                     | Home Assistant's address, without `https://` |
| `HASS_TOKEN`       | file `secrets/keeper/hass_token` | Secret. Token of the user `website`          |
| `COMPOSE_PROFILES` | `.env`                           | `bot` turns the bot on                       |
| `WEB_PORT`         | `.env`                           | Only if port 3000 is taken                   |
| `APP_PORT`         | `.env`                           | Only if port 3010 is taken                   |
| GitHub token       | `docker login`                   | Secret. Only while the images are private    |
| `SITE_URL`         | GitHub, repository variables     | The website's address, after the launch      |

After a change:

- in `.env`, `bot.env` or `keeper.env`: run `./update.sh`, or wait two minutes;
- in a secret file only: `docker compose restart keeper` (or `bot`) in `/srv/geliospace`. The apps read
  secrets only when they start.

`HASS_HOST`, `HASS_TOKEN`, `SUPERADMIN_IDS` and `BOT_TOKEN` may also all go into `.env`, which is handy with
Dockge. `keeper.env` and `bot.env` win over it. But then the keeper and the bot both see everything in
`.env`, and it shows in `docker inspect`, so separate files are safer for the secrets. Give each secret in
one place only, or the app will not start, and keep the file to yourself: `chmod 600 .env`.

Everything is in files on purpose. The timer starts the apps with what is in these files, so a variable
typed into the shell would be lost on its next run.

When developing, all of these, secrets included, go into `apps/keeper/.env` and `apps/bot/.env`. Use another
bot's token there.

## The database

It lives in `/srv/geliospace/data`. Once a day the keeper puts a copy into `backups` there and keeps the
last seven, plus one made before the last change of the tables. The copies leave out who was in the
hangar, on purpose.

### Backups and restore

**The copies have to leave the server too**, or a dead disk takes them along. Include `backups` in the
server's backups. On Hetzner Cloud turning on Backups is enough, unless Docker lives on a separate Volume.
Back up the copies, not `geliospace.db`: a file copied while it is written to may be broken.

To restore a copy, first disable the cron entry or stop `geliospace.timer` and wait for any update to
finish. Pick a date in `backups` and stop all services before replacing the database:

```sh
cd /srv/geliospace &&
ls data/backups &&
docker compose --profile '*' stop &&
rm -f data/geliospace.db-journal data/geliospace.db-wal data/geliospace.db-shm &&
cp data/backups/2026-12-20.db data/geliospace.db &&
chown 65532:65532 data/geliospace.db &&
./update.sh
```

Check the services and database before re-enabling the timer.

## Day to day, without the server

- **Update:** push to `main`. If a check fails, nothing goes live. Only the apps whose files changed are
  restarted; a change to the README restarts nothing. Every Monday all images are built afresh and go
  out by themselves, to pick up security fixes in Node and Debian.
- **What is running:** `/version` on the website shows the commit its image was built from: an older
  one if the website has not changed since. After the launch set the repository variable `SITE_URL` to
  `https://gelio.space`, and the `release` job turns red if the server has not taken the release within
  ten minutes.
- **Roll back:** Actions, `release`, Run workflow, with the full hash of an earlier commit. The next push to
  `main` goes live as usual, so revert the bad change first. The database is not rolled back, so a
  migration must keep the previous release working.

## Updating

The apps update by themselves after a push to `main`, see above. Two cases need a person.

**`compose.yaml` or `update.sh` has changed.** A push does not change them on the server. Wait until the
`release` job is green, so that the images the new files name exist. Then, in an up-to-date clone:

```sh
scp compose.yaml deploy/update.sh root@<server>:/srv/geliospace/
ssh root@<server> 'cd /srv/geliospace && docker compose config --quiet && ./update.sh'
```

`docker compose config` stops there if the new file has a mistake. The settings, secrets and database stay
as they are.

**The server builds from a clone**, as in [Without GitHub](#without-github). Nothing updates it by itself.
In the clone:

```sh
git pull --ff-only
docker compose up -d --build   # with the bot: docker compose --profile bot up -d --build
```

## When something is wrong

```sh
cd /srv/geliospace
docker compose ps                   # what runs, and whether it is healthy
docker compose logs --tail 50 web   # or keeper, bot
journalctl -t geliospace            # what the timer did (journalctl -u geliospace on NixOS)
```

## Who can change what

Anyone who can push to `main` decides what runs in the containers. What the containers may touch on the
server is set by the files in `/srv/geliospace`, and a push does not change them. So a person with access
to the server is still needed for the secrets, `.env` files, a new `compose.yaml` and the logs.

## One more app

Add a stage to the `Dockerfile` and a service with `image: ghcr.io/geliospace/<name>:${RELEASE:-live}` to
`compose.yaml`. GitHub then builds and releases it with the others. The server starts it once the new
`compose.yaml` is copied there.

## Without GitHub

In a clone of the repository this builds and starts the same thing:

```sh
docker compose up -d --build
```
