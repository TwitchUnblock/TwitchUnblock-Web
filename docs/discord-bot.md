# Discord bot

The bot connects your Discord server with the site and the apps: bug reports, alerts, releases, a to-do list and commands for everyone. It runs inside the [video relay](relay.md) and keeps its settings in the Worker's database.

It writes in English in channels. Private answers also come in French, Spanish and Russian. Only the server's owner and `DISCORD_ADMIN_IDS` can act as the developer.

## Set it up

1. **Reports channel.** Create a private **Forum** channel. In *Edit channel → Integrations → Webhooks*, create a webhook and put its URL in the Worker's `FEEDBACK_WEBHOOK` secret.
2. **Bot.** In the [Discord developer portal](https://discord.com/developers/applications), choose *New Application → Bot*:
   - Choose *Reset Token* and keep the token secret.
   - Turn on **Message Content Intent**. For welcome messages, also turn on **Server Members Intent**.
   - Invite it with the address below, then allow it in your private channels. Its role must be above the roles it gives.

   ```
   https://discord.com/oauth2/authorize?client_id=<application ID>&scope=bot%20applications.commands&permissions=292326280272
   ```

3. **Shared secret.** Run `openssl rand -hex 32`. Put the result in the Worker's `FEEDBACK_BOT_SECRET` secret and in the relay's `.env`.
4. **Relay.** Add `DISCORD_BOT_TOKEN=…` and `FEEDBACK_BOT_SECRET=…` to its `.env`, and run `docker compose pull && docker compose up -d`. `docker compose logs relay` should show `Discord bridge: connected`.
5. **Channels.** Run `/setup` in each channel to say what it's for: alerts, announcements, test builds and to-do list. The optional ones are in [Channels](#channels).

`/server-setup` can create the whole layout for you: categories, channels and roles. It shows a preview first, and `apply:True` makes the changes. It deletes nothing, and running it again only adds what's missing.

### Settings

They go in the relay's `.env`.

| Setting | What it does |
|---|---|
| `DISCORD_BOT_TOKEN` | The bot's token. Without it, the bot is off |
| `FEEDBACK_BOT_SECRET` | The secret it shares with the Worker |
| `FEEDBACK_WORKER` | Your own Worker's address |
| `DISCORD_ADMIN_IDS` | Others who can act as the developer, separated by commas |
| `FALLBACK_WORKERS` | Fallback Workers to watch, separated by commas |
| `SUMMARY_HOUR`, `SUMMARY_TZ` | When the daily summary comes. By default, 9:00 in `Europe/Paris` |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Alerts about Cloudflare's free limits. The token only needs *Account → Account Analytics → Read* |

**To update:** deploy the Worker first, then the bot.

## Reports

Each bug report or idea gets its own post in the forum, with the name the person signed with.

| To | Do this |
|---|---|
| Answer | Write in the post, with screenshots if you want. ✅ means it was sent, ❌ says why it wasn't |
| Leave a private note | Start the message with `//` |
| Answer with a ready text | Use the buttons under the report |
| Change the status | Change the post's tag: New, Seen, Accepted, In progress, In test build, Done or Declined |
| Join a duplicate | `/merge into:<other post>` |
| Delete the report and its post | `/delete` |
| Stop someone from writing in it | `/block` |

- People read answers in **My reports** on the site and the apps, or in a direct message if they wrote from Discord.
- When you mark a report **Done**, the bot asks where the fix ships and tells the person once that version is out.
- Finished posts are archived after a day without activity. An answer from the person brings them back.
- What you do in `/stats` or in the app also shows in the post.

To read reports from a computer, see [Read reports](reports.md).

## Alerts

They come to the private channel you choose with `/setup`, once a day at most for each problem.

| Alert | When |
|---|---|
| Something stopped | A Worker, ntfy, the webhook, a build or the scheduled task fails, and when it's back |
| Daily limits | A limit of the Worker passes 80% |
| Database | It passes 70% of the free 500 MB |
| Cloudflare's free plan | Requests or database use pass 70%. It needs the two Cloudflare settings |
| Old version | The relay or the Worker is behind GitHub |

Every morning there is a summary of reports to answer, users and versions. `/summary` sends it now, and `/status` shows the state of everything.

The relay can't tell you that it's down. For that, put a webhook of the same channel in the Worker's `ALERT_WEBHOOK` secret: the Worker checks the relay and the bot every 5 minutes.

## Commands for everyone

| Command | What it does |
|---|---|
| `/help` | Lists the commands you can use |
| `/download`, `/version` | Ways to install Unblock, and the latest versions |
| `/live`, `/top` | One channel's live, or the 10 biggest by category and language |
| `/live-alerts` | A direct message when a channel goes live. Up to 25 channels |
| `/emote` | Posts a 7TV emote |
| `/bug`, `/idea` | Sends a report, with a screenshot if you want |
| `/suggest`, `/suggestions` | Sends a suggestion others can vote for, and shows the most voted |
| `/my-reports` | What you've sent and its status |
| `/roles`, `/release-pings` | Chooses your roles, and whether new versions ping you |
| `/shipped-mentions` | Turns off mentions when something you asked for ships |

Only you see the answers, except for `/emote` and with `public:True`.

### In other servers and direct messages

`/help`, `/version`, `/download`, `/live`, `/top`, `/emote`, `/live-alerts`, `/bug`, `/idea` and `/my-reports` also work outside the server, for people who add the app to their account. To allow it, tick **User Install** in *Installation → Installation Contexts* of the developer portal.

## Commands for the developer

| Command | What it does |
|---|---|
| `/setup` | Chooses what the current channel is for, and the role to mention |
| `/server-setup` | Creates channels and roles |
| `/roles-setup` | Creates roles for apps, languages and helpers, and #translations |
| `/onboarding` | Creates Discord's welcome questions from those roles |
| `/roles-config` | Chooses the roles `/roles` offers |
| `/announce`, `/announce-clear` | Shows or removes a notice on the site and the apps |
| `/app-announce` | The same, with a preview first |
| `/poll`, `/poll-end` | Starts or ends a poll on the site and the apps |
| `/todo` | Adds an item to the to-do list |
| `/status`, `/summary` | The state of everything, and today's summary |
| `/forget-user` | Erases a person's data, after showing what will go |

`/server-setup`, `/roles-setup` and `/onboarding` show a preview first. Add `apply:True` to make the changes. What the developer does goes to the [admin log](server.md#security).

### Erase someone's data

`/forget-user who:` takes up to 10 at once, separated by spaces: a Twitch name or ID, an install ID, a report, a notification topic or a Discord user. Reports and notification topics aren't tied to an account, so name them too. The admin log says what kind of data was erased, never whose.

## Channels

Run `/setup` in a channel and choose its use.

| Use | What the bot does there |
|---|---|
| Alerts, daily summary and release drafts | Sends alerts. New versions come as a draft: **Publish** posts it |
| Release announcements | Posts new versions and mentions the roles you chose |
| Test builds | Posts each test build and mentions that platform's testers |
| To-do list | Keeps the to-do cards |
| Suggestions | Shows each suggestion with votes |
| Shipped | Says what reached a test build or everyone, and thanks who asked |
| Welcome messages | Greets newcomers. It stops for a while if more than 10 arrive in a minute |
| Votes | Adds ✅ and ❌ to every message. Up to 10 channels |
| Support | Mentions *Helper* when a question waits 30 minutes |
| Assistant | Answers questions from the documentation |

Members get *Bug Hunter* or *Idea Maker* when something they sent from Discord is done, if `/roles-setup` created those roles.

The bot only gives safe roles: without permissions, below its own and not named in any channel's permissions.

## To-do list

Right-click a message, or hold it on a phone, and choose *Apps → Add to to-do*. For a whole conversation, choose **Add conversation to to-do** on its first message and then pick the last one.

Each card has buttons for its status: **In test build**, **Done**, **Won't do** and **Reopen**. **Edit** changes its title and text. You can also change cards [from your computer](reports.md#answer-and-change-the-status).

## Assistant

It answers questions about Unblock from the READMEs and guides of the site, the iPhone app and the Android app, which it reads again every 6 hours. For the site, those are `README.md`, `DOCUMENTATION.md` and `docs/details.md`.

- **In its channels**, it answers messages that look like a question, when the guides cover them. Otherwise it stays quiet.
- **Anywhere else on the server**, it answers when someone mentions it or replies to it, except in the bot's own channels.
- **Limits:** 200 answers a day, 15 per person, and one every 30 seconds.
- **To try it**, choose *Assistant test* in a private channel: it also answers admins there.

It runs on Cloudflare Workers AI, through the Worker's `AI` binding. The Worker stops at `AI_DAILY_NEURONS` (9,000 by default, of 10,000 free a day). It keeps the last 300 answers in memory, for follow-up questions, and saves nothing.

## When something fails

| You see | Do this |
|---|---|
| Slash commands don't show | Open the invite address again: they need `applications.commands` |
| Status tags are missing | Let the bot manage channels, or create the tags with the names above |
| Welcome messages turned off | Turn on **Server Members Intent**, then run `/setup` in that channel again |
| "AI not configured" | The Worker has no `AI` binding, as in the Docker image |
| `/live`, `/top` or `/suggest` answer with an error | The Worker is older than the bot. Update it |
| In another server, only you see an answer you made public | That server doesn't allow *Use External Apps* |
