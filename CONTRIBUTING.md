# Contributing to Unblock

Thanks for helping. Bugs, ideas and translations count as much as code.

## Report a bug or share an idea

Use **Report a bug or suggest an idea** in the site's profile menu, or tell us on [Discord](https://discord.gg/cEsMRdxsVq). Say what you did, what happened, and your browser and device. Never share passwords, tokens or cookies.

## Quick start

You need [Bun](https://bun.sh) and [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/TwitchUnblock/TwitchUnblock-Web.git
cd TwitchUnblock-Web/client
bun install
bun run dev
```

Open `http://localhost:5173`. Prefer Docker, or need Twitch login? See [Development](docs/development.md).

## Send a change

1. Create a branch from `main`, such as `feat/clip-search` or `fix/chat-scroll`.
2. Make your change. The [conventions](docs/conventions.md) cover code, texts and design.
3. [Build](docs/development.md#build) what you changed and commit the result apart.
4. Run the checks from the main folder:

   ```bash
   node tools/check.mjs
   ```

5. Open a pull request: what changes, how to test it, and a screenshot if it looks different.

Write commits like `fix: keep the chat scrolled to the newest message` ([format](docs/conventions.md#commits)).

## Translate

Unblock speaks French, English, Spanish, Italian, Russian, Traditional Chinese and Arabic. If a text sounds wrong in yours, tell us or [correct it](docs/conventions.md#texts-people-read).

By taking part, you agree to the [code of conduct](CODE_OF_CONDUCT.md).
