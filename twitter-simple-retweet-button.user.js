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

  const MENU_WAIT_TIMEOUT_MS = 1000;

  const RETWEET_BUTTON_SELECTOR = [
    '[data-engagement-action="retweet"] button',
    '[data-testid="retweet"]',
    '[data-testid="unretweet"]',
  ].join(', ');

  let activeTask = null;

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
    activeTask = null;
  }

  function startDirectRetweet(button) {
    cleanupActiveTask();

    const tryComplete = () => {
      const match = findRepostMenuItem(button);
      if (!match) return false;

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

  window.addEventListener('click', onClick, true);
})();
