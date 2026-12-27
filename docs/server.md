# Server and deployment

How the server works, what it protects and counts, and how the official one is deployed. To run your own copy, start with [Self-hosting](self-hosting.md).

## Repository layout

```
client/              Source of the interface (React, TypeScript, Tailwind), built into public/ (see Interface)
public/              The website, served as-is by Cloudflare Pages (no build step on the server)
  index.html         The interface, built from client/index.html: don't edit it here
  apps.html          Apps page (/apps): features, a phone to tour the app, install on each device
  assets/
    app/             The interface's script and styles, built from client/: don't edit them here
    js/
      player.js      Video player (hls.js)
      multi.js       Multi-live: up to nine lives and VODs side by side
      download.js    Download a VOD or a part of it
      api.js         Worker, Helix and GQL access — configuration at the top
      proxytoken.js  Proxy session token: added to our servers' /api/proxy addresses, kept on the device, renewed before it expires
      usage.js       Anonymous usage count
      i18n.js        Translations (Russian in i18n-ru.js, Traditional Chinese in i18n-zh-Hant.js, Italian in i18n-it.js, Arabic in i18n-ar.js)
      store.js       History, progress, preferences (localStorage)
      util.js        Escaping, formatting, icons
      icons-keyline.js  The icons' drawings (Keyline, MIT), used by util.js
      connect.js     Unblock Connect: bridge to the browser extension
      hq.js          Higher qualities (1440p+) through the extension, ad-break fallback
      journal.js     Detailed log (setting), page requests, “Page frozen” watch, “Page stopped on screen” heartbeat
      silence.js     VODs with no sound on Twitch (empty audio track): the probe
      slowrelay.js   Video relay too slow for a VOD: the detection (two segments in a row slower than their length), noted in the error log
      tv.js          TV mode: remote control, focus, player keys (what is open on screen: client/src/tv/)
      chat/          Chat: IRC, emotes, badges, pinned message, hype train, VOD replay,
                     the extension's points, rewards, bets, polls, raids and drops (connect-live.js)
      dashboard/     The owner's dashboard: charts (charts.js), minutes (page.js), hours and days (history.js), live sources (sources.js), outside use of the proxy (outside.js), shared parts (base.js)
  dashboard.html     The owner's dashboard (/dashboard)
extension/           Unblock Connect, the browser extension (README.md, PROTOCOL.md)
webos/               TV app: its interface for the remote (src/), appinfo.json and icons (LG), tizen.xml (Samsung)
docs/                Guides for contributors: architecture, development, conventions, TVs
worker.js            Backend: Cloudflare Worker
wrangler.toml        Worker configuration
docker/relay.mjs     Video relay for your own server (same proxy as the Worker)
docker/discord-bot.mjs  Discord bot (feedback, alerts, releases), run by the relay
docker/live-share.mjs   One live opening per channel, shared by its viewers (relay with LIVE_SOURCE=twitch)
docker/minutes.mjs   The relay's minute-by-minute counters, for the owner's dashboard
docker/clients.mjs   The proxy's clients by hour and the outside ones (salted fingerprints, never an address), for the owner's dashboard
docker/healthcheck.mjs  Container health check (site or relay)
relay/               Its docker-compose.yml and Caddyfile (HTTPS)
tools/reports.mjs    Reads bug reports (and their screenshots), suggestions and the bot's to-do list from the owner's computer, marks them done and replies to reports (reports key)
tools/apps-labels.mjs  Rebuilds the apps page phone's labels (assets/js/apps/tour-app.js) from the iPhone app's texts
tools/connect-check.mjs  Checks of the extension bridge (Node, no browser or network)
tools/check.mjs          Runs every check at once
tools/build-webos.mjs    Builds the TV app: the LG .ipk and its Homebrew Channel manifest, the Samsung .wgt (--tizen) and the page at /tv/ (--site)
tools/pair-check.mjs     Checks of the iPhone → TV web session: the Worker's /api/pair (in-memory D1), encryption, QR codes
tools/kick-check.mjs     Checks of the Worker's /api/kick (sign-in, renewal, revocation, limits), with a simulated Kick
tools/points-check.mjs   Checks of the TV's channel points: minute-watched (and the Worker's /api/spade), balance, streak, bonus chest
tools/live-breaks-check.mjs  Checks of a live's ad breaks (search that goes on, ads on the backup stream, longer stays) and of its sound format, with simulated playlists and segments
tools/live-share-check.mjs  Checks of the shared live openings on the relay (one per channel, replaced when the stream ends, restarts or freezes), with a simulated Twitch and the real worker.js
tools/sources-check.mjs  Checks of the live source list: the order rules shared with the apps, the Worker's route (in-memory D1), who can change it, refused addresses
tools/dashboard-check.mjs  Checks of the owner's dashboard: the relay's counters, their signed collection by the Worker (in-memory D1), who can read them
tools/proxy-token-check.mjs  Checks of the proxy session token on the website and the LG TV app (Node, no browser or network)
tools/proxy-token-server-check.mjs  Checks of the proxy session token on the Worker and the real relay (issue, check, expiry, modes, 403, key sent with the counters), of the outside clients' sorting and of their Discord alert
tools/slow-relay-check.mjs  Checks of the relay fallbacks: slow-relay detection (logged, no switch), the second relay when the main relay fails, back to the main relay when it returns, the Worker as the safety net
tools/retours-2111-check.mjs  Checks of the 21 November changes: relays blocked on the device, Moldova (then Bulgaria) segments through the relay, delay added by the channel, the LG TV's accounts and web session check, hidden tags and the texts in every language
tools/hide-settings-check.mjs  Checks of the hide settings: watch streaks and plain highlighted messages in the chat (real IRC lines, filter, lines already shown), their sync keys, and the top bar buttons
tools/chat-reads-check.mjs  Checks that the chat reads things once: a VOD's info asked by its tile and its chat, channel emotes and badges kept for a reopened chat (fake fetch, no network)
tools/quota-reserve-check.mjs  Checks of the daily quota reserve: the Worker's thresholds and answers (in-memory D1), the bot sending the day's count, the website's pause and the LG TV's channel points
tools/assistant-check.mjs  Checks of the Discord bot's assistant: the Worker's Workers AI actions and daily cap (in-memory D1, fake model), and the bot answering by itself — or staying quiet — on a fake gateway with a small inline doc
tools/shipped-check.mjs  Checks of the Discord bot's shipped announcements: short report titles, when to announce, the message and its mentions (muted people included), and the whole bot on a fake gateway (history, cards, reports, 🔕 / 🔔, /shipped-mentions)
.github/workflows/   Docker image (docker.yml), extension packages and release (extension.yml), LG TV app (webos.yml), daily database backup (d1-backup.yml)
vercel.json          Website configuration on Vercel (former host, see Deployment)
```

### Interface

