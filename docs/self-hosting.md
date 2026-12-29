# Self-hosting

Your own Unblock on your computer or server: the site, its server and its database in one container. You need [Docker](https://docs.docker.com/get-started/get-docker/). No Cloudflare account, no clone.

## Start it

```bash
mkdir unblock && cd unblock
curl -O https://raw.githubusercontent.com/TwitchUnblock/TwitchUnblock-Web/main/docker-compose.yml
docker compose up -d
```

Open `http://localhost:8787`.

## Update it

```bash
docker compose pull && docker compose up -d
```

## Settings

All optional. Change them in `docker-compose.yml`, then run `docker compose up -d` again.

| Setting | What it does |
|---|---|
| `PUBLIC_URL` | The address people open, without a final `/`. Default: `http://localhost:8787` |
| `TWITCH_CLIENT_ID` | Lets people log in with Twitch. Create an app in the [Twitch console](https://dev.twitch.tv/console) with your `PUBLIC_URL` and a final `/` as its redirect URL, and paste its Client ID |
| `ADMIN_TWITCH_IDS` | Your Twitch user ID, to open the developer tools on `/stats`. Separate several with commas |
| `TRUST_PROXY` | Set it to `1` only behind your own reverse proxy, such as Caddy or nginx, that adds the visitor's address to `X-Forwarded-For`. Otherwise all visitors share the same limits |
| `ALLOWED_ORIGINS` | Other sites that can play video through yours, separated by commas. `*` allows any. Empty: only yours and the official one |
| `SITE_DEFAULTS` | The settings new visitors start with, as JSON |

`SITE_DEFAULTS` uses the names in a backup file (profile picture → **Backup** → **Export**), plus `"tour": false` to skip the guided tour:

```yaml
SITE_DEFAULTS: '{"lang":"en","qualityPref":"1080","shareUsage":false,"tour":false}'
```

## Good to know

- **Data** lives in the `twitchunblock-data` volume.
- **Memory:** about half a gigabyte.
- **Bandwidth:** a VOD uses 1.5 to 3.5 GB per hour, received and sent again. A live uses very little, unless the browser can't reach Twitch's video servers.
- **Live notifications** work without extra setup.
- **Security:** the container runs without administrator rights, and only the site and `/api` can be reached from outside.
- **Your own image:** clone the project and replace `image:` with `build: .` in `docker-compose.yml`.

## When something fails

| You see | Do this |
|---|---|
| The page doesn't open | Run `docker ps`. It should say `healthy`; if not, read `docker logs twitchunblock` |
| Twitch rejects the login | The redirect URL in the Twitch console must be exactly your `PUBLIC_URL` with a final `/` |
| Visitors hit limits too soon | You're behind a reverse proxy: set `TRUST_PROXY` to `1` |
| Updates bring nothing new | Your file is from before 22 December 2026. Download `docker-compose.yml` again |

To relay only the video from a server of yours, see [Video relay](relay.md).
