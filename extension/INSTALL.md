# Install Unblock Connect

For Firefox, Chrome, Edge, Brave and other Chromium browsers, on a computer.

## Firefox

You need version 140 or newer.

1. Open [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/twitchunblock-connect/) and choose **Add to Firefox**.
2. Firefox shows what the extension can access. Choose **Add**.

It updates by itself.

## Chrome, Edge and Brave

1. Download `twitchunblock-connect-chrome.zip` from the [latest release](https://github.com/TwitchUnblock/TwitchUnblock-Web/releases/latest) and unzip it. Keep the folder: the browser runs the extension from there.
2. Open `chrome://extensions` (`edge://extensions` or `brave://extensions`).
3. Turn on **Developer mode**.
4. Choose **Load unpacked** and pick the folder with `manifest.json` inside.

**To update:** replace the files in that folder with the new ones, then press the reload arrow on the extension's card. Your settings stay.

## Use it

1. Log in to [twitch.tv](https://www.twitch.tv) in the same browser.
2. Open the extension. It should show your Twitch name.
3. Watch a live on [Unblock](https://twitchunblock-web.pages.dev). Your points show in the chat, and we claim chests for you.

For 1440p and above, turn on **Higher qualities** in profile picture → **Unblock Connect**. Only some channels have them.

## When something fails

| You see | Do this |
|---|---|
| "Log in to twitch.tv" | Log in to twitch.tv in this same browser, not in a private window |
| **Allow access** in the extension | Choose it. The browser took away its access to Twitch or to Unblock |
| The site doesn't find the extension | Reload the site's tab |

Your session never leaves the extension. See [Privacy](PRIVACY.md).
