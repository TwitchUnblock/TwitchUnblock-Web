# How Unblock Connect works

For people who work on the extension or want to know what it does inside. To install it, see [Install](INSTALL.md).

## The pieces

| File | Does |
|---|---|
| `background.js` | Talks to Twitch: session, integrity token, limits and cache |
| `content.js` | Passes messages between the site and the background |
| `kick.js` | Runs in Kick's official player: play, sound, volume and quality from the site |
| `redirect.js` | Opens twitch.tv or kick.com pages in Unblock, only while each setting is on |
| `popup.html`, `popup.js` | The extension's window |
| `_locales/` | Its texts, in English, Spanish, French, Italian, Russian, Japanese and Arabic |
| `manifest.json` | The Chrome version. `dev/build-firefox.mjs` makes the Firefox one from it |
| `PROTOCOL.md` | What the site can ask for, and what it gets back |

It is plain JavaScript, with no packages and no build.

## The window

It opens on the tab of the site on screen, Twitch or Kick, and wears its colors, like the toolbar button. The site says which one it shows ([message](PROTOCOL.md#transport)). Over any other page, it opens on the last tab you picked.

| Section | What it does |
|---|---|
| **Connect to Unblock** | On by default. When it's off, the site only learns that the extension is there, and the next Kick live keeps Kick's controls |
| Twitch: account | Shows the Twitch account, and until when Twitch trusts the browser |
| **Claim automatically** | On by default. Claims chests and drops while you watch on the site |
| **Predictions, votes and rewards** | On by default. Each one needs a real click and the site's confirmation |
| **Open Twitch links in Unblock** | Off by default. Channels, videos, clips and categories open on the site. Add `?tu=0` to an address to stay on Twitch |
| Kick: live | Shows the channel you watch and its quality |
| **Open Kick links in Unblock** | Off by default. The browser asks for access to kick.com when you turn it on. The home page, channels and categories open on the site |
| **Language** | Changes the window's language |
| **My proxies** | Up to 5 HTTP proxies, each with a **Test** button |
| **Connection** | **Check** reads the session again and asks for a new integrity token |
| **Security** | Says what the site can and can't get |

To add a site:

1. `popup.js`: its name and hosts in `SITE_HOSTS`.
2. `popup.html`: its tab, its `data-panel`, its colors in `:root[data-site='…']`, and `--count`.
3. `content.js`: its name in `SITES`.
4. `background.js`: its icon in `SITE_ICONS`.

## Security

### Session and tokens

- The Twitch session (`auth-token` cookie) and the integrity token stay in the background. They never reach the page, the content script, a log or an error message.
- The session is read from the cookies each time, never copied. The integrity token lives in `storage.session`, which the browser erases when it closes.

### What the site can ask

- Only a closed list of operations. There is no free Twitch request and no generic relay.
- The content script runs on the site only, in the top frame. It and the background both check the origin and the shape of every request.
- Spending points needs its setting on, a real click and the site's confirmation. Before redeeming a reward, the background reads it again: price, title, stock and balance.
- Following, clipping and changing the badge need a real click too.
- The background takes 60 requests a minute, and 240 a minute for the playlists of higher qualities. The rest of the limits are in [Protocol](PROTOCOL.md#rate-limits-background).

### Where data goes

Only to Twitch, or to Twitch through your proxy. We have no server for the extension and count nothing. Firefox shows this when you install it: `authenticationInfo` is the session and `websiteActivity` is what you do on the site, both sent to Twitch. See the [privacy policy](PRIVACY.md).

### Permissions

| Permission | Why |
|---|---|
| `cookies` | Read the Twitch session |
| `scripting` | Get the integrity token in a twitch.tv page |
| `storage` | Keep settings and temporary data |
| `proxy` | My proxies. Firefox asks for it when you add the first one; Chrome can't make it optional |
| `webRequest`, `webRequestAuthProvider` | Give a proxy its username and password when it asks |
| `*.twitch.tv` | Twitch's data, and its tabs |
| `static.twitchcdn.net` | The address where Twitch counts watch time |
| `usher.ttvnw.net`, `*.playlist.ttvnw.net` | A live's qualities and playlists |
| `*.hls.ttvnw.net` | Video segments, to count drops |
| The site's addresses | The content script |
| `kick.com` | Optional. Asked for when you turn on **Open Kick links in Unblock**, and given back when you turn it off |
| `player.kick.com` | `kick.js`, inside Kick's player. It only listens to the site that embeds it, stays at 720p or below, reads no account and sends nothing |

## How each part works

### Integrity token

Twitch asks for a `Client-Integrity` token before a chest, a prediction, a vote, a raid, a drop or a reward. Only a real www.twitch.tv page can get one.

1. The background uses a twitch.tv tab that is already open, or opens a muted one in the background and closes it after.
2. That page asks `https://gql.twitch.tv/integrity` for the token. It's valid for several hours.
3. The background sends the action itself, with the token.

If Twitch refuses the token, we get a new one and try once more. After a failure, no new tab opens for 30 seconds, or 5 minutes for an automatic chest.

### Account events

While a tab of the site asks for them (`events.keep`, every 25 seconds), the background keeps one WebSocket to `wss://hermes.twitch.tv`, the one twitch.tv uses. It follows the account's points, predictions and drops, and closes 90 seconds after the last request. The site only gets numbers and ids.

Chests are claimed only for a channel being watched on the site in the last 3 minutes.

### Drops

Twitch counts drop minutes only when the account's session loads the stream. Every 10 seconds, `drops.pulse` reads the playlist of the lowest quality and asks for each new segment with `HEAD`, so nothing is downloaded or played.

- Every 5 minutes, finished drops are claimed if the setting is on. Drops whose game account isn't linked show a link instead.
- After three 404 answers in a row, the live is over.
- `drops.get` never asks for an integrity token. Without one, campaigns that haven't started may be missing.

### Higher qualities

Twitch serves 1440p and above only to an account's playback token.

1. `hq.master` gets that token, asks Twitch for the list of qualities and gives the site a random id for each.
2. `hq.playlist` reads a quality's playlist and rewrites it with only the tags and segment addresses the player needs.

The site can't read those playlists itself: Twitch answers 403 to a request with another site's `Origin`. We could change that header with `declarativeNetRequest`, but it needs one more permission and would give the site addresses that last the whole live.

### My proxies

The live's anonymous token, its list of qualities and its playlists go through the proxy, encrypted up to Twitch. Video segments stay direct.

| Browser | How |
|---|---|
| Chrome, Edge, Brave | There is one proxy setting for the whole browser. We set it only while a live plays through a proxy and remove it 10 seconds after the last playlist. Meanwhile, the same Twitch addresses opened in other tabs use it too |
| Firefox | Only the extension's own requests go through it |

One proxy works at a time. If it fails, the next one in the site's order takes over. If another extension or your organization controls Chrome's proxy, we leave it alone.

### Live channels for you

`recs.get` asks Twitch for the account's recommendations, once a minute at most. The site only gets public facts: name, picture, title, category, viewers and tags.

### When the browser stops the background

Chrome and Firefox stop it after about 30 seconds without work. What must survive (limits, integrity token, votes, drops) is in `storage.session`. The site's next request wakes it up, and the next `events.keep` opens the events connection again.

## Twitch requests

They come from the iPhone app, with the same queries and headers, except where the table says otherwise.

| Operation | Request | Source |
| --- | --- | --- |
| balance, chest | `channel { id self { communityPoints { balance availableClaim { id } } } }` | iOS `fetchBalance` (+ `id`, as in the trial) |
| points name and icon | `communityPointsSettings { name image { url2x } }` | raw request, **not in the iOS app** |
| watch streak | `BatchGetWatchStreaks` | iOS `fetchStreak` |
| claim the chest | `ClaimCommunityPoints` | iOS `claimBonus` |
| current live | `user { stream { id } }` | iOS `fetchBroadcastId` |
| presence | `minute-watched` to spade (address read from the channel's page) | iOS `sendMinuteWatched` |
| prediction | `ChannelPointsPredictionContext`, `self { prediction … }`, `resolvedPredictionEvents` | iOS `fetchPrediction`, `myPrediction`, `resolvedWinner` |
| bet | `MakePrediction` | iOS `predict` |
| poll, vote | `ChannelPollContext_GetViewablePoll`, `ChannelPollContext_VoteInPoll` | iOS `fetchPoll`, `vote` |
| vote with points | same mutation, `tokens: { bits: 0, channelPoints: <cost> }` | **not in the iOS app** (free vote only) |
| raid | `JoinRaid` (hash not checked), fallback to a raw mutation | **not in the iOS app** |
| the channel's drops | `user { id channel { viewerDropCampaigns { id } } }` | iOS `dropsChannelId` |
| progress | `currentUser { inventory { dropCampaignsInProgress … } }` | iOS `refresh` |
| campaigns not started | `currentUser { dropCampaigns … }` (only with an integrity token already kept) | iOS `refreshAvailable` |
| current drop | `dropCurrentSession(channelID:)` | iOS `refreshSession` |
| claim a drop | `DropsPage_ClaimDropRewards` | iOS `claim` |
| pulse | `streamPlaybackAccessToken` on behalf of the account, usher, last variant, HEAD of the new segments | iOS `accountPlaybackToken`, `lowestVariant`, `poll` |
| rewards | `communityPointsSettings { isEnabled customRewards … automaticRewards … }` | iOS `fetchRewards`; `automaticRewards` (“Highlight My Message” only): raw request, **not in the iOS app** |
| end of cooldown | `customRewards { id cooldownExpiresAt }` | raw request, **not in the iOS app** |
| redemption | `redeemCommunityPointsCustomReward` (mutation written out in plain text) | iOS `redeem` |
| highlighted message | `sendHighlightedChatMessage` (mutation written out in plain text) | raw request, **not in the iOS app** |
| higher qualities | `streamPlaybackAccessToken` on behalf of the account, usher with `supported_codecs`, then each variant's playlist | iOS `accountPlaybackToken`, `HigherQualities`, `usherLiveLinks` |
| follow | `user(login) { id self { follower { followedAt } } }`, `FollowButton_FollowUser`, `FollowButton_UnfollowUser` | iOS `FollowButton` |
| clip | `user(login) { id stream { id createdAt } }`, then `CreateClip` (plain text; without `broadcastID` and `error` if Twitch's schema refuses them) | iOS `ClipCreator` |
| account's events | Hermes WebSocket: `authenticate`, then `pubsub` subscriptions to `community-points-user-v1`, `predictions-user-v1`, `user-drop-events` | twitch.tv's Hermes client, like the site's chat for the channel's events |
| Drops page | inventory and dashboard (above), started campaigns first | iOS `DropsView` |
| chat identity | `currentUser { availableBadges … selectedBadge … }`, `user(login) { id self { availableBadges … selectedBadge … } }`, then `selectGlobalBadge` or `selectChannelBadge` (plain text) | iOS `ChatIdentity` |
| Twitch Recap | `annualRecap(channelID, options: { year: YEAR_<year> })` with `... on ViewerRecap<year>` and `... on CreatorRecap<year>`, written for the year asked; a field Twitch refuses is removed where it says and the query sent again; the latest year is found alone (`YEAR_<year> does not exist` → the year before) | twitch.tv/annual-recap page (iOS `AnnualRecap.swift`) |
| live channels for you | `personalSections(input: { sectionInputs: [RECOMMENDED_SECTION], recommendationContext: { platform: "web", clientApp: "twilight", location: "home", … } })`, plain text, anonymous document, with the session, `X-Device-Id` and the browser's `Accept-Language`; live channels only (`PersonalSectionChannel` with a `Stream`), `POPULAR_SECTION` as a fallback; one list a minute | twitch.tv's “Live channels” column |

## Work on it

### Load your copy

| Browser | How |
|---|---|
| Chrome, Edge, Brave | In `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick `extension/` |
| Firefox | Run `node extension/dev/build-firefox.mjs --dev`. In `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on…** and pick `extension-firefox/manifest.json`. It goes away when Firefox closes |

If the window says **Permissions missing**, choose **Allow permissions**.

The repository's copy also works on the test preview, `https://test-17d298.twitchunblock-web.pages.dev`. Published packages leave it out.

### Test it

```bash
node extension/tests/run.mjs
node extension/tests/amo.mjs
```

They use a fake browser and a fake Twitch, without network. They cover refused operations and origins, real clicks, limits, tokens, drops, qualities, proxies and the published manifest, and check that no token ends up in an answer, a log or saved data.

### Publish it

Every push to `main` that touches `extension/` runs `.github/workflows/extension.yml`. It checks and tests the code, then:

- publishes both packages in the `connect-v<version>` release, with [Install](INSTALL.md) as its text;
- sends the version to Firefox Add-ons, if it isn't there yet. Write its notes in [dev/AMO.md](dev/AMO.md#release-notes) first.

Raise `version` in `manifest.json` for each change people should get: Firefox only updates to a higher number.
