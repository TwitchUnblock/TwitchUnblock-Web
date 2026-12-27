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
| `webos/` | The TV app |
| `worker.js` | The server |

[Architecture](docs/architecture.md) shows how they fit together, and [Development](docs/development.md) covers sign-in, Docker and common problems.

## Make a change

1. Start a branch from `main`, such as `feat/clip-search` or `fix/chat-scroll`.
2. Keep each commit to one change.
3. Follow the [conventions](docs/conventions.md) for code, comments, texts and design.
4. [Build what you changed](docs/development.md#build) and commit the result apart.
5. Run the checks:

   ```bash
   node tools/check.mjs
   ```

6. Open a pull request that says what changes for people and how to test it. Add screenshots if it changes how something looks.

Commit messages follow [Conventional Commits](docs/conventions.md#commits), such as `fix: keep the chat scrolled to the newest message`.

## Translate

The site speaks French, English, Spanish, Italian, Russian, Traditional Chinese and Arabic. If a text sounds wrong in yours, tell us or [correct it](docs/conventions.md#texts-people-read).

By taking part, you agree to the [code of conduct](CODE_OF_CONDUCT.md).
