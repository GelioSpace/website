# Running it on a server

Every push to `main` is checked on GitHub, built into images, one for each app, and marked as the live release. The
server asks for a new release every two minutes and starts it. Updating needs a push, not access to the
server, and GitHub has no key to the server either.

## Once, on the server

Any Linux with Docker and its compose plugin will do. All of this as root.

1. Put [compose.yaml](../compose.yaml) and [update.sh](update.sh) into `/srv/geliospace`. Nothing else of
   the repository is needed.
2. Let root download the images. While they are private, this takes a GitHub token (classic) with only
   the `read:packages` right, from somebody who can read this repository:

   ```sh
   docker login ghcr.io --username <github name>   # asks for the token
   ```

3. Run `/srv/geliospace/update.sh`. The website answers on `127.0.0.1:3000`. If that port is taken, put
   `WEB_PORT=3001` into `/srv/geliospace/.env` and change it in the Caddyfile too.
4. Let it run by itself. With cron, in `/etc/cron.d/geliospace`:

   ```
   PATH=/usr/local/bin:/usr/bin:/bin
   */2 * * * * root flock -n /run/geliospace.lock /srv/geliospace/update.sh 2>&1 | logger -t geliospace
   ```

   On NixOS, as geliofront is, copy [geliospace.nix](geliospace.nix) to `modules/` of GelioSpace/infra
   instead, import it in the `configuration.nix` of the node and deploy as usual.

   Either way `journalctl -t geliospace` or `journalctl -u geliospace` shows how it went.

5. Point the web server at it. For Caddy take [Caddyfile](Caddyfile), with the right domain.

Next to the website runs the clock. It needs nothing to start; it looks after the database, and given
Home Assistant (see the table below) it also brings the temperature for the website.

### Secrets

A secret is a file of its own in `/srv/geliospace/secrets/<app>/`, named as in the table below: only the
value, nothing else in it. The app sees the folder read-only and nothing else does, while a variable
would show in `docker inspect` and in everything the process starts. The containers run as user 65532,
so the files belong to it:

```sh
mkdir -p /srv/geliospace/secrets/bot
nano /srv/geliospace/secrets/bot/bot_token   # paste the token, save
chown -R 65532 /srv/geliospace/secrets && chmod -R go= /srv/geliospace/secrets
```

The apps read them when they start, so after changing one restart the app:
`docker compose -f /srv/geliospace/compose.yaml restart bot`.

### The bot

It stays off until it has a token. Put the token into `secrets/bot/bot_token` as above and the other
keys into `/srv/geliospace/bot.env`, see the table below. Then:

```sh
echo COMPOSE_PROFILES=bot >> /srv/geliospace/.env
/srv/geliospace/update.sh
```

### The database

It is the volume `geliospace_database`, on the disk `/var/lib/docker/volumes/geliospace_database/_data`.
The clock puts a copy into `backups` there once a day, keeps seven, and keeps one more from before the
last change of the tables. Who was in the hangar is left out of the copies on purpose.

**They have to leave the server too**, or they die with its disk. Include `backups` in whatever the server
is backed up with; on Hetzner Cloud switching on Backups is enough, unless Docker lives on a separate
Volume. Back up the copies rather than `geliospace.db`: a file copied while it is written to may be broken.

To go back to a copy, all at once, because the timer starts stopped containers again:

```sh
cd /var/lib/docker/volumes/geliospace_database/_data && ls backups
docker compose -f /srv/geliospace/compose.yaml stop &&
  rm -f geliospace.db-journal && cp backups/2026-12-20.db geliospace.db &&
  chown 65532:65532 geliospace.db && /srv/geliospace/update.sh
```

## Keys and settings

| Name               | Where on the server or elsewhere | What                                                                        |
| ------------------ | -------------------------------- | --------------------------------------------------------------------------- |
| `BOT_TOKEN`        | file `secrets/bot/bot_token`     | Secret. From @BotFather                                                     |
| `SUPERADMIN_IDS`   | `bot.env`                        | Telegram ids with commas between them, not usernames                        |
| `HASS_HOST`        | `clock.env`                      | Home Assistant, only the name: no `https://`. Optional, for the temperature |
| `HASS_TOKEN`       | file `secrets/clock/hass_token`  | Secret. Token of the Home Assistant user `website`                          |
| `COMPOSE_PROFILES` | `.env`                           | `bot` turns the bot on                                                      |
| `WEB_PORT`         | `.env`                           | Only if 3000 is taken                                                       |
| GitHub token       | `docker login`                   | Secret. Only while the images are private                                   |
| `SITE_URL`         | GitHub, repository variables     | Address of the website, after the launch                                    |

`.env` is read by Docker Compose itself and does not reach the apps; `bot.env` and `clock.env` do. All
of them are files on purpose: the timer starts the apps again with what lies there, so a variable typed
into the shell would be gone on its next run.

The website itself has no secrets, and GitHub needs none from us. After a change in `.env`, `clock.env` or
`bot.env` run `update.sh` or wait two minutes. Secrets never go into the repository or a chat: hand them over
through a password manager or a one-time link.

When developing, all the keys, secrets too, go into `apps/clock/.env` and `apps/bot/.env`, with another
bot's token.

## Every day, without the server

- **Update:** push to `main`. Nothing goes live if a check fails. Every Monday the same happens by itself,
  for the security fixes of Node and Debian.
- **What is running:** `/version` on the website shows the commit. Set the repository variable `SITE_URL`
  (`https://gelio.space`) after the launch, and the `release` job turns red if the server has not taken
  the release in ten minutes.
- **Go back:** Actions, `release`, Run workflow, with the full hash of an earlier release. The next push
  to `main` goes live again as usual, so revert the bad change before it. The database does not go back:
  a migration must leave the previous release working.

Somebody with access to the server is still needed for the secrets, `clock.env` and `bot.env`, for a change in `compose.yaml` and for
the logs (`docker compose logs` in `/srv/geliospace`).

Whoever can push to `main` decides what runs in these containers, but not what they may touch on the
server: that is in the files that lie there, and a push does not change them.

## One more app

Add a stage to the `Dockerfile` and a service with `image: ghcr.io/geliospace/<name>:${RELEASE:-live}` to
`compose.yaml`. GitHub then builds and releases it with the others. The server runs it once the new
`compose.yaml` is copied there.

## Without GitHub

`docker compose up -d --build` in a clone of the repository builds and starts the same thing.
