# Contributing

Thanks for wanting to help. Small fixes go straight to a pull request. For anything bigger, ask in the
[space's chat](https://t.me/hackthesun) or open an issue first, so nobody does the same work twice.

## Making a change

1. Get it running locally as the [README](README.md#run-it) says.
2. Make the change on a branch and run `pnpm check`. CI runs the same and also builds the containers.
3. Open a pull request against `main`. Say what changed and why; a screenshot helps for anything visible.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org):
`fix(bot): answer /who in topics`, `docs(deploy): …`. One commit, one change.

A merged pull request goes live within minutes, so `main` must always be ready to run.

## Code

- TypeScript is strict and the linter fails on warnings. Fix what it says instead of turning it off; if
  it really is wrong, turn it off for that line and write why.
- An error is reported, not hidden. No empty `catch`, no made-up default that only keeps things from
  crashing.
- Tests sit next to the file they test, as `name.test.ts`.
- Code, comments and commit messages are in English.

## Keep every host working

The same build runs in a container, on Cloudflare Workers and on Vercel. So:

- No `proxy.ts`. OpenNext supports it only experimentally. The language is picked in
  `apps/web/src/app/route.ts`.
- No host-only APIs (Vercel KV, Cloudflare bindings) in page code. `apps/web/src/lib/site-data.ts` is the
  one place that knows where the database is.
- Security headers go in `apps/web/next.config.ts`, not into the host's settings.
- `node scripts/smoke.ts <url>` checks a running site the same way wherever it runs.

## Dependencies

pnpm installs only releases older than a day, and Dependabot proposes updates once a week, a week after
they come out. If you need something newer, say why in the pull request. New packages should earn their
place: check what they pull in.

## Texts on the site

The texts are in `apps/web/messages`, one file per language. Change all three, or say in the pull request
which language still needs it.

How the site speaks: dry, specific and honest about what is broken, as in "2 tonne hoist, though we're
not sure about the 2 tonnes". The [lore](https://lore.gelio.space) is the reference.

- A guest should leave the page knowing what this place is, who they will meet and what is expected of
  them. Say it with facts, not with words about community. No mission statements, no "community of
  enthusiasts", no terminal cosplay.
- One or two jokes per section at most, plain facts around them. A joke has to work for someone who has
  never read the chat; memes from the lore and the chat stay there.
- Funny because it is true: nothing invented, nothing exaggerated.
- The members' own words beat a polished retelling.
- The site speaks as "we", and that includes the members. Never "members say, but we".
- Guests are addressed politely ("вы" in Russian, "դուք" in Armenian).
- Each language is written the way people speak it, not translated word for word.

## Photos and people

- No names or recognisable details of members without their consent. The same goes for faces in photos.
- Photos are committed at the size they are shown; each host resizes images its own way. No readable
  number plates.
- Photos are not under the code's license; see [the README](README.md#license).
