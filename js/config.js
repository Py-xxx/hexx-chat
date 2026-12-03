/*
 * Shared settings for the overlay and the settings page.
 * Settings travel in the overlay URL (?channel=...&fontSize=...), and only
 * values that differ from the defaults are written, so the URL stays short.
 */
(function () {
  const DEFAULTS = {
    // Connection
    channel: 'cinnamonhexx', // used whenever the channel box is left empty

    // Layout
    fontSize: 20,          // px
    emoteScale: 1.6,       // emote height relative to the text
    direction: 'up',       // 'up' = newest at the bottom, 'down' = newest at the top
    align: 'left',         // which side the cards hug: 'left' | 'right'
    layout: 'stacked',     // 'stacked' = name above message, 'inline' = name: message
    width: 400,            // OBS browser source width (only used for the preview + instructions)

    // Timing
    lifetime: 45,          // seconds before a message fades (0 = stay forever)
    maxMessages: 10,

    // Look
    cardOpacity: 55,       // % opacity of the card background
    accent: '#ffb347',     // border + glow colour
    nameColors: 'theme',   // 'theme' = matched to the palette, 'twitch' = the user's own colour
    nameFont: 'pixel',     // 'pixel' | 'script' | 'clean'
    textFont: 'clean',     // 'clean' | 'pixel'
    badges: true,
    badgeScale: 1,         // badge size multiplier (handy for custom badge art)
    animations: true,
    sparkles: true,
    edgeFade: true,        // soft fade where messages leave the column
    combos: true,          // merge "catJAM catJAM catJAM" spam into one growing combo card
    tidyLinks: true,       // show links as "🔗 website.com"

    // Emotes
    emotes7tv: true,
    emotesBttv: true,
    emotesFfz: true,

    // Filtering
    hideBots: true,
    bots: 'nightbot, streamelements, streamlabs, moobot, fossabot, wizebot, soundalerts, sery_bot, kofistreambot',
    hideCommands: true,
    blockedUsers: '',
    blockedWords: '',

    // Highlights
    highlightFirst: true,
    highlightMentions: true,
    highlightReturning: true, // "welcome back" on a regular's first message of the stream
    highlightOwn: true,       // special card for the streamer's own messages
    showConnected: true,

    // Word counters. Each one is its own Browser source (overlay.html?...&view=counter&c=ID).
    // Stored as a JSON string; use getCounters() / setCounters() to work with it.
    counters: '',
  };

  /* ---------------- Counters ---------------- */

  // A counter: { id, type, words, label, start, mode, every, goal, resubs }
  //   type   'word' (counts words in chat) | 'subs' (sub goal: counts new and gifted subs)
  //   words  comma separated, all add to one count
  //   label  empty = 'chat said "word"'
  //   start  value the count begins at (and what !resetcount returns to)
  //   mode   'off' | 'every' (celebrate every N counts) | 'goal' (shows x/y, celebrates at y)
  //   resubs sub goals only: count resubs too
  const COUNTER_MODES = ['off', 'every', 'goal'];
  const COUNTER_DEFAULT = { type: 'word', words: '', label: '', start: 0, mode: 'every', every: 100, goal: 100, resubs: false };
  const MAX_COUNTERS = 8;
  const LEGACY_KEYS = ['counter', 'counterWords', 'counterLabel', 'counterMilestone'];

  function toInt(v, fallback, min) {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= min ? n : fallback;
  }

  function randomId(taken) {
    let id;
    do id = 'c' + Math.random().toString(36).slice(2, 6); while (taken.has(id));
    return id;
  }

  function normalizeCounter(raw, taken) {
    if (!raw || typeof raw !== 'object') return null;
    let id = String(raw.id || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
    if (!id || taken.has(id)) id = randomId(taken);
    taken.add(id);
    return {
      id,
      type: raw.type === 'subs' ? 'subs' : 'word',
      words: String(raw.words || ''),
      label: String(raw.label || ''),
      start: toInt(raw.start, COUNTER_DEFAULT.start, 0),
      mode: COUNTER_MODES.includes(raw.mode) ? raw.mode : COUNTER_DEFAULT.mode,
      every: toInt(raw.every, COUNTER_DEFAULT.every, 1),
      goal: toInt(raw.goal, COUNTER_DEFAULT.goal, 1),
      resubs: raw.resubs === true,
    };
  }

  function normalizeCounters(arr) {
    const taken = new Set();
    return (Array.isArray(arr) ? arr : [])
      .map((c) => normalizeCounter(c, taken))
      .filter(Boolean)
      .slice(0, MAX_COUNTERS);
  }

  /** The counters stored in a config, always normalised. */
  function getCounters(cfg) {
    try {
      return normalizeCounters(JSON.parse((cfg && cfg.counters) || '[]'));
    } catch {
      return [];
    }
  }

  /** Turns a counter list into the compact string stored in cfg.counters / the URL. */
  function setCounters(arr) {
    const list = normalizeCounters(arr).map((c) => {
      const out = { id: c.id };
      for (const key of Object.keys(COUNTER_DEFAULT)) {
        if (c[key] !== COUNTER_DEFAULT[key]) out[key] = c[key];
      }
      return out;
    });
    return list.length ? JSON.stringify(list) : '';
  }

  function newCounter(existing, type) {
    const taken = new Set((existing || []).map((c) => c.id));
    const base = { id: randomId(taken), ...COUNTER_DEFAULT };
    return type === 'subs' ? { ...base, type: 'subs', mode: 'goal', goal: 50 } : base;
  }

  // Older links had a single counter spread over four settings.
  function legacyCounters(src) {
    const on = src.counter === true || src.counter === '1' || src.counter === 'true';
    const words = String(src.counterWords || '').trim();
    if (!on || !words) return '';
    const milestone = src.counterMilestone === undefined ? 100 : Math.floor(Number(src.counterMilestone));
    return setCounters([{
      id: 'c1',
      words,
      label: String(src.counterLabel || ''),
      mode: milestone > 0 ? 'every' : 'off',
      every: milestone > 0 ? milestone : 100,
    }]);
  }

  /** Converts saved settings from before multiple counters existed. */
  function upgrade(saved) {
    const out = { ...saved };
    if (out.counters === undefined) out.counters = legacyCounters(out);
    for (const key of LEGACY_KEYS) delete out[key];
    return out;
  }

  // Colours picked from the CinnamonHexx banner, used for "theme" name colours.
  const THEME_PALETTE = [
    '#ffb347', // amber moon
    '#ff9ecf', // logo pink
    '#c9a2ff', // lavender
    '#ffd36e', // candle gold
    '#ff8a5c', // cinnamon
    '#e59cff', // orchid
    '#ffc4a3', // peach
    '#a9b8ff', // night-sky blue
  ];

  function typeOf(key) {
    return typeof DEFAULTS[key];
  }

  function parse(search) {
    const params = new URLSearchParams(search);
    const cfg = { ...DEFAULTS };
    for (const key of Object.keys(DEFAULTS)) {
      if (!params.has(key)) continue;
      const raw = params.get(key);
      switch (typeOf(key)) {
        case 'boolean': cfg[key] = raw === '1' || raw === 'true'; break;
        case 'number': {
          const n = parseFloat(raw);
          if (!Number.isNaN(n)) cfg[key] = n;
          break;
        }
        default: cfg[key] = raw;
      }
    }
    cfg.channel = String(cfg.channel || '').trim().replace(/^#/, '').toLowerCase() || DEFAULTS.channel;
    if (!params.has('counters') && params.has('counterWords')) {
      const legacy = {};
      for (const key of LEGACY_KEYS) if (params.has(key)) legacy[key] = params.get(key);
      cfg.counters = legacyCounters(legacy);
    }
    return cfg;
  }

  function toQuery(cfg, extra) {
    const params = new URLSearchParams();
    for (const key of Object.keys(DEFAULTS)) {
      const value = cfg[key];
      if (value === undefined || value === DEFAULTS[key]) continue;
      params.set(key, typeOf(key) === 'boolean' ? (value ? '1' : '0') : String(value));
    }
    if (extra) for (const [k, v] of Object.entries(extra)) params.set(k, v);
    const q = params.toString();
    return q ? '?' + q : '';
  }

  function list(str) {
    return String(str || '')
      .split(/[,\n]/)
      .map((s) => s.trim().toLowerCase().replace(/^@/, ''))
      .filter(Boolean);
  }

  window.HexxConfig = {
    DEFAULTS, THEME_PALETTE, LEGACY_KEYS, MAX_COUNTERS,
    parse, toQuery, list, upgrade,
    getCounters, setCounters, newCounter,
  };
})();
