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

  function startDirectRetweet(button) {
    cleanupActiveTask();
    ensureStyle();
    document.documentElement?.setAttribute(PENDING_ATTR, '1');

    const tryComplete = () => {
      const match = findRepostMenuItem(button);
      if (!match) return false;

      hideMenuPortalUntilUnmounted(match.menu);
      cleanupActiveTask();
      match.item.click();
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

  function onClick(event) {
    const button = getRetweetButton(event.target);
    if (!button) return;
    startDirectRetweet(button);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureStyle, { once: true });
  } else {
    ensureStyle();
  }

  window.addEventListener('click', onClick, true);
})();
