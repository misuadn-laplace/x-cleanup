# X Cleanup

A small browser extension that tidies up the redesigned x.com desktop interface.
It only changes how the page looks and behaves in your own browser. It makes no
network requests, collects nothing, and does not touch your account.

Not affiliated with X Corp.

## What it does

- **Left menu:** hides Calls, Grok, History, Creator Studio and Premium, and
  pins the menu and your profile to the left edge of the window.
- **Right sidebar:** hides the Premium ad, Live on X, Today's News, What's
  happening, Who to follow, Relevant people and the footer links. Search stays.
- **Feed:** widens it from 600 to 700 pixels and lets the top bar scroll away
  with the page instead of following you.
- **Ads:** hides promoted posts in the feed, including in Brave, whose own
  blocker stopped catching them after the redesign.
- **Videos:** nothing plays until you click it. GIFs still play.
- **Hover popups:** removes the "Repost / Like / Bookmark" labels and the
  profile preview card. If you keep them, it closes the ones X leaves stuck on
  screen after the mouse has moved away.
- **Grok:** hides the Grok button on every post and the floating Grok and Chat
  buttons in the bottom-right corner.

Every item is a separate switch, so you can keep the parts you like.

## Install

### Chrome, Edge, Brave and other Chromium browsers

1. [Download the ZIP](https://github.com/misuadn-laplace/x-cleanup/archive/refs/heads/main.zip)
   and unzip it somewhere permanent. The browser loads the extension from that
   folder every time, so do not delete or move it.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the folder that contains `manifest.json`.
5. Reload your x.com tabs.

### Firefox, or any browser with a userscript manager

`x-cleanup.user.js` is also a regular userscript.

1. Install [Tampermonkey](https://www.tampermonkey.net/) or
   [Violentmonkey](https://violentmonkey.github.io/).
2. Open [x-cleanup.user.js](https://github.com/misuadn-laplace/x-cleanup/raw/main/x-cleanup.user.js).
   The userscript manager offers to install it, and will pick up later updates
   by itself.
3. Reload your x.com tabs.

To update the unpacked extension instead, download the ZIP again, replace the
files in your folder, and click the reload arrow on the X Cleanup card.

## Settings

Open `x-cleanup.user.js` in any text editor. The settings are the block at the
top of the file, each with a comment explaining it.

| Setting | Default | What it controls |
| --- | --- | --- |
| `hideMenuItems` | Calls, Grok, History, Creator Studio, Premium | Left menu items to hide. Delete a line to get that item back. |
| `hidePremiumAd` | `true` | Premium ad in the right sidebar. |
| `hideLiveOnX` | `true` | "Live on X" box. |
| `hideTodaysNews` | `true` | "Today's News" box. |
| `hideWhatsHappening` | `true` | "What's happening" trends box. |
| `hideWhoToFollow` | `true` | "Who to follow" box. |
| `hideRelevantPeople` | `true` | "Relevant people" on posts and "You might like" on profiles. |
| `hideFooterLinks` | `true` | "Terms · Privacy · Cookies … © X Corp." links. |
| `pinMenuToLeftEdge` | `true` | Left menu flush against the window edge. |
| `unpinTopBar` | `true` | Top bar scrolls away with the page. |
| `feedWidth` | `700` | Feed width in pixels. X's own is 600. `0` leaves it alone. |
| `hideAds` | `true` | Promoted posts ("Ad") in the feed. |
| `hideFloatingButtons` | `true` | Round Grok and Chat buttons, bottom right. |
| `hideGrokOnPosts` | `true` | Grok button on every post. |
| `hideTooltips` | `true` | Hover labels on buttons and dates. |
| `hideProfilePreview` | `true` | Profile card when hovering a name or avatar. |
| `closeStuckPopups` | `true` | Closes hover popups X leaves open. Only matters if the two settings above are off. |
| `videoAutoplay` | `'off'` | `'off'`: play on click only. `'muted'`: autoplay, always silent. `'default'`: X's behaviour. |

After changing a setting, save the file, click the reload arrow on the X Cleanup
card in `chrome://extensions`, and refresh x.com.

## Good to know

- Built and tested on Brave for Windows with x.com in English. The layout was
  checked at window widths from 500 to 1750 pixels, so a half-screen window
  works. Other browsers and languages should work but have not been checked.
- It relies on how X builds its page today. When X changes its layout again,
  some parts will stop working until the script is updated.
- If something on x.com looks broken, switch the extension off first to see
  whether it is the cause.
- Found a problem? [Open an issue](https://github.com/misuadn-laplace/x-cleanup/issues)
  and say which page it happens on.

## License

[MIT](LICENSE)
