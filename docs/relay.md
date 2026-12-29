# Video relay

The relay sends video from your own server instead of the Worker. It runs the same proxy (`worker.js`), without the Worker's daily request limit: an hour of a VOD takes about 360 requests per viewer, and an hour of a live about 1,800. Lookups, backups, notices and the usage count stay on the Worker.

## Set it up

You need a server with Docker and a domain that points to it. A free one from [duckdns.org](https://www.duckdns.org) works.

1. Put [`relay/docker-compose.yml`](../relay/docker-compose.yml) and [`relay/Caddyfile`](../relay/Caddyfile) in a folder on the server, with a `.env` file:

   ```
   RELAY_DOMAIN=myrelay.duckdns.org
   ```

2. Start it. If ports 80 and 443 are free, the included Caddy takes care of HTTPS:

   ```bash
   docker compose --profile caddy up -d
   ```

   If another web server uses them, see [Behind your own web server](#behind-your-own-web-server).

3. Open `https://myrelay.duckdns.org/health`. It should answer `{"ok":true,"relay":"ok",…}`.
4. Set `relayUrl` in `public/config.js` to `https://myrelay.duckdns.org`.

If the site isn't on one of our addresses, also add its own to `ALLOWED_ORIGINS` (below). Other sites get a 403, so they can't use your bandwidth.

**To update:** `docker compose pull && docker compose up -d`, with `--profile caddy` if you use it.

### Behind your own web server

Run `docker compose up -d` and forward the domain to `127.0.0.1:8788`. With Caddy:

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

`encode` halves the size of playlists. Video is already compressed.

If that web server runs in Docker too, put the relay on its network with a `docker-compose.override.yml`, and forward to `twitchunblock-relay:8788`. `docker inspect <container>` shows the network's name:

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

### On Oracle Cloud

Open ports 80 and 443 in two places:

1. **The network:** *Networking → Virtual cloud networks → your VCN → Security lists → Add ingress rules*, with source `0.0.0.0/0`, TCP, ports `80` and `443`.
2. **The server.** On Ubuntu:

   ```bash
   sudo iptables -I INPUT -p tcp -m multiport --dports 80,443 -m state --state NEW -j ACCEPT
   sudo netfilter-persistent save
   ```

   On Oracle Linux:

   ```bash
   sudo firewall-cmd --permanent --add-service=http --add-service=https && sudo firewall-cmd --reload
   ```

## Settings

They go in `.env`, next to `docker-compose.yml`.

| Setting | What it does |
|---|---|
| `RELAY_DOMAIN` | The relay's domain. Required |
| `RELAY_ALIASES` | Other domains for the same relay, separated by spaces. Video uses the one each request came through, so a network that blocks one can use another |
| `ALLOWED_ORIGINS` | The sites that can use the relay, separated by commas. By default, the official ones |
| `LIVE_SOURCE=twitch` | Also [opens lives from this server](#lives-from-the-relay). Off by default |
| `LIVE_IPV6=1` | Splits those lives between the server's [two addresses](#a-second-address). Off by default |
| `NTFY_WORKER` | The Worker whose ntfy messages the relay sends. Empty turns it off |
| `STATS_WORKER` | The Worker that can read the relay's counters. Empty turns it off |
| `DISCORD_BOT_TOKEN` and others | The [Discord bot](discord-bot.md) |

## How much bandwidth it uses

- **VODs:** all the video goes through the relay, about 1.5 to 3.5 GB per hour.
- **Lives:** only the playlists. Video comes straight from Twitch, unless three segments in a row can't reach the browser. That device then uses the relay for a week, or until Twitch answers again, and a notice says what usually blocks it.

## When the relay fails

The site changes server by itself, even in the middle of a video:

1. The official relay gives way to the second official relay, and then to the Worker. Any other relay gives way straight to the Worker.
2. The site asks `/health` every 30 seconds, for up to 30 minutes, and goes back when it answers. It does so twice per video at most, so a relay that comes and goes doesn't keep interrupting. VODs on the second relay always go back.

A missing segment (404) or a phone that loses its connection doesn't count as a failure.

A slow relay isn't a failure either. If two VOD segments in a row take longer to load than they last, `slowrelay.js` writes it in the error log once, and the video stays where it is.

`/health` answers 200 while the relay runs. `ok` turns `false` when the Discord bot has been disconnected for more than 5 minutes, and `docker ps` shows the container as `unhealthy`. Video keeps working. To see failed requests, run `docker compose logs relay`.

## Lives from the relay

With `LIVE_SOURCE=twitch`, the relay answers `/api/get-live?name=<channel>` from its own address. The apps use it for the **Moldova** source, because Twitch may show fewer ads to some countries. It only uses Twitch, and answers 404 when Twitch doesn't.

It also answers `/ping` and `/playlist/<channel>.m3u8`, for programs that expect a live's playlist address.

### One opening per channel

Twitch counts how many lives each address opens in an hour. Past a limit, some show "Commercial break in progress" until the next hour. So `docker/live-share.mjs` opens each channel once and shares it with everyone who watches it.

- Twitch is still asked for the title, the end of the live and country limits each time.
- A shared opening ends with the live, when Twitch refuses it, or when it stops moving for 20 seconds. After an hour, new viewers get a new one.
- `/health` counts openings under `live`. Many different channels in one hour can still pass the limit.

### A second address

On a server with IPv4 and IPv6, `LIVE_IPV6=1` splits the channels between both, so each one counts half. Everything else stays on IPv4. After three failures in a row, IPv6 rests for 5 minutes.

It needs Docker 27 or newer and this `docker-compose.override.yml`. Then run `docker compose up -d relay`:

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

## What else it does

- **VODs when no Worker answers:** `/api/get-m3u8` and `/api/vod-master` give a VOD's links when every Worker has failed, for example at its daily limit. Always on.
- **ntfy messages:** ntfy.sh refuses Cloudflare's shared addresses, so the Worker hands its messages to `/ntfy`. The relay only takes batches signed by `NTFY_WORKER`, each one once. ntfy.sh allows 250 a day for free.
- **Counters:** `docker/minutes.mjs` counts what goes through, minute by minute, for the [owner's dashboard](server.md#usage-count). They're only numbers, kept in memory for 26 hours, and only `STATS_WORKER` can read them. The same request brings the key of the [proxy session token](server.md#proxy-session-token) and carries back the [outside clients](server.md#outside-use-of-the-proxy).

## Security

The relay only passes on what the Worker's proxy accepts (see [Security](server.md#security)). It never connects to your server's internal addresses, even when a name or a redirect points to one.
