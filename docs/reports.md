# Read reports from your computer

`tools/reports.mjs` lists bug reports, suggestions and the Discord bot's to-do list, and lets you answer them and change their status. It's for the owner of the Worker, and it needs Node.js 18 or newer.

## Set it up

1. Create a key. This writes it to a file without showing it:

   ```bash
   mkdir -p ~/.twitchunblock && openssl rand -hex 32 > ~/.twitchunblock/reports-key
   ```

   On Windows, use Git Bash. You can also put the key in the `TU_REPORTS_KEY` environment variable.

2. In Cloudflare, open *Workers & Pages* → the Worker → *Settings* → *Variables and Secrets* → *Add*. Choose **Secret**, name it `REPORTS_KEY` and paste the file's content.
3. Run `node tools/reports.mjs`.

Without the secret, the address answers `404`. To revoke the key, change or delete the secret.

## Read

| To see | Add |
|---|---|
| Open reports, then suggestions by votes | nothing |
| Finished ones too | `--all` |
| Recent ones | `--since=7d`, or `30m`, `24h`, `2w`, `2026-10-13` |
| One kind | `--kind=bug`, `idea`, `suggestion`, `other` or `all` |
| One platform | `--platform=ios`, `web`, `tvos`, `android` or `discord` |
| One report with its conversation | `--id fb_…` |
| Its screenshots | `--photos fb_…` |
| Its detailed logs | `--journal fb_…` |
| The to-do list | `--todo`, and `--all` for the last 50 done |
| The files of a to-do card | `--files <id>`, or `all` for every open card |
| The Worker's answer as it is | `--json` |

`--limit=N` shows up to 200. Files are saved in `report-photos/`, which git ignores, or in the folder you give with `--out=<folder>`.

## Answer and change the status

| To | Run with |
|---|---|
| Answer a report | `--reply fb_… "text"`, or `--file <path>` instead of the text for several lines |
| Answer and change the status | `--reply fb_… "text" --to done` |
| See the answer without sending it | add `--dry` |
| Mark reports and cards done | `--done fb_…,<id>` |
| Change a report's status | `--status fb_… --to progress`, or `seen`, `accepted`, `test`, `done`, `refused` |
| Reopen a card | `--reopen <id>` |
| Move a card to *In test build* | `--test <id>` |
| Move a card to *Won't do* | `--wontdo <id>` |

- **Reports** change at once. The person sees it in the app, on the site or on Discord. An answer has up to 2,000 characters.
- **Cards** change within 2 minutes, because the bot does it. The tool warns you if a request has waited more than 10 minutes.

The tool can't delete or merge anything.

## What to know about the data

- **The to-do list is a copy.** The bot updates it after each change and every 15 minutes, from the last 500 messages of the channel. In a long list, texts get shorter first, and then the oldest items are left out. The tool says so.
- **Files of cards stay on Discord.** Their links last about 24 hours, and the bot renews them. The tool takes up to 25 MB per file and 200 MB per run.
- **Detailed logs** are the last 400 lines before the report. The Worker removes tokens, keeps the last three of each conversation for 60 days and never sends them to Discord.
- **Never shown:** e-mail, Discord account, install ID, IP address and tokens.

## The address behind it

`GET /api/admin/reports`, with `Authorization: Bearer <key>`:

| Parameter | Values |
|---|---|
| `id` | One report with its conversation. The rest is ignored |
| `kind` | `bug`, `idea`, `suggestion`, `other` or `all` (default) |
| `status` | `open` (default), `all`, or one status |
| `platform` | `ios`, `web`, `tvos`, `android`, `discord` or `all` (default) |
| `since` | A date or a duration: `30m`, `24h`, `7d`, `2w` |
| `limit` | 50 by default, 200 at most. `more: true` means there are others |
| `view` | `reports` (default), `todo`, or `photo` with `id` and `n` |
| `n` | The number of a screenshot, from `photoNumbers` |

`POST /api/admin/reports`, with the same key and a JSON body:

| Body | What it does |
|---|---|
| `{ "action": "reply", "key": "fb_…", "message": "…", "status": "done" }` | Answers a report. `status` is optional |
| `{ "action": "status", "key": "fb_…", "status": "done" }` | Changes a report's status |
| `{ "action": "todo", "ids": ["<card id>"], "done": true }` | Asks the bot to mark up to 100 cards. `false` reopens them |

Any other action gets `400`, and an unknown report gets `404`.

A wrong key gets `401`. After 10 in an hour, that address gets `429` until the hour is over. Everything done with the key goes to the admin log in `/stats`.

To test the Worker's side of the logs, run `node tools/journal-check.mjs`.
