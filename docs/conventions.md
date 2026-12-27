# Conventions

## Code

- Look for it before you write it. `client/src/lib/` and `client/src/components/` hold most of what a screen needs.
- `const` over `let`, early returns, no `any`. Booleans start with `is`, `has`, `should` or `can`.
- Data loads with `useAsync` (one answer) or `usePages` (pages). `useEffect` is for things outside React, not for deriving values.
- A file has one job. Split a component when it holds two screens or two states that don't know each other.
- Delete unused code. Git keeps it.

| You need | Use |
|---|---|
| Class names | `cn` in `lib/cn.ts` |
| Saved values | `read`, `write`, `forget` in `lib/storage.ts` |
| Numbers, dates, durations | `lib/format.ts` |
| Lists from both sites | `lib/mixPages.ts` |
| A window or drawer | `components/Dialog.tsx` |
| A menu that scrolls | `components/MenuScroll.tsx` |
| Tabs, folds, empty and loading states | `Tabs`, `Fold`, `EmptyState`, `SkeletonReveal` in `components/` |
| Opening and closing a surface | `lib/surface.ts` |

## Comments

Write one only for a reason the code can't show: a browser's bug, an order that matters, a limit from Twitch.

- One short line, in English, in lowercase, without a final period.
- No banners, no history, no commented-out code.
- Files that already comment in French stay in French.

```ts
// Before: a comment that repeats the code
// loop over the channels and add each one to the list

// After: a reason
// Twitch only answers 100 channels at a time
```

## Texts people read

- Say what it does in as few words as possible: "Hide the chat", not "This option lets you hide the chat".
- Buttons start with a verb. Errors say what happened and what to do next.
- Sentence case. "We", never "I".
- One name per thing: *live*, *channel*, *category*, *follow*, *settings*.
- Every text exists in French, English, Spanish, Italian, Russian, Traditional Chinese and Arabic. Say so in the pull request if you need help with one.

## Design

- Colors come from the theme's tokens in `client/src/themes.css`, never written by hand. Check the light theme too.
- Anything that mixes both sites shows each one's logo.
- Animate `transform` and `opacity`, and respect `prefers-reduced-motion`. Shared motion lives in `client/src/transitions.css`.
- Loading states have the size of what replaces them, so nothing moves.
- Icon-only buttons have an `aria-label`.
- On TV, the chosen item always shows the purple ring.

## Commits

[Conventional Commits](https://www.conventionalcommits.org) in English, lowercase, up to 72 characters, one change each:

```
feat: add a switch for the mini player
fix: keep the chat scrolled to the newest message
chore: rebuild the interface
```

Types: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore` and `ci`. Built files go in their own `chore` commit, so the change itself stays readable.

## Privacy and security

- Escape everything that comes from Twitch or Kick before it becomes HTML (`esc()` in `util.js`). React does it for you.
- A token never goes in a URL, a log or an error report.
- A new address the server can call needs an allowlist: `worker.js` is not an open proxy.
- Say in [Usage count](../DOCUMENTATION.md#usage-count) what you count, before you count it.
