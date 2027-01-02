# Using Unblock

What Unblock does and how to set it up. Looking for something else?

| You want to | Read |
|---|---|
| Run your own copy | [Self-hosting](docs/self-hosting.md) |
| Know exactly how a feature works | [Every feature in detail](docs/details.md) |
| Work on the code | [Guides for contributors](docs/README.md) |

## Features

### Find something to watch

- **Home** shows the channels you follow that are live, the most watched ones and the VODs you left halfway.
- **Browse** lists live channels and categories from Twitch, Kick or both.
- **Search** finds channels and categories from both sites. You can also paste a Twitch or Kick link.
- **Follow** channels and categories with or without an account. Pin your favorites to keep them first.
- **Twitch links work here:** replace `twitch.tv` with the site's address, such as `/xqc` or `/videos/123`.

### Watch

- **Fewer ads:** when an ad break starts, the player looks for a source without it.
- **Quality** from 160p to Source, or audio only. 1440p and above on lives need [Unblock Connect](#unblock-connect), or play 20 to 30 s behind from the VOD being recorded. A channel that only streams in 1440p gets its picture that way too.
- **Rewind a live** when Twitch records it, then go back to the live.
- **VODs** resume where you stopped, with chapters, previews and the original chat. You can download all or part of one.
- **Mini player:** the video goes on in a corner while you look around.
- **A live that drops and comes back** starts again on its own.
- **Kick** lives play in Kick's official player.

| Key | Does |
|---|---|
| Space or K | Play or pause. Hold Space for 2× on a VOD |
| F, T, I | Full screen, theatre mode, picture in picture |
| M, ↑, ↓ | Mute, volume |
| C | Show or hide the chat |
| Alt (hold) | Pause the chat, release to go on |
| ←, → | 5 seconds back or forward |
| J, L | 10 seconds back or forward |
| <, > | Playback speed on VODs and clips |

### Multi-live

Watch up to nine videos at once, four on a phone: lives and VODs, from Twitch and Kick. Press **+** to add one, and click a video to hear it. The chat follows the video you hear.

### Chat

- Twitch, BetterTTV, FrankerFaceZ and 7TV emotes, with your favorites and the ones you use most.
- Click a name to see that person's messages, or an emote to copy or hide it.
- Polls, predictions, raids, hype trains and drops show above the messages.
- Moderators can delete messages, time people out and ban them.
- Writing needs a connected Twitch or Kick account.

### On your phone or computer

Install the site as an app to open it in its own window and get live notifications.

| Device | How |
|---|---|
| iPhone, iPad | Safari → Share → **Add to Home Screen** |
| Android | Browser menu → **Install app** |
| Chrome, Edge | The install icon in the address bar |
| Safari on Mac | File → **Add to Dock** |

## Settings

Open them from your profile picture, or from the gear when you're logged out. They stay in your browser. When you log in with Twitch, **Sync settings** also shares the chat filters, pins and hidden channels with your other devices.

### General

| Setting | Default | What it does |
|---|---|---|
| Show Twitch, Show Kick | On | Shows each site on Home, in Browse, the search and Following |
| Start on Following | Off | Opens the site on Following |
| Recommendations | On | Suggests channels |
| Mini player | On | Keeps the video in a corner when you leave its page |
| Continue watching | On | Remembers where you stopped in a VOD |
| Language | Device | French, English, Spanish, Italian, Russian, Traditional Chinese or Arabic |
| Appearance | Dark, purple | Background and accent color |
| Hidden | Empty | Brings back what you hid. Shows once something is hidden |

### Player

| Setting | Default | What it does |
|---|---|---|
| Avoid ads | On | Looks for a source without the ad |
| Low latency | On | Stays about 4 seconds behind the live. Turn it off if the video stutters |
| Click to pause | On | Pauses when you click the video |
| Save data in the background | Off | Lowers the quality while the tab is hidden |
| Live source | Moldova, then Twitch | The order in which sources are tried. You can add your own |

Quality, speed, the sleep timer and the audio compressor are in the player's gear menu.

### Chat

| Setting | Default | What it does |
|---|---|---|
| Sync chat with video | On | Delays messages to match the video |
| Group messages | On | Shows the name once when someone writes several in a row |
| Follow raids | On | Takes you to the channel being raided |
| Show timestamps | Off | Shows the time of each message |
| Images in chat | Off | Shows linked images from known sites |
| Hide bots, commands, gifted subs or watch streaks | Off | Removes those messages |
| Plain highlighted messages | Off | Removes the color of highlighted messages |
| Sound on mentions | Off | Plays a sound when someone mentions you |

### Notifications

**Followed channels going live** is off by default. Turn it on to be told when a channel goes live, even with the site closed, and choose which channels can notify you.

### Backup

**Export** saves your follows, history and settings to a file. **Import** adds them on another device or in our apps. **Move data** copies everything between `twitchunblock.tech` and `twitchunblock-web.pages.dev`.

## Unblock Connect

A browser extension for computers that lets the site use your twitch.tv session. The session never leaves the extension.

- Earn channel points, claim chests and drops, and redeem rewards.
- Bet on predictions and vote in polls. We always ask first.
- Follow channels, create clips and choose your chat badge.
- Watch without ads where you're subscribed or have Turbo, and in 1440p and above where the channel offers it.
- Use up to five proxies of your own.

[Install it](extension/INSTALL.md) · [Privacy](extension/PRIVACY.md) · [Its settings in detail](docs/details.md#unblock-connect-extension)

## LG TV (webOS)

The same Twitch and Kick, made for the remote. Install it from the Homebrew Channel or with Developer Mode, or open `/tv/` in the browser of any recent TV. [Which TVs work and how to install it](docs/tv.md).

- **Sign in with a code:** go to Settings on the TV and enter the code at `twitch.tv/activate`. You can also follow channels without an account.
- **In the player:** press Up or Down to change the quality, the source or the chat.
- **Settings** has the sites shown, the language, the quality a video starts in, and the size and side of the chat.

## Usage count

Each browser sends us a small signal, at most once an hour, so we know how many people use Unblock. The totals are public at [/stats](https://twitchunblock-web.pages.dev/stats).

| We count | We never keep |
|---|---|
| A random ID or, when you're logged in, your Twitch account | The channels you watch, your history or searches |
| Site version, language and type of device | Your IP address |
| How many videos and ad breaks you saw, and which source played | Your twitch.tv session |
| Whether you have Unblock Connect | The extension's settings |

Turn off **Share my usage** in Settings to stop it and delete what we have. [How the count works](docs/server.md#usage-count).

## Get help

Open **Report a bug or suggest an idea** in the profile menu, or ask on [Discord](https://discord.gg/cEsMRdxsVq).
