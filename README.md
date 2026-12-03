# Hexx Chat ✦ Twitch chat overlay for OBS

**Settings page:** https://py-xxx.github.io/hexx-chat/

A cozy, translucent chat column made to match the CinnamonHexx art: pixel-glow
cards, moon/star/crystal badges, sparkles when messages fade, and every emote
(Twitch, 7TV, BetterTTV, FrankerFaceZ, including animated and zero-width ones).

You don't need a login, an API key or a plugin. It's a web page that OBS shows
as a **Browser source**.

---

## 1. Put it online (one time, ~5 minutes)

GitHub Pages hosts it for free.

1. Sign in at [github.com](https://github.com) and click **New repository**.
   Name it e.g. `hexx-chat`, make it **Public**, then click **Create repository**.
2. On the new repo page, click **uploading an existing file**, then drag in
   everything from this folder: `index.html`, `overlay.html` and the `css`,
   `js` and `assets` folders. Click **Commit changes**.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose
   **Deploy from a branch**, then select the **main** branch and **/ (root)**. Click **Save**.
4. After a minute or two the page is live at
   `https://YOUR-GITHUB-NAME.github.io/hexx-chat/`

Bookmark that link. It's the settings page.

## 2. Set it up

1. Open the settings page. The channel is `cinnamonhexx` unless you type a different one.
2. Play with the settings. The preview updates as you go. Switch the
   preview to **Live chat** to see the real chat.
3. Click **Copy link**.

Settings are remembered in the browser you used, so next time the page opens
with them already filled in.

## 3. Add it to OBS

1. In OBS, under **Sources**, click **+** → **Browser** and name it `Chat`.
2. Paste the link into **URL**.
3. Set **Width** to `400` (or whatever the settings page shows) and **Height** to `1080`.
4. Click **OK** and drag the column to the side of the scene.

Leave OBS's *Custom CSS* box as it is. The background is already transparent.

**Changed something later?** Copy the new link, then in OBS right-click the
Chat source → **Properties** and paste it over the old URL.
On another computer, paste an old link under **Edit an existing link** to
load its settings.

---

## What the settings do

| Setting | What it does |
| --- | --- |
| Text size / Emote size | How big everything is on stream |
| Fade out after | Seconds before a message sparkles away (`never` keeps them) |
| Max messages | How many messages show at once; the oldest leave first |
| New messages appear | At the bottom (classic) or at the top |
| Card background | How see-through the cards are (0 = text only) |
| Glow colour | Border and glow colour of the cards |
| Name colours | Matched to the theme, or each viewer's own Twitch colour (brightened so it's readable) |
| Badges | Broadcaster = triple moon, Mod = star wand, VIP = crystal, Subs = a moon that fills up (crescent → full at 12 months) |
| Emotes | Turn 7TV / BTTV / FFZ on or off. Twitch emotes always work |
| Filters | Hide bots, `!commands`, specific users or words |
| Badge size | Makes badges bigger or smaller (useful for custom badge art) |
| Combos | When chat spams the same emote, it becomes one growing "catJAM × 12" card instead of a wall of messages |
| Tidy links | Links show as just the website, e.g. `🔗 imgur.com` |
| Highlights | Pink glow for first-time chatters, lavender "welcome back" when a regular chats for the first time this stream, a golden card for the streamer's own messages, brighter glow when someone @mentions the streamer |
| Word counters | Count how many messages this stream contained a word, with an optional starting value, celebrations and goals (see below) |
| Sub goal | Shows progress like `47/50`, adding new and gifted subs as they happen (see below) |

Messages deleted by a mod, and messages from users who get banned or timed
out, disappear from the overlay too.

## Word counters

In the **Counters & sub goal** panel on the settings page, click **+ Add a word counter** and
enter a word (or several, comma separated, which all add to the same count).
You can have up to 8 counters and sub goals in total. Every counter gets its own
link: add each one as a **separate Browser source** (400 × 200) and put it
anywhere on screen.

