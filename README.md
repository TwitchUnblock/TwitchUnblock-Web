<div align="center">

<img src=".github/images/banner.webp" width="100%" alt="The Unblock logo over soft patches of blue, violet and pink">

# Unblock

**Born from annoying ads**

[![Discord](https://shieldcn.dev/discord/online-members/cEsMRdxsVq.svg?variant=secondary)](https://discord.gg/cEsMRdxsVq)
[![GitHub stars](https://shieldcn.dev/github/stars/TwitchUnblock/TwitchUnblock-Web.svg?variant=secondary)](https://github.com/TwitchUnblock/TwitchUnblock-Web/stargazers)
[![Contributors](https://shieldcn.dev/github/contributors/TwitchUnblock/TwitchUnblock-Web.svg?variant=secondary)](https://github.com/TwitchUnblock/TwitchUnblock-Web/graphs/contributors)
[![Last commit](https://shieldcn.dev/github/last-commit/TwitchUnblock/TwitchUnblock-Web.svg?variant=secondary)](https://github.com/TwitchUnblock/TwitchUnblock-Web/commits)
[![Firefox extension](https://shieldcn.dev/amo/v/twitchunblock-connect.svg?variant=secondary&label=extension)](https://addons.mozilla.org/firefox/addon/twitchunblock-connect/)

[iPhone and iPad](https://github.com/TwitchUnblock/TwitchUnblock) · [Android](https://github.com/TwitchUnblock/TwitchUnblock-Android) · [TV](#tv) · [Docker](#self-hosting) · [Documentation](DOCUMENTATION.md)

</div>

## Features

<p align="center">
  <img src=".github/images/channel.webp" width="49%" alt="A channel page: the live, the channel’s description and the chat">
  <img src=".github/images/multi-live.webp" width="49%" alt="Four lives from Twitch and Kick playing side by side">
  <img src=".github/images/browse.webp" width="49%" alt="Categories from Twitch and Kick, the most watched first">
  <img src=".github/images/category.webp" width="49%" alt="The lives of a category">
  <img src=".github/images/kick-channel.webp" width="49%" alt="A Kick live with its chat">
  <img src=".github/images/following.webp" width="49%" alt="Following: live channels from both sites and followed categories">
  <img src=".github/images/search.webp" width="49%" alt="The search, with channels and categories from both sites">
  <img src=".github/images/mini-player.webp" width="49%" alt="A live playing in the corner over the Browse page">
  <img src=".github/images/clips.webp" width="49%" alt="The clips of a channel, the most watched first">
  <img src=".github/images/settings.webp" width="49%" alt="The settings menu open over the home page">
  <img src=".github/images/light.webp" width="49%" alt="The home page in the light theme">
  <img src=".github/images/green.webp" width="49%" alt="A live and its chat in a black and green theme">
</p>

<p align="center">
  <img src=".github/images/phone-home.webp" width="24%" alt="The home page on a phone">
  <img src=".github/images/phone-browse.webp" width="24%" alt="Categories on a phone">
  <img src=".github/images/phone-following.webp" width="24%" alt="Followed channels on a phone">
  <img src=".github/images/phone-channel.webp" width="24%" alt="A channel and its chat on a phone">
</p>

<p align="center">
  <a href="DOCUMENTATION.md#features"><b>See more features</b></a>
</p>

## Unblock Connect

A website can't use your twitch.tv session. This small browser extension lets the site use it, and the session never leaves the extension.

<p align="center">
  <img src=".github/images/extension.webp" width="340" alt="The extension window: account, settings, proxies and connection">
</p>

<p align="center">
  <a href="https://addons.mozilla.org/firefox/addon/twitchunblock-connect/"><img src="https://shieldcn.dev/badge/Firefox-ff7139.svg?logo=firefoxbrowser" alt="Firefox"></a>
  <a href="https://github.com/TwitchUnblock/TwitchUnblock-Web/releases/latest"><img src="https://shieldcn.dev/badge/Chrome-4285f4.svg?logo=googlechrome" alt="Chrome"></a>
  <a href="https://github.com/TwitchUnblock/TwitchUnblock-Web/releases/latest"><img src="https://shieldcn.dev/badge/Edge-0078d7.svg?logo=ri:FaEdge" alt="Edge"></a>
  <a href="https://github.com/TwitchUnblock/TwitchUnblock-Web/releases/latest"><img src="https://shieldcn.dev/badge/Brave-fb542b.svg?logo=brave" alt="Brave"></a>
</p>

<p align="center">
  <a href="extension/INSTALL.md">Install guide</a> · <a href="extension/README.md">More about it</a> · <a href="extension/PRIVACY.md">Privacy</a>
</p>

## TV

An app made for the remote: Twitch and Kick, search, categories, and a full-screen player with the chat. You sign in to Twitch with a code.

<p align="center">
  <img src=".github/images/tv-home.webp" width="49%" alt="The TV app: a large picture of the live chosen, over the followed channels of Twitch and Kick">
  <img src=".github/images/tv-player.webp" width="49%" alt="A Twitch live on the TV, with its chat">
  <img src=".github/images/tv-search.webp" width="49%" alt="The search on the TV, with its keyboard in the middle">
  <img src=".github/images/tv-channel.webp" width="49%" alt="A channel on the TV, with its past broadcasts">
</p>

| Your TV | How to get it |
|---|---|
| Any TV with a recent browser | Open `twitchunblock-web.pages.dev/tv/` in it. Nothing to install |
| LG, from 2021 | Add the source below in the Homebrew Channel, or [use Developer Mode](DOCUMENTATION.md#lg-tv-webos) |
| Samsung, from 2022 | Use the browser, or [build and sign the app](docs/tv.md#install-on-a-samsung-tv) |
| Android TV, Google TV, Fire TV | Install the [Android app](https://github.com/TwitchUnblock/TwitchUnblock-Android/releases/latest) |

```
https://raw.githubusercontent.com/TwitchUnblock/TwitchUnblock-Web/webos-repo/apps.json
```

## Self-hosting

Your own Unblock, on your computer or server. You need [Docker](https://docs.docker.com/get-started/get-docker/).

### Start it

```bash
mkdir unblock && cd unblock
curl -O https://raw.githubusercontent.com/TwitchUnblock/TwitchUnblock-Web/main/docker-compose.yml
docker compose up -d
```

Open `http://localhost:8787`. That's it: the site, its server and its database run together.

### Update it

```bash
docker compose pull && docker compose up -d
```

### Make it yours

These are optional. Change them in `docker-compose.yml`, then run `docker compose up -d` again.

| Setting | What it does |
|---|---|
| `PUBLIC_URL` | The address people open, such as `https://tv.example.com` |
| `TWITCH_CLIENT_ID` | Lets people log in with Twitch. Create an app in the [Twitch console](https://dev.twitch.tv/console) with your address and a final `/` as its redirect URL |

[Every setting and common problems](DOCUMENTATION.md#self-hosting-with-docker)

## Documentation

| For | Guides |
|---|---|
| **Use it** | [Features](DOCUMENTATION.md#features) · [Settings](DOCUMENTATION.md#settings-reference) · [What we count](DOCUMENTATION.md#usage-count) |
| **Host it** | [Configuration](DOCUMENTATION.md#configuration) · [Deployment](DOCUMENTATION.md#deployment) · [Video relay](DOCUMENTATION.md#video-relay-on-your-own-server-vps) · [Discord bot](DOCUMENTATION.md#discord-bot-feedback-alerts-releases) |
| **Work on it** | [Architecture](docs/architecture.md) · [Development](docs/development.md) · [Conventions](docs/conventions.md) · [TVs](docs/tv.md) |

## Contributing

Bugs, ideas, translations and code are welcome. Start with the [contributing guide](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md), or say hi on [Discord](https://discord.gg/cEsMRdxsVq).

## Credits

<div align="center">

<a href="https://github.com/emiliioaguirre/Unblock/graphs/contributors"><img src="https://contrib.rocks/image?repo=emiliioaguirre/Unblock" alt="Everyone who has contributed"></a>

**Built with** [hls.js](https://github.com/video-dev/hls.js), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com) and [Vite](https://vite.dev)<br>
**Emotes and chat history** from [BetterTTV](https://betterttv.com), [FrankerFaceZ](https://www.frankerfacez.com), [7TV](https://7tv.app) and [recent-messages](https://recent-messages.robotty.de)<br>
**Icons and fonts** from [Keyline](https://keylineicons.com), [Lucide](https://lucide.dev), [Allo](https://allo.joshpuckett.me) and [Inter](https://rsms.me/inter/) · Badges by [shieldcn](https://shieldcn.dev)

<sub>Independent project, not affiliated with Twitch or Kick.</sub>

</div>
