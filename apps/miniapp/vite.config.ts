import { defineConfig } from 'vite';

export default defineConfig({
  // `pnpm dev` here asks the bot that runs next to it.
  server: { proxy: { '/api': 'http://127.0.0.1:3010' } },
  // Telegram runs the app in the web view of the phone, which on older ones is not the newest.
  build: { target: ['chrome111', 'safari16.4'] },
});
