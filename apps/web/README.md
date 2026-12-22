# The website

Next.js with next-intl, Tailwind and shadcn (Base UI). `pnpm --filter @geliospace/web dev` starts it on
http://localhost:3000. The pages are prerendered; the texts are in `messages`, one file per language.

## What the first screen asks the server

`/now.json` says whether the hangar is open and how warm it is (`src/components/home/now.tsx`). The
pages themselves are prerendered, so without an answer they keep the advice that is true on any day.

The website only reads the database, and only what `packages/database/src/site` gives out: the tables
hold names and invite links, and the linter keeps it from importing anything else. It has to work with
no database at all, because the keeper may not have run yet and Vercel has none. A sensor silent for an
hour is not shown.

## Without a browser

- The page works in lynx and w3m as it is: all the text is in the HTML, in reading order.
- `curl gelio.space` gets one screen of text instead of a redirect (`src/terminal`), and `/en/txt`,
  `/ru/txt` and `/hy/txt` show the same in any program.
- curl starts with plain `http://` and does not follow redirects. A host that sends everything to HTTPS
  answers it with nothing, so `deploy/Caddyfile` makes an exception for curl. Elsewhere leave
  `http://gelio.space/` without that redirect, or tell people `curl -L`.

## Being found

- `src/seo`: titles, link previews and structured data. Structured data repeats only what the page says.
- `/spaceapi.json` is the entry for the [SpaceAPI](https://spaceapi.io) directory of hackerspaces. It
  also says whether the hangar is open and how warm it is, the same as the first screen.
- Preview pictures are committed, because the hosts have no browser to draw them with. When they fall
  behind the timeline, the titles or the photo, `pnpm check` fails; redraw them with
  `pnpm --filter @geliospace/web og` (needs Google Chrome).
- No `llms.txt`: Google says it does nothing. Facts go into the visible text instead.

## The walking map

`src/components/home/directions/map/data.json` is cut out of OpenStreetMap once and committed:
`pnpm --filter @geliospace/web route` refreshes it. Visitors' browsers ask no map or routing service for
anything, and the position of a visitor who asks to be led stays in their browser.

Next to the map are photos of the stretch from the gate to the hangar (`directions/walk`). `shots.ts`
says where each was taken and which way the camera looked, so the map can show it, and so the right photo
comes up by itself while the map leads a person. To replace a photo, put a 4:3 picture without readable
number plates into `src/images/walk` and correct its line there.

## The hoist on the first photo

Whoever takes the remote can drive the real hoist around the photo (`src/components/home/hoist`).

- `camera.ts` is the camera that took the photo, worked out from the straight lines in it. It turns
  metres in the hangar into pixels, so a new photo needs new numbers there.
- `physics.ts` swings the hook and `cable/physics.ts` the cable of the remote, both with `solver.ts`.
  They know nothing about the picture and are tested without it.
- The hoist itself is a model of the one in the hangar, a Balkancar T10442 of 1982, two tonnes, with
  sizes from the factory table. It and the remote are rendered once, and the pictures are committed.
  After a change in `render` redraw them with `pnpm --filter @geliospace/web crane` or `remote` (needs a
  Mac with Google Chrome, a few minutes each). `crane/picture.ts` lays the pictures over a rough body, so
  the hoist turns as it rides.
- `src/images/hoist` holds what was cut out of the photo and what was painted in behind it. The pieces
  load only when someone presses the button, and giving the remote back shows the untouched photo.

## The 404 page

Our tensile machine, an R-50, tears the number apart (`src/components/tensile`). The load indicator stays
at zero because the real one does not work; when it is repaired, the joke has to change.

- `machine.ts` holds the sizes and the camera, shared with the model in `render/tensile`. The camera is
  infinitely far away, so the moving part is one picture that slides up behind the crosshead.
- Parts that change their shape are drawn at several stages of the pull, all on one sheet (`sheet.ts`);
  between stages the picture is drawn slightly longer, so it keeps up with the frame. They are the
  number, a painted steel plate (`specimen.ts`), and the bellows over the plunger (`bellows.ts`).
- Every picture keeps its own layer for good (`layers.tsx`). Making one at the moment of the tear makes
  Safari drop the others for a frame.
- After a change in the model redraw it with `pnpm --filter @geliospace/web tensile`; add `machine`,
  `frame`, `bellows` or `specimen` to redraw only that.
