# The bot

A Telegram bot on grammY that knows who is in the hangar. `src/bot.ts` is the bot; `src/polling.ts` and
`src/worker.ts` are two ways to run it. Locally `pnpm --filter @geliospace/bot dev` starts it with
polling, after the keeper has created the database.

## What it does

Everyone can say `/coming`, `/bye`, and ask `/who`. `/coming` takes a time the way people write it
(`к 8`, `полвосьмого`, `через пару часов`, `quarter to eight`, `8-ին`) and what they come for: `/coming к 21 паять`. The
words for each language are in `src/presence/plan/`. The board is only about today, until 5 in the
morning, so "завтра к 8" is turned
down. There is no library for this: chrono-node, the best known one, has no Armenian and does not read
"к 8" or "полвосьмого". Residents also have `/here`, which reads times the same way (`до 22`, `на 2 часа`, `for 2h`), and `/open`, and all of it is on buttons. `/in`, `/going` and `/out` work as `/here`, `/coming` and `/bye`,
for people used to those names from other bots.

On start the bot publishes its description and the common command menu in every language. A resident or
superadmin gets their own menu in private, with `/here`, `/open` and `/close` (and `/residents`), when
they open the bot, when they are added, and at every start. Anything the bot does not understand in
private is answered with the buttons; in a group it keeps quiet.

- Superadmins are the Telegram ids in `SUPERADMIN_IDS`. They keep the list of residents with
  `/residents` in private. The list lives in the database, and the residents' chat follows it.
- To set the bot up, a superadmin makes it an administrator and writes `/board` in the public chat (right
  to pin) and `/link` in the residents' chat (rights to invite and ban). In a chat with topics the board
  appears in the topic where it was asked for.
- In a group `/who`, `/when`, `/where` and `/help`, picked from the menu, are seen only by the person who
  sent them, and so is the answer, in their language and with their buttons. If Telegram sends the command
  as a usual message, the answer is a usual message too. `/coming` and `/bye` stay public: that somebody is
  coming is news for the chat.
- In private the bot speaks the language of the person's Telegram. In a chat it does the same until a
  superadmin writes `/language` there and picks one for everybody: answers, greetings, the command menu
  and the board. Pop-ups stay in the language of whoever pressed the button. A board whose chat has no
  language set speaks Russian.
- A sticker at the door with `t.me/<bot>?start=here` checks a resident in and tells a guest whether
  anyone is inside. One inside, by the way out, with `t.me/<bot>?start=bye`, checks out. A resident
  gets both with `/qr` in private: in colour for a print shop, and an A4 sheet of six in black and
  white for an ordinary printer. The bot draws the codes from its own name into the pictures in
  `stickers/`. To change the pictures, edit `stickers/make.py` and run it as its first lines say.
- A quarter of an hour before a resident's mark runs out, the bot asks them in private whether they are
  still there: two more hours, or checked out. Once a mark.
- "Tell me when it opens" on the board or in private: the bot writes to that person once, in private,
  when a resident opens for guests, and forgets the wish. It lasts until 5 in the morning. Someone who
  has never opened the bot is sent there first, since a bot may not write first.
- Being there and being open for guests are two different things. Closing for guests checks nobody out,
  and when the last person leaves, it closes by itself. The residents answer for guests together; the bot
  only records who opened and when, and shows it to residents.
- On Sundays at 11:00 the bot writes once under the board, without a sound: from 15:00 to 22:00 somebody
  is usually in, the board shows who is coming, and residents who are coming should say so with
  `/coming`. The open day is not a promise, so the board never opens for guests by itself.
- Names are shown only in the residents' chat and to residents in private or in a pop-up. Everyone else
  learns how many are coming, whether somebody is there, and the earliest time a resident named, so a
  guest knows when to set off, with up to three residents' reasons. A guest's own time and words are left
  out: a guest at the gate lets nobody in, and anyone could write anything onto the pinned message. How
  long somebody stays is not shown.
- Nobody is tracked: people check in themselves, marks expire, expired marks are deleted.

## The app

With `APP_URL` set, the bot also hands out [the app](../miniapp) that opens inside Telegram, and answers
what it asks (`src/miniapp`). Commands, buttons and the app all go through `src/presence/actions.ts`, so
the rules are written once.

- Every request carries `initData`, which Telegram signs with the bot's token. The bot checks the
  signature, turns it down after a day, and looks up each time whether the person is a resident.
- The app shows no more than the bot tells the same person: a guest gets no names.
- In private the button opens the app itself. Telegram refuses such a button in groups, so on the board it
  is a link, and only after the app is set up in @BotFather: see
  [deploy/README.md](../../deploy/README.md#the-app).

## On Cloudflare Workers

Create the D1 database first, as [the keeper](../keeper/README.md#on-cloudflare-workers) says. Then, in
this folder:

```sh
pnpm wrangler secret put BOT_TOKEN        # and WEBHOOK_SECRET, SUPERADMIN_IDS
pnpm deploy:worker
pnpm webhook:set                          # points Telegram at the worker
```

For the app add its address, which is the worker's own, as the variable `APP_URL`.

`webhook:set` reads `BOT_TOKEN`, `WEBHOOK_URL` and `WEBHOOK_SECRET` from `.env`.