The interface lives in `client/` (React, TypeScript, Tailwind). Everything else on the website, the player and the chat included, is plain JavaScript (ES modules) in `public/assets/js/`; the interface imports it and only talks to it through `client/src/engine.ts`, `client/src/player/engine-player.ts` and `client/src/chat/engine-chat.ts`.

```sh
cd client
bun install
bun run dev      # http://localhost:5173, reloads on save
bun run build    # writes public/index.html and public/assets/app/
```

**Commit the result of `bun run build`** with the change: the host serves `public/` as it is. After a change to an inline script of a page, run `node tools/csp-check.mjs --fix` before the build. To log in on localhost with another Twitch app, put `VITE_TWITCH_CLIENT_ID=…` in `client/.env.local` (never committed).

It needs popovers: Chrome 114, Safari 17, Firefox 125 or later (LG TVs from 2025). Older browsers get a line pointing to the apps, written by the last script of `client/index.html`.

## How it works

```
Browser ──► Cloudflare Worker ──► Twitch (playlists, video segments), Moldova relay (second server, Chisinau), My source (luminous-ttv)
    │
    ├──► Twitch GQL     public data: streams, channels, VODs, VOD chat, schedules
    ├──► Twitch Helix   logged-in account: followed channels, schedules (public iCalendar export as a fallback)
    ├──► Twitch IRC     live chat (WebSocket)
    ├──► Twitch Hermes  real time: raids, predictions, hype train, viewers, stream end
    ├──► BTTV / FFZ / 7TV / recent-messages   emotes and chat history
    └──► Kick          search, channels and chat messages (public), and its embedded player
```

Video always goes through the Worker — or through your own [video relay](relay.md): Twitch's VOD CDN only accepts requests coming from `twitch.tv`, so a direct link would be blocked by the browser. The Worker also stores history backups, the usage count and announcements (Cloudflare D1).

The iOS app uses the same Worker.

**Live notifications** (Web Push): the browser subscribes with its push service (Apple, Google, Mozilla, Microsoft) and hands the Worker its delivery address, its keys and the followed channels. Every 2 minutes (Cron Trigger, every minute with the check every other one), the Worker asks Twitch which of them are live — 100 channels per GQL request, 1,200 per check; beyond that, the checks take turns, each one reading the next 1,200 channels from where the previous one stopped (a cursor kept in D1, back to the start at the end of the list), so up to 2,400 every channel is read at least every other check (about 4 minutes) — and a channel that just went live queues a notification for each of its followers, sent encrypted (RFC 8291) and signed (VAPID, keys created on first use and kept in D1). The number of runs doesn't depend on the number of subscribers. On the free plan a run gets about 10 ms of CPU and a notification costs about 0.7 ms, so they leave from a queue, about 480 an hour; the $5 plan lifts that. Web and ntfy notifications each read their own part of the queue through an index. Expired subscriptions are forgotten; every 6 hours the Worker also forgets ntfy topics the app hasn't heard from in 60 days and channels nobody follows any more.

The iOS app can't use Apple's push service (it needs a paid developer account). The apps now send people to the website installed as a web app (`/?install=notifications`, see [Features](details.md#features)); an app that had ntfy on asks the Worker once to forget its topic (`POST /api/push/unsubscribe` with `{"ntfy": "<topic>"}`, retried until it answers). Older versions still subscribe through [ntfy](https://ntfy.sh): the app creates a secret topic and the user subscribes to it in the free ntfy app. The Worker no longer tells those topics about lives. On a day when one of a topic's channels goes live, the same scheduled check sends it instead one message, in the subscription's language, asking to switch to the website's notifications (one a day at most per topic; the old app's **Test** button sends it too). A tap on it, or its **Show me how** button, opens `/?install=notifications` on the website (the first of `SITE_ORIGINS`, so a self-hosted site's own). The address is also written in the text, for relays older than this change, which only let links into the app through. Topics the app hasn't refreshed for 60 days are dropped.

ntfy.sh's free tier counts messages per IP address (250 a day). Every Cloudflare Worker sends from the same shared addresses, so ntfy.sh answers them `429 Too Many Requests`. The Worker therefore hands its ntfy messages to the [video relay](relay.md) (`NTFY_RELAY` in `wrangler.toml`), which publishes them from its own address. Messages leave in one batch per run (12 at most, ntfy.sh's pace of one request every 5 seconds), signed with the Worker's VAPID key: the relay checks the signature against the Worker's public key (`/api/push/key`) and refuses anything else, so no secret needs to be shared. After a `429` the Worker stops sending to ntfy for 5 minutes, or until midnight UTC (when ntfy.sh resets its counters) once the daily quota is reached; the app's **Test** button says so. That quota is shared by every user of the app, so daily caps kept in D1 protect it: the **Test** button only works for a topic the app has already subscribed (5 tests a day per topic, 40 in all), new topics are capped (5 a day per IP address, 10 per network — a `/48` in IPv6 —, 40 in all), each topic gets at most one message a day (the invitation to switch), and all topics together at most 200 (below ntfy.sh's 250 with the tests), of which topics younger than 3 days get 100 at most — so new topics can't use up the day for everyone and trigger the pause (without `NTFY_TOKEN` only). Web notifications and ntfy messages are read from the queue separately, so neither can hold up the other. While the relay is down, messages wait in the queue (30 minutes at most): there is no fallback to sending directly, which ntfy.sh would refuse anyway. The relay logs one line per batch (`docker compose logs relay`). With `NTFY_TOKEN` (a paid ntfy account, counted per account rather than per address) the Worker publishes directly, like the Docker image does from your own server.

**Channel points relay** (apps): every minute, the app sends Twitch a *minute-watched* event — what credits channel points — at the analytics address read in the channel's page (`spade_url`, today `https://spade.twitch.tv/track`). Ad blockers and filtering DNS often cut that address, and then nothing is credited; the app can then send it through the Worker:

```
POST /api/spade
Content-Type: application/json
{ "url": "<spade_url>", "data": "<base64 of the JSON events>" }
```

The Worker sends it again the way the app does — `POST url`, body `data=<base64>` as `application/x-www-form-urlencoded`, an iPhone Safari User-Agent, redirects not followed — and answers `200 { "ok": true, "status": <Twitch's HTTP code> }`, `400` when the address is refused or the data is invalid, `429` for too many sends, `502` when Twitch can't be reached. It is not an open proxy (see [Security](#security)) and costs no D1 read or write. The [Docker image](self-hosting.md) has it too.

