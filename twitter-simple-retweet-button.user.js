// ==UserScript==
// @name         X.com Direct Retweet
// @namespace    https://github.com/gslin/twitter-simple-retweet-button
// @version      0.20261128.0
// @description  Directly repost or undo repost on x.com when clicking the repost button without opening the menu (Shift/Alt/Ctrl/Meta+Click opens the menu normally).
// @author       Gea-Suan Lin <gslin@gslin.com>
// @license      MIT
// @match        https://x.com/*
// @match        https://twitter.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(() => {
  'use strict';

  const STYLE_ID = 'x-direct-retweet-style';
  const PENDING_ATTR = 'data-direct-retweet-pending';
  const HIDDEN_ATTR = 'data-direct-retweet-hidden';
  const MENU_WAIT_TIMEOUT_MS = 1000;

  const RETWEET_BUTTON_SELECTOR = [
    '[data-engagement-action="retweet"] button',
    '[data-testid="retweet"]',
    '[data-testid="unretweet"]',
  ].join(', ');

  const OPEN_MENU_SELECTOR = [
    '[role="menu"][data-open]:not([data-closed])',
    '[data-testid="Dropdown"]',
  ].join(', ');

  const HIDING_CSS = `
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
  `;

  let activeTask = null;

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const parent = document.head || document.documentElement;
    if (!parent) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = HIDING_CSS;
    parent.appendChild(style);
  }

  function getRetweetButton(target) {
    const el = target instanceof Element ? target : target?.parentElement;
    return el ? el.closest(RETWEET_BUTTON_SELECTOR) : null;
  }

  function isButtonDisabled(button) {
    return (
      button.disabled ||
      button.getAttribute('aria-disabled') === 'true' ||
      button.hasAttribute('data-disabled')
    );
  }

  function shouldBypass(event) {
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
      return true;
    }
    return typeof event.button === 'number' && event.button !== 0;
  }

  function hasOpenMenu(button) {
    if (button.getAttribute('aria-expanded') === 'true') {
      return true;
    }
    return Boolean(document.querySelector(OPEN_MENU_SELECTOR));
  }

  function shouldIntercept(event) {
    if (shouldBypass(event)) return null;
    const button = getRetweetButton(event.target);
    if (!button || isButtonDisabled(button) || hasOpenMenu(button)) {
      return null;
    }
    return button;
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

    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    const item =
      items.find((el) =>
        el.querySelector(
          'use[href="#icon-repost"], use[xlink\\:href="#icon-repost"], svg[data-icon="icon-repost"], svg[data-icon="icon-repost-fill"]'
        )
      ) ||
      items.find(
        (el) => !el.querySelector('svg[data-icon="icon-edit-line"], a[href*="/compose/"]')
      );

    return item ? { menu, item } : null;
  }

  function cleanupActiveTask() {
    if (!activeTask) return;
    activeTask.observer.disconnect();
    clearTimeout(activeTask.timer);
    document.documentElement?.removeAttribute(PENDING_ATTR);
    activeTask = null;
  }

  function hideMenuPortalUntilUnmounted(menu) {
    const container =
      menu.closest('[data-base-ui-portal], [data-testid="Dropdown"]') || menu;
    container.setAttribute(HIDDEN_ATTR, '1');
  }

  function clearHiddenMarkers() {
    for (const el of document.querySelectorAll(`[${HIDDEN_ATTR}]`)) {
      el.removeAttribute(HIDDEN_ATTR);
    }
  }

  function startDirectRetweet(button, isKeyboardClick) {
    cleanupActiveTask();
    ensureStyle();
    document.documentElement?.setAttribute(PENDING_ATTR, '1');

    const tryComplete = () => {
      // Stop if a non-menu modal (e.g. sign-in dialog when logged out) appeared.
      if (document.querySelector('[role="dialog"]:not([role="menu"])')) {
        cleanupActiveTask();
        return true;
      }

      const match = findRepostMenuItem(button);
      if (!match) return false;

      hideMenuPortalUntilUnmounted(match.menu);
      cleanupActiveTask();
      match.item.click();

      const active = document.activeElement;
      if (isKeyboardClick) {
        if (button.isConnected) {
          button.focus({ preventScroll: true });
        }
      } else if (active instanceof HTMLElement && match.menu.contains(active)) {
        active.blur();
      }

      return true;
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

    queueMicrotask(() => {
      if (activeTask) tryComplete();
    });
  }

  function onPointerOrMouseDown(event) {
    if (!shouldIntercept(event)) return;
    // Prevent Base UI Menu.Trigger from opening the menu prematurely on press,
    // so dragging off the button cancels cleanly and normal click runs our handler.
    event.stopPropagation();
  }

  function onClick(event) {
    if (shouldBypass(event)) {
      clearHiddenMarkers();
      return;
    }
    const button = shouldIntercept(event);
    if (!button) return;
    startDirectRetweet(button, event.detail === 0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureStyle, { once: true });
  } else {
    ensureStyle();
  }

  window.addEventListener('pointerdown', onPointerOrMouseDown, true);
  window.addEventListener('mousedown', onPointerOrMouseDown, true);
  window.addEventListener('click', onClick, true);
})();