- Each message counts once, so spamming the word in one message adds just 1.
- Whole words only: `hexx` counts, but `hexxing` doesn't. Emote names work too.
- **Starting value** (optional): the count begins there, for example a death
  counter that's already at 47. It's also what a reset goes back to.
- **Celebrate** has three options:
  - *Never*.
  - *Every X counts* (default 100): when the count hits a multiple, the counter
    wobbles, glows and showers sparkles.
  - *At a goal*: the counter shows `12/50`, and celebrates when it reaches the
    goal. It turns gold and keeps counting past it (`53/50`).
- The count survives OBS restarts and goes back to the starting value after 6
  hours with no new counts, which in practice means the next stream.
- You and your mods can type `!resetcount` or `!setcount 42` in chat. With
  several counters, add the counter's first word to pick one: `!setcount catjam 42`,
  `!resetcount catjam`, or `!resetcount all`. With no word, the command goes to
  the first word counter.
- Links made before multiple counters existed still work. Their single counter
  shows up as Counter 1 when you load the link on the settings page.

## Sub goal

Click **+ Add a sub goal**, type how many subs you have now and the goal, then add
its link as its own Browser source (400 × 200). It shows `47/50` and celebrates
when you reach the goal. No login needed.

- **Counts:** new subs (including Prime) and each gifted sub, so a 5-gift adds 5.
  Upgrading a gifted or Prime sub to a paid one doesn't count again.
- **Resubs** don't count unless you tick **Count resubs too**. Leave it off for a
  total-subs goal, and turn it on for a "subs this stream" goal.
- **It never resets on its own.** For a per-stream goal, type `!resetcount subs`
  to go back to the starting value.
- **It's an estimate, not Twitch's number.** It only sees subs while OBS is
  running with the source loaded, it can't see subs that expire, and with resubs
  off it misses people coming back after a lapse. Fix it with `!setcount subs 48`.
- The number is stored inside OBS. Changing **Subs you have now** and pasting the
  new link into OBS starts again from that number.
- `!resetcount all` resets word counters only, not sub goals.

## Welcome back

The overlay remembers who has chatted (stored inside OBS). A new stream starts
after 6 hours without chat. When someone who chatted in an earlier stream sends
their first message of the new one, they get a lavender "welcome back" tag.
It starts working from the second stream with the overlay, once it has seen people.

## Custom badge art

The badges in `assets/badges/` are the current set. To swap one, put a square PNG with a transparent background into `assets/badges/` (on GitHub:
open the folder → **Add file → Upload files**). Any file found replaces the
built-in pixel badge, and badges without a file keep the pixel version:

`broadcaster.png`, `moderator.png`, `vip.png`, `sub-1.png` (0–2 months),
`sub-3.png` (3–5), `sub-6.png` (6–11), `sub-12.png` (12+)

## Good to know

- **New 7TV emotes appear right away.** Emotes added to the channel's 7TV set
  mid-stream work without a refresh. For new BTTV/FFZ emotes, right-click the
  source → **Refresh**.
- **Cheers** show as text (e.g. `Cheer100`). Animated bit icons need a Twitch
  login, so they aren't included.
- **Running without GitHub:** you can also open `index.html` straight from this
  folder. The copied link starts with `file:///` and works in OBS on the same
  computer, as long as the folder isn't moved.
- When OBS loads the overlay, it briefly shows "connected to #channel" so you
  know it works. You can turn that off under *Highlights*.

## Files

```
index.html        settings page with live preview
overlay.html      the overlay OBS shows
css/overlay.css   chat card styles
css/settings.css  settings page styles
js/config.js      default settings + link encoding
js/twitch.js      anonymous Twitch chat connection
js/emotes.js      7TV / BTTV / FFZ emotes (+ 7TV live updates)
js/badges.js      pixel-art badges (+ custom images from assets/badges/)
js/overlay.js     renders messages, emotes, animations
js/settings.js    settings page logic
assets/banner.webp  preview background
assets/badges/      optional custom badge images
```
