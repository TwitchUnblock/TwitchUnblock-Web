# TVs

One app, in `webos/src`, reaches every TV that can run Chromium 79 or newer.

## Which one to use

| TV | How | Years |
|---|---|---|
| Any TV with a browser | Open `/tv/` on the site, such as `twitchunblock-web.pages.dev/tv/` | Samsung from 2022, LG from 2021 |
| LG | The `.ipk`, from the Homebrew Channel or Developer Mode | From 2021 (webOS 6) |
| Samsung | The `.wgt`, signed with your own certificate | From 2022 (Tizen 6.5) |
| Android TV, Google TV, Fire TV | The [Android app](https://github.com/TwitchUnblock/TwitchUnblock-Android/releases/latest) | Android 7 or newer |
| Apple TV | The [Apple TV app](https://twitchunblock-web.pages.dev/apps) | tvOS 16 or newer |

A TV whose browser can't run the site is sent to `/tv/` on its own. Roku and Fire TV sticks with Vega OS can't install apps from outside their store.

Kick needs Chromium 103: LG from 2024 and Samsung from 2024. Older TVs only show Twitch, and the settings say why.

> [!NOTE]
> The Samsung package and other brands' browsers are checked in Chrome with a Samsung's name and keys, not on a real TV yet. If you try one, [tell us](https://discord.gg/cEsMRdxsVq).

## Install on a Samsung TV

Samsung only installs apps signed by a certificate made for that TV, so we can't sign one for everybody.

1. Build the package: `node tools/build-webos.mjs --tizen`. It lands in `build/tizen/`.
2. On the TV, open **Apps**, type `12345`, turn on **Developer mode** and write your computer's IP address. Restart the TV.
3. In [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html), make a Samsung certificate in the **Certificate Manager** and connect the TV in the **Device Manager**.
4. Sign and install, with your profile's name:

   ```bash
   tizen package -t wgt -s <profile> -- build/tizen/app -o build/tizen
   tizen install -n Unblock.wgt -- build/tizen
   ```

## Work on it

```bash
node tools/build-webos.mjs --site
cd client && bun run dev
```

Open `http://localhost:5173/tv/index.html` in Chrome, at 1920 × 1080. The arrows, Enter and Escape are the remote.

| File | Does |
|---|---|
| `nav.js` | Moves the focus with the arrows |
| `router.js` | Opens screens and goes back |
| `platform.js` | What changes between brands: keys, leaving the app, the browser's back button |
| `watch.js`, `kickwatch.js` | The Twitch and Kick players |
| `screens/` | Home, search, category, channel, settings |

## Keep it fast

A TV has a slow processor and little memory. Before you add something to a screen, try it in Chrome's Performance panel with the CPU slowed down 20 times.

- An arrow press moves the ring first. Anything else it changes waits, as the large text and picture do in `stage.js`.
- In code that runs on every key, search inside the row, not the whole page.
- Ask for pictures at the size they show: `thumb(url, 440, 248)`.
- Animate `transform` and `opacity` only. No blur.
- Stop timers when a screen closes (`destroy`).

## Chromium 79

esbuild rewrites newer syntax. It can't add what the browser lacks:

| Missing | Instead |
|---|---|
| `gap` in flex | Margins |
| `aspect-ratio`, `inset` | Fixed sizes, `top`/`right`/`bottom`/`left` |
| `:is()`, `oklch()`, `color-mix()` | Separate selectors, `rgba()` |
| New JavaScript functions | Add them in `polyfills.js` |
