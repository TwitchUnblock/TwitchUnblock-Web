# Discord bot

A small bot runs inside the [video relay](relay.md).
Everything it writes is in English. Only the server owner and
`DISCORD_ADMIN_IDS` act as the developer; the developer commands are also
limited to server admins in Discord.

**Feedback bridge** (a private **forum** channel):

- Each bug report or idea gets its own post, where the person's replies land
  too; its title (and its **Name** field) carries the name the person signed
  with — Twitch account or nickname —, to spot who comes back. Writing in the post sends your reply, screenshots included (JPEG, PNG
  or WebP) — the person reads it in **My reports**, no account needed. The bot
  reacts ✅ once it's sent, ❌ with the reason otherwise; start a message with
  `//` for a private note.
- **Quick replies**: buttons under each new report ("Thanks, noted", "Send a
  screenshot", "More details", "Fixed next version" — which also marks it
  In test build —, "Already fixed", "Can't reproduce"). The server owner is pinged
  for a new report, once every 10 minutes at most. Links in reports show no
  preview.
- The post's **status tag** — New, Seen, Accepted, In progress, In test build (the fix or feature is in a test build; app versions from before 8 December 2026 show “In progress” instead), Done,
  Declined — sets the report's status (the bot creates missing tags and
  renames older ones). Replying to a "New" report marks it "Seen". What you do
  from `/stats` or the app is copied into the post.
- **"It's live"**: when a report becomes Done, the bot asks where the fix
  ships (app, website, both, Apple TV app, Android app); when that version is
  out, the person is told in **My reports** ("Good news: the fix is out…").
