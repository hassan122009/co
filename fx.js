/* الرسم كله على canvas علشان الجهاز مايعلّقش:
   - المشهد الثابت بيترسم مرة واحدة ويتحفظ، وبيتعاد تركيبه بس لما التقدّم يتغيّر
   - الحركة (التلج والنار) على طبقات منفصلة بخمستاشر إطار في الثانية
   - لو الجهاز برضه مش ملاحق، الحركة بتقف لوحدها */
window.FX = (() => {
  const $ = id => document.getElementById(id);
  const art = $('art'), pane = $('pane'), flame = $('fire'), front = $('frontfx');
  const ca = art.getContext('2d', { alpha: false }), cp = pane.getContext('2d'), cl = flame.getContext('2d'), cf = front.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const FRAME = 66;           // 15 إطار في الثانية كفاية للتلج والنار
  const SKY_EVERY = 400;      // الشفق بطيء: كفاية مرتين ونص في الثانية
  const MAX_PIXELS = 4.5e6;   // سقف دقة الرسمة الثابتة على الشاشات الكبيرة
  const CRATERS = [[.34, -.28, .2], [.1, .2, .13], [.52, .28, .1], [-.3, -.1, .24], [-.18, .46, .12], [.3, .62, .08], [-.55, .2, .09]];

  let scene = 'fire', L = null, G = null, gen = 0, scale = 1;
  let bgLayer = null, fgLayer = null, paneRect = null;
  let motion = true, slowHandler = null;
  let prog = { p: 0, running: false }, painted = '', skyTime = 0;
  let flakes = [], winFlakes = [], stars = [], puffs = [], embers = [];
  let timer = 0, raf = 0, last = 0, skyAt = 0, puffClock = 0;

  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const low = make(1, 1), lc = low.getContext('2d');
  const radial = (size, list) => {
    const c = make(size, size), x = c.getContext('2d'), h = size / 2, g = x.createRadialGradient(h, h, 0, h, h, h);
    list.forEach(([o, color]) => g.addColorStop(o, color));
    x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
  };
  const dot = (inner, outer) => radial(32, [[0, inner], [.45, inner], [1, outer]]);
  const flakeImg = dot('rgba(255,255,255,.95)', 'rgba(255,255,255,0)');
  const smokeImg = dot('rgba(206,214,228,.55)', 'rgba(206,214,228,0)');
  const smokeDay = dot('rgba(126,142,170,.42)', 'rgba(126,142,170,0)');
  const bulbGlow = radial(96, [[0, 'rgba(255,217,138,.95)'], [.3, 'rgba(255,182,72,.45)'], [1, 'rgba(255,154,46,0)']]);
  const moonHalo = radial(256, [[0, 'rgba(232,242,255,.5)'], [.35, 'rgba(188,212,255,.16)'], [1, 'rgba(188,212,255,0)']]);
  const sunHalo = radial(256, [[0, 'rgba(255,243,207,.95)'], [.35, 'rgba(255,227,166,.5)'], [1, 'rgba(255,227,166,0)']]);

  const strip = rgb => {
    const c = make(1, 128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.5, `rgba(${rgb},.2)`);
    g.addColorStop(.86, `rgba(${rgb},.62)`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 1, 128); return c;
  };
  const ribbons = [
    { img: strip('72,224,180'), base: .56, amp: .075, len: .36, sp: .045, fq: 1.25, ph: 0, a: .85 },
    { img: strip('128,240,158'), base: .46, amp: .06, len: .24, sp: -.032, fq: 2.1, ph: 2.2, a: .55 },
    { img: strip('146,124,244'), base: .34, amp: .07, len: .24, sp: .025, fq: 1.05, ph: 4.1, a: .55 }
  ];

  function size(canvas, ctx, w, h, d) {
    canvas.width = Math.max(1, Math.round(w * d)); canvas.height = Math.max(1, Math.round(h * d));
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  }
  function place(canvas, x, y, w, h) {
    canvas.hidden = false;
    Object.assign(canvas.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  }

  // رسمة SVG تتحوّل لصورة جاهزة مرة واحدة
  function raster(markup, W, H, d) {
    const w = Math.round(W * d), h = Math.round(H * d);
    return new Promise((done, fail) => {
      const img = new Image();
      img.onload = () => { const c = make(w, h); c.getContext('2d').drawImage(img, 0, 0, w, h); done(c); };
      img.onerror = () => fail(new Error('svg'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${W} ${H}">${markup}</svg>`);
    });
  }

  const mkFlake = (w, h, k) => {
    const z = Math.random();
    return { x: Math.random() * w, y: Math.random() * h, r: (.8 + z * z * 2.5) * k, v: (11 + z * 26) * k, p: Math.random() * 7, s: .25 + Math.random() * .5, a: .34 + z * .52 };
  };
  const mkPuff = (age = 0) => ({ age, dx: (Math.random() - .3) * .5, wob: Math.random() * 7 });
  const mkEmber = (q, life = 0) => ({ x: q.w * (.34 + Math.random() * .32), y: q.h * .8, life, v: .16 + Math.random() * .18, p: Math.random() * 7 });

  async function setup(name, layout, geo) {
    const mine = ++gen;
    const { W, H } = layout;
    const d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (W * H)));
    const [bg, fg] = await Promise.all([raster(geo.bg, W, H, d), raster(geo.fg, W, H, d)]);
    if (mine !== gen) return;               // فيه رسمة أحدث في الطريق

    scene = name; L = layout; G = geo; scale = d; bgLayer = bg; fgLayer = fg;
    size(art, ca, W, H, d);
    pane.hidden = flame.hidden = front.hidden = true;
    paneRect = null; winFlakes = []; flakes = []; stars = []; puffs = []; puffClock = 0;

    if (name === 'fire') {
      const q = G.window;
      if (q) {
        const sx = Math.floor(q.x * d), sy = Math.floor(q.y * d);
        paneRect = { sx, sy, sw: Math.ceil((q.x + q.w) * d) - sx, sh: Math.ceil((q.y + q.h) * d) - sy };
        place(pane, sx / d, sy / d, paneRect.sw / d, paneRect.sh / d);
        pane.width = paneRect.sw; pane.height = paneRect.sh;
        winFlakes = Array.from({ length: Math.min(80, Math.round(q.w * q.h / 1200)) }, () => mkFlake(q.w, q.h, .75));
      }
      if (G.fire) {
        const f = G.fire;
        place(flame, f.x, f.y, f.w, f.h);
        size(flame, cl, f.w, f.h, 1);
        embers = Array.from({ length: 9 }, () => mkEmber(f, Math.random()));
      }
    } else {
      place(front, 0, 0, W, H);
      size(front, cf, W, H, 1);             // التلج ناعم، مش محتاج دقة أعلى
      const count = Math.min(90, Math.round(W * H / 15000));
      flakes = Array.from({ length: count }, () => mkFlake(W, H, name === 'morning' ? 1.18 : 1.05));
      if (name === 'aurora') {
        low.width = Math.ceil(W / 6); low.height = Math.ceil(H * .72 / 6);
        stars = Array.from({ length: Math.round(W * H / 7000) }, () => ({ x: Math.random() * W, y: Math.random() ** 1.5 * H * .68, r: Math.random() < .92 ? .45 + Math.random() * .7 : 1.4, p: Math.random() * 7, a: .25 + Math.random() * .6 }));
      }
      if (G.chimney) for (let i = 0; i < 6; i++) puffs.push(mkPuff(i * 1.5));
    }

    painted = signature(); paint();
    frame(performance.now() / 1000, 0);
    run(); probe();
  }

  /* ---------- الرسمة الثابتة + التقدّم ---------- */
  function signature() {
    if (scene === 'fire') {
      const lit = prog.p * (G.bulbs?.length || 0), full = Math.floor(lit + 1e-6);
      return `${full}|${prog.running || prog.p > 0 ? Math.round((lit - full) * 5) : '-'}`;
    }
    return String(Math.round(prog.p * (scene === 'aurora' ? 600 : 900)));
  }

  function paint() {
    if (!bgLayer) return;
    const { W, H } = L;
    ca.drawImage(bgLayer, 0, 0, W, H);
    if (scene === 'aurora') { drawSky(skyTime); drawMoon(prog.p); }
    if (scene === 'morning') drawSun(prog.p);
    ca.drawImage(fgLayer, 0, 0, W, H);
    if (scene === 'fire') drawBulbs(prog.p, prog.running);
  }

  function progress(p, running) {
    prog = { p, running };
    if (!bgLayer) return;
    const next = signature();
    if (next !== painted) { painted = next; paint(); }
  }

  function drawBulbs(p, running) {
    const bulbs = G.bulbs || [], lit = p * bulbs.length, full = Math.floor(lit + 1e-6), warm = lit - full;
    bulbs.forEach((b, i) => {
      const on = i < full, next = i === full && (running || p > 0);
      const glow = on ? .92 : next ? warm * .6 : 0;
      if (glow > 0) { ca.globalAlpha = glow; ca.drawImage(bulbGlow, b.x - b.c * 4.4, b.y - b.c * 4.4, b.c * 8.8, b.c * 8.8); ca.globalAlpha = 1; }
      ca.fillStyle = on ? '#ffeab5' : next ? '#c2a266' : '#75633c';
      ca.beginPath(); ca.arc(b.x, b.y, b.c, 0, 7); ca.fill();
    });
  }

  function drawSky(t) {
    for (const s of stars) {
      ca.globalAlpha = s.a * (.78 + .22 * Math.sin(t * .8 + s.p));
      ca.fillStyle = '#e4efff'; ca.beginPath(); ca.arc(s.x, s.y, s.r, 0, 7); ca.fill();
    }
    ca.globalAlpha = 1;
    const w = low.width, h = low.height;
    lc.clearRect(0, 0, w, h);
    lc.globalCompositeOperation = 'lighter';
    for (const r of ribbons) {
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const y = (r.base + r.amp * Math.sin(u * r.fq * 6.283 + t * r.sp * 6 + r.ph) + r.amp * .45 * Math.sin(u * r.fq * 14 - t * r.sp * 9 + r.ph)) * h;
        const len = r.len * h * (.72 + .28 * Math.sin(u * 23 + t * .17 + r.ph));
        const fold = .62 + .38 * Math.sin(u * 53 + t * .22 + r.ph * 2) * Math.sin(u * 19 - t * .13);
        const band = .25 + .75 * Math.max(0, Math.sin(u * 3.9 + r.ph + t * .03));
        lc.globalAlpha = Math.min(1, r.a * fold * band);
        lc.drawImage(r.img, x, y - len, 1.6, len);
      }
    }
    lc.globalAlpha = 1;
    ca.drawImage(low, 0, 0, w, h, 0, 0, L.W, L.H * .72);
  }

  function moonPath(x, y, r, p) {
    const k = Math.cos(p * Math.PI), rx = Math.max(.01, Math.abs(k) * r);
    return `M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}A${rx} ${r} 0 0 ${k > 0 ? 0 : 1} ${x} ${y - r}Z`;
  }
  function drawMoon(p) {
    const { x, y, r } = G.moon;
    ca.globalAlpha = .3 + .7 * p;
    ca.drawImage(moonHalo, x - r * 2.7, y - r * 2.7, r * 5.4, r * 5.4);
    ca.globalAlpha = 1;
    ca.fillStyle = '#1a2c4d'; ca.strokeStyle = 'rgba(207,224,255,.28)'; ca.lineWidth = 1;
    ca.beginPath(); ca.arc(x, y, r, 0, 7); ca.fill(); ca.stroke();
    const lit = new Path2D(moonPath(x, y, r, .09 + .91 * p)), g = ca.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#cfdcf2');
    ca.fillStyle = g; ca.fill(lit);
    ca.save(); ca.clip(lit); ca.fillStyle = 'rgba(159,179,212,.34)';
    for (const [cx, cy, s] of CRATERS) { ca.beginPath(); ca.arc(x + cx * r, y + cy * r, s * r, 0, 7); ca.fill(); }
    ca.restore();
  }

  function drawSun(p) {
    const { cx, cy, rx, ry, r } = G.sun, a = Math.PI * (.035 + .93 * p);
    const x = cx + rx * Math.cos(a), y = cy - ry * Math.sin(a);
    ca.save(); ca.lineCap = 'round';
    ca.setLineDash([2, 9]); ca.strokeStyle = 'rgba(29,50,80,.22)'; ca.lineWidth = 1.6;
    ca.beginPath(); ca.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, true); ca.stroke();
    ca.setLineDash([]); ca.strokeStyle = '#fffaf0'; ca.lineWidth = 3;
    ca.beginPath(); ca.ellipse(cx, cy, rx, ry, 0, 0, -a, true); ca.stroke();
    ca.restore();
    ca.drawImage(sunHalo, x - r * 3, y - r * 3, r * 6, r * 6);
    ca.fillStyle = '#ffd783'; ca.beginPath(); ca.arc(x, y, r, 0, 7); ca.fill();
    ca.fillStyle = '#ffe4a6'; ca.beginPath(); ca.arc(x, y, r * .72, 0, 7); ca.fill();
  }

  /* ---------- الحركة ---------- */
  function drawFlakes(ctx, list, w, h, t, dt) {
    for (const f of list) {
      f.y += f.v * dt; f.x += (Math.sin(t * f.s + f.p) * 7 + 3) * dt;
      if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
      if (f.x > w + 4) f.x = -4; else if (f.x < -4) f.x = w + 4;
      ctx.globalAlpha = f.a;
      const d = f.r * 2.6;
      ctx.drawImage(flakeImg, f.x - d / 2, f.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
  }

  // شباك المدفأة: سما الليل، وفوقها التلج، وفوقهم الشيش والستاير
  function drawPane(t, dt) {
    const q = G.window, { sx, sy, sw, sh } = paneRect;
    cp.setTransform(1, 0, 0, 1, 0, 0);
    cp.drawImage(bgLayer, sx, sy, sw, sh, 0, 0, sw, sh);
    cp.save();
    cp.setTransform(scale, 0, 0, scale, q.x * scale - sx, q.y * scale - sy);
    cp.beginPath();
    cp.moveTo(0, q.h); cp.lineTo(0, q.w / 2);
    cp.arc(q.w / 2, q.w / 2, q.w / 2, Math.PI, 0);
    cp.lineTo(q.w, q.h); cp.closePath(); cp.clip();
    drawFlakes(cp, winFlakes, q.w, q.h, t, dt);
    cp.restore();
    cp.drawImage(fgLayer, sx, sy, sw, sh, 0, 0, sw, sh);
  }

  function tongue(x, base, w, h, sway, top, mid, bottom) {
    const g = cl.createLinearGradient(0, base, 0, base - h);
    g.addColorStop(0, bottom); g.addColorStop(.45, mid); g.addColorStop(1, top);
    cl.fillStyle = g;
    cl.beginPath();
    cl.moveTo(x - w / 2, base);
    cl.bezierCurveTo(x - w * .72, base - h * .34, x - w * .08 + sway * .3, base - h * .52, x + sway, base - h);
    cl.bezierCurveTo(x + w * .02 + sway * .5, base - h * .62, x + w * .74, base - h * .4, x + w / 2, base);
    cl.quadraticCurveTo(x, base + w * .22, x - w / 2, base);
    cl.fill();
  }

  function log(x1, y1, x2, y2, th) {
    cl.lineCap = 'round';
    cl.strokeStyle = '#2f1b10'; cl.lineWidth = th; cl.beginPath(); cl.moveTo(x1, y1); cl.lineTo(x2, y2); cl.stroke();
    cl.strokeStyle = '#59361f'; cl.lineWidth = th * .34; cl.beginPath(); cl.moveTo(x1, y1 - th * .2); cl.lineTo(x2, y2 - th * .2); cl.stroke();
    cl.fillStyle = '#a5714a'; cl.beginPath(); cl.arc(x2, y2, th * .42, 0, 7); cl.fill();
    cl.strokeStyle = '#6d452a'; cl.lineWidth = 1.2; cl.beginPath(); cl.arc(x2, y2, th * .22, 0, 7); cl.stroke();
  }

  function drawFire(t, dt) {
    const { w, h, ar } = G.fire;
    cl.clearRect(0, 0, w, h);
    cl.save();
    cl.beginPath();
    cl.moveTo(0, h); cl.lineTo(0, ar);
    cl.bezierCurveTo(0, ar * .25, w * .25, 0, w / 2, 0);
    cl.bezierCurveTo(w * .75, 0, w, ar * .25, w, ar);
    cl.lineTo(w, h); cl.closePath(); cl.clip();

    const flick = .9 + .06 * Math.sin(t * 5.3) + .04 * Math.sin(t * 8.9);
    const bg = cl.createRadialGradient(w / 2, h * .92, 0, w / 2, h * .92, w * .66);
    bg.addColorStop(0, `rgba(255,128,36,${.62 * flick})`); bg.addColorStop(.55, `rgba(150,52,14,${.34 * flick})`); bg.addColorStop(1, 'rgba(40,12,4,0)');
    cl.fillStyle = bg; cl.fillRect(0, 0, w, h);

    const base = h * .83;
    const layer = (xs, hs, width, top, mid, bot, k) => xs.forEach((px, i) => {
      const hh = h * hs[i] * (1 + .09 * Math.sin(t * 2.3 + i * 1.9 + k) + .06 * Math.sin(t * 5.2 + i * 3.3 + k));
      const sway = w * .032 * Math.sin(t * 1.6 + i * 2.2 + k) + w * .014 * Math.sin(t * 3.8 + i + k);
      tongue(w * px, base, w * width, hh, sway, top, mid, bot);
    });
    layer([.31, .43, .57, .69], [.46, .66, .6, .42], .2, 'rgba(178,40,18,0)', 'rgba(226,82,24,.88)', 'rgba(244,122,32,.95)', 0);
    layer([.38, .5, .62], [.42, .56, .4], .16, 'rgba(255,128,30,0)', 'rgba(255,154,42,.95)', 'rgba(255,178,60,1)', 2);
    layer([.45, .56], [.31, .26], .11, 'rgba(255,205,80,0)', 'rgba(255,214,112,.96)', 'rgba(255,240,190,1)', 4);

    const th = Math.max(8, h * .075);
    log(w * .2, h * .92, w * .72, h * .79, th);
    log(w * .8, h * .92, w * .29, h * .79, th);
    log(w * .22, h * .93, w * .76, h * .935, th * .9);
    const glow = cl.createRadialGradient(w / 2, h * .9, 0, w / 2, h * .9, w * .3);
    glow.addColorStop(0, `rgba(255,150,50,${.3 * flick})`); glow.addColorStop(1, 'rgba(255,150,50,0)');
    cl.fillStyle = glow; cl.fillRect(0, h * .6, w, h * .4);

    for (const e of embers) {
      e.life += e.v * dt;
      if (e.life >= 1) Object.assign(e, mkEmber(G.fire));
      const y = e.y - e.life * h * .62, x = e.x + Math.sin(e.life * 6 + e.p) * w * .045;
      cl.globalAlpha = (1 - e.life) * .85; cl.fillStyle = '#ffc46a';
      cl.beginPath(); cl.arc(x, y, 1.4, 0, 7); cl.fill();
    }
    cl.globalAlpha = 1;
    cl.restore();
  }

  function frame(t, dt) {
    if (!bgLayer) return;
    if (scene === 'fire') {
      if (paneRect) drawPane(t, dt);
      if (G.fire) drawFire(t, dt);
      return;
    }
    const { W, H } = L;
    cf.clearRect(0, 0, W, H);
    drawFlakes(cf, flakes, W, H, t, dt);
    const c = G.chimney;
    if (!c) return;
    const life = 9;
    puffClock += dt;
    if (puffClock > 1.5) { puffs.push(mkPuff()); puffClock = 0; }
    puffs = puffs.filter(p => p.age < life);
    for (const p of puffs) {
      p.age += dt;
      const k = Math.min(1, p.age / life), d = c.s * (.12 + k * .5);
      const x = c.x + p.dx * c.s * k + Math.sin(p.age * .9 + p.wob) * c.s * .05 + k * c.s * .45;
      const y = c.y - k * c.s * 1.25;
      cf.globalAlpha = Math.max(0, Math.min(1, p.age * 1.4) * (1 - k) * (scene === 'morning' ? .95 : .55));
      cf.drawImage(scene === 'morning' ? smokeDay : smokeImg, x - d / 2, y - d / 2, d, d);
    }
    cf.globalAlpha = 1;
  }

  const animating = () => motion && !reduced.matches && !document.hidden && !!bgLayer;
  function tick(ts) {
    const dt = last ? Math.min(.1, (ts - last) / 1000) : FRAME / 1000;
    last = ts;
    frame(ts / 1000, dt);
    if (scene === 'aurora' && ts - skyAt >= SKY_EVERY) { skyAt = ts; skyTime = ts / 1000; paint(); }
    queue();
  }
  const queue = () => { timer = setTimeout(() => raf = requestAnimationFrame(tick), FRAME - 8); };
  function stop() { clearTimeout(timer); cancelAnimationFrame(raf); last = 0; }
  function run() { stop(); if (animating()) queue(); }

  // لو أغلب الإطارات متأخرة، يبقى الجهاز مش ملاحق
  let probed = false, interrupted = false;
  function probe() {
    if (probed || !animating()) return;
    probed = true; interrupted = false;
    let first = 0, prev = 0, frames = 0, slow = 0;
    const step = ts => {
      if (interrupted || !animating()) { probed = false; return; }
      if (!first) first = ts;
      if (prev) { frames++; if (ts - prev > 34) slow++; }
      prev = ts;
      if (ts - first < 4000) requestAnimationFrame(step);
      else if (slow > frames * .5) slowHandler?.();
    };
    setTimeout(() => requestAnimationFrame(step), 2000);
  }

  function setMotion(on) { motion = on; run(); if (on) probe(); }

  document.addEventListener('visibilitychange', () => { if (document.hidden) { interrupted = true; stop(); } else run(); });
  reduced.addEventListener?.('change', run);

  return { setup, progress, setMotion, onSlow: fn => slowHandler = fn };
})();
