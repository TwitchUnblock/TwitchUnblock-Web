# Architecture

## The pieces

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="diagrams/system-dark.png">
  <img src="diagrams/system-light.png" alt="The site, the TV app and the extension talk to Twitch and Kick; video goes through the Worker or a relay">
</picture>

| Folder | What it is | Language |
|---|---|---|
| `client/` | The site's interface | React, TypeScript, Tailwind |
| `public/assets/js/` | The engine: player, chat, sources, saved data. The site and the TV app share it | JavaScript modules |
| `webos/` | The TV app's interface | JavaScript, no framework |
| `extension/` | Unblock Connect, which uses your twitch.tv session without handing it to the site | JavaScript |
| `worker.js` | The server: playback links, video proxy, backups, notices | Cloudflare Worker |
| `docker/`, `relay/` | The same server for your own machine, and the video relay | Node |

The site and the TV app also read public data and chat straight from Twitch. That line is left out of the drawing.

**Why video goes through a server.** Twitch's servers only answer requests that come from twitch.tv. The Worker, or a relay, asks for the video and passes it on.

**Why Kick doesn't.** Kick lives play in Kick's official embedded player. Its search, channels and chat come from public addresses.

## How a live starts

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="diagrams/live-dark.png">
  <img src="diagrams/live-light.png" alt="A channel opens, the engine asks for links, hls.js plays them, and a failed source gives way to the next">
</picture>

The order of the sources comes from the settings, and `/api/sources` can add or stop one without a release. The code is in `public/assets/js/api.js` (sources) and `player.js` (playback).

## From the code to each screen

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="diagrams/builds-dark.png">
  <img src="diagrams/builds-light.png" alt="client, webos and extension are built into the site, the TV packages and the browser extension">
</picture>

The host serves `public/` as it is, so built files are committed.

## Between React and the engine

React never touches the engine's DOM directly. Three files stand between them:

| File | Covers |
|---|---|
| `client/src/engine.ts` | Data, saved settings and history |
| `client/src/player/engine-player.ts` | The player |
| `client/src/chat/engine-chat.ts` | The chat |

A channel's login tells its site: Kick's carry a prefix. Use `isKick()` and `kickLogin()` from `client/src/kick.ts` and never compare the text yourself.

## Where data is kept

| Data | Place |
|---|---|
| Settings, history, progress, follows on the device | The browser (`store.js`) |
| Backups, usage count, notices | The Worker's D1 database |
| Your twitch.tv session | The extension, and the LG TV you connect from the iPhone app |
| Kick follows and pins | The browser only: they never reach the server |
