# X.com Direct Retweet

A lightweight userscript ([`twitter-simple-retweet-button.user.js`](./twitter-simple-retweet-button.user.js)) that restores one-click **Repost** / **Undo Repost** behavior on `x.com` and `twitter.com` without popping open the dropdown menu.

## Features

- **One-click Repost / Undo Repost**: Clicking the repost button immediately triggers Repost or Undo Repost without displaying the menu.
- **Modifier bypass for Quote**: Hold `Shift`, `Alt`, `Ctrl`, or `Meta` (`Cmd`) while clicking to open the standard menu normally (for example, to **Quote** a post).
- **No menu flash**: Temporarily hides the menu container (`opacity: 0`, `pointer-events: none`) while triggering the action and keeps it hidden until unmounted.
- **Natural press-and-drag cancellation**: Intercepts `pointerdown` / `mousedown` on the trigger in the capture phase so dragging the pointer off the button cancels cleanly instead of opening the menu prematurely.
- **Keyboard & accessibility friendly**: Preserves keyboard activation (`Enter` / `Space`) and restores focus to the repost button afterward.
- **Broad DOM compatibility**: Supports both the newer XDS / Base UI menu structure (`[data-engagement-action="retweet"] button`, `[data-base-ui-portal]`) and the legacy DOM (`[data-testid="retweet"]`, `[data-testid="unretweet"]`, `[data-testid="Dropdown"]`).
- **Safe edge-case handling**: Skips interception when the button is disabled, when a menu is already open, or when a non-menu modal dialog (such as a sign-in prompt) appears.

## Installation

1. Install a userscript manager extension in your browser, such as [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install [`twitter-simple-retweet-button.user.js`](./twitter-simple-retweet-button.user.js):
   - If browsing this repository on a Git host, open the **Raw** view of `twitter-simple-retweet-button.user.js` so your userscript manager prompts to install it; or
   - Create a new script in your userscript manager and paste the contents of [`twitter-simple-retweet-button.user.js`](./twitter-simple-retweet-button.user.js).
3. Reload any open `https://x.com/*` or `https://twitter.com/*` tabs.

## Usage

| Action | Behavior |
| --- | --- |
| **Left-click** (or keyboard click) on the Repost button | Directly reposts or undoes the repost |
| **`Shift` / `Alt` / `Ctrl` / `Meta` + Click** | Bypasses the script and opens the normal menu (Repost / Quote) |

## How It Works

- Runs at `@run-at document-start` with `@grant none` on `https://x.com/*` and `https://twitter.com/*`.
- Listens in the capture phase for `pointerdown`, `mousedown`, and `click` events on repost buttons.
- When intercepted on `click`, marks `<html>` with `data-direct-retweet-pending` and observes DOM changes via `MutationObserver` (up to `1000 ms`) for either legacy `[data-testid="retweetConfirm"]` / `[data-testid="unretweetConfirm"]` items or the XDS menu's repost item.
- Marks the detected menu portal/dropdown with `data-direct-retweet-hidden` until it unmounts, triggers `.click()` on the repost menu item, and cleans up observer/timer state.

## License

Licensed under the [MIT License](./LICENSE).
