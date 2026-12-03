/* Settings page: form <-> config, live preview, and the OBS link. */
(function () {
  const { DEFAULTS, LEGACY_KEYS, MAX_COUNTERS, parse, toQuery, upgrade, getCounters, setCounters, newCounter } = window.HexxConfig;
  const STORE_KEY = 'hexx-chat-settings';

  // Changing these needs the preview to reload; everything else restyles live.
  const RELOAD_KEYS = ['channel', 'direction', 'emotes7tv', 'emotesBttv', 'emotesFfz', 'showConnected', 'counters'];

  const $ = (sel) => document.querySelector(sel);
  const form = $('#form');
  const frame = $('#previewFrame');
  const counterFrames = [];
  let previewMode = 'sample';
  let cfg = loadInitial();
  let reloadTimer = null;

  /* ---------------- Load / save ---------------- */

  function loadInitial() {
    const search = new URLSearchParams(location.search);
    if ([...search.keys()].some((k) => k in DEFAULTS || LEGACY_KEYS.includes(k))) return parse(location.search);
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved && typeof saved === 'object') return { ...DEFAULTS, ...upgrade(saved), channel: saved.channel || DEFAULTS.channel };
    } catch { /* private window or blocked storage: just use defaults */ }
    return { ...DEFAULTS };
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cfg)); } catch { /* ignore */ }
  }

  /* ---------------- Form ---------------- */

  function fields() {
    return form.querySelectorAll('[name]');
  }

  function fillForm() {
    for (const el of fields()) {
      const v = cfg[el.name];
      if (el.type === 'checkbox') el.checked = !!v;
      else el.value = v;
    }
    updateOutputs();
    updateSwatches();
    renderCounterList();
  }

  function readField(el) {
    const type = typeof DEFAULTS[el.name];
    if (type === 'boolean') return el.checked;
    if (type === 'number') return parseFloat(el.value);
    if (el.name === 'channel') {
      const name = el.value.trim().replace(/^.*twitch\.tv\//i, '').replace(/^[#@]/, '').replace(/[/?#].*$/, '').toLowerCase();
      return name || DEFAULTS.channel;
    }
    return el.value;
  }

  function formatLifetime(s) {
    if (!s) return 'never';
    if (s < 60) return s + ' sec';
    const m = Math.floor(s / 60), r = s % 60;
    return r ? `${m} min ${r} sec` : `${m} min`;
  }

  function updateOutputs() {
    const fmt = {
      fontSize: (v) => v + 'px',
      emoteScale: (v) => (+v).toFixed(1) + '×',
      lifetime: formatLifetime,
      maxMessages: (v) => v,
      cardOpacity: (v) => (v == 0 ? 'none' : v + '%'),
      badgeScale: (v) => (+v).toFixed(1) + '×',
      width: (v) => v + 'px',
    };
    for (const out of document.querySelectorAll('output[data-for]')) {
      const key = out.dataset.for;
      out.textContent = fmt[key] ? fmt[key](cfg[key]) : cfg[key];
    }
    $('#obsW').textContent = cfg.width;
  }

  function updateSwatches() {
    for (const sw of document.querySelectorAll('.swatch[data-color]')) {
      sw.classList.toggle('on', sw.dataset.color.toLowerCase() === String(cfg.accent).toLowerCase());
    }
    const custom = document.querySelector('.swatch.custom');
    custom.classList.toggle('on', !document.querySelector('.swatch.on[data-color]'));
    custom.style.setProperty('--c', cfg.accent);
  }

  function set(key, value) {
    const before = cfg[key];
    cfg[key] = value;
    save();
    updateOutputs();
    updateSwatches();
    updateLink();
    if (before !== value) refreshPreview(key);
  }

  form.addEventListener('input', (ev) => {
    const el = ev.target;
    if (!el.name || !(el.name in DEFAULTS)) return;
    set(el.name, readField(el));
  });

  document.querySelectorAll('.swatch[data-color]').forEach((sw) => {
    sw.addEventListener('click', () => {
      form.querySelector('[name=accent]').value = sw.dataset.color;
      set('accent', sw.dataset.color);
    });
  });

  /* ---------------- OBS link ---------------- */

  function overlayLink() {
    const base = new URL('overlay.html', location.href);
    base.search = '';
    base.hash = '';
    return base.href + toQuery(cfg);
  }

  function counterLink(id) {
    const base = new URL('overlay.html', location.href);
    base.search = '';
    base.hash = '';
    return base.href + toQuery(cfg, { view: 'counter', c: id });
  }

  function updateLink() {
    $('#overlayUrl').value = overlayLink();
    for (const item of document.querySelectorAll('.counter-item')) {
      item.querySelector('[data-role=link]').value = counterLink(item.dataset.id);
    }
    const missing = !cfg.channel;
    $('#noChannelWarn').hidden = !missing;
    $('#copyBtn').disabled = missing;
  }

  async function copy(text, fallbackInput) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const input = fallbackInput || $('#overlayUrl');
      input.focus();
      input.select();
      try { return document.execCommand('copy'); } catch { return false; }
    }
  }

  $('#copyBtn').addEventListener('click', async () => {
    const ok = await copy(overlayLink());
    toast(ok ? 'Copied! Now paste it into the OBS Browser source.' : 'Select the link and press Ctrl+C / ⌘C to copy it.');
  });

  $('#overlayUrl').addEventListener('focus', (e) => e.target.select());

  $('#importBtn').addEventListener('click', () => {
    const raw = $('#importUrl').value.trim();
    let search = '';
    try { search = new URL(raw).search; } catch { search = raw.includes('?') ? raw.slice(raw.indexOf('?')) : ''; }
    if (!search) { toast("That doesn't look like an overlay link."); return; }
    cfg = parse(search);
    save();
    fillForm();
    updateLink();
    reloadPreview();
    toast('Settings loaded from your link ✦');
  });

  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('Reset every setting to the default? Your channel name is kept.')) return;
    cfg = { ...DEFAULTS, channel: cfg.channel };
    save();
    fillForm();
    updateLink();
    reloadPreview();
    toast('Back to defaults ✦');
  });

  /* ---------------- Counters ---------------- */

  const counterList = $('#counterList');
  const addCounterBtn = $('#addCounterBtn');
  const addSubGoalBtn = $('#addSubGoalBtn');

  const COUNTER_TEMPLATE = `
    <div class="counter-item-head">
      <h3></h3>
      <button type="button" class="btn ghost small" data-act="remove">Remove</button>
    </div>
    <label class="field" data-type="word">
      <span>Word(s) to count</span>
      <input type="text" data-f="words" placeholder="hexx, or an emote like catJAM" autocomplete="off" spellcheck="false">
    </label>
    <label class="field">
      <span>Label</span>
      <input type="text" data-f="label" autocomplete="off">
    </label>
    <div class="row2">
      <label class="field">
        <span data-role="startName"></span>
        <input type="number" data-f="start" min="0" step="1" placeholder="0">
      </label>
      <label class="field">
        <span>Celebrate</span>
        <select data-f="mode">
          <option value="off">Never</option>
          <option value="every">Every X counts</option>
          <option value="goal">At a goal (shows 12/50)</option>
        </select>
      </label>
    </div>
    <label class="field" data-show="every">
      <span>Celebrate every … counts</span>
      <input type="number" data-f="every" min="1" step="1">
    </label>
    <label class="field" data-show="goal">
      <span>Goal</span>
      <input type="number" data-f="goal" min="1" step="1">
    </label>
    <label class="toggle" data-type="subs">
      <input type="checkbox" data-f="resubs"><span>Count resubs too (for a "subs this stream" goal)</span>
    </label>
    <div class="url-row">
      <input type="text" data-role="link" readonly aria-label="Counter link">
      <button type="button" class="btn primary" data-act="copy">Copy link</button>
    </div>`;

  function currentCounters() {
    return getCounters(cfg);
  }

  function commitCounters(list) {
    set('counters', setCounters(list));
  }

  function showModeFields(item, mode) {
    item.querySelector('[data-show=every]').hidden = mode !== 'every';
    item.querySelector('[data-show=goal]').hidden = mode !== 'goal';
  }

  function renderCounterList() {
    const list = currentCounters();
    counterList.textContent = '';
    const totals = { word: 0, subs: 0 };
    for (const c of list) totals[c.type]++;
    const seen = { word: 0, subs: 0 };
    list.forEach((c) => {
      const subs = c.type === 'subs';
      const n = ++seen[c.type];
      const item = document.createElement('div');
      item.className = 'counter-item';
      item.dataset.id = c.id;
      item.innerHTML = COUNTER_TEMPLATE;
      item.querySelector('h3').textContent = subs
        ? '✦ Sub goal' + (totals.subs > 1 ? ' ' + n : '')
        : '✦ Word counter ' + n;
      for (const el of item.querySelectorAll('[data-type]')) el.hidden = el.dataset.type !== c.type;
      item.querySelector('[data-role=startName]').textContent = subs ? 'Subs you have now' : 'Starting value (optional)';
      item.querySelector('[data-f=label]').placeholder = subs ? 'sub goal' : 'chat said "your word"';
      item.querySelector('[data-f=resubs]').checked = c.resubs;
      item.querySelector('[data-f=words]').value = c.words;
      item.querySelector('[data-f=label]').value = c.label;
      item.querySelector('[data-f=start]').value = c.start || '';
      item.querySelector('[data-f=mode]').value = c.mode;
      item.querySelector('[data-f=every]').value = c.every;
      item.querySelector('[data-f=goal]').value = c.goal;
      showModeFields(item, c.mode);
      counterList.append(item);
    });
    addCounterBtn.disabled = addSubGoalBtn.disabled = list.length >= MAX_COUNTERS;
    updateLink();
  }

  counterList.addEventListener('input', (ev) => {
    const field = ev.target.dataset.f;
    const item = ev.target.closest('.counter-item');
    if (!field || !item) return;
    const list = currentCounters();
    const c = list.find((x) => x.id === item.dataset.id);
    if (!c) return;
    const raw = ev.target.value;
    if (field === 'resubs') c[field] = ev.target.checked;
    else if (field === 'words' || field === 'label' || field === 'mode') c[field] = raw;
    else c[field] = parseInt(raw, 10); // empty/invalid falls back to the default
    if (field === 'mode') showModeFields(item, raw);
    commitCounters(list);
  });

  counterList.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-act]');
    const item = ev.target.closest('.counter-item');
    if (!btn || !item) return;
    if (btn.dataset.act === 'remove') {
      commitCounters(currentCounters().filter((c) => c.id !== item.dataset.id));
      renderCounterList();
      toast('Counter removed. Delete its Browser source in OBS too.');
    } else if (btn.dataset.act === 'copy') {
      const input = item.querySelector('[data-role=link]');
      const ok = await copy(input.value, input);
      toast(ok ? 'Counter link copied! Add it as a new Browser source (400 × 200).' : 'Select the link and press Ctrl+C / ⌘C to copy it.');
    }
  });

  counterList.addEventListener('focusin', (ev) => {
    if (ev.target.dataset.role === 'link') ev.target.select();
  });

  function addCounter(type) {
    const list = currentCounters();
    if (list.length >= MAX_COUNTERS) return;
    list.push(newCounter(list, type));
    commitCounters(list);
    renderCounterList();
    const last = counterList.lastElementChild;
    last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    last.querySelector(type === 'subs' ? '[data-f=start]' : '[data-f=words]').focus({ preventScroll: true });
  }

  addCounterBtn.addEventListener('click', () => addCounter('word'));
  addSubGoalBtn.addEventListener('click', () => addCounter('subs'));

  /* ---------------- Preview ---------------- */

  function previewSrc(view, counterId) {
    const extra = previewMode === 'sample' ? { test: '1' } : {};
    if (view) extra.view = view;
    if (counterId) extra.c = counterId;
    return 'overlay.html' + toQuery({ ...cfg, showConnected: previewMode === 'live' && cfg.showConnected }, extra);
  }

  function reloadPreview() {
    frame.src = previewSrc();
    rebuildCounterFrames();
    positionColumn();
    const hint = $('#previewHint');
    if (previewMode === 'live') {
      hint.textContent = cfg.channel
        ? `Showing real chat from twitch.tv/${cfg.channel}. Messages appear as people type.`
        : 'Enter your channel name to see your real chat here.';
    } else {
      hint.textContent = 'Sample messages use Twitch emotes plus emotes from 7TV, BTTV and FFZ.';
    }
  }

  /** One preview frame per counter, stacked in the corner opposite the chat. */
  function rebuildCounterFrames() {
    for (const f of counterFrames.splice(0)) f.remove();
    for (const c of currentCounters()) {
      const f = document.createElement('iframe');
      f.className = 'counter-frame';
      f.title = 'Counter preview';
      f.src = previewSrc('counter', c.id);
      $('#stageInner').insertBefore(f, $('#colOutline'));
      counterFrames.push(f);
    }
  }

  function refreshPreview(key) {
    positionColumn();
    if (RELOAD_KEYS.includes(key)) {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(reloadPreview, key === 'channel' ? 700 : 150);
      return;
    }
    try {
      for (const f of [frame, ...counterFrames]) {
        f.contentWindow.postMessage({ type: 'hexx-style', cfg: { ...cfg } }, '*');
      }
    } catch {
      reloadPreview();
    }
  }

  function positionColumn() {
    const left = cfg.align === 'right' ? 1920 - cfg.width - 32 : 32;
    for (const el of [frame, $('#colOutline')]) {
      el.style.width = cfg.width + 'px';
      el.style.left = left + 'px';
    }
    // Counters sit in the opposite top corner of the preview, one under the other.
    counterFrames.forEach((f, i) => {
      f.style.width = '400px';
      f.style.left = (cfg.align === 'right' ? 40 : 1920 - 400 - 40) + 'px';
      f.style.top = (40 + i * 150) + 'px';
    });
  }

  function scaleStage() {
    const stage = $('#stage');
    $('#stageInner').style.transform = `scale(${stage.clientWidth / 1920})`;
  }

  document.querySelectorAll('[data-preview]').forEach((btn) => {
    btn.addEventListener('click', () => {
      previewMode = btn.dataset.preview;
      document.querySelectorAll('[data-preview]').forEach((b) => b.classList.toggle('on', b === btn));
      reloadPreview();
    });
  });

  /* ---------------- Toast ---------------- */

  let toastTimer;
  function toast(text) {
    const t = $('#toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  /* ---------------- Start ---------------- */

  if (location.protocol === 'file:') $('#fileHint').hidden = false;
  fillForm();
  updateLink();
  scaleStage();
  new ResizeObserver(scaleStage).observe($('#stage'));
  reloadPreview();
})();