- `/delete` (report and post, after a confirmation), `/block` (the person can
  no longer write in it), `/merge into:<other post>` (a duplicate: the person
  is told and gets the other report's status updates).
- Done or Declined posts are archived after a day without activity; a reply
  from the person brings them back.
- `/bug` and `/idea`: any member can report from Discord, with an optional
  `screenshot`. Replies reach them in a direct message (their DMs from server
  members must be open), your screenshots attached as files — also those sent
  from `/stats` or the app, even without text. If Discord refuses the files,
  the text still goes and the post says so. Under each message, **Reply**
  answers with text and **Send screenshots** with up to 3 pictures (JPEG, PNG
  or WebP, stored downsized), shown in the post, on `/stats` and in the app.
  A message typed straight to the bot gets a pointer to those buttons (once an
  hour); the bot keeps nothing of it. 20 replies per hour per person.
- Update order: the **Worker first**, then the bot (`docker compose pull`). An
  older bot keeps working with a newer Worker (no pictures in DMs, as before);
  a newer bot with an older Worker can't store the person's screenshots and
  says so, and its `/live`, `/top`, `/my-reports` and `/suggest` answer with
  an error until the Worker is updated.
- Reports from before the bridge (or whose delivery failed) get their post
  too, oldest first: the original message with its screenshots, then the rest
  of the conversation in one message. A report is never kept longer because
  of it.
- Suggestions sent with `/suggest` (see *For everyone*) are ideas with a
  title: they get their post too, named "💡 Suggestion · title", tagged
  **Suggestion** (the bot creates that tag if it can, next to the status
  tags), with a link to their public card. Replies, statuses, quick replies,
  `/merge`, `/delete` and `/stats` work as for any report; the card follows
  the status. Deleting the suggestion (`/delete`, `/stats` — one report or
  *Erase all* —, `/forget-user`) deletes its card too, with the author's
  name, avatar and text: like the posts deleted in `/stats`, it goes through
  the bot's trash, and the bot first checks the message is one of its
  suggestion cards (that suggestion's, or one already without buttons).

**Alerts and daily summary** (a private channel, picked with `/setup`): main
or fallback Worker failing (daily request quota), ntfy notifications paused,
Discord webhook refused, iOS or website CI failing — once when it breaks, once
when it's back; and, at start, a reports forum that looks visible to everyone.
Every morning (9:00 Europe/Paris): reports awaiting your reply, yesterday's
users (iOS, web, Apple TV, Android) and notifications, current versions.
`/summary` posts it now.
The relay itself can't report its own outage: set the Worker's `ALERT_WEBHOOK`
secret to a webhook of that channel, and the Worker checks the relay and the
bot every 5 minutes.

**Operations** (same private channel; each alert once a day at most, or once
per version):

- **Daily caps at 80%**: new reports, replies, new installs counted, ntfy
  topics and tests, ntfy messages (invitations to switch), followed-channel changes, poll
  votes and announcement reactions, report screenshots — the Worker's own
  limits (see [Security](server.md#security)): past them, more are refused until
  midnight UTC.
- **Database at 70%** of D1's 500 MB (free plan); reports stop at 400 MB.
- **Scheduled task silent for 5 minutes** (live notifications, relay watch),
  then back.
- **Cloudflare free quotas at 70%** — Worker requests (100,000 a day), D1 rows
  read (5 million) and written (100,000), for the main Worker's account — when
  `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are in the relay's `.env`
  (below). Without them, this check is off. The bot reads them every 15
  minutes (every 5 past 70% of the requests) and sends the request count to
  the Worker, which keeps a [reserve](server.md#daily-quota-reserve) for what matters;
  it also says when the reserve starts and when playback leaves the main
  Worker (once a day each).
- **"VPS not up to date"** when the relay's image is behind GitHub for its own
  files (`worker.js`, `docker/`, `Dockerfile`), **"Worker not up to date"**
  when `worker.js` changed on `main` after the deployed version — checked
  every 30 minutes with GitHub's public API, said 30 minutes after the delay
  is first seen (the time to build and deploy).
- `/status` (developer only): main and fallback Workers, database size, ntfy
  messages sent today against ntfy.sh's 250 and any pause, notification queue,
  the scheduled task's last run, relay and Worker versions, how long the bot
  has been connected, the assistant (its channels, answers of the day,
  Workers AI neurons used against the cap, when the docs were read), and the
  Cloudflare quotas when set (with the reserve, once it has started) — in one
  message,
  ending with the 5 D1 queries that read the most rows today (UTC): the start of
  each query, rows read and calls (D1 query insights, same token; if Cloudflare
  refuses, one short line says so).
- `/forget-user who:` (developer only) erases a person's data, after showing
  what will go: for a **Twitch account** (`@name` or numeric ID) its backup,
  synced settings and usage entry; for an **install ID** (random ID of an app
  install or a browser) its usage entry, poll votes and announcement
  reactions; **reports** (their `fb_…` key, or the link or ID of their
  Discord post; or a `@Discord user`, for what they sent with `/bug`, `/idea`
  or `/suggest`, and their suggestion votes) with their screenshots,
  conversation, Discord post, public card (a suggestion's) and the votes
  they got; **notification
  subscriptions** (an app's ntfy topic, `tu-…`). Reports and
  subscriptions aren't tied to an account or an install, so name them too.
  Up to 10 at once, separated by spaces. The preview shows the Twitch account
  it found — numeric ID and current username — and confirming erases that
  very account, by its ID: the username isn't looked up again, so it can't
  have moved to someone else in between (erasing without a preview takes IDs
  only). Same tool on `/stats`. Both go to the admin log with only what kind
  of data was erased and how much (and who erased it, from where, when) —
  never whose it was; same for erasing a backup and synced settings.
- What the bot does for the developer (replies, statuses, deletions, merges,
  announcements, polls, `/setup`, published release notes) goes to the
  [admin log](server.md#security) with the member's name.

**Community**: `/announce` shows the developer banner in the app and on the
website (`/announce-clear` removes it); its form takes the title, message,
link, [report buttons](server.md#usage-count) (`bug`, `idea` or `both`) and duration,
filled in by `template:`. `/app-announce post text: [duration]
[link] [title]` does the same from the command line, with the same fields,
limits and durations as `/stats` (title 80 characters, message 500, `https://`
link, 1 minute to 30 days — `30m`, `6h`, `3d`…, 24 hours by default): it
first shows a preview only you see — with the announcement it would replace —
and nothing goes out before **Publish** (**Cancel** drops it; a preview lasts
15 minutes). `/app-announce clear` removes it. Publishing and removing go to
the admin log, as from `/stats`. `/poll` starts a poll in the app and on the
website, as from `/stats` (2 to 20 choices, one or several per person, 24
hours by default; it replaces the one running), and `/poll-end` ends it: its
results come as a draft in the alerts channel. When a new app or website version is
out, a draft of its release notes appears in the private channel — **Publish**
posts it in the announcements channel, mentioning the release role if you
picked one, and the role of its platform (*iPhone & iPad* for the app,
*Website* for the website — see `/roles-setup`): someone who uses only one
app is only pinged for it. Members take or drop that role with `/release-pings` or the
**🔔 Release pings** button the bot posts there — so anyone can get it: the
bot refuses a role managed by an integration, with permissions, or allowed
into a channel. New test builds are posted in the test builds channel, one
message per platform (iPhone, Apple TV, Android) that mentions only that
platform's testers role: the iPhone ones point to the main source (it lists
TU Test), the Apple TV ones to its test source for ATVLoadly. Like the
release pings button, the bot keeps a message at the bottom of that channel
with one button per platform (📱 iPhone, 📺 Apple TV, 🤖 Android — each
testers role picked with `/setup`): tapping one takes or drops that role.

**For everyone** (answers only the person sees, in their Discord language
when it's French, Spanish or Russian, English otherwise; what the bot posts
in a channel stays in English):

- `/roles`: a menu of the roles on offer, the person's own ticked; ticking or
  unticking, then closing the menu, adds and removes them one by one (only
  those that changed; the person's other roles are never sent back), and the
  bot says what worked ("+A −B") and what didn't. One change every 5 seconds
  per person. The
  developer picks the roles with `/roles-config add role: [description]
  [emoji]` (again to change them), `remove` and `list`; the roles chosen with
  `/setup` — release pings, polls (*Polls role*), and the iPhone, Apple TV and
  Android testers — are always in the list (one that isn't safe is only used
  for mentions). One menu per group: pings and test builds (with those of
  `/roles-config`), the apps the person uses, the languages they speak, and
  helping out (Translator, Helper) — the last three made by `/roles-setup`;
  a menu never touches the roles of another. Only safe roles are taken, and they're checked
  again each time one is given: not managed by an integration, without
  permissions, not named in any channel's permissions, below the bot's own
  role. A role that stops being safe is no longer shown nor given, and the
  alerts channel is told (once a day). `/roles public:True` (developer only)
  posts a permanent message in the channel — the list with its descriptions
  and the same menu, where nothing is ticked: picking a role there gets it,
  or drops it if you had it, with an answer only you see. Posting it again
  replaces the previous one; it follows `/roles-config` and `/setup` changes.
- `/download`: every way to install — iPhone and iPad (the source for
  AltStore, SideStore or Feather, which also lists TU Test; the latest IPA),
  Apple TV (the ATVLoadly source of its stable releases — test builds go to
  testers, with their own source), Android (the APK releases, saying when
  there are only test builds so far), the website (and self-hosting), and the
  Unblock Connect extension (Firefox Add-ons, the Chrome, Edge and Brave
  zip, the install guide). `public:True` (developer only) posts it in the
  channel.
- `/version`: latest versions — iPhone app and TU Test, Apple TV (test, and
  stable once its source exists), Android, website, extension (and its
  Firefox Add-ons version while Mozilla reviews the newer ones) — read from
  the raw source files and the public releases API on GitHub (no token), the
  website and Firefox Add-ons, kept 10 minutes; one that can't be read shows
  as unknown.
- `/help`: the commands useful to the person (the developer's too, in a box below
  the list, for the developer).
- `/live channel:` (a name, `@name` or a twitch.tv link): if the channel is
  live, its title, category, viewers, uptime and thumbnail; otherwise
  "offline" with when its last live started. `/top [category] [language]`:
  the 10 biggest lives right now, of a category (found by its name, like the
  website's search) and a language if given, with a menu that opens one of
  them like `/live`. Both have buttons to the channel's page on the website
  and **Open in the app** — Discord only takes http(s) links, so it points to
  the Worker's `/api/open/live?channel=<name>`, which checks the name and
  redirects (302) to `twitchunblock://live/<name>` (no button when
  `FEEDBACK_WORKER` isn't an `https://` address). The data comes from the
  Worker (Twitch's public GQL, like the website), kept 60 seconds per channel
  or search; one new lookup every 5 seconds per person. The answer is for the
  person only; with `public:True`, it's for everyone in the channel (one
  public answer every 10 seconds per person — sooner, it's for the person
  only). The `/top` menu always answers just whoever picks a live.
- `/live-alerts add channel:` (a name, `@name` or a twitch.tv link): a direct
  message when that channel goes live — the `/live` card, in the person's
  language. The first one sends a test message: with direct messages closed,
  nothing is kept and the bot says how to open them. `remove` (the person's
  channels are suggested) and `list`. 25 channels per person, 500 on the
  server. Every 2 minutes the bot asks the Worker (`lives`: up to 100
  channels in one Twitch request) and alerts once per new live, recognized by
  its start time and kept in the bot's memory (`live_seen`), so a restart
  doesn't repeat it; a channel already live when added, or live again within
  30 minutes, doesn't alert.
- `/emote name:` posts a 7TV emote in the channel (a GIF when animated, a PNG
  otherwise), with its name and author. Names are suggested as you type
  (7TV's public search, kept 10 minutes); private, unlisted and flagged
  emotes (sexual, epilepsy, edgy, refused on Twitch) are left out. One emote
  every 10 seconds per person.
- `/suggest`: a form (title, description). The suggestion becomes a report
  (in the forum, `/stats` and `/my-reports`; the developer's replies come in
  a direct message, as for `/bug`) and a public card in the suggestions
  channel (`/setup`; without one, the channel where `/suggest` was used, if
  the person can write there — no card in a read-only channel):
  **👍 N** to vote — one vote per member, tapping again takes it back, counted
  by the Worker — and **Planned**, **Done**, **Declined** for the developer
  (the report's status — Accepted, Done, Declined —, so the post's tag, the
  card and a direct message to the author). One suggestion every 10 minutes
  per person, 5 a day per person, 50 a day in all. `/suggestions top`: the 10
  most voted open suggestions, with a link to their card — the same answer
  for everyone for 60 seconds, read again sooner after a vote, a new
  suggestion, a status change or a deletion.
- `/my-reports`: what the person sent with `/bug`, `/idea` and `/suggest`
  (only theirs: the bot takes their Discord ID from the command, never from
  an option) — short title, date, status, votes, a link to the card and, for
  those who can open the private forum, to the post. Kept 60 seconds per
  member (votes others give may show up to a minute late), read again once
  they send something or vote.

**Welcome messages** (`/setup use: Welcome messages for new members` in the
channel; *Stop the welcome messages* to turn them off): each newcomer gets a
message in English that mentions only them, with **Download** (the `/download`
answer), **Pick roles** (the `/roles` menu, when roles are offered) and
**Help** (`/help`) — answers only they see, in their language. No message for
bots; members who join within a few seconds of each other share one message;
more than 10 arrivals in a minute (a raid) means no message at all until 10
minutes after the last one, and the alerts channel is told once. This needs
the privileged **Server Members Intent** (step 2 below): the bot only asks for
it while a welcome channel is set. If it isn't enabled, Discord refuses the
connection (code 4014): the bot reconnects without it, turns the welcome off
and says so once in the alerts channel — enable the intent, then run `/setup`
again in the welcome channel.

**Votes** (`/setup use: Votes: ✅ and ❌ under every message` in the channel,
for example one where members suggest names; *Stop the votes in this channel*
to turn it off there): every message a member posts there gets ✅ then ❌ from
the bot — replies included, not bots or system messages — so the others vote
with a tap. Up to 10 channels (an 11th replaces the oldest, and the answer
says which one). When a channel is picked, its last 100
messages get them too; after a restart, so do those posted while the bot was
off.

**More roles** (`/roles-setup`, a preview first, then `apply:True`): creates
what's missing among the apps roles (*iPhone & iPad*, *Apple TV*, *Android*,
*Website* — the release notes of that platform mention it), the languages
(*English*, *Français*, *Español*, *Русский*, *Português*, *Deutsch*,
*Italiano*, *日本語*, *中文*), *Translator*, *Helper*, *Bug Hunter* and *Idea
Maker* — without permissions, at the bottom of the list — and a public
#translations channel. Unlike `/server-setup`, it moves, renames or changes
nothing that exists; it fills the bot settings still empty (these roles, the
support channel) and the roles menu follows. `/onboarding` then adds the
apps and languages questions.

**Earned roles**: *Bug Hunter* goes to whoever sent a `/bug` from Discord
that's marked Done, *Idea Maker* for an idea or a suggestion — once each
(`awards_given`, in the bot's memory: a role taken back by hand doesn't come
back). Reports done earlier are caught up at each connection and after
`/roles-setup` (the Worker's `awards`: the Discord authors of done reports).

**Helper pings** (`/setup use: Support` in the help channel — `/roles-setup`
picks #support if none is set; *Stop the Helper pings* to turn them off): a
question there — a member's message that doesn't reply to someone else —
still unanswered after 30 minutes gets a reply from the bot mentioning
*Helper* (several waiting ones share one message). It's answered when a
Helper or the developer writes, or when someone else replies to it or
mentions its author. Kept in memory only: a restart forgets the questions
waiting.

**Assistant** (`/setup use: Assistant: answer questions here by myself` in a
channel, up to 10; *Assistant test* answers admins too, for a private channel
to try it; *Stop the assistant in this channel*): the bot answers questions
about TwitchUnblock by itself, without a command, from the documentation —
the iPhone app's README and DOCUMENTATION, the Android README, this
repository's README and DOCUMENTATION, read from GitHub every 6 hours (the
build, signing, configuration and deployment sections left out). In those
channels and their threads, it replies to a member's message that looks like
a question or a problem (a `?`, a question word, *bug*, *crash*, *doesn't
work*… in English, French, Spanish, Portuguese, German, Italian and Russian)
when a passage of the docs is close enough; otherwise it stays quiet:
chatting, a reply to someone else, a message that mentions others, a role or
everyone, the developer and admins (except in a test channel), and whenever
the docs don't answer. Anywhere else on the server — not in the reports
forum, the alerts, to-do, announcements, test builds or suggestions channels
— it answers when mentioned (`@bot how do I…`) or when someone replies to one
of its answers (a follow-up: it gets the earlier question and answer too);
mentioned, it says when the docs don't cover the question and suggests
`/bug` or `/idea`. Answers come in the message's language, under 1,200
characters, mention no one and end with a small line: *Automatic answer from
the docs — it can be wrong. Still stuck? /bug*. Limits: 200 answers a day,
15 per person, one every 30 seconds per person (a ⏳ reaction on a mention
past a limit). How: the passages closest to the question (multilingual
embeddings, `@cf/baai/bge-m3`; those of the app it names first — Android,
iPhone, website) go with it to `@cf/google/gemma-4-26b-a4b-it`
on Cloudflare **Workers AI**, through the Worker (`ai-embed`, `ai-answer` and
`ai-usage` on the bot's route; the `AI` binding of `wrangler.toml`). Free:
10,000 "neurons" a day per Cloudflare account, about 30 per answer and 80 to
read all the docs; the Worker stops at `AI_DAILY_NEURONS` (9,000 by default)
until midnight UTC, and in the meantime whoever mentions the bot is told once
when it's back. The last 300 questions and answers stay in the bot's memory
for follow-ups (a restart forgets them); nothing is written to the database
and its log holds no message text. `/status` shows its channels, answers of
the day and neurons used. Only on the bot's own server. A Worker without the
binding (Docker, fallback) answers "AI not configured", and `/setup` says
so.

**Bot status**: a purple "streaming" badge — Discord only shows it with a
twitch.tv link, the one of the biggest live of the moment (the Watch button
of the bot's profile opens it) — and a line that changes every 2 minutes:
that live ("🔴 xQc · 21.5K viewers", read again every 10 minutes at most),
`/live-alerts`, then the website.

`/forget-user` also erases what the bot keeps itself about the person: live
alerts, earned roles given, and whether they turned off the shipped
announcements' notifications.

**To-do**: right-click a message (long-press on mobile) → *Apps* → **Add to
to-do** sends a good suggestion to the to-do channel as a card: the
message's first line as its title and the rest as its text, **Reported
by** (a mention of the author and their username), **Channel** (where the
message was sent, as a link that opens it: `#name`, or *Direct message* /
*Group DM*), **Source**
(*Jump to message*, and its number of attachments), **Status**, the message's first
image (not one hidden as a spoiler), and *Added by* with the adder's avatar
below. It also adds 📝 to the original message (on the bot's server; **Add to
to-do** also works on a message in another server or a direct message, see
below). The buttons follow the status — ⚪ Open: **In test build**, **Done**,
**Won't do**; 🧪 In test build (the fix is in a test build): **Done**, **Won't
do**, **Reopen**; ✅ Done or ⛔ Won't do: **Reopen** — and **Edit** always opens a form to change the title
and the text. For several messages at once (a conversation), use **Add
conversation to to-do** on its *first* message: the bot answers (for you only)
with a menu of the next 24 messages; pick the *last* one, and a single
**💬 Conversation** card holds them all — the first message as its title, who
said what, one line per message (texts shortened together to fit the card,
bots' messages left out), **People**, **Channel**, and links to the first and last
messages with the number of attachments in **Source**. `/todo text:` adds an
item by hand (title and text, no source). Developer only. Cards posted before
22 November 2026 (titled *Suggestion*, *To-do* or *Conversation*) are still
read, and take the new look at their first button or edit. The bot keeps a
copy of the list in the Worker, read from the owner's computer with
[`tools/reports.mjs --todo`](reports.md) (*In test
build* shown, *Won't do* counted with the done ones as closed); cards can
also be marked done, reopened, put *In test build* or *Won't do* from there
(`--done`, `--reopen`, `--test`, `--wontdo`): the Worker keeps each request in the bot's memory
(`todo_actions`), and every 2 minutes — and before each read of the channel —
the bot updates those cards exactly like their **Done** / **Reopen** / **In
test build** button (a card it can't find in the to-do channel is dropped and
noted once in its log; a *Won't do* card already counts as closed, an *In
test build* one as open).

**Shipped announcements** (`/setup use: Shipped` in a channel you create,
read-only for members — the bot only needs to see it, send messages and embed
links; *Stop the shipped announcements* turns them off): every to-do card and
every report that goes to **In test build** or **Done** — from the card's
buttons, the post's tag, `/stats`, the apps or `tools/reports.mjs` — is
announced there once per status, so the channel becomes the history of what
shipped. Nothing for *Won't do*, *Declined*, *Reopen* or the other statuses,
and never the same status twice in a row for the same item (the last status
announced for each one is kept in the bot's memory, `shipped_seen`). Each
announcement is an embed — yellow for *In test build* (“It's in the test
builds now, and I'll ship it to everyone with the next release.”), green for
*Done* (“It's out now, available for everyone.”) — with the title, a link to
the to-do card (or to a `/suggest` suggestion's public card), and who asked:
the card's **Reported by**, the authors of a 💬 Conversation card (read back
from its messages; only the names if the bot can't read them), or the Discord
author of a `/bug`, `/idea` or `/suggest` report — mentioned in the message
with a thanks, which notifies them (never `@everyone` or a role); the
developer's own cards and reports mention no one. A report says “Thanks @… for
the idea / for the report” and *Suggested by* / *Reported by*; a to-do card,
which doesn't say whether it's an idea or a bug, just “Thanks @…!” and
*From*. A report sent from the apps
or the website shows only a short title — the start of its text, cleaned
(100 characters, no link, e-mail, mention, code or line break) — and *Sent
from: The app / The website*: never its full text, log, screenshots, key or
account. Under each announcement that mentions someone, **🔕 Stop mentioning
me** (for the people it mentions; anyone else is told to use the command)
stops the notifications in that channel and answers, for that person only,
with **🔔 Mention me again**; `/shipped-mentions off` / `on` does the same for
anyone. Muted people are still named, just not notified (`shipped_mute` in
the bot's memory). The first time a channel is picked, the bot posts the
to-do cards already done there, oldest first, one every 5 seconds, without
notifying anyone and with plain names instead of mentions (marked *From the
history*); stopped by a restart, it picks
up where it left off at the next start. It happens once: picking another
channel later doesn't repeat it, and older reports from the apps are never
posted.

**Other servers and direct messages**: `/help`, `/version`, `/download`,
`/live`, `/top`, `/emote`, `/live-alerts`, `/bug`, `/idea` and `/my-reports`
— and, developer only, `/todo`, **Add to to-do** and `/status` — are global
commands. They work on the bot's server and, for anyone who adds the app to
their Discord account, in other servers and in direct messages too: the bot
doesn't need to be there, Discord carries the answer. To allow it, in the
developer portal: *Installation → Installation Contexts*, tick **User
Install** and save; then open the *Install Link* (Discord Provided Link) and
pick **Add to My Apps**. The commands show up when typing `/`, in the *Apps*
button and, for **Add to to-do**, in a message's *Apps* menu. In a server
without the bot, others see the answers (`/emote`, and `/live` or `/top` with
`public:True`) only if that server allows *Use External Apps*; otherwise only
you see them. **Add to to-do** on a message from a direct message or another
server puts it in the to-do channel too, for everyone who can see that
channel, with a link that works for the people in that conversation. The
developer's three keep their admins-only setting, which hides them from the
bot's server members; in another server where you aren't an admin, Discord
may hide them too — in direct messages they're always there. The bot
registers its commands when it starts: if Discord refuses the global ones,
its log says `commands for other servers and DMs not registered` and they all
stay on the bot's server, as before, until it starts again. The others — the
rest of the developer's, `/roles`, `/release-pings`, `/suggest`,
`/suggestions` and `/shipped-mentions` — stay on the bot's server, and `/help` elsewhere lists only
the global ones.

Setting it up:

1. **Forum channel**: create a private Forum channel, then *Edit channel →
   Integrations → Webhooks → New webhook*. Put its URL in the Worker's
   `FEEDBACK_WEBHOOK` secret. (A webhook in a text channel still works: one
   message per report, without the bridge.)
2. **Bot**: in the [Discord developer portal](https://discord.com/developers/applications),
   *New Application → Bot*: *Reset Token* (keep it secret) and turn on
   **Message Content Intent** — and, for welcome messages only, **Server
   Members Intent** (same page, *Privileged Gateway Intents*; past 100
   servers it needs Discord's approval, not a concern for one server). Invite it with
   `https://discord.com/oauth2/authorize?client_id=<application ID>&scope=bot%20applications.commands&permissions=292326280272`
   (view channels, send messages, send messages in threads, read message
   history, add reactions, manage threads — to set the tags — manage
   channels — to create them — and manage roles — to give the release role
   and those of `/roles`; the bot's role must sit above them), then allow it
   in your private channels (*Edit channel → Permissions*). Already invited without
   `applications.commands`? Open the link again: the slash commands need it.
3. **Shared secret**: a random string (`openssl rand -hex 32`), in the
   Worker's `FEEDBACK_BOT_SECRET` secret **and** in the relay's `.env`.
4. **Relay**: in its `.env`, `DISCORD_BOT_TOKEN=…` and `FEEDBACK_BOT_SECRET=…`
   (for your own Worker, `FEEDBACK_WORKER=https://…`; for other people allowed
   to answer, `DISCORD_ADMIN_IDS=<Discord IDs, comma-separated>`; optional:
   `FALLBACK_WORKERS`, `SUMMARY_TZ`, `SUMMARY_HOUR`, and the two below), then
   `docker compose pull && docker compose up -d`. `docker compose logs relay`
   (in the relay's folder) shows `Discord bridge: connected` and `following forum
   “…”`, and `/stats` shows the bot as running.
   - `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (optional, Cloudflare
     quota alerts): a token made in *My Profile → API Tokens → Create Token →
     Custom* with only **Account → Account Analytics → Read**, limited to the
     main Worker's account, and that account's ID (*Workers & Pages*,
     right-hand column). Read-only: it can't change anything. Not the same
     token as the database backup's.
5. **Whole layout at once** (optional): `/server-setup` shows a preview of the server layout — 📢 Info (rules, announcements, roles, and the project’s own channels), 💬 Community (general, the suggestions forum and per-platform channels, bot commands, clips, voice), 🆘 Help (support, bug reports, iPhone install), 🧪 Testing (test builds, testers’ chat) and 🔒 Staff (the reports forum, to-do, alerts, notes), with the roles Moderator, Contributor, Releases, and iOS, tvOS and Android testers. `/server-setup apply:True` then creates what’s missing, moves the existing channels into their category (their names and permissions are kept, a typo like “gerenal” is fixed; a staff channel visible to everyone is pointed out), renames a matching category (“Information” → “📢 Info”), fills the `/setup` choices still empty, posts the rules in a new #rules and the roles menu in #roles, where the tester roles can be picked. Nothing is deleted, and running it again only does what’s still missing. The bot only grants permissions it has: with the invite link above, the Moderator role is created without its moderation permissions (add them in *Server Settings → Roles*, or give the bot Administrator). Test builds mention the tester role of their platform (iPhone, Apple TV, Android; `/setup` *Apple TV testers role* / *Android testers role* to change them). **Onboarding** (Community servers): `/onboarding` previews up to four questions built from these roles — *What should we ping you for?* (every new version, polls, or nothing for now), *Which TwitchUnblock apps do you use?* (iPhone & iPad, Apple TV, Android, Website: pinged when that one updates), *Which languages do you speak?* (the language roles) and *Want to try test builds before everyone else?* (iPhone & iPad, Apple TV, Android, each opening the 🧪 Testing channels); the apps and languages ones need the roles of `/roles-setup` — in place of the questions that only gave those roles (the others stay). A role that every answer of a required question gave (like *Member*) is still given to everyone, and the public categories join the default channels (a category left out of the onboarding is hidden from new members). `/onboarding apply:True` applies it and fills the `/setup` roles still empty; the bot needs *Manage Server* and *Manage Roles* (or Administrator). The polls role is never created: pick yours with `/setup` *Polls role*.
6. **Channels**: run `/setup` in the private channel (*Alerts, daily summary
   and release drafts*), in the announcements channel (*Release
   announcements*, optionally with the role to mention at each release), in
   the test builds channel (*Test builds*, with the role to mention) and in
   the to-do channel (*To-do list*). Make the roles mentionable. Run again
   without `role:`, the role already picked stays; *Release announcements:
   stop mentioning a role* and *Test builds: stop mentioning the iPhone
   testers role* remove it. Optionally:
   the public suggestions channel (*Suggestions*), a read-only channel for
   what ships (*Shipped*), the welcome channel
   (*Welcome messages for new members*, once the Server Members Intent is on),
   channels where every message gets ✅ and ❌ (*Votes*), and a webhook of the private channel in the Worker's `ALERT_WEBHOOK`
   secret. The bot must be able to send messages with embeds in the
   suggestions and welcome channels.

Without *manage channels*, create the status tags by hand with those names
(Discord allows 20 tags per forum and 5 per post). The bot keeps its settings
and memory in the Worker's database, nothing on the server's disk, and takes
no new dependency: Discord's gateway over Node's built-in WebSocket, its REST
API, GitHub and the website over `fetch`.
