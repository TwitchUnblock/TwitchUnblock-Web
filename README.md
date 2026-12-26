<div align="center">

<img src=".github/images/banner.webp" width="100%" alt="The Unblock logo over soft patches of blue, violet and pink">

# Unblock

**Born from annoying ads**

[![Discord](https://shieldcn.dev/discord/online-members/cEsMRdxsVq.svg?variant=secondary)](https://discord.gg/cEsMRdxsVq)
[![GitHub stars](https://shieldcn.dev/github/stars/TwitchUnblock/TwitchUnblock-Web.svg?variant=secondary)](https://github.com/TwitchUnblock/TwitchUnblock-Web/stargazers)
[![Contributors](https://shieldcn.dev/github/contributors/TwitchUnblock/TwitchUnblock-Web.svg?variant=secondary)](https://github.com/TwitchUnblock/TwitchUnblock-Web/graphs/contributors)
[![Last commit](https://shieldcn.dev/github/last-commit/TwitchUnblock/TwitchUnblock-Web.svg?variant=secondary)](https://github.com/TwitchUnblock/TwitchUnblock-Web/commits)
[![Firefox extension](https://shieldcn.dev/amo/v/twitchunblock-connect.svg?variant=secondary&label=extension)](https://addons.mozilla.org/firefox/addon/twitchunblock-connect/)

[iPhone and iPad](https://github.com/TwitchUnblock/TwitchUnblock) · [Android](https://github.com/TwitchUnblock/TwitchUnblock-Android) · [LG TV](#lg-tv-webos) · [Docker](#self-hosting-with-docker) · [Documentation](DOCUMENTATION.md)

<br>

<img src=".github/images/home.webp" width="100%" alt="The home page: followed Twitch and Kick channels on the left, a live in the center and recommended channels below">

</div>

> [!NOTE]
> **New address since 21 November 2026:** [twitchunblock-web.pages.dev](https://twitchunblock-web.pages.dev) (twitchunblock.vercel.app is paused by Vercel).

## Features

<table>
  <tr>
    <td width="50%"><img src=".github/images/channel.webp" alt="A channel page: the live, the channel’s description and the chat"></td>
    <td width="50%"><img src=".github/images/multi-live.webp" alt="Four lives from Twitch and Kick playing side by side"></td>
  </tr>
  <tr>
    <td align="center"><b>Channel page</b>, with the real chat</td>
    <td align="center"><b>Multi-live</b>, up to nine at once</td>
  </tr>
</table>

### Player
- **Lives from the source you pick:** the Moldova relay (test) or official Twitch, a few seconds behind live. Channel ad breaks are explained, and the sound comes back after them; during a break, the live keeps going on your other source, or in 360p through Twitch’s preview stream.
- **Rewind a live**, pick the quality (Source, including 1440p on VODs, or 1440p and up on lives with the extension), change the speed, skip ±10 s, and use theatre mode or picture in picture.
- **VODs** resume where you left off, with chapters, muted parts, preview thumbnails and the real time of day. Download a whole VOD or a part of it.
- **Multi-live:** up to nine lives and VODs side by side (four on a phone), with the chat of the one you hear.

### Chat
- **Straight from Twitch IRC:** Twitch, BTTV, FFZ and 7TV emotes, badges, recent messages, an emote picker and favorites.
- **Pinned messages, predictions, hype trains, the drops card and bot commands.** On VODs, the chat replays in sync.
- Highlighted mentions, filters, and the chat of offline channels.
- **Who's in the chat**, and tools for moderators: delete a message, timeout, ban.

### Browse
- **Top streams without logging in**, your followed channels once logged in (by viewers or the ones you watch most), categories, search (even while watching), schedules and clips.
- Pin streamers and preview a card by hovering it.
- **Live channels for you** under your followed channels, and what a channel's viewers also watch, like Twitch's left column.
- **Twitch-style links:** replace `twitch.tv` with the site's address, as in `/xqc`, `/xqc/clips` or `/videos/…`.

<table>
  <tr>
    <td width="50%"><img src=".github/images/following.webp" alt="The Following page: live channels from Twitch and Kick, with followed categories"></td>
    <td width="50%"><img src=".github/images/search.webp" alt="The search, with channels and categories from both sites"></td>
  </tr>
  <tr>
    <td align="center"><b>Following</b>, both sites in one list</td>
    <td align="center"><b>Search</b> channels and categories</td>
  </tr>
</table>

### Kick
- **Next to Twitch everywhere:** Home, Browse, search, the sidebar, Following and the multi-live. A switch for each site shows or hides it.
- **Its lives and chat** at `/kick/<name>`. Connect a Kick account to write.
- **With the extension**, Kick lives get our own controls.

<table>
  <tr>
    <td width="50%"><img src=".github/images/kick-channel.webp" alt="A Kick live with its chat"></td>
    <td width="50%"><img src=".github/images/mini-player.webp" alt="A live playing in the corner over the Browse page"></td>
  </tr>
  <tr>
    <td align="center"><b>A Kick channel</b>, with the extension</td>
    <td align="center"><b>Mini player</b>, while you browse</td>
  </tr>
</table>

### And also
- **Live notifications**, even with the site closed. History, progress and settings are synced with your Twitch account.
- Themes, keyboard shortcuts, 7 languages, and you can **install it as an app** (PWA).

<table>
  <tr>
    <td width="56%"><img src=".github/images/settings.webp" alt="The settings menu open over the home page"></td>
    <td width="22%"><img src=".github/images/phone-home.webp" alt="The home page on a phone"></td>
    <td width="22%"><img src=".github/images/phone-channel.webp" alt="A channel on a phone"></td>
  </tr>
  <tr>
    <td align="center"><b>Settings</b>, all in one menu</td>
    <td align="center" colspan="2"><b>On a phone</b></td>
  </tr>
</table>

**Everything, in detail:** [DOCUMENTATION.md](DOCUMENTATION.md#features) · **every setting:** [Settings reference](DOCUMENTATION.md#settings-reference)

## Unblock Connect

A website can't use your twitch.tv session. This small browser extension lets the site use it, and the session never leaves the extension.

<table>
  <tr>
    <td width="30%"><img src=".github/images/extension.webp" alt="The extension window: account, settings, proxies and diagnostic"></td>
    <td width="70%" valign="top">
      <br>
      <b>Points:</b> earn and spend channel points, and claim bonus chests.<br><br>
      <b>Drops:</b> follow your progress and claim them.<br><br>
      <b>Take part:</b> predictions, polls, raids, follows and clips.<br><br>
      <b>Better lives:</b> 1440p and up, and no ads where you're subscribed.<br><br>
      <b>Yours:</b> chat badge, yearly Twitch Recap and channels picked for your account.<br><br>
      <b>Kick:</b> our own controls on its lives.<br><br>
      <b>Your proxies:</b> up to five, as live sources.
    </td>
  </tr>
</table>

[![Firefox Add-ons](https://shieldcn.dev/badge/Firefox%20Add--ons-ff7139.svg?logo=firefoxbrowser)](https://addons.mozilla.org/firefox/addon/twitchunblock-connect/)
[![Chrome, Edge and Brave](https://shieldcn.dev/badge/Chrome%2C%20Edge%2C%20Brave-27272a.svg?logo=googlechrome)](https://github.com/TwitchUnblock/TwitchUnblock-Web/releases/latest)

[Install guide](extension/INSTALL.md) · [More about it](extension/README.md) · [Privacy](extension/PRIVACY.md)

## LG TV (webOS)

An app made for the remote, on webOS 6 or newer: your followed lives, search, categories, and a full-screen player with the chat. You sign in with a code.

<table>
  <tr>
    <td width="50%"><img src=".github/images/tv-home.webp" alt="The TV app: top streams and categories in rows"></td>
    <td width="50%"><img src=".github/images/tv-category.webp" alt="The lives of a category in the TV app"></td>
  </tr>
  <tr>
    <td align="center"><b>Home</b>, in rows</td>
    <td align="center"><b>A category</b> and its lives</td>
  </tr>
</table>

Add this source in the Homebrew Channel, or [use Developer Mode](DOCUMENTATION.md#lg-tv-webos):

```
https://raw.githubusercontent.com/TwitchUnblock/TwitchUnblock-Web/webos-repo/apps.json
```

## Self-hosting with Docker

The website and its server run in one container, with a local database. You don't need a Cloudflare account.

1. Put [`docker-compose.yml`](docker-compose.yml) in a folder.
2. Start it there, then open `http://localhost:8787`:

   ```bash
   docker compose up -d
   ```

3. To update it later:

   ```bash
   docker compose pull && docker compose up -d
   ```

[Settings, Twitch login and moving from the old image](DOCUMENTATION.md#self-hosting-with-docker)

## Documentation

- **Use it:** [features](DOCUMENTATION.md#features) · [every setting](DOCUMENTATION.md#settings-reference) · [what we count](DOCUMENTATION.md#usage-count)
- **Host it:** [configuration](DOCUMENTATION.md#configuration) · [deployment](DOCUMENTATION.md#deployment) · [video relay](DOCUMENTATION.md#video-relay-on-your-own-server-vps) · [Discord bot](DOCUMENTATION.md#discord-bot-feedback-alerts-releases)
- **Work on it:** [how it works](DOCUMENTATION.md#how-it-works) · [repository layout](DOCUMENTATION.md#repository-layout) · [reading reports](DOCUMENTATION.md#reading-reports-from-your-computer)

## Contributing

Bugs, ideas, translations and code are welcome. Start with the [contributing guide](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md), or say hi on [Discord](https://discord.gg/cEsMRdxsVq).

## Credits

<table>
  <tr>
    <td align="center" width="33%"><a href="https://github.com/MXFia19"><img src="https://github.com/MXFia19.png?size=120" width="64" height="64" alt=""><br><b>MXFia19</b></a><br><sub>Creator</sub></td>
    <td align="center" width="33%"><a href="https://github.com/emiliioaguirre"><img src="https://github.com/emiliioaguirre.png?size=120" width="64" height="64" alt=""><br><b>emiliioaguirre</b></a><br><sub>Interface and Kick</sub></td>
    <td align="center" width="33%"><a href="https://github.com/trend0522"><img src="https://github.com/trend0522.png?size=120" width="64" height="64" alt=""><br><b>trend0522</b></a><br><sub>Traditional Chinese</sub></td>
  </tr>
  <tr>
    <td align="center" width="33%"><a href="https://github.com/Domenico-lel"><img src="https://github.com/Domenico-lel.png?size=120" width="64" height="64" alt=""><br><b>Domenico-lel</b></a><br><sub>Italian</sub></td>
    <td align="center" width="33%"><a href="https://github.com/ipapplus"><img src="https://github.com/ipapplus.png?size=120" width="64" height="64" alt=""><br><b>ipapplus</b></a><br><sub>Arabic</sub></td>
    <td align="center" width="33%"><a href="https://github.com/CreepsoOff"><img src="https://github.com/CreepsoOff.png?size=120" width="64" height="64" alt=""><br><b>CreepsoOff</b></a><br><sub>Hover thumbnails</sub></td>
  </tr>
</table>

**Built with** [hls.js](https://github.com/video-dev/hls.js), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com) and [Vite](https://vite.dev).<br>
**Emotes and chat history** from [BetterTTV](https://betterttv.com), [FrankerFaceZ](https://www.frankerfacez.com), [7TV](https://7tv.app) and [recent-messages](https://recent-messages.robotty.de).<br>
**Icons and fonts:** [Keyline](https://keylineicons.com), [Lucide](https://lucide.dev), [Allo](https://allo.joshpuckett.me) and [Inter](https://rsms.me/inter/). Badges by [shieldcn](https://shieldcn.dev).

<sub>Independent project, not affiliated with Twitch or Kick.</sub>
