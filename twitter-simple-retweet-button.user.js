// ==UserScript==
// @name         X.com Direct Retweet
// @namespace    https://github.com/gslin/twitter-simple-retweet-button
// @version      0.20261129.0
// @description  Adds a dedicated one-click direct repost/undo button next to the repost button on x.com while keeping the original menu button for Quote.
// @author       Gea-Suan Lin <gslin@gslin.com>
// @license      MIT
// @match        https://x.com/*
// @match        https://twitter.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(() => {
  'use strict';

  const INSTANCE_KEY = '__xDirectRetweetInstalled';
  if (window[INSTANCE_KEY]) return;
  window[INSTANCE_KEY] = true;

  const STYLE_ID = 'x-direct-retweet-style';
  const PENDING_ATTR = 'data-direct-retweet-pending';
  const HIDDEN_ATTR = 'data-direct-retweet-hidden';
  const WRAPPER_ATTR = 'data-simple-retweet-wrapper';
  const BUTTON_ATTR = 'data-simple-retweet-button';
  const MENU_WAIT_TIMEOUT_MS = 1000;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const REPOST_OUTLINE_PATH =
    'M13.1 4q1.65-.01 2.71.06c.73.06 1.37.18 1.96.48a5 5 0 0 1 2.19 2.19 5 5 0 0 1 .48 1.96q.08 1.06.06 2.71v5.05l2.07-1.93 1.36 1.46-4.43 4.14-4.43-4.14 1.36-1.46 2.07 1.93V11.4c0-1.14 0-1.93-.05-2.55a3 3 0 0 0-.27-1.21 3 3 0 0 0-1.32-1.31 3 3 0 0 0-1.21-.28C15.03 6 14.24 6 13.1 6H11V4zM8.93 8.02 7.57 9.48 5.5 7.55v5.05c0 1.14 0 1.93.05 2.55.05.6.15.95.28 1.21a3 3 0 0 0 1.31 1.31c.26.14.61.23 1.22.28s1.4.05 2.54.05H13v2h-2.1q-1.64.02-2.7-.06a5 5 0 0 1-1.97-.48 5 5 0 0 1-2.18-2.19 5 5 0 0 1-.49-1.96q-.08-1.06-.06-2.7V7.54L1.43 9.48.07 8.02 4.5 3.88z';
  const REPOST_FILL_PATH =
    'M12.45 4q1.74-.01 2.9.06c.78.07 1.49.2 2.15.54A5.5 5.5 0 0 1 19.9 7c.34.66.48 1.37.54 2.16q.07 1.15.06 2.89v3.57l1.65-1.53 1.7 1.82-4.6 4.3-4.6-4.3 1.7-1.82L18 15.62v-3.57c0-1.21 0-2.04-.05-2.69a3 3 0 0 0-.27-1.22 3 3 0 0 0-1.32-1.31 3 3 0 0 0-1.22-.28c-.64-.05-1.48-.05-2.69-.05H11V4zm-3.1 4.09L7.65 9.9 6 8.38v3.57c0 1.21 0 2.04.06 2.69.05.63.14.97.27 1.22a3 3 0 0 0 1.31 1.31c.25.13.6.22 1.22.28.65.05 1.48.05 2.7.05H13V20h-1.45q-1.74.02-2.9-.06a6 6 0 0 1-2.14-.54A5.5 5.5 0 0 1 4.1 17a6 6 0 0 1-.55-2.16q-.07-1.14-.06-2.89V8.38L1.85 9.9.15 8.1l4.6-4.3z';
  const DIRECT_BOLT_PATH = 'M12.9 7.8 9.6 12.6h2.2l-.7 3.6 3.3-4.8h-2.2z';

  const RETWEET_BUTTON_SELECTOR = [
    '[data-engagement-action="retweet"] button',
    '[data-testid="retweet"]',
    '[data-testid="unretweet"]',
  ].join(', ');

  const STYLES = `
    html[${PENDING_ATTR}] [data-base-ui-portal]:has([role="menu"]),
    html[${PENDING_ATTR}] [data-base-ui-portal]:has([role="menu"]) *,
    html[${PENDING_ATTR}] [role="menu"][data-slot="xds-menu-content"],
    html[${PENDING_ATTR}] [data-testid="Dropdown"],
    html[${PENDING_ATTR}] #layers [role="menu"],
    [${HIDDEN_ATTR}],
    [${HIDDEN_ATTR}] * {
      opacity: 0 !important;
      pointer-events: none !important;
      transition: none !important;
      animation: none !important;
    }

    [${BUTTON_ATTR}][data-simple-retweet-mode="legacy"] {
      appearance: none;
      background: transparent;
      border: 0;
      padding: 0;
      margin: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: rgb(113, 118, 123);
      cursor: pointer;
      outline-offset: 2px;
      border-radius: 9999px;
      transition: color 0.2s ease;
    }

    [${BUTTON_ATTR}][data-simple-retweet-mode="legacy"][aria-pressed="true"] {
      color: rgb(0, 186, 124);
    }

    [${BUTTON_ATTR}][data-simple-retweet-mode="legacy"]:hover:not(:disabled) {
      color: rgb(0, 186, 124);
    }

    [${BUTTON_ATTR}][data-simple-retweet-mode="legacy"]:disabled {
      opacity: 0.5;
      pointer-events: none;
    }

    [${BUTTON_ATTR}][data-simple-retweet-mode="legacy"] .x-simple-retweet-legacy-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34.75px;
      height: 34.75px;
      margin: -8px;
      border-radius: 9999px;
      transition: background-color 0.2s ease;
    }

    [${BUTTON_ATTR}][data-simple-retweet-mode="legacy"]:hover:not(:disabled) .x-simple-retweet-legacy-pill {
      background-color: rgba(0, 186, 124, 0.1);
    }

    [${BUTTON_ATTR}][data-simple-retweet-mode="legacy"] svg {
      width: 18.75px;
      height: 18.75px;
    }
  `;

  let activeTask = null;
  let syncScheduled = false;
  let needsFullScan = false;
  const dirtyButtons = new Set();
  const wrapperToSlot = new WeakMap();
  const wrapperToState = new WeakMap();
  const slotToWrapper = new WeakMap();

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const parent = document.head || document.documentElement;
    if (!parent) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    parent.appendChild(style);
  }

  function getRetweetButton(target) {
    const el = target instanceof Element ? target : target?.parentElement;
    return el ? el.closest(RETWEET_BUTTON_SELECTOR) : null;
  }

  function isButtonDisabled(button) {
    return Boolean(
      button.disabled ||
        button.getAttribute('aria-disabled') === 'true' ||
        button.hasAttribute('data-disabled')
    );
  }

  function isReposted(button) {
    return (
      button.getAttribute('aria-pressed') === 'true' ||
      button.getAttribute('data-testid') === 'unretweet'
    );
  }

  function getRetweetSlot(button) {
    const xdsSlot = button.closest('[data-engagement-action="retweet"]');
    if (xdsSlot) return xdsSlot;

    const group = button.closest('[role="group"]');
    if (group) {
      let cur = button;
      while (cur.parentElement && cur.parentElement !== group) {
        cur = cur.parentElement;
      }
      if (cur.parentElement === group) return cur;
    }

    return button.parentElement || button;
  }

  function isXdsButton(button) {
    return Boolean(button.closest('[data-engagement-action="retweet"]'));
  }

  function createRepostIcon(active) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('display', 'flex');
    svg.setAttribute('role', 'img');
    svg.setAttribute('width', '1em');
    svg.setAttribute('height', '1em');
    svg.setAttribute('aria-hidden', 'true');

    const repostPath = document.createElementNS(SVG_NS, 'path');
    repostPath.setAttribute('fill', 'currentColor');
    repostPath.setAttribute('d', active ? REPOST_FILL_PATH : REPOST_OUTLINE_PATH);
    svg.appendChild(repostPath);

    const boltPath = document.createElementNS(SVG_NS, 'path');
    boltPath.setAttribute('fill', 'currentColor');
    boltPath.setAttribute('d', DIRECT_BOLT_PATH);
    svg.appendChild(boltPath);

    return { svg, repostPath };
  }

  function dispatchSyntheticClick(element, isKeyboardClick) {
    element.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        button: 0,
        detail: isKeyboardClick ? 0 : 1,
        view: window,
      })
    );
  }

  function findLegacyConfirmItem() {
    return document.querySelector(
      '[data-testid="retweetConfirm"], [data-testid="unretweetConfirm"]'
    );
  }

  function findXdsMenu(button) {
    if (button.id) {
      const byOwner = document.querySelector(
        `[role="menu"][data-open]:not([data-closed])[aria-labelledby="${CSS.escape(button.id)}"]`
      );
      if (byOwner) return byOwner;

      return document.querySelector(
        '[role="menu"][data-open]:not([data-closed]):not([aria-labelledby])'
      );
    }
    return document.querySelector('[role="menu"][data-open]:not([data-closed])');
  }

  function findRepostMenuItem(button) {
    const legacyItem = findLegacyConfirmItem();
    if (legacyItem) {
      return {
        menu: legacyItem.closest('[role="menu"], [data-testid="Dropdown"]') || legacyItem,
        item: legacyItem,
      };
    }

    const menu = findXdsMenu(button);
    if (!menu) return null;

    const items = [...menu.querySelectorAll('[role="menuitem"]')].filter(
      (el) => !el.matches('[aria-disabled="true"], [data-disabled]')
    );
    const item =
      items.find((el) =>
        el.querySelector(
          'use[href="#icon-repost"], use[xlink\\:href="#icon-repost"], svg[data-icon="icon-repost"], svg[data-icon="icon-repost-fill"]'
        )
      ) ||
      (items.length <= 2
        ? items.find(
            (el) => !el.querySelector('svg[data-icon="icon-edit-line"], a[href*="/compose/"]')
          )
        : null);

    return item ? { menu, item } : null;
  }

  function cleanupActiveTask() {
    if (!activeTask) return;
    activeTask.observer.disconnect();
    clearTimeout(activeTask.timer);
    document.documentElement?.removeAttribute(PENDING_ATTR);
    activeTask = null;
  }

  function clearHiddenMarkers() {
    for (const el of document.querySelectorAll(`[${HIDDEN_ATTR}]`)) {
      el.removeAttribute(HIDDEN_ATTR);
    }
  }

  function restoreFocusAfterRepost(originalButton, simpleButton, menu, isKeyboardClick) {
    const fixFocus = () => {
      const active = document.activeElement;
      if (isKeyboardClick) {
        if (simpleButton.isConnected && active !== simpleButton) {
          simpleButton.focus({ preventScroll: true });
        }
      } else if (
        active instanceof HTMLElement &&
        (menu.contains(active) || active === originalButton)
      ) {
        active.blur();
      }
    };

    fixFocus();
    queueMicrotask(fixFocus);
  }

  function completeRepostMatch(match, originalButton, simpleButton, isKeyboardClick) {
    const container =
      match.menu.closest('[data-base-ui-portal], [data-testid="Dropdown"]') || match.menu;
    if (container.hasAttribute(HIDDEN_ATTR)) {
      cleanupActiveTask();
      return true;
    }

    container.setAttribute(HIDDEN_ATTR, '1');
    cleanupActiveTask();
    dispatchSyntheticClick(match.item, isKeyboardClick);
    restoreFocusAfterRepost(originalButton, simpleButton, match.menu, isKeyboardClick);
    return true;
  }

  function startDirectRetweet(originalButton, simpleButton, isKeyboardClick) {
    cleanupActiveTask();
    ensureStyle();

    if (originalButton.getAttribute('aria-expanded') === 'true') {
      const existingMatch = findRepostMenuItem(originalButton);
      if (existingMatch) {
        completeRepostMatch(existingMatch, originalButton, simpleButton, isKeyboardClick);
        return;
      }
    }

    document.documentElement?.setAttribute(PENDING_ATTR, '1');

    const tryComplete = () => {
      // Stop if a non-menu modal (e.g. sign-in dialog when logged out) appeared.
      if (document.querySelector('[role="dialog"]:not([role="menu"])')) {
        cleanupActiveTask();
        return true;
      }

      const match = findRepostMenuItem(originalButton);
      if (!match) return false;

      return completeRepostMatch(match, originalButton, simpleButton, isKeyboardClick);
    };

    const observer = new MutationObserver(() => {
      tryComplete();
    });

    const timer = setTimeout(() => {
      cleanupActiveTask();
    }, MENU_WAIT_TIMEOUT_MS);

    activeTask = { observer, timer };

    const root = document.body || document.documentElement;
    if (root) {
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-open', 'data-closed'],
      });
    }

    dispatchSyntheticClick(originalButton, isKeyboardClick);

    queueMicrotask(() => {
      if (activeTask) tryComplete();
    });
  }

  function createSimpleRetweetEntry(originalButton, slot) {
    const wrapper = document.createElement('div');
    wrapper.setAttribute(WRAPPER_ATTR, '1');

    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = 0;
    button.setAttribute(BUTTON_ATTR, '1');

    const pill = document.createElement('span');
    const { svg, repostPath } = createRepostIcon(false);
    pill.appendChild(svg);
    button.appendChild(pill);
    wrapper.appendChild(button);

    const state = {
      originalButton,
      button,
      pill,
      repostPath,
      active: null,
      disabled: null,
      mode: null,
      wrapperClass: null,
      buttonClass: null,
      pillClass: null,
    };

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();

      const targetBtn = state.originalButton;
      if (!targetBtn || !targetBtn.isConnected || isButtonDisabled(targetBtn)) {
        return;
      }

      startDirectRetweet(targetBtn, button, event.detail === 0);
    });

    button.addEventListener('auxclick', (event) => {
      event.stopPropagation();
    });

    wrapperToSlot.set(wrapper, slot);
    wrapperToState.set(wrapper, state);
    slotToWrapper.set(slot, wrapper);

    return { wrapper, state };
  }

  function syncEntry(wrapper, originalButton, slot) {
    const state = wrapperToState.get(wrapper);
    if (!state) return;

    state.originalButton = originalButton;

    const xds = isXdsButton(originalButton);
    const mode = xds ? 'xds' : 'legacy';
    const active = isReposted(originalButton);
    const disabled = isButtonDisabled(originalButton);

    const wrapperClass = slot.className;
    if (state.wrapperClass !== wrapperClass) {
      wrapper.className = wrapperClass;
      state.wrapperClass = wrapperClass;
    }

    if (state.mode !== mode) {
      state.button.setAttribute('data-simple-retweet-mode', mode);
      state.mode = mode;
    }

    if (xds) {
      const btnClass = originalButton.className;
      if (state.buttonClass !== btnClass) {
        state.button.className = btnClass;
        state.buttonClass = btnClass;
      }

      const originalPill = originalButton.querySelector('.x-engagement-pill');
      const pillClass =
        originalPill?.className ||
        'x-engagement-pill h-9 px-2.5 [&>:first-child]:size-[18.75px] before:bg-green-500/10';
      if (state.pillClass !== pillClass) {
        state.pill.className = pillClass;
        state.pillClass = pillClass;
      }
    } else {
      if (state.buttonClass !== '') {
        state.button.className = '';
        state.buttonClass = '';
      }
      const legacyPillClass = 'x-simple-retweet-legacy-pill';
      if (state.pillClass !== legacyPillClass) {
        state.pill.className = legacyPillClass;
        state.pillClass = legacyPillClass;
      }
    }

    if (state.active !== active) {
      state.active = active;
      state.button.setAttribute('aria-pressed', active ? 'true' : 'false');
      const label = active ? 'Direct undo repost' : 'Direct repost';
      state.button.setAttribute('aria-label', label);
      state.button.title = label;
      state.repostPath.setAttribute('d', active ? REPOST_FILL_PATH : REPOST_OUTLINE_PATH);
    }

    if (state.disabled !== disabled) {
      state.disabled = disabled;
      state.button.disabled = disabled;
      if (disabled) {
        state.button.setAttribute('aria-disabled', 'true');
      } else {
        state.button.removeAttribute('aria-disabled');
      }
    }
  }

  function ensureSimpleRetweetButton(originalButton) {
    if (!originalButton || !originalButton.isConnected) return;
    if (originalButton.hasAttribute(BUTTON_ATTR)) return;

    const slot = getRetweetSlot(originalButton);
    if (!slot || !slot.parentElement) return;

    let wrapper = slotToWrapper.get(slot);
    if (!wrapper) {
      const prev = slot.previousElementSibling;
      if (prev instanceof Element && prev.hasAttribute(WRAPPER_ATTR) && wrapperToState.has(prev)) {
        wrapper = prev;
        wrapperToSlot.set(wrapper, slot);
        slotToWrapper.set(slot, wrapper);
      }
    }

    if (!wrapper) {
      ({ wrapper } = createSimpleRetweetEntry(originalButton, slot));
    }

    if (slot.previousElementSibling !== wrapper) {
      slot.before(wrapper);
    }

    syncEntry(wrapper, originalButton, slot);
  }

  function cleanupOrphanedWrappers() {
    for (const wrapper of document.querySelectorAll(`[${WRAPPER_ATTR}]`)) {
      const slot = wrapperToSlot.get(wrapper);
      if (!slot || !slot.isConnected) {
        wrapper.remove();
        continue;
      }
      if (wrapper.nextElementSibling !== slot) {
        slot.before(wrapper);
      }
    }
  }

  function scanRoot(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    if (root instanceof Element && root.matches(RETWEET_BUTTON_SELECTOR)) {
      ensureSimpleRetweetButton(root);
    }
    for (const button of root.querySelectorAll(RETWEET_BUTTON_SELECTOR)) {
      ensureSimpleRetweetButton(button);
    }
  }

  function flushSync() {
    syncScheduled = false;
    if (needsFullScan) {
      needsFullScan = false;
      dirtyButtons.clear();
      cleanupOrphanedWrappers();
      scanRoot(document.body || document.documentElement);
      return;
    }

    if (dirtyButtons.size > 0) {
      for (const button of dirtyButtons) {
        if (button.isConnected) {
          ensureSimpleRetweetButton(button);
        }
      }
      dirtyButtons.clear();
    }
  }

  function scheduleSync(fullScan = false) {
    if (fullScan) needsFullScan = true;
    if (syncScheduled) return;
    syncScheduled = true;
    queueMicrotask(flushSync);
  }

  function startInjectionObserver() {
    ensureStyle();
    const root = document.body || document.documentElement;
    if (!root) return;

    scanRoot(root);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes') {
          const target = m.target;
          if (!(target instanceof Element) || target.closest(`[${WRAPPER_ATTR}]`)) continue;
          const button = getRetweetButton(target);
          if (button) {
            dirtyButtons.add(button);
            scheduleSync(false);
          }
          continue;
        }

        if (m.type === 'childList') {
          if (m.target instanceof Element && m.target.closest(`[${WRAPPER_ATTR}]`)) continue;
          let relevant = false;
          for (const node of m.addedNodes) {
            if (node instanceof Element && !node.hasAttribute(WRAPPER_ATTR)) {
              relevant = true;
              break;
            }
          }
          if (!relevant) {
            for (const node of m.removedNodes) {
              if (node instanceof Element && !node.hasAttribute(WRAPPER_ATTR)) {
                relevant = true;
                break;
              }
            }
          }
          if (relevant) {
            scheduleSync(true);
            break;
          }
        }
      }
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-pressed', 'disabled', 'aria-disabled', 'data-disabled', 'data-testid'],
    });
  }

  function onOriginalInteraction(event) {
    if (!event.isTrusted) return;
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!target || target.closest(`[${WRAPPER_ATTR}]`)) return;
    if (!getRetweetButton(target)) return;

    // Ensure the user's intentional interaction with the original repost button
    // always opens the menu visibly.
    cleanupActiveTask();
    clearHiddenMarkers();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startInjectionObserver, { once: true });
  } else {
    startInjectionObserver();
  }

  window.addEventListener('pointerdown', onOriginalInteraction, true);
  window.addEventListener('click', onOriginalInteraction, true);
})();
