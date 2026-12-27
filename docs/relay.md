# Video relay

Almost all of the Worker's requests come from video playback on the website:
every VOD segment goes through `/api/proxy`, and a live stream's playlist is
reloaded every ~2 s — roughly 360 requests per hour of VOD and 1,800 per hour
of live, per viewer. The video relay runs the same proxy (`worker.js`) on a
server of yours, with no request limit. The Worker keeps everything else
(backups, usage count, announcements, stream and VOD lookups).

The website sends playback through the relay when one is set
(`DEFAULT_RELAY_URL` in `public/assets/js/api.js`, or `relayUrl` in
`public/config.js`), and falls back on its own when the relay doesn't answer —
even in the middle of a video, multi-live tiles included: behind my official
relay, to my second relay first (lives and VODs alike, so lives
don't eat into the Workers' daily quota), and to the Worker if that one fails
too; with any other relay, straight to the Worker.
A relay that fails its `/health` check when the page opens is only set aside
(for 2 minutes) if a Worker answers meanwhile: a slow or offline phone
connection doesn't count against it, and neither does a missing segment or
playlist (404, as when a live ends). After a failure, `/health` is checked
again every 30 s (for 30 minutes at most): as soon as it answers, the video
playing through the second relay or a Worker goes back to the relay where it was, and so
do multi-live tiles (twice per video at most, so a relay that keeps dropping
doesn't make it jump back and forth — except a VOD on the second relay, which always
goes back: see below). A live from the **Moldova** source stays on the second relay,
which is its source, not a fallback. Restarting the relay — updating the
bot restarts it — used to leave viewers on the fallback Worker until their
next video, using up its daily quota. The iOS app reads Twitch's CDN directly
and doesn't need it.

