# X.com Direct Retweet

A lightweight userscript ([`twitter-simple-retweet-button.user.js`](./twitter-simple-retweet-button.user.js)) that adds a dedicated one-click **Direct Repost / Undo Repost** button next to X.com's original repost button, so you can repost immediately without opening the dropdown menu while keeping the original button untouched for **Quote** and other menu options.

## Features

- **Dedicated one-click Repost / Undo Repost button**: Injects a simple repost button (repost icon with a centered bolt) directly to the left of the original repost button and to the right of the reply button.
- **Original Repost / Quote menu preserved**: Clicking the original repost button opens X.com's normal menu (Repost / Quote) as usual.
- **No menu flash**: Temporarily hides the menu container (`opacity: 0`, `pointer-events: none`) while triggering the direct repost action and keeps it hidden until unmounted.
- **Live state synchronization**: Automatically mirrors the original button's reposted state (green filled icon), disabled state, and size (timeline vs. focal post).
- **Keyboard & accessibility friendly**: Native `<button>` placed in natural tab order with `aria-pressed` / `aria-label` updates and focus restoration after keyboard activation.
- **Broad DOM compatibility**: Supports both the newer XDS / Base UI DOM (`[data-engagement-action="retweet"]`, `[data-base-ui-portal]`) and the legacy DOM (`[data-testid="retweet"]`, `[data-testid="unretweet"]`, `[data-testid="Dropdown"]`).
- **Safe edge-case handling**: Guards against duplicate script execution, skips disabled buttons, and aborts if a non-menu modal dialog (such as a sign-in prompt) appears.

## Installation

1. Install a userscript manager extension in your browser, such as [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install [`twitter-simple-retweet-button.user.js`](./twitter-simple-retweet-button.user.js):
   - Install directly from [Greasy Fork](https://greasyfork.org/scripts/607961-x-com-direct-retweet); or
   - If browsing this repository on a Git host, open the **Raw** view of `twitter-simple-retweet-button.user.js` so your userscript manager prompts to install it; or
   - Create a new script in your userscript manager and paste the contents of [`twitter-simple-retweet-button.user.js`](./twitter-simple-retweet-button.user.js).
3. Reload any open `https://x.com/*` or `https://twitter.com/*` tabs.

## Usage

| Button | Behavior |
| --- | --- |
| **Simple Repost button** (to the left of the original Repost button) | Directly reposts or undoes the repost in one click |
| **Original Repost button** (with count) | Opens X.com's standard menu (Repost / Quote) normally |

## How It Works

- Runs at `@run-at document-start` with `@grant none` on `https://x.com/*` and `https://twitter.com/*`, with a per-window singleton guard to prevent double execution.
- Observes the DOM via `MutationObserver` and injects a matching button slot immediately before each repost slot (`[data-engagement-action="retweet"]` on XDS, or the `[data-testid="retweet"]` / `[data-testid="unretweet"]` slot on legacy DOM).
- When the injected button is clicked, marks `<html>` with `data-direct-retweet-pending`, triggers the paired repost button, observes for the repost menu item (up to `1000 ms`), hides the menu portal with `data-direct-retweet-hidden` until unmounted, clicks the repost item, and cleans up observer/timer state.

## License

Licensed under the [MIT License](./LICENSE).
