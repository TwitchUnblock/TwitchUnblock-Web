# Read reports from your computer

`tools/reports.mjs` lists the bug reports and suggestions on the owner's
computer — and, with `--todo`, the Discord bot's to-do list; with `--photos`,
it downloads a report's screenshots, and with `--files`, the attachments of a
to-do card's original message —, so the coding assistant reads (and sees)
them directly instead of having them copied by hand, and marks what it fixed
as done itself. It calls `/api/admin/reports` on the Worker with a dedicated
key, `REPORTS_KEY`, which reads them and makes three changes only: a written
reply to a report, its status, and to-do cards marked done or open again.

Setup, once:

1. Create a key, straight into its file so it never shows on screen (Git Bash
   on Windows has `openssl`):
   `mkdir -p ~/.twitchunblock && openssl rand -hex 32 > ~/.twitchunblock/reports-key`
   — that is `%USERPROFILE%\.twitchunblock\reports-key`, one line. (Or run
   `openssl rand -hex 32` and paste the result alone in that file, or in the
   `TU_REPORTS_KEY` environment variable.)
2. Cloudflare dashboard → *Workers & Pages* → the Worker → *Settings* →
   *Variables and Secrets* → *Add* → type **Secret**, name `REPORTS_KEY`,
   value: the same key (the content of that file).
3. Run `node tools/reports.mjs`.

