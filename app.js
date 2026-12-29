/* ركن الشتا: المؤقّت، ملء الشاشة، الصوت، الإعدادات */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const KEY = 'rukn-elsheta:v1';
  const DEF = { focus: 25, short: 5, long: 15, every: 4, autoBreak: false, autoFocus: false, fullscreen: true, hideUI: true, chime: true, ambient: false, volume: .45, scene: 'fire', motion: true, motionChosen: false };
  const LIMITS = { focus: [1, 180], short: [1, 180], long: [1, 180], every: [2, 8] };
  const LABEL = { focus: 'وقت التركيز', short: 'راحة قصيرة', long: 'راحة طويلة' };
  const today = () => new Date().toLocaleDateString('en-CA');

  let settings = { ...DEF };
  let S = { mode: 'focus', total: 25 * 60000, remaining: 25 * 60000, running: false, endAt: 0, round: 0, count: 0, day: today() };
  let task = '';
  let editing = false, shownTime = '', pendingMode = null, pendingTimer = 0, afterFinish = null, finishTimer = 0, builtW = 0, builtH = 0;

  const el = { stage: $('#stage'), timer: $('#timer'), time: $('#time'), input: $('#timeInput'), label: $('#label'), task: $('#task'), start: $('#btnStart'), sheet: $('#sheet'), backdrop: $('#backdrop'), done: $('#done'), toast: $('#toast'), live: $('#live') };

  /* ---------- حفظ واسترجاع ---------- */
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ settings, S, task })); } catch {} };
  function apply(data) {
    if (!data || typeof data !== 'object') return;
    settings = { ...DEF, ...(data.settings || {}) };
    if (!['fire', 'aurora', 'morning'].includes(settings.scene)) settings.scene = 'fire';
    if (data.S && LABEL[data.S.mode]) S = { ...S, ...data.S };
    if (typeof data.task === 'string') task = data.task;
    if (S.day !== today()) { S.day = today(); S.count = 0; S.round = 0; }
  }
  const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

  /* ---------- الصوت (كله متولّد في المتصفح) ---------- */
  const Sound = (() => {
    let ctx = null, amb = null, scheduled = null;
    function ensure() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    // جرس هادي: أربع نغمات
    function chimeAt(t) {
      const out = ctx.createGain(); out.gain.value = .9; out.connect(ctx.destination);
      const oscs = [];
      [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
        [[1, .16], [2.76, .035]].forEach(([mult, level]) => {
          const o = ctx.createOscillator(), g = ctx.createGain(), at = t + i * .3;
          o.frequency.value = f * mult;
          g.gain.setValueAtTime(0, at);
          g.gain.linearRampToValueAtTime(level, at + .015);
          g.gain.exponentialRampToValueAtTime(.0001, at + (mult > 1 ? .9 : 2.6));
          o.connect(g).connect(out); o.start(at); o.stop(at + 2.8); oscs.push(o);
        });
      });
      return { at: t, cancel() { out.disconnect(); oscs.forEach(o => { try { o.stop(); } catch {} }); } };
    }
    function noise(seconds, kind) {
      const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate), d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.2; } else d[i] = w;
      }
      return b;
    }
    function loopSrc(buffer) { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.start(); return s; }
    function filter(type, freq, q = .7) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; }
    function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }

    function stopAmbient() {
      if (!amb) return;
      const a = amb; amb = null; clearTimeout(a.timer);
      a.out.gain.setTargetAtTime(0, ctx.currentTime, .25);
      setTimeout(() => { a.nodes.forEach(n => { try { n.stop(); } catch {} }); a.out.disconnect(); }, 1200);
    }
    function startAmbient(scene, volume) {
      if (!ensure()) return;
      stopAmbient();
      const out = gain(0); out.connect(ctx.destination);
      out.gain.setTargetAtTime(volume, ctx.currentTime, .8);
      const a = amb = { out, nodes: [], timer: 0 };
      const brown = noise(5, 'brown'), white = noise(3, 'white');
      if (scene === 'fire') {
        const rumble = loopSrc(brown); rumble.connect(filter('lowpass', 420)).connect(gain(.34)).connect(out);
        const hiss = loopSrc(white); hiss.connect(filter('bandpass', 2600, .5)).connect(gain(.006)).connect(out);
        a.nodes.push(rumble, hiss);
        const crackle = () => {
          if (amb !== a) return;
          const s = ctx.createBufferSource(), g = gain(0), t = ctx.currentTime + .02, len = .006 + Math.random() * .022;
          s.buffer = white;
          const peak = Math.random() < .08 ? .34 : .03 + Math.random() * .12;
          g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
          s.connect(filter('highpass', 900 + Math.random() * 2200)).connect(g).connect(out);
          s.start(t, Math.random() * 2, len + .01);
          a.timer = setTimeout(crackle, 45 + Math.random() ** 2 * 520);
        };
        crackle();
      } else {
        const wind = loopSrc(noise(7, 'brown')), band = filter('bandpass', scene === 'aurora' ? 360 : 520, .9), level = gain(scene === 'aurora' ? .75 : .45);
        wind.connect(band).connect(level).connect(out);
        const l1 = ctx.createOscillator(), d1 = gain(scene === 'aurora' ? 170 : 130); l1.frequency.value = .07; l1.connect(d1).connect(band.frequency); l1.start();
        const l2 = ctx.createOscillator(), d2 = gain(level.gain.value * .4); l2.frequency.value = .045; l2.connect(d2).connect(level.gain); l2.start();
        a.nodes.push(wind, l1, l2);
      }
    }
    return {
      ensure, startAmbient, stopAmbient,
      volume(v) { if (amb) amb.out.gain.setTargetAtTime(v, ctx.currentTime, .1); },
      schedule(seconds) { this.cancel(); if (ensure()) scheduled = chimeAt(ctx.currentTime + seconds); },
      cancel() { scheduled?.cancel(); scheduled = null; },
      // لو النغمة المجدولة رنّت في وقتها مانكررهاش
      finish(play) {
        const onTime = scheduled && ctx && ctx.state === 'running' && Math.abs(scheduled.at - ctx.currentTime) < 3;
        if (!onTime) { this.cancel(); if (play && ctx && ensure()) chimeAt(ctx.currentTime + .05); }
        scheduled = null;
      }
    };
  })();

  /* ---------- لو شغّالين جوّه تطبيق أندرويد ---------- */
  const native = window.AndroidApp || null;
  const notice = mode => mode === 'focus' ? ['خلّصت جلسة تركيز', 'خد راحة وقوم اتحرك شوية.'] : ['الراحة خلصت', 'يلا نرجع للتركيز.'];
  const tellNative = () => { if (!native) return; const [title, body] = notice(S.mode); native.startSession(S.endAt, title, body); };

  /* ---------- ملء الشاشة وإبقاء الشاشة صاحية ---------- */
  // التطبيق مالي الشاشة على طول، فملء الشاشة بيتعمل في المتصفح بس
  const fsElement = () => native ? true : (document.fullscreenElement || document.webkitFullscreenElement);
  function enterFullscreen(tellUser) {
    if (native) return;
    const root = document.documentElement, req = root.requestFullscreen || root.webkitRequestFullscreen;
    const refuse = () => { if (tellUser) toast('المتصفح هنا مش سامح بملء الشاشة'); };
    if (!req) return refuse();
    try { req.call(root, { navigationUI: 'hide' })?.catch?.(refuse); } catch { refuse(); }
  }
  function exitFullscreen() {
    if (native) return;
    const f = document.exitFullscreen || document.webkitExitFullscreen;
    try { f?.call(document)?.catch?.(() => {}); } catch {}
  }
  let wake = null;
  async function keepAwake(on) {
    try {
      if (on && !wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); }
      else if (!on && wake) { await wake.release(); wake = null; }
    } catch { wake = null; }
  }

  /* ---------- وضع التركيز ---------- */
  let idle = 0;
  const overlayOpen = () => el.sheet.classList.contains('open') || el.done.classList.contains('open');
  function hideSoon(delay = 3000) {
    clearTimeout(idle);
    if (!S.running || !settings.hideUI) return;
    idle = setTimeout(() => {
      if (overlayOpen() || document.activeElement === el.task) return;
      if (document.activeElement?.closest?.('.chrome') && document.activeElement.matches(':focus-visible')) return;
      document.body.classList.add('immersive');
    }, delay);
  }
  const wakeUI = () => { document.body.classList.remove('immersive'); hideSoon(); };
  let lastX = -1, lastY = -1;
  addEventListener('pointermove', e => { if (Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) > 6) { lastX = e.clientX; lastY = e.clientY; wakeUI(); } }, { passive: true });
  ['pointerdown', 'keydown', 'wheel', 'focusin'].forEach(ev => addEventListener(ev, wakeUI, { passive: true }));

  /* ---------- رسم المشهد ---------- */
  const bulbCount = () => Math.min(60, Math.max(12, Math.round(S.total / 60000)));
  function rebuild() {
    const W = innerWidth, H = innerHeight;
    if (!W || !H) return Promise.resolve();
    builtW = W; builtH = H;
    const T = $('#topbar').getBoundingClientRect().bottom;
    const B = H - $('#footer').getBoundingClientRect().top;
    const L = { W, H, T, B, compact: H < 560 && W > H, portrait: W / H < .82, bulbs: bulbCount() };
    const scene = window.Scenes[settings.scene](L);
    el.timer.style.left = scene.timer.x + 'px';
    el.timer.style.top = scene.timer.y + 'px';
    el.timer.style.setProperty('--fs', Math.round(scene.timer.fs) + 'px');
    drawProgress();
    return window.FX.setup(settings.scene, L, scene).catch(e => console.error(e));
  }
  function drawProgress() {
    window.FX.progress(Math.min(1, Math.max(0, 1 - S.remaining / S.total)), S.running);
  }

  /* ---------- واجهة ---------- */
  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.6c0-1.2 1.3-1.9 2.3-1.3l9.4 6.4c.9.6.9 2 0 2.6l-9.4 6.4c-1 .7-2.3 0-2.3-1.2z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/></svg>',
    flake: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.6 3.8 12 6l2.4-2.2M9.6 20.2 12 18l2.4 2.2M3.6 10.5l3-.9-.7-3.1M20.4 13.5l-3 .9.7 3.1M3.6 13.5l3 .9-.7 3.1M20.4 10.5l-3-.9.7-3.1"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L13 19V5L7.500 9.500zM16.5 9a4.200 4.200 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9.500l5 5M21.500 9.500l-5 5"/></svg>',
    fsIn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
    fsOut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>'
  };

  function renderTime() {
    const secs = Math.ceil(S.remaining / 1000), m = Math.floor(secs / 60), s = secs % 60;
    const text = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    if (text === shownTime) return;
    shownTime = text;
    el.time.innerHTML = [...text].map(c => c === ':' ? '<span class="c">:</span>' : `<span class="d">${c}</span>`).join('');
    el.time.style.setProperty('--fit', text.length > 5 ? .84 : 1);
    el.time.setAttribute('aria-label', `باقي ${m} دقيقة و${s} ثانية، اضغط لتغيير المدة`);
    document.title = S.running ? `${text} · ${LABEL[S.mode]}` : 'ركن الشتا';
  }
  function renderUI() {
    renderTime();
    document.body.classList.toggle('running', S.running);
    el.label.textContent = LABEL[S.mode];
    const paused = !S.running && S.remaining < S.total && S.remaining > 0;
    el.start.innerHTML = (S.running ? ICON.pause : ICON.play) + `<span>${S.running ? 'وقّف' : paused ? 'كمّل' : 'ابدأ'}</span>`;
    $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === S.mode));
    $$('.scenes [data-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === settings.scene));
    const every = settings.every, done = S.mode === 'long' ? every : Math.min(S.round, every);
    let html = '';
    for (let i = 0; i < every; i++) html += ICON.flake.replace('<svg', `<svg class="${i < done ? 'done' : (i === done && S.mode === 'focus' ? 'now' : '')}"`);
    const text = S.mode === 'focus' ? `الجلسة ${Math.min(done + 1, every)} من ${every}` : done ? `خلّصت ${done} من ${every}` : '';
    $('#rounds').innerHTML = html + `<span>${text}</span>`;
    const sound = $('#btnSound');
    sound.innerHTML = settings.ambient ? ICON.soundOn : ICON.soundOff;
    sound.setAttribute('aria-pressed', settings.ambient);
    $('#btnFull').innerHTML = fsElement() ? ICON.fsOut : ICON.fsIn;
  }

  let toastTimer = 0;
  function toast(msg) {
    el.toast.textContent = msg; el.toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2600);
  }

  /* ---------- المؤقّت ---------- */
  const duration = mode => Math.round(settings[mode] * 60000);

  function start() {
    afterFinish?.(false);
    closeDone();
    if (S.remaining <= 0) S.remaining = S.total;
    S.running = true; S.endAt = Date.now() + S.remaining;
    Sound.ensure();
    if (settings.chime) Sound.schedule(S.remaining / 1000);
    if (settings.ambient) Sound.startAmbient(settings.scene, settings.volume);
    if (settings.fullscreen && !fsElement()) enterFullscreen(false);
    keepAwake(true);
    document.activeElement?.blur?.();
    shownTime = ''; renderUI(); drawProgress(); save();
    tellNative();
    hideSoon(2200);
  }
  function pause() {
    if (S.running) S.remaining = Math.max(0, S.endAt - Date.now());
    S.running = false;
    Sound.cancel(); Sound.stopAmbient(); keepAwake(false); native?.stopSession();
    clearTimeout(idle); document.body.classList.remove('immersive');
    shownTime = ''; renderUI(); drawProgress(); save();
  }
  const toggle = () => S.running ? pause() : start();

  function load(mode) {
    S.mode = mode; S.total = S.remaining = duration(mode); S.running = false;
  }
  function setMode(mode, force) {
    const inProgress = S.remaining < S.total && S.remaining > 0;
    if (!force && mode !== S.mode && inProgress && pendingMode !== mode) {
      pendingMode = mode; clearTimeout(pendingTimer); pendingTimer = setTimeout(() => pendingMode = null, 3000);
      toast('دوس تاني عشان تلغي الجلسة الحالية');
      return;
    }
    if (mode === S.mode && !force) return;
    pendingMode = null;
    pause(); load(mode); closeDone();
    shownTime = ''; renderUI(); rebuild(); save();
  }
  function reset() { pause(); S.total = S.remaining = duration(S.mode); shownTime = ''; renderUI(); rebuild(); save(); }
  function skip() {
    pause();
    if (S.mode === 'long') S.round = 0;
    setMode(S.mode === 'focus' ? (S.round >= settings.every ? 'long' : 'short') : 'focus', true);
  }

  const minutes = n => n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : n <= 10 ? `${n} دقايق` : `${n} دقيقة`;

  /* ---------- كتابة الوقت ---------- */
  const toAscii = t => t.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
  // "40" يعني 40 دقيقة، و"1:30" دقيقة ونص
  function parseMinutes(text) {
    const m = toAscii(text).trim().match(/^(\d{1,3})(?::([0-5]?\d))?$/);
    if (!m) return null;
    const value = +m[1] + (m[2] ? +m[2] / 60 : 0);
    return value >= 1 / 6 && value <= 180 ? value : null;
  }
  function formatMinutes(value) {
    const secs = Math.round(value * 60);
    return secs % 60 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : String(secs / 60);
  }
  function setDuration(mode, value) {
    settings[mode] = value;
    if (mode === S.mode) { pause(); load(mode); closeDone(); shownTime = ''; rebuild(); }
    syncSheet(); renderUI(); save();
  }
  function openEditor() {
    if (editing) return;
    if (S.running) return toast('وقّف المؤقّت الأول علشان تغيّر الوقت');
    afterFinish?.(false); closeDone();
    editing = true;
    el.input.value = formatMinutes(S.total / 60000);
    el.input.hidden = false;
    document.body.classList.add('editing');
    el.label.textContent = 'اكتب عدد الدقايق';
    el.input.focus({ preventScroll: true }); el.input.select();
  }
  function closeEditor(keep) {
    if (!editing) return;
    editing = false;
    const value = parseMinutes(el.input.value);
    el.input.hidden = true; el.input.blur();
    document.body.classList.remove('editing');
    el.label.textContent = LABEL[S.mode];
    // لو مااتغيّرش حاجة مانلمسش الجلسة الواقفة
    if (keep && value === null) toast('اكتب رقم من 1 لحد 180');
    else if (keep && Math.round(value * 60000) !== S.total) setDuration(S.mode, value);
    hideSoon();
  }

  function complete() {
    const finished = S.mode, stale = Date.now() - S.endAt > 60000;
    S.running = false; S.remaining = 0;
    drawProgress(); shownTime = ''; renderTime();
    Sound.finish(settings.chime && !stale && !(native && document.hidden)); Sound.stopAmbient(); keepAwake(false); native?.finishSession();
    clearTimeout(idle); document.body.classList.remove('immersive');
    if (finished === 'focus') { S.round++; S.count++; }
    if (finished === 'long') S.round = 0;
    const next = finished === 'focus' ? (S.round >= settings.every ? 'long' : 'short') : 'focus';
    const auto = !stale && (next === 'focus' ? settings.autoFocus : settings.autoBreak);
    const title = finished === 'focus' ? 'خلّصت جلسة تركيز' : 'الراحة خلصت';
    const body = finished === 'focus'
      ? `خد راحة ${minutes(settings[next])}. قوم اتحرك واشرب حاجة دافية.` + (S.count > 1 ? ` جلسات النهارده: ${S.count}` : '')
      : 'يلا نرجع للتركيز.';
    el.live.textContent = title;
    S.next = next;
    // نسيب المشهد مكتمل لحظة قبل ما نجهّز اللي بعده
    const proceed = announce => {
      clearTimeout(finishTimer); afterFinish = null;
      if (S.running || S.mode !== finished || S.remaining !== 0) return;
      load(next); shownTime = ''; renderUI(); rebuild(); save();
      if (!announce) return;
      if (auto) { toast(title); start(); return; }
      $('#doneTitle').textContent = title;
      $('#doneText').textContent = body;
      $('#doneGo').innerHTML = `<span>${next === 'focus' ? 'ابدأ التركيز' : 'ابدأ الراحة'}</span>`;
      el.done.classList.add('open');
    };
    afterFinish = proceed;
    clearTimeout(finishTimer); finishTimer = setTimeout(() => proceed(true), 1800);
    renderUI(); save();
  }
  function closeDone() { el.done.classList.remove('open'); }

  function tick() {
    if (!S.running) return;
    S.remaining = Math.max(0, S.endAt - Date.now());
    if (S.remaining === 0) return complete();
    renderTime(); drawProgress();
  }

  /* ---------- القوالب ---------- */
  let swapTimer = 0;
  function pick(scene) {
    if (scene === settings.scene) return;
    settings.scene = scene; save();
    el.stage.classList.add('swap');
    clearTimeout(swapTimer);
    swapTimer = setTimeout(async () => {
      document.body.dataset.scene = settings.scene;
      native?.setTheme(settings.scene);
      renderUI(); await rebuild();
      el.stage.classList.remove('swap');
      if (settings.ambient && S.running) Sound.startAmbient(settings.scene, settings.volume);
    }, 230);
  }
  function toggleSound() {
    settings.ambient = !settings.ambient;
    if (settings.ambient) { Sound.startAmbient(settings.scene, settings.volume); toast('صوت الأجواء شغّال'); }
    else Sound.stopAmbient();
    renderUI(); syncSheet(); save();
  }

  /* ---------- الإعدادات ---------- */
  function syncSheet() {
    $$('[data-step]').forEach(o => o.querySelector('input').value = formatMinutes(settings[o.dataset.step]));
    $$('[data-set]').forEach(i => i.checked = !!settings[i.dataset.set]);
    $('#volume').value = Math.round(settings.volume * 100);
  }
  function openSheet(open) {
    el.sheet.classList.toggle('open', open); el.backdrop.classList.toggle('open', open);
    if (open) { syncSheet(); $('#btnClose').focus({ preventScroll: true }); } else { document.activeElement?.blur?.(); hideSoon(); }
  }
  function changeSetting(key, value) {
    const untouched = !S.running && S.remaining === S.total;
    settings[key] = value;
    if (key === S.mode && untouched) { S.total = S.remaining = duration(key); shownTime = ''; rebuild(); }
    syncSheet(); renderUI(); save();
  }
  $$('[data-step]').forEach(box => {
    const key = box.dataset.step, [min, max] = LIMITS[key], field = box.querySelector('input');
    box.addEventListener('click', e => {
      const d = +e.target.closest('button')?.dataset.d; if (!d) return;
      const cur = settings[key];
      changeSetting(key, Math.min(max, Math.max(Math.min(min, cur), cur + d)));
    });
    // الكتابة المباشرة في الخانة
    field.addEventListener('focus', () => field.select());
    field.addEventListener('keydown', e => { if (e.key === 'Enter') field.blur(); });
    field.addEventListener('change', () => {
      let value = key === 'every' ? parseInt(toAscii(field.value), 10) : parseMinutes(field.value);
      if (value === null || Number.isNaN(value)) { toast(`اكتب رقم من ${min} لحد ${max}`); return syncSheet(); }
      if (key === 'every') value = Math.min(max, Math.max(min, value));
      changeSetting(key, value);
    });
  });
  $$('[data-set]').forEach(input => input.addEventListener('change', () => {
    const key = input.dataset.set; settings[key] = input.checked;
    if (key === 'ambient') input.checked ? Sound.startAmbient(settings.scene, settings.volume) : Sound.stopAmbient();
    if (key === 'motion') { settings.motionChosen = true; window.FX.setMotion(input.checked); }
    if (key === 'chime' && S.running) input.checked ? Sound.schedule((S.endAt - Date.now()) / 1000) : Sound.cancel();
    renderUI(); save();
  }));
  $('#volume').addEventListener('input', e => { settings.volume = e.target.value / 100; Sound.volume(settings.volume); save(); });

  /* ---------- الأزرار والكيبورد ---------- */
  el.start.addEventListener('click', toggle);
  $('#btnReset').addEventListener('click', reset);
  $('#btnSkip').addEventListener('click', skip);
  $$('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $$('.scenes [data-pick]').forEach(b => b.addEventListener('click', () => pick(b.dataset.pick)));
  $('#btnSound').addEventListener('click', toggleSound);
  $('#btnSettings').addEventListener('click', () => openSheet(true));
  $('#btnClose').addEventListener('click', () => openSheet(false));
  el.backdrop.addEventListener('click', () => openSheet(false));
  $('#btnFull').addEventListener('click', () => fsElement() ? exitFullscreen() : enterFullscreen(true));
  $('#doneGo').addEventListener('click', start);
  $('#doneLater').addEventListener('click', closeDone);
  el.task.addEventListener('input', () => { task = el.task.value; save(); });
  el.task.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') el.task.blur(); });
  el.task.addEventListener('blur', () => hideSoon());
  // بعد ما كيبورد الموبايل يقفل، نرسم من جديد لو المقاس اتغيّر
  addEventListener('focusout', e => { if (e.target.matches?.('input')) setTimeout(() => { if (innerWidth !== builtW || innerHeight !== builtH) rebuild(); }, 250); });

  el.time.addEventListener('click', openEditor);
  $('#btnEdit').addEventListener('click', openEditor);
  el.input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); closeEditor(true); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeEditor(false); }
  });
  el.input.addEventListener('blur', () => closeEditor(true));

  /* من غير تكبير: الصفحة متظبطة على مقاس الشاشة */
  addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  addEventListener('gesturestart', e => e.preventDefault());
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) e.preventDefault(); });

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input[type=text]')) return;
    if (e.key === 'Escape') { if (el.sheet.classList.contains('open')) openSheet(false); else closeDone(); return; }
    if (el.sheet.classList.contains('open')) return;
    const c = e.code;
    if (c === 'Space') { if (!e.target.closest?.('button,input')) { e.preventDefault(); if (!e.repeat) toggle(); } }
    else if (c === 'KeyE') { e.preventDefault(); openEditor(); }
    else if (c === 'KeyR') reset();
    else if (c === 'KeyS') skip();
    else if (c === 'KeyF') fsElement() ? exitFullscreen() : enterFullscreen(true);
    else if (c === 'KeyM') toggleSound();
    else if (c === 'Digit1') pick('fire');
    else if (c === 'Digit2') pick('aurora');
    else if (c === 'Digit3') pick('morning');
  });

  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { renderUI(); wakeUI(); }));
  let resizeTimer = 0;
  addEventListener('resize', () => {
    if (document.activeElement?.matches?.('input[type=text]') && innerWidth === builtW) return;
    clearTimeout(resizeTimer); resizeTimer = setTimeout(rebuild, 90);
  });
  document.addEventListener('visibilitychange', () => {
    if (native) {
      // في الخلفية منبّه أندرويد هو اللي بينبّه، وصوت الأجواء يقف
      if (document.hidden) { Sound.cancel(); Sound.stopAmbient(); }
      else if (S.running && S.endAt > Date.now()) {
        if (settings.chime) Sound.schedule((S.endAt - Date.now()) / 1000);
        if (settings.ambient) Sound.startAmbient(settings.scene, settings.volume);
      }
    }
    if (!document.hidden) { tick(); if (S.running) keepAwake(true); }
  });

  // عدّاد في Worker عشان مايتأخرش لو التبويب في الخلفية
  try {
    const worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),250)'], { type: 'text/javascript' })));
    worker.onmessage = tick;
  } catch {}
  setInterval(tick, 500);

  /* ---------- البداية ---------- */
  function boot(data) {
    apply(data && data.S ? data : stored());
    if (!S.running && S.remaining === S.total) S.total = S.remaining = duration(S.mode);
    if (!S.running && S.remaining <= 0) load(LABEL[S.next] ? S.next : S.mode);
    document.body.dataset.scene = settings.scene;
    if (native) { document.body.classList.add('app'); native.setTheme(settings.scene); }
    el.task.value = task;
    window.FX.setMotion(settings.motion);
    syncSheet(); renderUI(); rebuild();
    if (S.running) { if (S.endAt <= Date.now()) complete(); else { tick(); hideSoon(); tellNative(); } }
    document.fonts?.ready.then(rebuild);
  }
  window.FX.onSlow(() => {
    if (!settings.motion || settings.motionChosen) return;
    settings.motion = false; window.FX.setMotion(false); syncSheet(); save();
    toast('وقّفت حركة التلج علشان الجهاز مايعلّقش');
  });

  let inset = 0;
  window.nativeInset = top => { if (top === inset) return; inset = top; document.documentElement.style.setProperty('--safe-top', top + 'px'); rebuild(); };
  window.nativeBack = () => {
    if (editing) { closeEditor(false); return true; }
    if (el.sheet.classList.contains('open')) { openSheet(false); return true; }
    if (el.done.classList.contains('open')) { closeDone(); return true; }
    return false;
  };

  window.claude?.hot?.snapshot?.(() => ({ settings, S, task }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
})();
