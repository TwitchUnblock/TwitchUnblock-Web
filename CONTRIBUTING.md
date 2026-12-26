# Contributing to Unblock

Thanks for helping. You don't need to write code: reports, ideas and translations count too.

## Report a bug or suggest an idea

Use **Report a bug or suggest an idea** in the site's profile menu, or tell us on [Discord](https://discord.gg/cEsMRdxsVq). Say what you did, what happened and what you expected, with your browser and device. Never share passwords, tokens or cookies.

## Run it

You need [Bun](https://bun.sh) and [Node.js](https://nodejs.org) 22 or newer.

```bash
cd client
bun install
bun run dev
```

Then open `http://localhost:5173`.

| Folder | What's inside |
|---|---|
| `client/` | The interface, in React and TypeScript |
| `public/assets/js/` | The player, the chat and the API, shared with the TV app |
| `extension/` | Unblock Connect |
| `webos/` | The LG TV app |
| `worker.js` | The server |

The [repository layout](DOCUMENTATION.md#repository-layout) covers the rest.

## Make a change

1. Start a branch from `main`, such as `feat/clip-search` or `fix/chat-scroll`.
2. Keep each commit to one change.
3. If you touched the interface, build it and commit the result apart:

   ```bash
   cd client && bun run build
   ```

4. Run the checks for what you changed:

   ```bash
   node extension/tests/run.mjs
   node tools/csp-check.mjs
   ```

5. Open a pull request that says what changes for people and how to test it. Add screenshots if it changes how something looks.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org), in English, up to 72 characters:

```
feat: add a switch for the mini player
fix: keep the chat scrolled to the newest message
docs: describe the extension window
```

Types: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore` and `ci`.

## Texts and translations

- Short sentences that say what something does, in sentence case.
- "We", never "I".
- A new text needs the site's 7 languages: French, English, Spanish, Italian, Russian, Traditional Chinese and Arabic. If you don't speak one, say so in the pull request.

By taking part, you agree to the [code of conduct](CODE_OF_CONDUCT.md).