**A slow relay.** None of the above kicks in when the relay is merely slow:
its `/health` still answers. My main relay's VPS tops out around 50 Mb/s
(measured on 19 November with its CPU idle); when it's saturated it keeps
answering but stops delivering — on 18 November a 9.4 MB 1080p60 VOD segment
came through it at 0.7 Mb/s. Every VOD segment goes through the relay
(Twitch's VOD CDN sends no CORS headers), so at peak times VODs stutter, and in
*Auto* hls.js lowers the quality. The player times each VOD segment that comes
through the main relay (`public/assets/js/slowrelay.js`): when two in a row
take longer to load than they last (load time above 1.0 × the segment's
duration), the error log gets the measurement once per VOD (size, load time,
throughput; no address), and the VOD stays where it is. From 18 to
19 November it moved to the second relay (then in Sofia) for 30 minutes instead, but at peak
times that sent nearly every VOD there — about 260 GB a day, while that VPS
has 3 TB a month, counted both ways (a relayed video counts twice: once from
Twitch, once to the viewer). So the second relay is now only a fallback for failures, and
a VOD that went there during one always comes back to the main relay as soon
as it answers again. This only applies behind my official relay (an instance
with its own `relayUrl` doesn't send its video to the second relay). The LG TV app
(0.4.2) does the same.

You need a server with Docker and a domain name pointing to it (a free
subdomain from [duckdns.org](https://www.duckdns.org) works — DuckDNS also
answers for any name under yours, like `relay.yourname.duckdns.org`).

1. In a folder on the server, put [`relay/docker-compose.yml`](../relay/docker-compose.yml)
   and [`relay/Caddyfile`](../relay/Caddyfile), and a `.env` file:
   ```
   RELAY_DOMAIN=myrelay.duckdns.org
   ```
2. Start it:
   - **A web server already uses ports 80/443** (Caddy, nginx…): run
     `docker compose up -d`, then have that server forward `RELAY_DOMAIN` to
     `127.0.0.1:8788`. With Caddy, add to its Caddyfile and reload it
     (`sudo systemctl reload caddy`):
     ```
     myrelay.duckdns.org {
         encode {
             zstd
             gzip
             match {
                 header Content-Type application/vnd.apple.mpegurl*
                 header Content-Type application/x-mpegurl*
                 header Content-Type application/json*
             }
         }
         reverse_proxy 127.0.0.1:8788 {
             flush_interval -1
         }
     }
     ```
     `encode` compresses playlists for the devices that ask (nearly all of
     them): a live media playlist goes from ~16 KB to ~8 KB, about half of
     what a relay sends. Video segments are never compressed (they already
     are, and players read them by byte ranges). The bundled
     [`relay/Caddyfile`](../relay/Caddyfile) does the same.
   - **That web server is itself a Docker container** (a Caddy from another
     project, say): put the relay on that container's network with a
     `docker-compose.override.yml` next to `docker-compose.yml`, then forward
     to `twitchunblock-relay:8788` instead of `127.0.0.1:8788`
     (`docker inspect <container>` shows its network):
     ```yaml
     services:
       relay:
         container_name: twitchunblock-relay
         networks: [default, proxy]
     networks:
       proxy:
         external: true
         name: theirproject_default
     ```
   - **Ports 80/443 are free**: `docker compose --profile caddy up -d` — the
     bundled Caddy gets and renews the HTTPS certificate by itself (open ports
     80 and 443, see below).
3. Check that `https://myrelay.duckdns.org/health` answers
   `{"ok":true,"relay":"ok",…}` — with the image's commit (`version`) and,
   once the [Discord bot](discord-bot.md) is set up,
   its connection (`discord`). It answers 200 as long as the relay runs;
   `ok` turns `false` when the bot is stopped or disconnected for more than
   5 minutes, and `docker ps` then shows the container as `unhealthy`
   (the video relay keeps working).
4. Set `DEFAULT_RELAY_URL` (or `relayUrl`) to `https://myrelay.duckdns.org`.

To update: `docker compose pull && docker compose up -d` (add `--profile caddy`
if you use the bundled Caddy). The relay runs from
the website's image (`ghcr.io/twitchunblock/twitchunblock-web`), started with
`node /app/relay.mjs`.

**Live source from the relay (`LIVE_SOURCE=twitch`, test):** with this line in
`.env`, the relay also answers `GET /api/get-live?name=<channel>` like the
Worker, but everything comes from the relay's own address: the playback
token, the master playlist, and the stream's playlists (its links go through
the relay's `/api/proxy`); the video segments are still read straight from
Twitch's CDN. Only `name` is read — Twitch's own source, never a proxy or a
custom server — and it answers 404 when Twitch doesn't answer from there, so
the app moves on to its next source. This is the apps' **Moldova** test
source (`bg`; called Bulgaria while it ran in Sofia, until 15 December 2026): a
relay in Chisinau, to measure whether Twitch serves fewer ads to an address in
Moldova. Off by default.

**One opening per channel (`LIVE_SOURCE=twitch`, `docker/live-share.mjs`):**
Twitch keeps a counter for each address that reads live playlists, and starts
again at the top of every hour. Past a limit, part of the streams switch to
“Commercial break in progress” until the next hour, whatever the country.
Measured on 16 December 2026 with new openings in a row: roughly 280 to 420
within the hour. The following night, with real viewers: as early as 77 to 127
openings, after 4,300 to 5,000 minutes watched within the hour, so reading the
playlists probably counts too. The relay therefore opens a live once per channel
and gives it to everyone watching that channel, “Auto” included. Each newcomer still has
Twitch asked for a fresh master playlist (current title, end of the stream,
country restrictions), and gets the shared one only if it is the same broadcast
with the same qualities. The shared opening is read once more before being
handed out when nobody has read it for a minute, and given up when the stream
ends, when Twitch refuses it, when its playlist stops moving for 20 s, or (for
newcomers) after an hour. `/health` shows, under `live`, how many streams were
opened and shared this hour and the previous one (UTC). Many different channels
in the same hour can still go over the limit.

**Second address (`LIVE_IPV6=1`):** on a server reachable over both IPv4 and
IPv6, the channels are split between its two addresses, so each counter goes up
half as fast. A new channel goes to the address that has done the least this hour
(openings and playlists read), and keeps it. Everything else (tokens, master
playlists, video segments) stays on IPv4. If IPv6 fails where IPv4 works, the
playlist is read again over IPv4 straight away, and after three failures in a row
IPv6 is left alone for five minutes. `/health` gives the openings, the playlists
read and those ending in an ad for each address (`live.ways`, IPv4 first). The
container needs its own IPv6: put this next to `docker-compose.yml`, in
`docker-compose.override.yml` (Docker 27 or later), then run
`docker compose up -d relay`:

```yaml
services:
  relay:
    environment:
      LIVE_IPV6: "1"
    networks: [default, ipv6]
networks:
  ipv6:
    enable_ipv6: true
```

**Counters for the owner's dashboard (`docker/minutes.mjs`):** the relay
counts, minute by minute and in memory (26 hours; a restart loses them), what
goes through it: numbers only, see [Usage count](server.md#usage-count). They are given
only to the Worker whose address is in `STATS_WORKER` (default: the official
Worker), on a request signed with its key (`POST /minutes`). An empty
`STATS_WORKER=` in `.env` turns that answer off. The same request brings
the [proxy session token](server.md#proxy-session-token)'s key and mode, and the
answer also carries the hour's [outside clients](server.md#outside-use-of-the-proxy)
(`docker/clients.mjs`); a relay that never gets a key checks no token. It
also brings the names of the [outside programs to show a message
to](server.md#outside-use-of-the-proxy) (`ta`).

**Master playlist by channel (`LIVE_SOURCE=twitch`, test):** the relay
then also answers `GET /ping` and `GET /playlist/<channel>.m3u8?…` (the part
after `/playlist/` encoded like `encodeURIComponent`). A client can use it
in place of a live's master playlist address on Twitch, without its own
token: the relay asks for its own, exactly like `/api/get-live`, and returns
the rewritten master playlist (its playlists go through `/api/proxy`, the
segments still come straight from Twitch). Only the channel name is read.
VODs are never served (`/vod/…` answers 404).

**VOD links when no Worker answers:** the relay also answers
`GET /api/get-m3u8?id=<VOD>` like the Worker, from its own address (always
proxied: its links go through the relay's `/api/proxy`; only `id` is read,
and the same origin check as `/api/proxy` applies), and `GET /api/vod-master`,
the adaptive list of those links for VODs without a list from usher. The website and the TV
app only ask it when every Worker failed — the free plan's daily quota
(“error code: 1027”) left no VOD able to start until midnight UTC, as on
18 November: the main relay first, the second one when the main one is set
aside or doesn't answer. A real answer from a Worker, like 404
for a missing VOD, never goes to the relays. Always on.

**ntfy:** the relay also publishes the apps' ntfy messages (now the
invitation to switch to the website's notifications) to ntfy.sh for the
Worker (`POST /ntfy`), since ntfy.sh refuses Cloudflare's shared addresses.
It only accepts batches signed by the Worker whose address is in
`NTFY_WORKER` (default: the official Worker; its public key is read from
`<NTFY_WORKER>/api/push/key`), each signed batch once, and only for the
apps' topics; the only links it lets through open the app or the website's
notification guide (`https://…/?install=notifications`). An empty `NTFY_WORKER=` in `.env`
turns it off. Your server's address gets ntfy.sh's free quota: 250 messages a
day.

`RELAY_DOMAIN` is required: without it, `docker compose` stops with a message,
and the relay itself refuses to start with an invalid `PUBLIC_ORIGIN`.

Several names for the same relay (a free subdomain and your own domain, for example):
list the others in `.env` as `RELAY_ALIASES=relay.example.com` (space-separated: the
bundled Caddy rejects `a,b` without a space). The bundled Caddy (`--profile caddy`) serves
them too; with your own web server, forward them to `127.0.0.1:8788` like `RELAY_DOMAIN`. A request that comes through one
of them gets playlists rewritten with that name, so a network that blocks one name can
use the other all the way to the video segments. Only listed names count: any other
`Host` header gets `RELAY_DOMAIN`.

The relay only relays what the Worker's proxy accepts (see [Security](server.md#security)),
and it never connects to an internal address of your server — loopback,
private networks, the Docker network, the cloud metadata service, also when
written as IPv6 (mapped, NAT64, 6to4, Teredo) — even if a name or a redirect
points there. Failed requests are logged (`docker compose logs relay`).

`ALLOWED_ORIGINS` (in `docker-compose.yml`) lists the websites allowed to use
the relay; other sites get a 403, so they can't use your bandwidth. Bandwidth:
every VOD watched on the website goes through the server (about 1.5–3.5 GB per
hour depending on quality); live video segments don't, only their playlists —
unless a browser can't reach Twitch's CDN (three segments in a row that never
arrive): that device then sends them through the relay for a week, and goes
back to direct as soon as the CDN answers again (checked every 10 minutes at
most). When it switches, a notice says what usually blocks Twitch's video
servers in that browser and how to let them through: Firefox's Enhanced
Tracking Protection (the shield), Brave Shields (the lion), otherwise an ad
blocker or a filtered network (an exception for the site).

**Oracle Cloud:** open ports 80 and 443 in two places — in the VCN's security
list (*Networking → Virtual cloud networks → your VCN → Security lists →
Add ingress rules*, source `0.0.0.0/0`, TCP, ports `80` and `443`), and in the
instance's firewall. On Oracle's Ubuntu images:

```bash
sudo iptables -I INPUT -p tcp -m multiport --dports 80,443 -m state --state NEW -j ACCEPT
sudo netfilter-persistent save
```

(Oracle Linux: `sudo firewall-cmd --permanent --add-service=http --add-service=https && sudo firewall-cmd --reload`.)