The route only exists once the Worker is deployed from `main` with it; until
then, or without the secret, it answers `404` like an unknown address (the
Docker image doesn't set the secret: the route stays off there).

```bash
node tools/reports.mjs                 # open bug reports (newest first), then suggestions by votes
node tools/reports.mjs --all           # finished ones too (done, declined, merged)
node tools/reports.mjs --since=7d      # active in the last 7 days (30m, 24h, 2w, or a date: 2026-10-13)
node tools/reports.mjs --kind=bug      # bug | idea | suggestion | other | all
node tools/reports.mjs --platform=ios  # ios | web | tvos | android | discord
node tools/reports.mjs --id fb_…       # one report with its whole conversation
node tools/reports.mjs --json          # the Worker's answer as it is (JSON)
node tools/reports.mjs --todo          # the Discord bot's to-do list: open items, newest first
node tools/reports.mjs --todo --all    # … then the 50 latest done ones (--json: the answer as it is)
node tools/reports.mjs --photos fb_…   # the screenshots of a report and of its replies, saved to report-photos/fb_…/ in this repository
node tools/reports.mjs --journal fb_…  # the detailed logs attached to a report or its replies (the last three), saved as text to report-photos/fb_…/
node tools/reports.mjs --files <id>    # the attachments of a to-do card's original message (id shown by --todo; "all": every open card), saved to report-photos/todo-<id>/
node tools/reports.mjs --done fb_…,<id>  # marks done: reports (fb_…, status “Done”) and to-do cards (ids shown by --todo), mixed, comma-separated
node tools/reports.mjs --reopen <id>   # to-do cards open again
node tools/reports.mjs --wontdo <id>   # to-do cards set to "⛔ Won't do" (a duplicate, a refusal; for a report: --status fb_… --to refused)
node tools/reports.mjs --status fb_… --to progress  # another status: seen | accepted | progress | done | refused
node tools/reports.mjs --reply fb_… "text"       # the developer's reply, exactly as from /stats (the person reads it in their conversation, the report's Discord post copies it)
node tools/reports.mjs --reply fb_… --file <path>  # … from a UTF-8 text file (several lines); 2,000 characters at most, empty or longer: refused
node tools/reports.mjs --reply fb_… "text" --to done --dry  # --to: the status too, right after the reply; --dry: prints the request without sending it
```

Also `--limit=N` (200 at most) and `--url=<Worker>` (or `TU_WORKER_URL`;
default `https://test2.kurzmathis4.workers.dev`). Node 18 or later, no
dependency. The key is never printed, not even partly (errors included), and
only travels over HTTPS (plain `http://` only to this computer, for tests).

**Detailed logs** (`--journal fb_…`): with the *Detailed log* setting on (apps
and website, off by default), a report or a reply carries the last 400 lines
of that log (`journal`, one line each, 64 KB at most). The Worker removes
tokens, signatures and authorization headers again, keeps the last three of a
conversation under their own key (`fblog_<report>`, 60 days, never read by the
list, never posted to Discord: the post only says how many lines came) and
returns them with `?id=` only (`journals`: message number, date, lines,
text). `--id` lists them; `--journal` writes each one as
`report-photos/fb_…/journal-msgNN.txt`, to search or read whole.
`node tools/journal-check.mjs` checks the Worker side and the wiring of the
apps and the site.

**Screenshots** (`--photos fb_…`): the tool reads the report's conversation
(`id`), then asks for each picture by its number (`view=photo`) and saves it
to `report-photos/fb_…/` at the root of this repository, wherever the tool
is run from (ignored by git; `--out=<folder>` for another one), named after
the message and the number (`msg00-user-photo0.jpg`: the report itself,
`msg03-dev-photo5.png`: the developer's reply #3), then prints
the paths it wrote. Only JPEG, PNG and WebP images are written, checked from
their first bytes on both sides: the Worker refuses anything else (`415`) and
the tool checks again; a picture that's missing or refused is listed, the
others are still saved (exit code 2). One D1 read per picture.

**The to-do list** (`--todo`): the Discord bot keeps a copy of its to-do
channel in the Worker (its memory, key `todo_mirror`) — only the cards it
posted there (*Add to to-do*, *Add conversation to to-do*, `/todo`), open and done. It reads the channel
again (its last 500 messages) a few seconds after an add, a **Done** or a
**Reopen** (once for a burst of clicks), when it connects and every 15
minutes — so cards deleted or edited by hand follow —, and only writes the
copy when something changed (and once after a restart): one D1 write per
change, no read. `--todo` reads it through the same route and key
(`?view=todo`): for each item its type (to-do, suggestion or conversation),
open or done, date (for a suggestion, the quoted message's; for a conversation,
its first message's), author (for a conversation, everyone in it), who added
it, text (a conversation's transcript), number of attachments, the card's
Discord link and the original message's (for a conversation, its first and
last messages', and how many messages). All open items (300 at most) and the
50 latest done ones, texts cut at 1,500 characters (4,000 for a conversation);
but the copy holds 400,000 characters at
most (20,000 for the rest of the bot's memory), so a long list first gets
shorter texts (down to 80 characters), then leaves its oldest items out, done
ones first — counted in `omitted`, and the tool says so (`partial`: more than
500 messages in the channel). The date at the top is the copy's last change. A
card deleted in Discord leaves the copy at the next read.

**To-do attachments** (`--files <id>`, or `--files all`): the files stay on
Discord. For the 40 latest open cards that have some, the bot reads the
original message (a conversation's messages, in one request) and copies each
attachment's name, size, type, picture size and link (`cdn.discordapp.com` or
`media.discordapp.net`). Discord signs those
links for about 24 hours, so the bot reads the message again when less than 6
hours are left (15 messages at most per read of the channel; a message it
can't read — deleted, or in a channel the bot can't see — is retried every 30
minutes and noted once in its log). The Worker only passes links of that form,
30 per card at most. `--todo` shows each card's id and its attachments; the
tool then downloads them straight from Discord, without the key, to
`report-photos/todo-<id>/` (`--out=<folder>` for another one), named `file1.png`,
`file2.mov`… (extension from a closed list, `.bin` otherwise: nothing the user
wrote becomes a file name), 25 MB per file and 200 MB per run at most. An
expired link is refused before any request.

**Marking things done** (`--done`, `--reopen`, `--status … --to …`, which
can go together): every key or id is checked before any request (unknown
formats are refused, and so is the same card in both `--done` and
`--reopen`), then the tool prints what changed, report by report and card by
card.
- A **report** (`fb_…`) changes status at once, exactly as from `/stats`:
  the person sees it in the app or on the website, duplicates merged into it
  follow, and its Discord post gets `📌 Status: … (from the developer's
  tool)` — the bot sets the post's tag and, for *Done*, asks where the fix
  will ship (the person is told when it's live) — like after `/stats`.
  Already in that status: nothing changes. The tool shows the status before
  and after.
- A **to-do card** (an id from `--todo`): the Worker doesn't talk to
  Discord. It keeps the request in the bot's memory (`todo_actions`: one per
  card — the latest wins —, the 100 latest), and the bot applies it within 2
  minutes exactly like the card's **Done** / **Reopen** / **In test build**
  button (`--test`; reports have no such status, use `--status … --to
  progress`) / **Won't do** button (`--wontdo`, for a duplicate or a refusal;
  a report: `--status … --to refused`), then the `--todo` copy follows. *In
  test build* and *Won't do* requests carry no `done` field: a bot older
  than them leaves them waiting instead of reopening the card. The tool says what the copy knows of each card
  (text, open or done) and how many requests are waiting — and warns when
  one has been waiting for more than 10 minutes (bot stopped or not up to
  date?). A card the bot can't find in the to-do channel is dropped, noted
  once in its log.

The tool can't reply to anyone, delete or merge anything: the route doesn't
take it. With a Worker from before this (no `POST`), it says so plainly.

The route itself, `GET /api/admin/reports` with `Authorization: Bearer <key>`:

| Parameter | Values |
|---|---|
| `id` | One report (`fb_…`) with its whole conversation; the other parameters are ignored |
| `kind` | `bug`, `idea` (Discord suggestions included), `suggestion`, `other`, `all` (default) |
| `status` | `open` (default: not done, declined or merged), `all`, or one status: `new`, `seen`, `accepted`, `progress`, `done`, `refused` |
| `platform` | `ios`, `web`, `tvos`, `android`, `discord`, `all` (default) |
| `since` | ISO date or duration (`30m`, `24h`, `7d`, `2w`): reports created, answered or changed since then |
| `limit` | 50 by default, 200 at most: newest reports first, `more: true` when others are left |
| `view` | `reports` (default), `todo`: the bot's to-do list instead — `{ at, items, omitted?, partial? }`, the other parameters are ignored —, or `photo` with `id` and `n` |
| `n` | With `view=photo`: the number of a screenshot (`photoNumbers` of a message, 0 to 999). The picture itself, as a download (`Content-Disposition: attachment`, `Cache-Control: no-store`, `nosniff`, a CSP that runs nothing), only if its bytes are a JPEG, PNG or WebP image — the type noted when it was sent isn't trusted (`415` otherwise); `404` when there's no such picture. One D1 read |

Each report comes with its key, kind, platform, app version and build,
creation and last-activity dates, status, title, message, conversation (who —
user or developer —, text, date; in a list the last 5 messages, cut at 600
characters, all of them with `id`), votes for a suggestion, the number of
screenshots and, for each message, their numbers (`photoNumbers`; the
pictures themselves only one at a time with `view=photo`), the technical info shown before sending
(device, system, browser, page without its query string…), the attached
error log and the name the person signed with, if any (`name`; `nameSource`
is `twitch` for the account they were logged in with, `pseudo` for a nickname
typed in — neither is checked). Never: the contact (e-mail, Discord account), install ID, IP
address, token or its hash, Discord links (only the to-do list has some: its
cards and the messages they quote, which open only for the server's members).

`POST /api/admin/reports`, same key, JSON body — the only three changes:

| Body | What it does |
|---|---|
| `{ "action": "reply", "key": "fb_…", "message": "…", "status": "done" }` | The reply of `/stats` (above): added to the conversation, copied to the report's Discord post (*from the developer's tool*), delivered by the bot to whoever wrote from Discord. Text only, cleaned like `/stats`, 2,000 characters at most (longer: `400`, never cut). `status` is optional: set right after the reply, like the `status` action. Answers `{ ok, key, replied, n, status, previous, unchanged, kind, suggestion, title, dups }` (`statusError` if the reply went out but the status didn't change); `404` for an unknown report |
| `{ "action": "status", "key": "fb_…", "status": "done" }` | `done`, `refused`, `accepted`, `progress` or `seen` (not `new`): the status change of `/stats` (above). Answers `{ ok, key, status, previous, unchanged, kind, suggestion, title, dups }`; `404` for an unknown report. One D1 read before the change |
| `{ "action": "todo", "ids": ["<card id>", …], "done": true }` | 1 to 100 card ids (digits), `done: false` to reopen: queued for the bot (one D1 write, in place: a request arriving meanwhile, or one the bot is removing, is never lost). Answers `{ ok, done, cards: [{ id, known, wasDone, type, text }], mirrorAt, pending, oldest }` — what the bot's copy says of each card (one D1 read) and how many requests are waiting |

Any other action (delete, merge…) gets `400`.

The key is checked in constant time; a wrong one gets `401`, and after 10
wrong keys within an hour from one address (a `/64` in IPv6), that address
gets `429` until the hour is over. Besides those three changes it opens
nothing — no deletion, merge or picture, not the other `/stats` tools — and neither
a Twitch token nor the bot's secret opens this route. Everything goes to the
admin log, from *feedback key* (in `/stats`): `reports.read` (filters and number of
reports, nothing personal), `todo.read` for the to-do list (number of
items), `reports.photo` for a screenshot (the report and the number),
`report.reply` for a reply (the report and the start of the text), `report.status` for a status (the report and its new status), `todo.done` /
`todo.reopen` for cards (their ids). One D1 query per read, stopped at
`limit`; votes are only counted for the suggestions returned. Outside this
route, only the bot reads its copy of the to-do list and its requests (with
its own secret, `FEEDBACK_BOT_SECRET`). To revoke the key, delete or change
the secret.
