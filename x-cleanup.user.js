// ==UserScript==
// @name         X Cleanup
// @namespace    x-cleanup
// @version      1.3.0
// @description  Declutters the x.com desktop layout, closes profile popups that get stuck, and stops videos from autoplaying.
// @license      MIT
// @homepageURL  https://github.com/misuadn-laplace/x-cleanup
// @supportURL   https://github.com/misuadn-laplace/x-cleanup/issues
// @updateURL    https://github.com/misuadn-laplace/x-cleanup/raw/main/x-cleanup.user.js
// @downloadURL  https://github.com/misuadn-laplace/x-cleanup/raw/main/x-cleanup.user.js
// @match        https://x.com/*
// @match        https://twitter.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // SETTINGS - change a value, save the file, then reload the extension and x.com
  // ---------------------------------------------------------------------------
  const CONFIG = {
    // Left menu: every link whose address starts with one of these is hidden.
    // Delete a line to get that item back.
    hideMenuItems: [
      '/i/calls',
      '/i/grok',
      '/i/history',
      '/i/jf/creators', // Creator Studio
      '/i/premium_sign_up',
    ],

    // Right sidebar boxes (true = hidden). Search always stays.
    hidePremiumAd: true,
    hideLiveOnX: true,
    hideTodaysNews: true,
    hideWhatsHappening: true,
    hideWhoToFollow: true,
    // Other boxes that list accounts with a Follow button, such as
    // "Relevant people" next to a post.
    hideRelevantPeople: true,

    // "Terms · Privacy · Cookies ... © X Corp." links under the right sidebar.
    hideFooterLinks: true,

    // Push the left menu (logo, menu, Post button, your profile) against the
    // left edge of the window instead of floating next to the feed.
    pinMenuToLeftEdge: true,

    // Let the bar at the top of the feed ("For you / Following", or the page
    // title on other pages) scroll away with the page instead of following you.
    unpinTopBar: true,

    // Width of the feed column in pixels. X's own width is 600.
    // Set to 0 to leave it alone.
    feedWidth: 700,

    // Promoted posts ("Ad") mixed into the feed.
    hideAds: true,

    // Round Grok and Chat buttons pinned to the bottom-right corner.
    hideFloatingButtons: true,

    // Grok button at the top-right of every post.
    hideGrokOnPosts: true,

    // Small labels that appear when you hover a button or a date
    // ("Repost", "Like", "Bookmark", "4:16 PM · Nov 27, 2026" ...).
    hideTooltips: true,

    // Profile preview card that appears when you hover a name or avatar.
    hideProfilePreview: true,

    // Close profile cards and tooltips once the mouse has left them.
    // Only matters for whichever of the two above is still switched on.
    closeStuckPopups: true,
    popupCloseDelayMs: 400,

    // 'off'     = videos only play when you click them (GIFs still play)
    // 'muted'   = videos may autoplay, but always silent until you click
    // 'default' = leave X's behaviour alone
    videoAutoplay: 'off',
  };

  if (window.__xCleanupLoaded) return;
  window.__xCleanupLoaded = true;

  // ---------------------------------------------------------------------------
  // 1. Layout clean-up (CSS only)
  // ---------------------------------------------------------------------------
  // Sidebar boxes carry no names, so each one is recognised by the links inside it.
  const has = (...patterns) =>
    ':has(' + patterns.flatMap((p) => [`[href${p}]`, `[data-href${p}]`]).join(', ') + ')';

  const hidden = [];

  for (const path of CONFIG.hideMenuItems) {
    hidden.push(`nav > a[href^="${path}"]`);
  }
  if (CONFIG.hidePremiumAd) {
    hidden.push(`aside [role="complementary"]${has('*="premium_sign_up"')}`);
  }
  if (CONFIG.hideLiveOnX) {
    hidden.push(`aside section${has('*="/i/broadcasts/"', '*="/i/spaces/"')}`);
  }
  if (CONFIG.hideTodaysNews) {
    hidden.push(`aside section${has('^="/i/trending/"')}`);
  }
  if (CONFIG.hideWhatsHappening) {
    hidden.push(`aside section${has('^="/explore"')}`);
  }
  if (CONFIG.hideWhoToFollow) {
    hidden.push(`aside section${has('^="/i/connect_people"')}`);
  }
  if (CONFIG.hideRelevantPeople) {
    // An account box is one with a "Follow @name" button or a row that links
    // to a profile. "Who to follow" has its own switch above, so skip it here.
    const notWhoToFollow = `:not(${has('^="/i/connect_people"')})`;
    const profileRow =
      '[role="link"][data-href^="/"]:not([data-href^="/i/"], [data-href^="/search"], [data-href^="/explore"], [data-href^="/hashtag"])';
    hidden.push(`aside section:has(button[aria-label*="@"])${notWhoToFollow}`);
    hidden.push(`aside section:has(${profileRow})${notWhoToFollow}`);
  }
  if (CONFIG.hideFloatingButtons) {
    // Only the collapsed launchers; a chat window you opened yourself still shows.
    hidden.push('[data-slot="xds-dock-window"][data-closed]');
  }
  if (CONFIG.hideGrokOnPosts) {
    hidden.push('article button:has(svg[data-icon="icon-logo-grok"])');
  }

  // Hover popups all live in the same kind of container as menus and dialogs,
  // so each rule below has to pick out its own kind and leave menus alone.
  const PORTAL = '[data-base-ui-portal]';
  const POPUP_BOX = '> [role="presentation"] > [data-base-ui-focusable]';
  if (CONFIG.hideTooltips) {
    // A tooltip is a popup holding plain text only, styled with the tooltip colours.
    hidden.push(`${PORTAL} ${POPUP_BOX}:not(:has(*))`);
    hidden.push(`${PORTAL}:has(${POPUP_BOX}[class*="x-tooltip"])`);
  }
  if (CONFIG.hideProfilePreview) {
    // The preview is the only popup that links to someone's "following" list.
    hidden.push(
      `${PORTAL}:has(${POPUP_BOX} a[href$="/following"]):not(:has([role="menu"], [role="dialog"], [role="listbox"]))`
    );
  }

  if (CONFIG.hideFooterLinks) {
    hidden.push('aside nav');
  }

  // One rule per selector, so a selector the browser rejects cannot take the
  // others down with it.
  const rules = hidden.map((selector) => `${selector} { display: none !important; }`);

  if (CONFIG.hideAds) {
    // An ad is a post whose header has a link (the "Ad" label, pointing at the
    // advertiser) sitting directly before the "..." menu button. On normal
    // posts that spot holds the Grok button instead. The two :not() parts keep
    // the Repost and Share buttons, which are built the same way, out of it.
    const AD_MARK =
      'a[href^="/"] + button[data-slot="xds-menu-trigger"]:not([aria-pressed]):not([data-engagement-action])';
    // Shrunk to one invisible pixel rather than removed: the feed measures each
    // post to place the next one, ignores a post that vanishes outright, and
    // would leave a post-sized hole behind.
    rules.push(
      `li:has(${AD_MARK}) > * { height: 1px !important; min-height: 0 !important; padding: 0 !important; border: 0 !important; overflow: hidden !important; visibility: hidden !important; }`
    );
  }

  // ---------------------------------------------------------------------------
  // 1b. Page layout: menu position and feed width
  // ---------------------------------------------------------------------------
  // The page is three nested boxes: PAGE (centred, capped width) > ROW (menu +
  // content side by side) > CONTENT (feed + right sidebar). Full-width pages
  // such as Chat mark themselves with data-uncapped-frame and are left alone.
  const PAGE = 'body > div:has(> div > div > main)';
  const ROW = `${PAGE} > div:has(> div > main)`;
  const CONTENT = `${ROW} > div:has(> main)`;
  const CAPPED = ':not(:has([data-uncapped-frame]))';
  const X_FEED_WIDTH = 600;
  const X_SIDEBAR_WIDTH = 424;
  const X_WIDE_PAGE_WIDTH = 1208;
  const feedWidth = Number(CONFIG.feedWidth) > 0 ? Number(CONFIG.feedWidth) : 0;

  if (feedWidth) {
    // Two separate limits: the column itself, and the list of posts inside it.
    rules.push(
      `${PAGE} { --x-main-column-width: ${feedWidth}px !important; --x-timeline-max-width: ${feedWidth}px !important; }`
    );
  }
  if (CONFIG.pinMenuToLeftEdge) {
    // Let the page span the window, start the row at the left edge, and keep
    // feed + sidebar together, centred in whatever space is left.
    // (640px is where the left menu first appears; below that X uses its
    // phone layout, which is left alone.)
    rules.push(`${PAGE} { max-width: none !important; }`);
    // X has built this row as a flex box and, since December 2026, as a grid.
    // justify-content covers the first, grid-template-columns the second:
    // menu in a column as wide as it needs, content in everything that is left.
    rules.push(
      `@media (min-width: 640px) { ${ROW} { justify-content: flex-start !important; grid-template-columns: auto minmax(0, 1fr) !important; } }`
    );
    // width: 100% matters: in a grid, a box centred with auto margins would
    // otherwise shrink to fit its content, and the feed's posts are positioned
    // in a way that counts as no content at all.
    rules.push(
      `@media (min-width: 640px) { ${CONTENT}${CAPPED} { width: 100% !important; max-width: var(--x-main-column-width) !important; margin-inline: auto !important; } }`
    );
    // The right sidebar only exists from 1024px up.
    rules.push(
      `@media (min-width: 1024px) { ${CONTENT}${CAPPED}:has(aside) { max-width: calc(var(--x-main-column-width) + ${X_SIDEBAR_WIDTH}px) !important; } }`
    );
    // Pages without a right sidebar (Chat) keep the width X gives them.
    rules.push(
      `@media (min-width: 1024px) { ${CONTENT}${CAPPED}:not(:has(aside)) { max-width: ${X_WIDE_PAGE_WIDTH}px !important; } }`
    );
  } else if (feedWidth > X_FEED_WIDTH) {
    // Menu stays where X puts it: just give the page the extra room.
    const extra = feedWidth - X_FEED_WIDTH;
    rules.push(`${PAGE}${CAPPED} { max-width: ${1024 + extra}px !important; }`);
    rules.push(`@media (min-width: 1280px) { ${PAGE}${CAPPED} { max-width: ${1280 + extra}px !important; } }`);
  }

  if (CONFIG.unpinTopBar) {
    // Only on pages with the right sidebar next to the feed; Chat has its own
    // bars and is left alone. X builds the top bar three different ways
    // depending on the page (home, post, profile), hence three rules.
    const FEED = 'main:has(~ aside)';
    rules.push(`${FEED} header { position: relative !important; }`);
    rules.push(`${FEED} [data-top-chrome] { position: relative !important; }`);
    rules.push(`${FEED} .sticky.top-0 { position: relative !important; }`);
    // Second row that some pages pin under the top bar, such as the
    // Posts / Replies / Media tabs on a profile.
    rules.push(`${FEED} [data-orientation].sticky { position: relative !important; top: auto !important; }`);
  }

  if (rules.length) {
    const style = document.createElement('style');
    style.id = 'x-cleanup-style';
    style.textContent = rules.join('\n');
    (document.head || document.documentElement).appendChild(style);
  }

  // ---------------------------------------------------------------------------
  // 2. Profile cards / tooltips that stay open after the mouse leaves
  // ---------------------------------------------------------------------------
  // X only closes them on a click elsewhere, so once the pointer has been away
  // from both the card and whatever opened it, send that "click elsewhere" for you.
  if (CONFIG.closeStuckPopups) {
    const OPENER = '[data-popup-open]';
    const POPUP = '[data-base-ui-portal]';
    const CLICK_OPENED = `${POPUP} :is([role="menu"], [role="dialog"], [role="listbox"])`;
    let mouseX = -1;
    let mouseY = -1;
    let awaySince = 0;
    let lastMouseAt = 0;
    let lastKeyAt = -1;

    addEventListener(
      'mousemove',
      (e) => {
        if (!e.isTrusted) return;
        mouseX = e.clientX;
        mouseY = e.clientY;
        lastMouseAt = performance.now();
      },
      { capture: true, passive: true }
    );
    addEventListener(
      'keydown',
      (e) => {
        if (e.isTrusted) lastKeyAt = performance.now();
      },
      { capture: true, passive: true }
    );
    document.addEventListener('mouseleave', () => {
      mouseX = mouseY = -1;
    });

    const check = () => {
      const openers = document.querySelectorAll(OPENER);
      if (!openers.length) {
        awaySince = 0;
        return;
      }
      // A menu, picker or dialog you opened with a click: never touch those.
      if (document.querySelector(CLICK_OPENED)) {
        awaySince = 0;
        return;
      }
      for (const opener of openers) {
        // Buttons like Repost and Share have both a tooltip and a menu; only
        // back off when the menu itself is open.
        if (opener.getAttribute('aria-expanded') === 'true') {
          awaySince = 0;
          return;
        }
        // Tooltip shown because of keyboard focus: keep it only while you are
        // actually using the keyboard, not once the mouse has moved again.
        if (
          lastKeyAt > lastMouseAt &&
          (opener.matches(':focus-visible') || opener.querySelector(':focus-visible'))
        ) {
          awaySince = 0;
          return;
        }
      }

      const under = mouseX < 0 ? null : document.elementFromPoint(mouseX, mouseY);
      // Pointer is inside a card: you are reading it, leave everything alone.
      if (under && under.closest(POPUP)) {
        awaySince = 0;
        return;
      }
      // Nothing is stuck if the pointer is still on everything that is open.
      // One left-behind tooltip is enough to count as stuck.
      if (under && [...openers].every((opener) => opener.contains(under))) {
        awaySince = 0;
        return;
      }

      const now = performance.now();
      if (!awaySince) {
        awaySince = now;
        return;
      }
      if (now - awaySince < CONFIG.popupCloseDelayMs) return;

      awaySince = 0;
      document.documentElement.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          composed: true,
          pointerType: 'mouse',
          button: 0,
          clientX: 0,
          clientY: 0,
        })
      );
    };

    setInterval(check, 150);
  }

  // ---------------------------------------------------------------------------
  // 3. Video autoplay
  // ---------------------------------------------------------------------------
  if (CONFIG.videoAutoplay === 'off' || CONFIG.videoAutoplay === 'muted') {
    const GESTURE_WINDOW_MS = 1000;
    const PLAYER_KEYS = new Set([' ', 'k', 'K', 'm', 'M', 'Enter']);
    let gestureAt = -Infinity;
    let gestureEl = null; // what was clicked; null for a keyboard shortcut

    const markClick = (e) => {
      if (!e.isTrusted) return;
      gestureAt = performance.now();
      gestureEl = e.target instanceof Element ? e.target : null;
    };
    addEventListener('pointerdown', markClick, true);
    addEventListener('click', markClick, true);
    addEventListener(
      'keydown',
      (e) => {
        if (!e.isTrusted || !PLAYER_KEYS.has(e.key)) return;
        gestureAt = performance.now();
        gestureEl = null;
      },
      true
    );

    // A video counts as started by you only if you just clicked inside its own
    // post (or pressed a player key). Clicking a tab or "Show posts" does not count.
    const startedByUser = (video) => {
      if (performance.now() - gestureAt > GESTURE_WINDOW_MS) return false;
      if (!gestureEl) return true;
      const post = video.closest('article');
      if (!post) return true; // full-screen viewer that your click opened
      return post.contains(gestureEl);
    };

    const isGif = (video) => /\/tweet_video\//.test(video.currentSrc || video.src || '');
    const held = new WeakSet(); // videos stopped before they could autoplay

    document.addEventListener(
      'play',
      (e) => {
        const video = e.target;
        if (!(video instanceof HTMLVideoElement) || startedByUser(video)) return;
        if (CONFIG.videoAutoplay === 'muted') {
          video.muted = true;
        } else if (!isGif(video)) {
          held.add(video);
          video.pause();
        }
      },
      true
    );

    // Sound switching itself on without a click.
    document.addEventListener(
      'volumechange',
      (e) => {
        const video = e.target;
        if (!(video instanceof HTMLVideoElement) || startedByUser(video)) return;
        if (!video.muted && !video.paused) video.muted = true;
      },
      true
    );

    // X treats the first click on an autoplaying video as "turn the sound on"
    // and nothing else. For a video stopped above, that would mean two clicks to
    // play it, so finish the job: one click = play with sound.
    const videoNear = (el) => {
      for (let node = el; node && node.tagName !== 'ARTICLE'; node = node.parentElement) {
        const video = node.tagName === 'VIDEO' ? node : node.querySelector('video');
        if (video) return video;
      }
      return null;
    };
    addEventListener(
      'click',
      (e) => {
        if (!e.isTrusted || !(e.target instanceof Element)) return;
        const video = videoNear(e.target);
        if (!video || !held.has(video)) return;
        const wasMuted = video.muted;
        setTimeout(() => {
          if (!video.paused) {
            held.delete(video);
          } else if (wasMuted && !video.muted) {
            held.delete(video);
            video.play().catch(() => {});
          }
        }, 80);
      },
      true
    );
  }
})();