**Web session for the LG TV** (see [LG TV](details.md#lg-tv-webos)): a mailbox for one encrypted packet, from the iPhone to the TV that showed the QR code.

```
POST /api/pair    {"id": "<22 base64url characters>", "blob": "<base64url: nonce ‖ ciphertext ‖ tag>"}
GET  /api/pair?id=<id>
```

`POST` answers `200 {"ok": true}`, `409` when that ID was already used (within its 5 minutes, picked up or not), `400` for an invalid ID or packet, `413` for a packet over 4,096 characters, `429` for too many requests (10 drops and 75 pick-ups a minute per address, 500 packets waiting at most for the whole Worker). `GET` answers `404` until the packet is there, then `200 {"blob": "…"}` once: the packet is erased in the same transaction and the ID stays marked as used until its 5 minutes are up. Packets live in the D1 `kv` table (key `tvpair_<id>`, 5 minutes at most), which reads back a write at once wherever the next request lands — Cloudflare KV can take a minute to show it elsewhere. No packet and no ID is ever logged.

### Security
- **History backups and synced settings are private**: every read or write must carry the owner's Twitch token. The Worker has Twitch confirm it and checks it belongs to that account — knowing someone's (public) Twitch ID is no longer enough.
- **The proxy only relays Twitch and the proxy sources** (`ttvnw.net`, `jtvnw.net`, `twitch.tv`, `twitchcdn.net`, `luminous.dev`, exactly `twitch-al.nadeko.net`, `twitch.nadeko.net` and `lb-as.cdn-perfprod.com`, and on `cloudfront.net` only Twitch's own VOD distributions — a new one is accepted once Twitch itself points to it), over HTTPS — it is not an open proxy. Redirects are followed one by one (4 at most), each new address checked the same way. What comes back is served as media with only the headers a player needs, never as a web page (`nosniff`, sandboxing CSP).
- **The channel points relay** (`POST /api/spade`) only sends to Twitch's analytics addresses — over HTTPS, host `spade.twitch.tv` or `video-edge-<…>.<…>.abs.hls.ttvnw.net`, no credentials, no port, a path (query included) of 2,000 characters at most — and only what the apps send there: base64 (8 KB at most) of a JSON list of 1 to 5 `minute-watched` events. Anything else gets `400` before any request; redirects aren't followed. 20 sends a minute per address (a `/64` in IPv6), counted in the instance's memory: no D1 read or write (one write a minute per viewer would eat the free quota), and nothing about the user is logged, errors included. CORS headers like the other `/api` routes: a browser can post to Twitch's address directly anyway.
- **The TV's web session mailbox** (`/api/pair`) never sees the session: the key that opens the packet only exists in the QR code the TV shows, and AES-GCM's tag makes any change to the packet fail on the TV. The Worker keeps one packet per ID, 5 minutes at most, hands it over once and erases it as it does, refuses a second packet for the same ID, logs neither packets nor IDs, and caps it all (per address and for the whole Worker) so the database can't fill up.
- **The Kick sign-in** (`POST /api/kick`) keeps the app's secret in the Worker: it is sent to Kick only, never to the site. The Worker stores and logs nothing of it, accepts 8 KB at most and 20 requests a minute per address, and answers `404` without its two keys.
- **Reports linked to a Twitch account**: a report is linked only when it’s signed with the Twitch account and the token sent with it belongs to that login (Twitch confirms it); a nickname never links anything. `POST /api/feedback/mine` needs the account’s token (30 calls an hour per address) and returns its 30 latest reports, each with an access key of its own — derived from the report’s ID with a random key kept in D1, so it opens that report only — instead of the key held by the device that sent it. Reports signed under that login before this existed count as linked too (the Worker couldn’t check them then); since then, a login without the token’s proof links nothing, so nobody can slip messages into someone else’s **My reports**. The Twitch ID is never shown, not even to the developer’s tools (they only see that the name was checked).
- Usage pings only accept random UUIDs and store no IP address.
- Rate limits (feedback, replies, pings, notifications) count an IPv6 address by its `/64` block. Screenshots attached to feedback have a daily share per person (address or Discord account, counted in one of 65,536 anonymous buckets: no address is stored), per network (`/48`) and a daily cap for the whole Worker, and stop before the D1 database fills up; the message itself still goes through, and the website says the screenshots weren't kept.
- Per-address limits only hold in one Worker instance's memory, and a free IPv6 `/48` holds 65,536 `/64`s, so whatever writes to D1 also has daily caps kept in D1, for the whole Worker and per network: feedback (300 new reports a day, 30 per network; 1,000 replies a day; no new report or reply once the database passes 400 MB), Discord suggestions (one every 10 minutes per person, 5 a day per person, 50 a day in all, within the 300 reports) and their votes (5,000 a day, 60 an hour per member), new anonymous installs counted (1,000 a day, 100 per network), votes and reactions (2,000 a day per poll or announcement, 40 new devices per network), followed channels for live notifications (only the difference is written: 2,000 changes a day per subscription, 3,000 per network, 10,000 in all, and 1,000 channels new to the server a day). Over a cap the answer is `429` (an install is just not counted), and a cap already reached refuses without writing anything.
- The Discord bot's actions on the Worker all carry the shared secret (`FEEDBACK_BOT_SECRET`); `/live` and `/top` go through at most 120 Twitch lookups a minute, `/my-reports` and `/suggestions` 30 a minute per member — and as each of those two reads every report in D1, the bot keeps their answers 60 seconds (`/suggestions top` the same for everyone, `/my-reports` per member; read again once that member sends something or votes). `/api/open/live` (the **Open in the app** button) only takes a valid Twitch name and only redirects to `twitchunblock://live/<name>`.
- The developer tools only accept Twitch tokens issued to the official website and apps (or to `TWITCH_CLIENT_ID`): a token of the owner's account issued to another Twitch app doesn't open them.
- **Admin log**: every admin action — from `/stats`, the apps or Discord: deleting, closing or merging a report, replies and statuses, announcements, polls, erasing someone's data… — and everything done with the reports key (reading the reports or the bot's to-do list, a report's new status, to-do cards marked done or reopened) is kept 90 days (who, what, when, from where) and listed at the bottom of the developer tools on `/stats`.
- **Reports on the developer's computer** (`/api/admin/reports`, `tools/reports.mjs`): opened only by the `REPORTS_KEY` secret (constant-time check, 10 wrong keys an hour per address); it reads, and makes three changes only — a written reply to a report and its status (exactly as in `/stats`), and marking the Discord bot's to-do cards done or open again —: no deletion, no merge, no picture (a reply or a new status reaches the person just as after `/stats`). It never returns contacts, install IDs, addresses or tokens (only the name a person chose to sign with: their Twitch account — and whether Twitch confirmed it — or a nickname), and screenshots only one at a time, as a download checked to be a JPEG, PNG or WebP image; the same route and key (and nothing else but the bot's own secret) read the Discord bot's copy of its to-do list, with the Discord links of its cards' attachments (the files themselves never go through the Worker) — see [Reading reports from your computer](reports.md).
- **Erasing someone's data** (`/stats` → developer tools, or `/forget-user` on Discord): shows what will go first — with the Twitch account found, ID and current username —, then erases exactly that; the admin log only notes what kind of data went and how much, nothing that identifies the person — see [Discord bot](discord-bot.md), *Operations*.

### Proxy session token

*Website, Worker and official relays: in production since 20/12/2026, in **Count** mode. The phone and Apple TV apps get it with their next update (their test builds already have it), the LG TV app since its package 0.4.7; nothing changes for viewers.*

The proxy (`/api/proxy`, on the Worker and on the relays) is public by nature: anyone who copies an address can play through it. A **session token** tells our own players from the rest, so their use can be counted — and refused if it ever needs to be.

- **The token:** `tu=<expiry in base36>.<6 random bytes>.<HMAC-SHA256, 16 bytes>` (base64url, under 80 characters), valid 24 hours, with 5 minutes of clock tolerance. Nothing about the viewer is in it. One key for every server: derived from the Worker's VAPID private key (`HMAC-SHA256(key, "tu-proxy-token-v1")`, so nothing new to store), or from the `PROXY_TOKEN_KEY` secret when set (32 characters at least). No key, no token: everything works as before. Changing the key makes every token in use wrong at once.
- **Getting one:** the JSON answers of `/api/get-live`, `/api/get-m3u8` and `/api/recover-resolve` carry `tu` and `tuExp` (milliseconds) at the top, and their links to that server's `/api/proxy` (and, for a live, to the live-source relays) already end with `&tu=…`. `GET /api/token` answers `200 {"tu": "…", "tuExp": …}`, or `404` when the token is off or there is no key yet; no database read per call (the key and the mode are kept a minute in memory). A playlist rewritten by the proxy copies a valid `tu` into each of its `/api/proxy` links, so segments carry it too; a wrong or expired one is never copied.
- **On the website, the LG TV app and the phone apps:** the latest token is kept per group of servers sharing a key (official servers, a self-hosted instance, your own Worker — never sent from one group to another) and added to the `/api/proxy` addresses the app builds or moves itself (relative init segments, relay switches, segments through the relay, clips, storyboards, the VOD sound probe, downloads, the ad-break backup, **Open in…**); the website swaps an expired one for a fresher one during sessions over 24 hours (`proxytoken.js`). With no token known, `/api/token` is asked once in the background (4 s at most; not again for 10 minutes on that server, 1 hour after a `404`) and the request leaves without it: nothing changes when servers hand out no token. On the website, a `403` with `X-TU-Token` is not counted as a relay failure: another token is asked for and the retry carries it. The LG TV app gets the token with its next package; for the ad-free live through the account, it asks for the token while Twitch is asked for the account's playback token.
- **Redirects** (like the phone apps): a request made by the website's own code (or the LG TV app's) with a token in its address follows no redirect — it fails, as if the server hadn't answered — and a token that came back from a server outside the group, after a redirect, isn't kept (`tokenInit` and `note`, `proxytoken.js`). The official servers never redirect `/api/proxy`; a self-hosted relay that does must be given by its final address. Not covered: what the video player loads (hls.js, the browser's own player) and thumbnail images, where a page can't stop a redirect. On the server side, the Worker and the relays never send the token to Twitch.
- **Modes** (`/dashboard#outside`, the owner only, written to the admin log): **Off** — nothing issued nor checked; **Count** (default) — issued, checked and counted, everything served exactly as before; **Block** — any `/api/proxy` request without a valid token gets `403`, body `Token required`, CORS headers and `X-TU-Token: none | bad | expired` (exposed to scripts). The Worker applies a change within a minute, the relays at once (the page triggers a collection) or at the next one (5 minutes at most).
- **Relays:** they receive the key and the mode from the Worker with the minute counters (`POST /minutes`, signed with the Worker's key; only over HTTPS or on the same machine), keep them in memory, never log the key, and answer `GET /api/token` themselves. A relay that hasn't received a key yet (just restarted, or not listed in the Worker's `STATS_RELAYS`) checks nothing. Internally the proxy tells the relay the token's status in an `x-tu-token` header that the relay removes before answering.
- **Fallback Worker:** without a database it has no key, so it issues nothing and blocks nothing — unless both Workers get the same `PROXY_TOKEN_KEY` (then its mode is `PROXY_TOKEN_MODE`, `count` by default).
- **Self-hosting:** a relay without a Worker, or whose Worker never sends it a key, works exactly as before. A self-hosted Worker (Docker image) counts tokens with its own key and only refuses anything if its owner picks **Block**.
- **What Block refuses:** app and website versions from before the token, VLC and other external players fed a copied link, and a player that stays more than 24 hours on the same live without renewing its token (the website renews it before it expires; reopening the live gets a new one).

### Outside use of the proxy

*The relays do the sorting: on the official relays since 20/12/2026 (evening); a self-hosted relay starts once it runs this version.*

Each relay sorts the clients of its proxy, in memory (`docker/clients.mjs`). A client is a fingerprint of its address and User-Agent, salted with a random value that changes every day (UTC) and with each restart: 8 characters, never the address, which is neither kept, sent nor shown. A client is **outside** when, within the hour:

- it sent wrong tokens (3 or more), or kept coming back with an expired one (60 requests or more);
- the token it uses came from more than 4 networks (a `/24` in IPv4, a `/48` in IPv6): a **shared** token, every client using it is outside;
- or its agent is unknown, without one of our origins, with volume (120 requests or more). Known agents without an origin: the iPhone and Apple TV players (`AppleCoreMedia`, `TwitchUnblock/… CFNetwork/… Darwin/…`), the Android app's player and requests (its fixed desktop User-Agent and `okhttp/…`, Media3/ExoPlayer), Safari, the LG TV (`Web0S`), VLC, and AirPlay receivers (`AirPlay/…`: a live sent to a TV from an iPhone, iPad or Mac, which the TV then fetches itself — counted with the iPhone). In **Count** mode, a known client without a token is never outside: older app versions don't have one.

A known client asking again and again for the same playlist that Twitch refuses (120 refusals or more, 90% of its requests, on one or two playlists: typically a player left on a live that ended) is shown apart as **loop on a dead playlist** — not outside, no alert.

- **Counters:** the minute counters get `tok`, `tnone`, `tbad`, `texp` (requests with a valid, no, wrong or expired token) and `ext` (requests from outside clients). Each hour also keeps the requests per kind of device and token status, and the 20 busiest outside (or looping) clients: fingerprint, User-Agent (120 characters), Origin (60), reasons, requests by token status, refusals, what they asked for (live playlist, segments, usher, VOD), first and last minute, and how many different channels (counted by salted fingerprint, never named). The Worker stores them with the minutes (`stats_clients`, kept 30 days).
- **Alert:** with `ALERT_WEBHOOK`, the Worker posts in that private channel one message per notable outside client — 300 requests in the hour, or 20 wrong tokens — at most once a day per relay and client (3 per collection), in English: relay, fingerprint, agent, reasons, requests, period, a link to `/dashboard#outside`. Never an address, no mention pings.
- **On the dashboard** (`/dashboard#outside`, *Utilisation extérieure*): the token mode and its switch (with a confirmation before **Block** that says what will be refused and the current share of requests without a valid token), requests per token status minute by minute, requests from outside clients, the share without a valid token per kind of device (once it's zero everywhere, **Block** breaks nothing), the table of outside clients over the period, the loops apart, and both in *What happened*.
- **Message to an outside program:** the `talk_agents` key of the Worker's database (a JSON list of up to 8 agent names, 3 to 60 characters, set by hand) lets me ask the people behind a program to come and talk to me. A request to `/api/proxy` whose User-Agent contains one of the names, in any case, gets a looping "live" playlist of a 10-second video (`public/assets/msg/talk.ts`: who I am and the Discord invite) instead of what it asked for, or a one-quality master playlist leading to it when it asked for usher's. Any address under `public/assets/msg/` sent to the proxy gets the message too, whatever the agent, since a player the program hands the playlist to may not send the same one. The relays get the list with the counters (`ta` in `POST /minutes`, every 5 minutes, or when the dashboard opens) and decide on their own, adding the program's network address, kept 24 hours as a salted fingerprint in memory only: the same connection still gets the message under another name — never with our website's Origin, a session token or a known agent (our apps, native players). An empty list `[]` stops everything at once, the remembered addresses included; the program still shows up among the outside clients.

## Usage count

To know whether people actually use the website and the apps, each browser (and each iPhone or Apple TV app install) sends a small signal to the Worker at most once an hour. Numbers are public at **[/stats](https://twitchunblock-web.pages.dev/stats)**: unique people today, over 7 and 30 days (each one counted once per period), iOS app vs Apple TV app vs website (someone seen on several counts once: the iPhone first, then the Apple TV), logged-in accounts vs anonymous, new vs returning people, active people per day, retention (back after 1, 7 and 14 days), live health (which source served each live, failures, channel ad breaks seen), ads detected (per day, and hour by hour over the last 7 days in your own time, with the busiest hour), filtered by source — the ad-free proxies by default, the account’s stream (1440p without a sub, where ads are expected) and official Twitch apart — and by type — the channel’s own breaks (`MIDROLL`, started by the streamer or their schedule) and Twitch’s pre-rolls (`PREROLL`), from `X-TV-TWITCH-AD-ROLL-TYPE` — with a table of the last 30 days per source, devices and languages, the Unblock Connect extension (people who have it, by version and by browser), and live notifications.

**Everyone, with an account, without an account**: a switch at the top of `/stats` shows every number counted per person — the tiles, platforms, active and new people per day, retention, loyalty, devices and languages, versions, the extension — for everyone, for Twitch accounts only (someone logged in, counted once across the website and the apps) or for people without an account only (a device or a browser). The Worker computes all three at once (`split.acct` and `split.anon` in `/api/stats`, same fields as the totals, which stay as they were). Active people per day are split by platform and account since 30 October 2026 (`a_<platform>_acct|anon` counters); before that, each type only has its total, shown as “Before the per-platform split”. Live health and notifications aren't per person: they stay the same, with a note. The choice is remembered in the browser.

| Sent | Never sent |
|---|---|
| Logged out: a random ID generated in the browser | Channels watched, history |
| Logged in: your Twitch token, so the Worker counts your **account** once across all your devices (its Twitch ID and username are kept, visible to the site owner only) | IP address (not stored by the Worker) |
| The website version, `web` or `ios` | |
| The interface language, the device type (phone or computer; iPhone or iPad) and, from the app, the iOS major version | Titles, searches |
| How many lives and VODs were started since the last signal: which source served each live, how many failed, how many channel ad breaks were shown, and, for each one, the hour (UTC) it came, the source of the live and its type (pre-roll or channel break) — counters only | |
| From the website: whether the [Unblock Connect](details.md#unblock-connect-browser-extension) extension is there — its version and its browser (Chrome, Firefox, other) —, or that it's missing | The extension's settings, your Twitch session |

**The extension on `/stats`**: someone counts once per period (today, 7 and 30 days) by the last day the website saw the extension — kept apart from their last visit, so an account that has it on a computer but not on its phone stays counted, and the phone's signals rewrite nothing —, then by version and by browser (the last ones seen). The Worker only keeps a version of the form `0.1.0` and a browser among `chrome`, `firefox` and `other`; when the extension has never been seen, it notes that the website looked for it, which gives how many people active over 30 days report it at all (website 2026.10.25c and later). No extra D1 read or write per signal: the extension rides along in the person's usage entry, which is still only written when something in it changes — once a day as before, plus the first time that day the website sees the extension when the person's first signal of the day came from elsewhere (an app, another browser), and when its version or browser changes.

Not counted: automated browsers and bots, copies of the site outside the official domain, private windows that can't keep the ID, visits shorter than 15 s. Keys expire on their own after 35 days. Anyone can turn it off in the settings, which also deletes their entry from the server.

**Live notifications** on `/stats` come from the Worker's own tables, not from the signal above: subscribers (website by push service — Apple, Google, Mozilla, Microsoft — and older app versions through ntfy), new ones today and over 7 days, channels watched and how many are live right now, notifications waiting, the ntfy route (relay or direct) with today's messages against ntfy.sh's 250 a day and any pause, and notifications sent per day with the last 7 days' totals (lives detected, tests, failures, refusals, expired subscriptions). Counts only: no channel name, nothing per subscriber. Channels watched and live ones come from the latest checks (at most one round of checks old), the average number of channels per subscriber from the last 6-hourly cleanup.

The Twitch accounts in `ADMIN_TWITCH_IDS` (the site owner's) get developer tools on `/stats` (delete entries, reset, erase someone's backup and synced settings); the Worker checks the token on every admin request.

**The owner's dashboard** (`/dashboard`, linked from the developer tools on `/stats`; in French): opens only with the owner's Twitch account, checked by the Worker on each request (`GET /api/admin/dashboard`). Anyone else gets a page without any number.

<a id="live-source-list"></a>
**Live source list** (`/dashboard#sources`): adds, names, moves or turns off a relay for everyone, without an app update. The website, the LG TV app and the iPhone, Apple TV and Android apps read `GET /api/sources` when they open (10 minutes apart at least; an hour on the website, and on the phone apps in their test builds 🧪), and again after a relay didn't answer, then keep the last list on the device.

- **Answer:** `{ v: 1, sources: [{ id, url?, country?, name? }] }`, the active ones only, in the automatic order; `country` (`RO`) is named in each viewer's language. Cached for a minute. 503 when the database can't be read: everyone keeps their list.
- **Changes:** `GET`/`POST /api/admin/sources`, the owner's Twitch account only, written to the admin log. Each relay's `/health` is checked first: one that doesn't answer, or doesn't share its live openings, is refused (409) unless confirmed. `{ "reset": true }` brings the original list back (Moldova, then official Twitch).
- **Addresses:** only `https://….twitchunblock.tech`, checked by the Worker and by every client; never the Worker's own name nor the main relay's. Official Twitch can't be removed. Eight sources at most.
- **Identifiers:** the Worker gives each new relay its own (`xro`, `xro2`…), which never changes: `/stats` and saved orders use it.
- **Each viewer's order:** one never changed (saved as `bg,twitch`) follows the list. In a changed one, a new relay goes after the one before it in the list, never ahead of the first choice; a relay turned off is skipped, and takes its place back if it returns. The rules are in `public/assets/js/sources.js`, the same in the apps.

To add a country: set up the second relay's server as in *Live source from the relay*, point `xx.twitchunblock.tech` at it, then add it on the page. The apps released before this list don't read it.

- **Minute by minute**, over 1, 6, 24 or 48 hours or any of the last 30 days: people watching through the video relays (by relay, by kind of device, lives or VODs), the share of them in an ad, data sent, Twitch's response time, errors, lives opened or shared, processor. Drag on a chart to zoom, click a box to open its hour; the page refreshes every minute.
- **What happened**: ad waves, relay restarts, Worker errors, reports received and admin actions, each opening the minutes around it.
- **Outside use** (`#outside`): the [proxy session token](#proxy-session-token)'s mode and the clients of the proxy that aren't ours — see [Outside use of the proxy](#outside-use-of-the-proxy).
- **Hour by hour**: days in boxes (active devices, lives started, peak on the relays, ad breaks), lives opened per hour against the limit seen on Twitch's side, their link with ads, the typical day.
- **Day by day**: the numbers of `/stats` in other charts (new people against those never seen again, ad breaks per 100 lives by source, failed starts, who comes back, versions…). Every chart has its **Table**.

The relays only cover what goes through them: VODs and lives on the website, and the Moldova source in the apps. A live the app reads straight from Twitch isn't in the minutes. They keep numbers only: no channel, no VOD, no address, no account. To count someone once per minute, the relay keeps a salted fingerprint of their address and browser in memory, with a new random salt every minute, then forgets both. The Worker collects these counters every 5 minutes and when the page opens (`STATS_RELAYS`), and keeps them 30 days, as it does how many devices were active and how many lives and VODs started or failed each hour, per platform (from the usage signal; nothing per person).

**Announcements** (developer tools on `/stats`): one at a time, for everyone, the iPhone app only, the website only, or **outdated iPhone apps** — those before a build number you give (1.6.0 = 352, see the releases on GitHub), read from the app's own request (`TwitchUnblock/<build> CFNetwork/…`, its default User-Agent, which even old versions send: no app update needed). A link to `https://twitchunblock-web.pages.dev/?update=ios` opens the website's **Update the iPhone app** window, which says what to do for each installer (AltStore, SideStore, Feather, LiveContainer, StikStore and TrollApps through altdirect; ESign, GBox, Scarlet, KSign with the source address or the IPA; TrollStore, Sideloadly with the IPA) — the app opens it too when it finds neither Feather, SideStore nor AltStore.

**Report buttons**: an announcement can also show **Report a bug**, **Suggest an idea** or both (*Buttons* on `/stats`, *Report buttons* in `/announce` on Discord: `bug`, `idea` or `both`). They open the report form of the website, the iPhone app or the Android app on that kind — the same form as *Report a problem*, with its details attached. Older app versions show the text only. The announcement keeps the field as `action` (`bug`, `idea`, or `feedback` for both).

**Announcement templates** fill the form in one click (on `/stats`, and with `/announce template:` on Discord): pick one, change it, then *Update template*; *Rename* and *Delete* are next to it, and *Save as template* keeps a new one (30 at most). Six come with the Worker: star the repo, join the Discord, and four that ask for bug reports and ideas (*🐞 Report a bug*, *💡 Suggest an idea*, *🆕 After an update*, *🙏 Bugs & ideas*), with their buttons. A template added to the Worker later joins a list you already saved, once: deleted on `/stats`, it doesn't come back (`announcement_templates_offered`).

Raw numbers: `GET https://test2.kurzmathis4.workers.dev/api/stats`. They are computed at most once every 10 minutes for everyone (the page shows when): each computation reads every usage entry, and D1's free plan allows 5 million rows read a day. **Refresh** on `/stats` with the owner's account recomputes them at once (`?fresh=1` with the admin token).

## Configuration

Everything lives at the top of `public/assets/js/api.js`:

| Constant | Purpose |
|---|---|
| `API_URL` | Worker address |
| `DEFAULT_FALLBACK_URLS` | Fallback Workers used when the main one hits its daily limit (see [Fallback Worker](#fallback-worker-daily-limit)) |
| `DEFAULT_RELAY_URL` | Video relay on your own server, used for playback instead of the Worker (see [Video relay](relay.md)). Empty: the Worker relays video |
| `HELIX_CLIENT_ID` | Twitch application ID (login) |
| `REDIRECT_URI` | Where Twitch sends you back after login: by default the site's own home page (`location.origin` + `/`), so the login popup and the page share an origin. Each address must be registered exactly as-is in the Twitch developer console (OAuth Redirect URLs): `https://twitchunblock.tech/`, `https://twitchunblock-web.pages.dev/` and the test branch's preview, `https://test-17d298.twitchunblock-web.pages.dev/` |
| `EXTERNAL_LINKS_VIA_PROXY` | Links handed to VLC / Outplayer / Infuse: through the Worker (`true`) or straight from Twitch (`false`) |

## Deployment

### Website (Cloudflare Pages)
The Cloudflare Pages project `twitchunblock-web` is connected to this repository: every push to `main` is deployed to https://twitchunblock-web.pages.dev, every other branch to its own preview (`test-17d298` → https://test-17d298.twitchunblock-web.pages.dev). Settings: no framework, no build command (the interface is committed already built, see [Interface](#interface)), **build output directory `public`** (without it, the whole repository is served and the home page is a 404). With no top-level `404.html`, Pages serves `index.html` for unknown paths (channels, VODs…) and drops `.html` from addresses, like `vercel.json` did.

**Domain (since 15 December 2026):** `twitchunblock.tech`, its DNS at Cloudflare. The apex is a custom domain of the Pages project (production), `www` too, sent to the apex by a Redirect Rule. `api.twitchunblock.tech` is a custom domain of the Worker, added in the dashboard (not in `wrangler.toml`: a deploy that declares routes replaces the dashboard's, and turns `workers.dev` off unless `workers_dev = true`). `relais.twitchunblock.tech` (Paris) and `bg.twitchunblock.tech` (the "bg" relay: Sofia until 15 December 2026, then Chisinau, Moldova) are DNS-only A records (never proxied: video through Cloudflare's proxy is against its terms), listed in each relay's `RELAY_ALIASES`. The free addresses (pages.dev, workers.dev, duckdns, sslip.io) stay in service for good, as fallbacks and for the day the domain expires.

The site was on Vercel (https://twitchunblock.vercel.app) until 21 November 2026, when Vercel paused the free account for going over its 1 million CDN requests a month. `vercel.json` now sends every address there to https://twitchunblock-web.pages.dev (permanent redirect, path and query kept), so old links and bookmarks land on the new site. In service since 22 December 2026. The home page `/` has its own rule: Vercel's `/:path*` doesn't match it, and the old site's home page stayed up while every other address already redirected. Any change goes out with a push to `main` (or **Redeploy** in Vercel). It stays far below the quota: one request per visit, nothing else.

### Worker (Cloudflare)
```bash
npx wrangler deploy
```
The `DB` D1 database (history backups, synced settings, usage count, announcements, feedback) is declared in `wrangler.toml`; the Worker creates its table on first use. So is the `AI` binding (Workers AI, for the Discord bot's [assistant](discord-bot.md)): nothing to create, it uses the account's free daily allowance.

Optional settings, in the Cloudflare dashboard under *Workers & Pages → your Worker → Settings → **Variables and Secrets*** — the block near the top of Settings, **not** the one inside the *Build* section (build variables are never visible to the running Worker):

| Name | Type | What it does |
|---|---|---|
| `FEEDBACK_WEBHOOK` | Secret | Discord webhook address: each bug report, idea and reply is posted there, screenshots attached. In a **forum** channel, each report gets its own post, where its replies land too. `/stats` shows whether the last delivery worked and has a **Test Discord delivery** button. |
| `FEEDBACK_BOT_SECRET` | Secret | Optional. Shared secret (32+ random characters) of the [Discord bot](discord-bot.md): the same value goes in the relay's `.env`. Without it, the bot's route is off. |
| `REPORTS_KEY` | Secret | Optional. Key (32+ characters: `openssl rand -hex 32`) for [reading reports from your computer](reports.md) with `tools/reports.mjs` — marking them done (a report's status, the bot's to-do cards) and replying to a report in writing; nothing else. Without it, `/api/admin/reports` doesn't exist (404). |
| `ALERT_WEBHOOK` | Secret | Optional. Webhook of a private Discord channel: every 5 minutes the Worker checks the [video relay](relay.md) (`NTFY_RELAY`) and the Discord bot, and posts there when one goes down or comes back. Also where [outside use of the proxy](#outside-use-of-the-proxy) is reported. |
| `PROXY_TOKEN_KEY` | Secret | Optional. Key of the [proxy session token](#proxy-session-token) (32+ characters: `openssl rand -hex 32`). Without it, the Worker derives one from its VAPID key. Set the same value on the main and the fallback Worker so their tokens are valid on both; changing it makes every token in use wrong. |
| `PROXY_TOKEN_MODE` | Text | Optional, for a Worker without a database (the fallback Worker): `off`, `count` (default) or `enforce`. The main Worker keeps its mode in D1, set from `/dashboard#outside`. |
| `QUOTA_RESERVE`, `QUOTA_PLAYBACK_RESERVE`, `QUOTA_DAILY_LIMIT` | Text | Optional. The [daily quota reserve](#daily-quota-reserve): share kept from 80% (`20` by default) and from 95% (`5`), and the daily limit (`100000`). `0` turns a step off. |
| `AI_DAILY_NEURONS` | Text | Optional. Daily cap of the Discord bot's [assistant](discord-bot.md) on Workers AI, in "neurons": `9000` by default, just under the 10,000 a day Cloudflare gives each account for free. Raise it only on a paid plan (beyond the free ones, $0.011 per 1,000 neurons). |
| `ADMIN_TWITCH_IDS` | Text | Twitch user ID(s) of the site owner, comma-separated, for the developer tools on `/stats`. Optional: without it, the Worker uses `OFFICIAL_ADMIN_TWITCH_IDS` from `wrangler.toml` (the official Worker's owner; a different name, so a dashboard variable or secret never clashes with it on deploy). For your own Worker, set this or change `OFFICIAL_ADMIN_TWITCH_IDS`. With neither, nobody gets the tools. |
| `SITE_ORIGINS` | Text | Website address(es) whose usage pings are counted, comma-separated. |
| `TWITCH_CLIENT_ID` | Text | Optional. Client ID of your own website's Twitch app (its `twitchClientId`). The developer tools only accept Twitch tokens issued to the official website and apps; set this so tokens from your own site's login work too. |
| `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET` | Secret | Optional. The Kick app that lets people connect their Kick account: create it on [kick.com/settings/developer](https://kick.com/settings/developer) with the website's address as its redirect URL, final `/` included, and the `user:read` and `chat:write` permissions. Put the same client ID, never the secret, in the site's `public/config.js` as `kickClientId`. Without them, **Connect Kick** doesn't show and everything else of Kick works the same. |
| `NTFY_TOKEN` | Secret | Optional. Access token of a **paid** [ntfy](https://ntfy.sh) account, for the ntfy messages of older app versions (now only the invitation to switch to the website's notifications): ntfy.sh counts free use per IP address (250 messages a day), which the Worker's shared Cloudflare addresses don't get — hence the relay below. A paid account is counted per account (2,500 a day for $6/month) and lets the Worker publish directly. A free account changes nothing. |
| `STATS_RELAYS` | Text | Set in `wrangler.toml`: the video relays whose minute-by-minute counters feed the owner's dashboard (`/dashboard`), as `name=address`, comma-separated (the page knows `paris` and `moldova`). Empty: no minutes, the page still shows hours and days. |
| `NTFY_RELAY` | Text | Set in `wrangler.toml`: the [video relay](relay.md) that publishes the apps' ntfy messages (see [How it works](#how-it-works)). For your own Worker, point it to your own relay (with `NTFY_WORKER` set there) or remove it. |

`wrangler.toml` sets `keep_vars = true`, so deploying again doesn't wipe the ones set in the dashboard. It also declares the Cron Trigger (every minute) behind the live notifications, and binds the deployed version (`version_metadata`), which the [Discord bot](discord-bot.md) compares with GitHub — nothing to set up.

### Fallback Worker (daily limit)

The free Workers plan allows 100,000 requests per day **per Cloudflare
account**. Past that, the Worker answers `error code: 1027` (HTTP 429) until
midnight UTC. The website and the iOS app then switch to a second Worker,
deployed on **another** Cloudflare account, for everything that doesn't need
the D1 database: lives, VODs, the video relay and Moobot commands. Backups,
the usage count and announcements stay on the main Worker. A video that is
already playing switches over by itself and resumes where it was.

1. On the other Cloudflare account: *Workers & Pages → Create → Import a
   repository*, pick this repository and the `main` branch.
2. Name the Worker `test2-fallback` and set the deploy command to
   `npx wrangler deploy --env fallback`. The `fallback` environment in
   `wrangler.toml` has no D1 binding.
3. Add its address (`https://test2-fallback.<subdomain>.workers.dev`) to
   `DEFAULT_FALLBACK_URLS` in `public/assets/js/api.js`, and to
   `kAPIFallbackURLs` in the iOS app.

A copy of the site with its own Worker lists its fallbacks in
`public/config.js`: `window.TU_CONFIG = { apiUrl: '…', fallbackApiUrls: ['…'] }`.

### Daily quota reserve

Cloudflare counts **every** request the Worker receives, even one it refuses
straight away: the Worker alone can't save its quota, the website and the apps
have to stop sending. So past a threshold the main Worker tells them, and they
stop what can wait; versions already installed back off where they already
knew how to.

- **Where the count comes from**: the [Discord bot](discord-bot.md)
  reads the account's requests of the day (Cloudflare's GraphQL API,
  `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the relay's `.env`)
  every 15 minutes, every 5 past 70%, and sends it to the Worker (kept in D1).
  Without a recent count (bot stopped for 30 minutes, a Worker without a
  database such as the fallback), nothing changes.
- **Reserve, from 80%** (`QUOTA_RESERVE`, 20 by default): the counts, the
  announcement, the poll, `/stats` and Moobot still answer, with an
  `X-TU-Quota: reserve` header; the website and the new app versions then
  stop sending counts and reloading the announcement and the poll until
  midnight UTC (`Retry-After`). Pending counters wait on the device. Refusing
  them would have made older versions try again more often (on every launch,
  or every quarter of an hour on the website). `/api/spade` (channel points
  minutes) answers 429 `quota_reserve`: the iPhone, Android and LG TV apps
  leave this Worker 10 minutes (older versions) or until midnight UTC (new
  ones) and send them through the fallback.
- **Playback, from 95%** (`QUOTA_PLAYBACK_RESERVE`, 5 by default), on the
  Worker with the database only: lives, VODs and playlists get the same answer
  as Cloudflare's daily limit (429, `error code: 1027`, no CORS header), so
  every version — website and apps, new and old — switches to the fallback
  Worker and the relays until midnight UTC. The last 5% go to backups,
  reports, TV pairing, live notifications and the bot, which the fallback
  can't do.
- `QUOTA_DAILY_LIMIT` (100000 by default) for a paid plan. These three are
  optional *Text* variables in the dashboard; a percentage of 0 turns that
  step off.
- CORS preflight answers (`OPTIONS`) carry `Access-Control-Max-Age`: browsers
  keep them (Chrome 2 hours, Firefox a day, Safari 10 minutes) instead of
  asking again before each count, backup or poll, which each cost a request.
- **Fewer requests in the first place** (December 2026: the site's audience
  doubled and the Worker reached ~72,000 requests a day, two thirds of them
  from the website). The website asks for the announcement and the poll in
  one plain `GET /api/notices?p=web&device=…` (`{ announcement, poll }`, the
  same answers as `/api/announcement` and `/api/poll`, which stay for the
  apps and older pages), at most every 30 minutes, opening a page and coming
  back to the tab included: the last answer is kept in the browser
  (`tu_notices`) and shown in between; a vote, or a poll that has just ended,
  reads again at once. Its usage count goes as plain text with the Twitch
  token in the body (`auth`) rather than an `Authorization` header: like
  `/api/notices`, a request without custom headers needs no preflight. The
  live source list is read at most once an hour (sooner after a relay
  failure). A page opened again within 10 minutes of the last read of the
  backup and the synced settings, in that browser and for that account
  (`tu_sync_pulled`, `tu_prefs_pulled`), skips those two reads: nothing is
  sent without a read made in the page itself first. Hiding the tab sends
  the backup unless one left less than 2 minutes earlier (closing it always
  sends). The iPhone, Apple TV and Android apps 🧪 (test builds) read the
  announcement and the poll every 30 minutes at most, the source list every
  hour, the backup and settings when coming back every 30 minutes, and send
  channel points minutes through the fallback Worker first.

### Database backup (daily)

[`.github/workflows/d1-backup.yml`](../.github/workflows/d1-backup.yml) exports
the Worker's D1 database every night (03:23 UTC, `wrangler d1 export
--remote`), encrypts it (`gpg --symmetric`, AES-256) and keeps it 14 days as
an artifact of the workflow run. Artifacts of a public repository can be
downloaded by anyone signed in to GitHub: only the passphrase protects them.
During the export (a few seconds for a small database), D1 doesn't serve other
queries. Each secret only reaches the step that uses it: the Cloudflare token
the export (wrangler and its npm dependencies), the passphrase the encryption
(gpg alone, through its standard input); the plain dump is then erased, and
only the encrypted file is uploaded.

Repository secrets (*Settings → Secrets and variables → Actions*):

| Name | What it is |
|---|---|
| `CLOUDFLARE_API_TOKEN` | A Cloudflare API token (*My Profile → API Tokens → Create Token → Custom*) with **Account → D1 → Edit** on the Worker's account only (exporting needs write access). Its own token, not the Discord bot's. |
| `CLOUDFLARE_ACCOUNT_ID` | That account's ID (*Workers & Pages*, right-hand column). |
| `BACKUP_PASSPHRASE` | A long random passphrase (`openssl rand -base64 32`). Keep a copy outside GitHub (a password manager): without it, the backups can't be read. |

Without them, the workflow stops with a notice instead of failing. Run it once
by hand (*Actions → D1 backup → Run workflow*) to check it.

**Restoring**

1. Download the artifact (*Actions → D1 backup →* the run *→ Artifacts*) and
   unzip it.
2. Decrypt it (asks for the passphrase):
   ```bash
   gpg --output backup.sql --decrypt d1-twitchunblock-YYYY-MM-DD.sql.gpg
   ```
3. Import it into a **new, empty** database (the dump creates its own tables),
   from a clone of the repository:
   ```bash
   npx wrangler d1 create twitchunblock-restored
   npx wrangler d1 execute twitchunblock-restored --remote --file backup.sql
   ```
   Then put the new `database_id` in `wrangler.toml` (`[[d1_databases]]`) and
   push it to `main`: the Worker deploys with the restored database. The old
   one stays untouched until you delete it.

**Or, without a backup — D1 Time Travel**: D1 can bring the database back to
any minute of the last 7 days (30 on the paid plan), in place:

```bash
npx wrangler d1 time-travel info twitchunblock --timestamp=2026-10-20T03:00:00Z
npx wrangler d1 time-travel restore twitchunblock --timestamp=2026-10-20T03:00:00Z
```

`restore` prints a bookmark of the state it replaced: `npx wrangler d1
time-travel restore twitchunblock --bookmark=<it>` undoes it.

### Your own Worker, from the iOS app (no rebuild)

If the official Workers go down — or the project disappears — anyone can
deploy this repository's Worker (Cloudflare as above, or the Docker image
below, over HTTPS) and enter its address in **Settings → Expert settings →
Personal Worker** in the iOS app. The address is checked first (a
TwitchUnblock Worker answers an empty channel name with a JSON error). It is
then tried **first for playback** — lives, VODs, playlists — with the official
Workers as a fallback; the official video relay is not used. **Send everything
through this Worker** also moves history backups, feedback, announcements,
notifications and the usage count there: your Twitch token is then sent to it
(backups), so only turn it on for a Worker you host yourself.

On the website, one saved with the previous interface keeps working, and
**Video sources** shows it with a button to remove it. A new one can't be
added there.

### Locally
```bash
cd public
python3 -m http.server 8080
# then open http://localhost:8080
```
Twitch login only works at the address set in `REDIRECT_URI`.
