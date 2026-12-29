# Development

## Set up

You need [Bun](https://bun.sh) and [Node.js](https://nodejs.org) 22 or newer.

```bash
cd client
bun install
bun run dev
```

Open `http://localhost:5173`. The site uses the project's server for playback, so there is nothing else to start.

Some things need extra setup on localhost:

| To try | Do this |
|---|---|
| Twitch sign-in | Create an app in the [Twitch console](https://dev.twitch.tv/console) with `http://localhost:5173/` as its redirect address, and put `VITE_TWITCH_CLIENT_ID=…` in `client/.env.local` |
| Kick sign-in | Put `KICK_CLIENT_ID=…` and `KICK_CLIENT_SECRET=…` in the same file. They stay on your computer |
| The extension | Follow [its install guide](../extension/INSTALL.md) to load the `extension/` folder |

## Build

| You changed | Run | Commit |
|---|---|---|
| `client/` | `cd client && bun run build` | `public/index.html`, `public/assets/app/` |
| `webos/src/` | `node tools/build-webos.mjs --site` | `public/tv/` |
| `public/assets/js/` | Both | Both |
| An inline script in a page | `node tools/csp-check.mjs --fix`, then build | The page |

The TV build needs esbuild: `npm install --global esbuild@0.28.2`.

## Check

```bash
node tools/check.mjs
```

It runs every check at once, in under a minute, and prints what failed. Add names to run only some: `node tools/check.mjs csp apps`. The checks use invented answers, so they never reach Twitch, Kick or our servers.

For the interface, also run:

```bash
cd client && bun run lint && bun run build
```

Then open the page and look at it: on a phone's width, in the light theme and in Arabic, which reads from right to left.

## Docker

| Goal | Command |
|---|---|
| Host Unblock | `docker compose up -d`, then `http://localhost:8787` |
| Work without installing Bun | `docker compose -f docker-compose.dev.yml up client`, then `http://localhost:5173` |
| Try your own server and image | `docker compose -f docker-compose.dev.yml up --build server`, then `http://localhost:8788` |

`docker-compose.yml` downloads the published image. `docker-compose.dev.yml` uses the code in this folder.

## When something fails

| You see | Cause |
|---|---|
| The page is blank and the console names the Content Security Policy | An inline script changed: `node tools/csp-check.mjs --fix` |
| Your change shows on localhost but not in `public/` | The build is missing |
| The relay refuses the video on localhost | It only answers known sites. The other sources still play |
| The TV app opens to a black screen | Syntax or CSS newer than Chromium 79. See [TVs](tv.md) |
