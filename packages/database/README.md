# The database

One SQLite database for all the apps: a file on our own server, D1 on Cloudflare Workers. The keeper owns
it and alone migrates and copies it. The keeper and the bot write, each into its own tables; the website
only reads.

- The tables are described in `src/schema.ts` with Drizzle, and the types come from there.
- After a change run `pnpm migration --name what_changed` here and add `STRICT` to every new table in the
  file it writes: Drizzle cannot, and without it SQLite would take text where the types promise a number.
  A test compares the migrations with the schema and catches both mistakes.
- The website gets only what `src/site` gives out, because the tables hold names and invite links.
- On our own server the keeper copies the database once a day (`src/backup.ts`). Restoring a copy is in
  [deploy/README.md](../../deploy/README.md#the-database).
- Drizzle is pinned to a release candidate of 1.0, the first version with a driver for Node's own SQLite.
