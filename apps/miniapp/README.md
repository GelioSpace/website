# The app inside Telegram

One screen on React and Vite: whether the hangar is open, "coming today" with a time and a reason, and for
residents who is there, checking in and opening for guests. The [bot](../bot/README.md#the-app) hands it out
and answers it. `src/contract.ts` is what the two say to each other; the bot imports it from here.

- It works only inside Telegram, which tells it who the person is. An ordinary browser gets a line saying so.
- Colours come from the person's Telegram theme (`src/styles.css`). Only "open for guests" is ours.
- The texts are in `messages`, one file per language. The language is the one set in Telegram.
- Telegram's own script is loaded from telegram.org, as Telegram asks. `src/telegram.ts` describes the part
  we use. Do not add another SDK next to it: the two get in each other's way.

## Seeing it on a phone

Telegram opens only https, so a tunnel is needed. Use a bot of your own from @BotFather, not the real one.

```sh
pnpm --filter @geliospace/miniapp build
cloudflared tunnel --url http://localhost:3010   # prints an address: put it into apps/bot/.env as APP_URL
pnpm --filter @geliospace/bot dev                # then send /start to your bot
```

`pnpm --filter @geliospace/miniapp dev` serves the app with reloading and passes `/api` to that bot. To look
into the app on a phone, see [Telegram's debug mode](https://core.telegram.org/bots/webapps#debug-mode-for-mini-apps).
