/* مشاهد ركن الشتا: كل مشهد بيترسم على مقاس الشاشة بالظبط
   المدفأة: الوقت داخل إكليل، ونور بيولّع مع كل دقيقة
   الشفق: القمر بيكتمل
   الصباح: الشمس بتعدّي السما */
window.Scenes = (() => {
  const n = v => Math.round(v * 10) / 10;
  const rand = seed => {
    let s = (seed * 48271) % 2147483647 || 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };
  const stops = list => list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const lin = (id, list, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
  const rad = (id, list) => `<radialGradient id="${id}">${stops(list)}</radialGradient>`;

  /* ---------- صنوبر ---------- */
  function pinePath(x, base, h, w, tiers = 4) {
    let d = '';
    for (let i = 0; i < tiers; i++) {
      const k = i / tiers;
      const top = base - h + h * k * 0.74;
      const bot = base - h + h * (k * 0.74 + 0.38);
      const half = (w / 2) * (0.46 + 0.54 * ((i + 1) / tiers));
      const t = bot - top;
      d += `M${n(x)} ${n(top)}C${n(x + half * .22)} ${n(top + t * .46)} ${n(x + half * .66)} ${n(bot - t * .2)} ${n(x + half)} ${n(bot)}`
        + `Q${n(x + half * .5)} ${n(bot - t * .07)} ${n(x)} ${n(bot + t * .05)}Q${n(x - half * .5)} ${n(bot - t * .07)} ${n(x - half)} ${n(bot)}`
        + `C${n(x - half * .66)} ${n(bot - t * .2)} ${n(x - half * .22)} ${n(top + t * .46)} ${n(x)} ${n(top)}Z`;
    }
    return d;
  }
  function capPath(x, base, h, w, tiers = 4) {
    let d = '';
    for (let i = 0; i < tiers; i++) {
      const k = i / tiers;
      const top = base - h + h * k * 0.74;
      const bot = base - h + h * (k * 0.74 + 0.38);
      const half = (w / 2) * (0.46 + 0.54 * ((i + 1) / tiers));
      const t = bot - top;
      const p = (dx, dy) => `${n(x + half * dx)} ${n(top + t * dy)}`;
      d += `M${p(0, -.02)}C${p(.1, .2)} ${p(.2, .32)} ${p(.34, .42)}Q${p(.2, .36)} ${p(.1, .45)}Q${p(0, .32)} ${p(-.12, .43)}Q${p(-.2, .34)} ${p(-.34, .42)}C${p(-.2, .32)} ${p(-.1, .2)} ${p(0, -.02)}Z`;
    }
    return d;
  }

  /* ---------- كوخ ---------- */
  function cabin(x, base, s, c) {
    const wallH = s * .52, roofH = s * .42, l = x - s / 2, t = base - wallH;
    let g = `<rect x="${n(l + s * .69)}" y="${n(t - roofH * .86)}" width="${n(s * .11)}" height="${n(roofH * .7)}" fill="${c.chimney}"/>`
      + `<rect x="${n(l + s * .675)}" y="${n(t - roofH * .9)}" width="${n(s * .14)}" height="${n(s * .045)}" rx="${n(s * .02)}" fill="${c.snow}"/>`
      + `<rect x="${n(l)}" y="${n(t)}" width="${n(s)}" height="${n(wallH)}" fill="${c.wall}"/>`;
    for (let i = 1; i < 5; i++) g += `<path d="M${n(l)} ${n(t + wallH * i / 5)}h${n(s)}" stroke="${c.line}" stroke-width="1.2"/>`;
    g += `<path d="M${n(l - s * .09)} ${n(t + 2)}L${n(x)} ${n(t - roofH)}L${n(l + s * 1.09)} ${n(t + 2)}Z" fill="${c.roof}"/>`;
    g += `<path d="M${n(l - s * .13)} ${n(t + s * .02)}L${n(x)} ${n(t - roofH - s * .035)}L${n(l + s * 1.13)} ${n(t + s * .02)}L${n(l + s * 1.07)} ${n(t + s * .065)}Q${n(l + s * .8)} ${n(t - roofH * .42)} ${n(x)} ${n(t - roofH + s * .08)}Q${n(l + s * .2)} ${n(t - roofH * .42)} ${n(l - s * .07)} ${n(t + s * .065)}Z" fill="${c.snow}"/>`;
    const wx = l + s * .13, wy = t + wallH * .24, ww = s * .3, wh = wallH * .44;
    g += `<rect x="${n(wx)}" y="${n(wy)}" width="${n(ww)}" height="${n(wh)}" rx="2" fill="${c.light}"/>`
      + `<path d="M${n(wx + ww / 2)} ${n(wy)}v${n(wh)}M${n(wx)} ${n(wy + wh / 2)}h${n(ww)}" stroke="${c.roof}" stroke-width="${n(Math.max(1.5, s * .016))}"/>`
      + `<rect x="${n(wx - s * .02)}" y="${n(wy + wh)}" width="${n(ww + s * .04)}" height="${n(s * .035)}" rx="2" fill="${c.snow}"/>`;
    const dw = s * .22, dh = wallH * .74, dx = l + s * .6, dy = base - dh;
    g += `<path d="M${n(dx)} ${n(base)}V${n(dy + dw / 2)}a${n(dw / 2)} ${n(dw / 2)} 0 0 1 ${n(dw)} 0V${n(base)}Z" fill="${c.door}"/>`
      + `<circle cx="${n(dx + dw / 2)}" cy="${n(dy + dh * .4)}" r="${n(dw * .24)}" fill="none" stroke="#3b6b47" stroke-width="${n(dw * .13)}"/>`
      + `<circle cx="${n(dx + dw / 2)}" cy="${n(dy + dh * .4 + dw * .24)}" r="${n(dw * .075)}" fill="#d4534a"/>`
      + `<ellipse cx="${n(x)}" cy="${n(base + 2)}" rx="${n(s * .7)}" ry="${n(s * .055)}" fill="${c.snow}"/>`;
    return { svg: g, chimney: { x: l + s * .745, y: t - roofH * .9, s } };
  }

  /* ---------- إكليل الكريسماس ---------- */
  function wreath(cx, cy, R, count) {
    const rnd = rand(7), mid = R * .9, half = R * .085;
    const greens = ['#1c4631', '#285a3c', '#346a46', '#214e37', '#43784f', '#1a3d2c'];
    let g = `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(mid + 3)}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="${n(half * 2.6)}"/>`
      + `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(mid)}" fill="none" stroke="#163524" stroke-width="${n(half * 1.5)}"/>`;
    const leaves = Math.round(Math.min(620, Math.max(300, R * 2.7)));
    for (let i = 0; i < leaves; i++) {
      const a = (i / leaves) * Math.PI * 2 + rnd() * .05;
      const r = mid + (rnd() - .5) * half * 1.8;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      const len = R * (.045 + rnd() * .04);
      const rot = a * 180 / Math.PI + 90 + (rnd() > .5 ? 1 : -1) * (18 + rnd() * 34);
      g += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(len)}" ry="${n(Math.max(1.3, len * .19))}" fill="${greens[(rnd() * greens.length) | 0]}" transform="rotate(${n(rot)} ${n(x)} ${n(y)})"/>`;
    }
    for (const deg of [18, 67, 132, 203, 249, 318]) {
      const a = deg * Math.PI / 180;
      const x = cx + Math.cos(a) * mid, y = cy + Math.sin(a) * mid, br = R * .022;
      [[-1, -.4], [.9, -.7], [.1, .9]].forEach(([dx, dy]) => {
        g += `<circle cx="${n(x + dx * br)}" cy="${n(y + dy * br)}" r="${n(br)}" fill="#b3393b"/><circle cx="${n(x + dx * br - br * .3)}" cy="${n(y + dy * br - br * .3)}" r="${n(br * .28)}" fill="#f2a29a" opacity=".8"/>`;
      });
    }
    // فيونكة أسفل الإكليل
    const by = cy + mid, u = R * .12;
    g += `<g fill="#a9343b">`
      + `<path d="M${n(cx)} ${n(by)}C${n(cx - u * .6)} ${n(by - u * .9)} ${n(cx - u * 1.9)} ${n(by - u * .75)} ${n(cx - u * 1.6)} ${n(by + u * .05)}C${n(cx - u * 1.4)} ${n(by + u * .65)} ${n(cx - u * .6)} ${n(by + u * .35)} ${n(cx)} ${n(by)}Z"/>`
      + `<path d="M${n(cx)} ${n(by)}C${n(cx + u * .6)} ${n(by - u * .9)} ${n(cx + u * 1.9)} ${n(by - u * .75)} ${n(cx + u * 1.6)} ${n(by + u * .05)}C${n(cx + u * 1.4)} ${n(by + u * .65)} ${n(cx + u * .6)} ${n(by + u * .35)} ${n(cx)} ${n(by)}Z"/>`
      + `<path d="M${n(cx - u * .15)} ${n(by)}L${n(cx - u * .95)} ${n(by + u * 1.45)}L${n(cx - u * .55)} ${n(by + u * 1.28)}L${n(cx - u * .32)} ${n(by + u * 1.62)}L${n(cx + u * .14)} ${n(by + u * .1)}Z"/>`
      + `<path d="M${n(cx + u * .15)} ${n(by)}L${n(cx + u * .95)} ${n(by + u * 1.45)}L${n(cx + u * .55)} ${n(by + u * 1.28)}L${n(cx + u * .32)} ${n(by + u * 1.62)}L${n(cx - u * .14)} ${n(by + u * .1)}Z"/>`
      + `</g><ellipse cx="${n(cx)}" cy="${n(by)}" rx="${n(u * .34)}" ry="${n(u * .3)}" fill="#c4494b"/>`;
    // أماكن الأنوار (نور لكل دقيقة)، وبتترسم فوق المشهد حسب التقدّم
    const core = Math.max(2.4, Math.min(R * .024, (Math.PI * 2 * mid / count) * .28));
    const bulbs = Array.from({ length: count }, (_, i) => {
      const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
      return { x: cx + Math.cos(a) * mid, y: cy + Math.sin(a) * mid, c: core };
    });
    return { svg: g, bulbs };
  }

  /* ========== 1) سهرة المدفأة ========== */
  function fire(L) {
    const { W, H, T, B, portrait, compact, bulbs } = L;
    const cx = W / 2;
    const floorY = H - B - 8;
    let R = Math.min(H * .208, W * (portrait ? .405 : .22), 270);
    if (compact) R = Math.min((floorY - T) / 2 - 6, W * .22);
    R = Math.max(R, 86);
    const cy = T + R + 12;
    const mantelY = cy + R + 10;
    const room = floorY - mantelY;
    const hasFire = !compact && room > 84;
    let FW = Math.min(portrait ? W * .84 : W * .46, room / .54, 680);
    FW = Math.max(FW, Math.min(R * 2.15, W * .84));
    const th = Math.max(10, FW * .036);
    const FH = room - th;
    const side = cx - Math.max(R * 1.08, hasFire ? FW * .6 : 0) - 8;
    const floorH = H - floorY;

    let bg = `<defs>${lin('fr-wall', [[0, '#0e1a16'], [1, '#1d2f26']])}${lin('fr-floor', [[0, '#2b1a11'], [1, '#160d09']])}`
      + `${rad('fr-glow', [[0, '#ffae52', .36], [.45, '#cf6d2a', .15], [1, '#cf6d2a', 0]])}`
      + `${lin('fr-night', [[0, '#0a1630'], [1, '#294a73']])}`
      + `<pattern id="fr-stripe" width="52" height="12" patternUnits="userSpaceOnUse"><rect width="2" height="12" fill="#e3d3a4" opacity=".05"/><rect x="9" width="1" height="12" fill="#e3d3a4" opacity=".032"/></pattern></defs>`
      + `<rect width="${W}" height="${n(floorY)}" fill="url(#fr-wall)"/><rect width="${W}" height="${n(floorY)}" fill="url(#fr-stripe)"/>`
      + `<ellipse cx="${n(cx)}" cy="${n(floorY - Math.max(FH, 80) * .35)}" rx="${n(FW * 1.25)}" ry="${n(FW * 1.05)}" fill="url(#fr-glow)"/>`
      + `<rect y="${n(floorY)}" width="${W}" height="${n(floorH)}" fill="url(#fr-floor)"/>`;
    for (let y = floorY + 16, step = 20; y < H; y += step, step *= 1.25) bg += `<path d="M0 ${n(y)}H${W}" stroke="#000" stroke-opacity=".35"/>`;
    const rugRx = Math.min(Math.max(FW * .9, 250), W * .62);
    bg += `<ellipse cx="${n(cx)}" cy="${n(floorY + floorH * .66)}" rx="${n(rugRx)}" ry="${n(floorH * .56)}" fill="#47171b"/>`
      + `<ellipse cx="${n(cx)}" cy="${n(floorY + floorH * .66)}" rx="${n(rugRx * .9)}" ry="${n(floorH * .46)}" fill="none" stroke="#c89a58" stroke-opacity=".28" stroke-width="2"/>`
      + `<rect y="${n(floorY - 7)}" width="${W}" height="8" fill="#2a1a12"/><rect y="${n(floorY - 8)}" width="${W}" height="1.5" fill="#7d5a3c" opacity=".55"/>`;

    let fg = `<defs>${lin('fr-wood', [[0, '#8a5637'], [1, '#4f2e1d']])}${rad('fr-bulb', [[0, '#ffd98a', .95], [.3, '#ffb648', .45], [1, '#ff9a2e', 0]])}`
      + `${lin('fr-tree', [[0, '#2f6445'], [1, '#143523']])}${lin('fr-curtain', [[0, '#8c2a31'], [.5, '#a93a40'], [1, '#6a1d25']], 1, 0)}</defs>`;

    /* النافذة */
    let win = null;
    const ww = Math.min(side * .6, H * .25, 270);
    if (ww >= 80) {
      const wh = Math.min(ww * 1.42, (floorY - T) * .6);
      const wx = W - side / 2 - ww / 2 - 4, wy = T + (floorY - T) * .11;
      win = { x: wx, y: wy, w: ww, h: wh };
      const arch = `M${n(wx)} ${n(wy + wh)}V${n(wy + ww / 2)}A${n(ww / 2)} ${n(ww / 2)} 0 0 1 ${n(wx + ww)} ${n(wy + ww / 2)}V${n(wy + wh)}Z`;
      let pines = '';
      const rnd = rand(3);
      for (let x = wx; x < wx + ww + 10; x += ww * .11) pines += pinePath(x, wy + wh * .93 + rnd() * 6, wh * (.14 + rnd() * .2), ww * .17, 3);
      bg += `<clipPath id="fr-win"><path d="${arch}"/></clipPath><g clip-path="url(#fr-win)"><rect x="${n(wx)}" y="${n(wy)}" width="${n(ww)}" height="${n(wh)}" fill="url(#fr-night)"/>`
        + `<circle cx="${n(wx + ww * .3)}" cy="${n(wy + wh * .2)}" r="${n(ww * .085)}" fill="#f1ecd9"/><circle cx="${n(wx + ww * .3)}" cy="${n(wy + wh * .2)}" r="${n(ww * .17)}" fill="#f1ecd9" opacity=".09"/>`
        + `<path d="${pines}" fill="#0c1b30"/>`
        + `<path d="M${n(wx)} ${n(wy + wh * .9)}q${n(ww * .3)} ${n(-wh * .07)} ${n(ww * .55)} 0t${n(ww * .45)} ${n(-wh * .02)}V${n(wy + wh)}H${n(wx)}Z" fill="#c6d6ef"/></g>`;
      const fw = Math.max(6, ww * .065);
      fg += `<path d="${arch}" fill="none" stroke="url(#fr-wood)" stroke-width="${n(fw)}"/>`
        + `<path d="M${n(wx + ww / 2)} ${n(wy)}v${n(wh)}M${n(wx)} ${n(wy + ww / 2)}h${n(ww)}M${n(wx)} ${n(wy + ww / 2 + (wh - ww / 2) / 2)}h${n(ww)}" stroke="#6b422b" stroke-width="${n(fw * .5)}"/>`
        + `<rect x="${n(wx - fw * 2)}" y="${n(wy + wh)}" width="${n(ww + fw * 4)}" height="${n(fw * 1.3)}" rx="3" fill="url(#fr-wood)"/>`
        + `<path d="M${n(wx - fw)} ${n(wy + wh + 1)}q${n(ww * .12)} ${n(-fw * 1.6)} ${n(ww * .3)} ${n(-fw * .5)}q${n(ww * .16)} ${n(-fw * .9)} ${n(ww * .34)} ${n(-fw * .1)}q${n(ww * .24)} ${n(-fw * 1.1)} ${n(ww * .36 + fw * 2)} ${n(fw * .6)}Z" fill="#e8effa"/>`;
      // ستائر
      const cw = ww * .24, top = wy - fw * 2.2, bot = wy + wh + fw * 3.2;
      const curtain = (x0, dir) => `<path d="M${n(x0)} ${n(top)}h${n(dir * cw * 1.45)}C${n(x0 + dir * cw * 1.3)} ${n(top + wh * .35)} ${n(x0 + dir * cw * .35)} ${n(wy + wh * .5)} ${n(x0 + dir * cw * .5)} ${n(wy + wh * .66)}C${n(x0 + dir * cw * .65)} ${n(wy + wh * .8)} ${n(x0 + dir * cw)} ${n(bot - 12)} ${n(x0 + dir * cw * .9)} ${n(bot)}L${n(x0 - dir * cw * .15)} ${n(bot)}Z" fill="url(#fr-curtain)"/>`
        + `<path d="M${n(x0 + dir * cw * .38)} ${n(top)}C${n(x0 + dir * cw * .5)} ${n(top + wh * .3)} ${n(x0 + dir * cw * .1)} ${n(wy + wh * .5)} ${n(x0 + dir * cw * .3)} ${n(wy + wh * .66)}M${n(x0 + dir * cw * .85)} ${n(top)}C${n(x0 + dir * cw * .85)} ${n(top + wh * .34)} ${n(x0 + dir * cw * .24)} ${n(wy + wh * .5)} ${n(x0 + dir * cw * .42)} ${n(wy + wh * .66)}" fill="none" stroke="#4d141b" stroke-opacity=".55" stroke-width="2"/>`
        + `<path d="M${n(x0 - dir * 2)} ${n(wy + wh * .66)}h${n(dir * (cw * .55 + 4))}" stroke="#d3a35c" stroke-width="${n(fw * .55)}" stroke-linecap="round"/>`;
      fg += curtain(wx - cw * .55, 1) + curtain(wx + ww + cw * .55, -1)
        + `<path d="M${n(wx - cw)} ${n(top)}H${n(wx + ww + cw)}" stroke="#c99a55" stroke-width="${n(fw * .55)}" stroke-linecap="round"/>`
        + `<circle cx="${n(wx - cw)}" cy="${n(top)}" r="${n(fw * .55)}" fill="#e2bb76"/><circle cx="${n(wx + ww + cw)}" cy="${n(top)}" r="${n(fw * .55)}" fill="#e2bb76"/>`;
    }

    /* شجرة الكريسماس */
    if (side >= 92) {
      const base = floorY + Math.min(floorH * .14, 22);
      const tH = Math.min((base - T) * .82, side * 1.6, 540);
      const tW = tH * .6;
      const tx = Math.max(side / 2, tW / 2 + 6);
      const rnd = rand(19);
      const bodyBase = base - tH * .12;
      fg += `<ellipse cx="${n(tx)}" cy="${n(base)}" rx="${n(tW * .55)}" ry="${n(tH * .028)}" fill="#000" opacity=".35"/>`
        + `<rect x="${n(tx - tW * .045)}" y="${n(bodyBase - 6)}" width="${n(tW * .09)}" height="${n(tH * .08)}" fill="#3f2718"/>`
        + `<path d="M${n(tx - tW * .15)} ${n(base - tH * .075)}h${n(tW * .3)}l${n(-tW * .035)} ${n(tH * .075)}h${n(-tW * .23)}Z" fill="#8c2f30"/>`
        + `<rect x="${n(tx - tW * .165)}" y="${n(base - tH * .085)}" width="${n(tW * .33)}" height="${n(tH * .022)}" rx="3" fill="#c3954f"/>`
        + `<path d="${pinePath(tx, bodyBase, tH * .86, tW, 5)}" fill="url(#fr-tree)"/>`;
      let lights = '', balls = '', ribbon = '';
      const top = bodyBase - tH * .86;
      for (let i = 0; i < 5; i++) {
        const y = top + tH * .86 * (i / 5 * .74 + .3);
        const half = (tW / 2) * (.46 + .54 * ((i + 1) / 5)) * .72;
        const dip = tH * .032;
        ribbon += `M${n(tx - half)} ${n(y - dip * .4)}Q${n(tx)} ${n(y + dip * 1.7)} ${n(tx + half)} ${n(y - dip * .4)}`;
        const k = 2 + i;
        for (let j = 0; j < k; j++) {
          const u = (j + .5) / k;
          const lx = tx - half + 2 * half * u;
          const ly = y - dip * .4 + 4 * u * (1 - u) * dip * 1.05;
          lights += `<g><circle cx="${n(lx)}" cy="${n(ly)}" r="${n(Math.max(5, tW * .035))}" fill="url(#fr-bulb)"/><circle cx="${n(lx)}" cy="${n(ly)}" r="${n(Math.max(1.6, tW * .009))}" fill="#fff0c6"/></g>`;
        }
        if (i > 0) {
          const bx = tx + (rnd() - .5) * half * 1.5, byy = y - tH * .06;
          balls += `<circle cx="${n(bx)}" cy="${n(byy)}" r="${n(tW * .028)}" fill="${i % 2 ? '#b83c3e' : '#d5a756'}"/><circle cx="${n(bx - tW * .009)}" cy="${n(byy - tW * .009)}" r="${n(tW * .007)}" fill="#fff" opacity=".7"/>`;
        }
      }
      fg += `<path d="${ribbon}" fill="none" stroke="#d9b266" stroke-opacity=".55" stroke-width="1.6"/>${balls}${lights}`;
      const sr = tW * .075, sy = top - sr * .35;
      let star = '';
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? sr * .45 : sr;
        star += `${i ? 'L' : 'M'}${n(tx + Math.cos(a) * r)} ${n(sy + Math.sin(a) * r)}`;
      }
      fg += `<circle cx="${n(tx)}" cy="${n(sy)}" r="${n(sr * 2.6)}" fill="url(#fr-bulb)" opacity=".55"/><path d="${star}Z" fill="#f3cd7c"/>`;
      // هدايا
      const gift = (x, w, h, c, r) => `<rect x="${n(x)}" y="${n(base - h + 6)}" width="${n(w)}" height="${n(h)}" rx="3" fill="${c}"/>`
        + `<rect x="${n(x + w * .43)}" y="${n(base - h + 6)}" width="${n(w * .14)}" height="${n(h)}" fill="${r}"/>`
        + `<rect x="${n(x - 2)}" y="${n(base - h + 6)}" width="${n(w + 4)}" height="${n(h * .22)}" rx="2" fill="${c}"/><rect x="${n(x + w * .43)}" y="${n(base - h + 6)}" width="${n(w * .14)}" height="${n(h * .22)}" fill="${r}"/>`
        + `<path d="M${n(x + w / 2)} ${n(base - h + 6)}c${n(-w * .3)} ${n(-h * .42)} ${n(-w * .36)} ${n(h * .06)} 0 0c${n(w * .3)} ${n(-h * .42)} ${n(w * .36)} ${n(h * .06)} 0 0" fill="none" stroke="${r}" stroke-width="2.4"/>`;
      fg += gift(tx - tW * .52, tW * .24, tH * .085, '#a9343b', '#e6c27c')
        + gift(tx + tW * .2, tW * .28, tH * .11, '#2f5f66', '#ecdfc4')
        + gift(tx - tW * .24, tW * .18, tH * .058, '#d9cdb4', '#a9343b');
    }

    /* المدفأة */
    let fireRect = null;
    if (hasFire) {
      const fx0 = cx - FW / 2, fy0 = mantelY + th;
      fg += `<rect x="${n(fx0)}" y="${n(fy0)}" width="${n(FW)}" height="${n(floorY - fy0)}" fill="#2a2120"/>`;
      const rnd = rand(11);
      const stone = ['#53433d', '#4a3b36', '#5c4a42', '#463733', '#604d43'];
      const rows = Math.max(3, Math.round(FH / 34)), rh = (floorY - fy0) / rows;
      for (let r = 0; r < rows; r++) {
        let x = fx0 - (r % 2 ? rh * .8 : 0);
        while (x < fx0 + FW) {
          const bw = rh * (1.5 + rnd() * 1.1);
          const a = Math.max(x, fx0), b = Math.min(x + bw, fx0 + FW);
          if (b - a > 8) fg += `<rect x="${n(a + 1.5)}" y="${n(fy0 + r * rh + 1.5)}" width="${n(b - a - 3)}" height="${n(rh - 3)}" rx="4" fill="${stone[(rnd() * stone.length) | 0]}"/>`;
          x += bw;
        }
      }
      const ow = FW * .56, oh = Math.min(FH * .8, ow * .86), ox = cx - ow / 2, oy = floorY - 7 - oh, ar = Math.min(ow * .32, oh * .42);
      const arch = `M${n(ox)} ${n(oy + oh)}V${n(oy + ar)}C${n(ox)} ${n(oy + ar * .25)} ${n(cx - ow * .25)} ${n(oy)} ${n(cx)} ${n(oy)}C${n(cx + ow * .25)} ${n(oy)} ${n(ox + ow)} ${n(oy + ar * .25)} ${n(ox + ow)} ${n(oy + ar)}V${n(oy + oh)}Z`;
      fg += `<path d="${arch}" fill="#140a06" stroke="#8a7163" stroke-width="${n(Math.max(5, FW * .018))}"/>`;
      fireRect = { x: ox, y: oy, w: ow, h: oh, ar };
      // عتبة
      fg += `<rect x="${n(cx - FW * .56)}" y="${n(floorY - 8)}" width="${n(FW * 1.12)}" height="15" rx="4" fill="#5b4941"/><rect x="${n(cx - FW * .56)}" y="${n(floorY - 8)}" width="${n(FW * 1.12)}" height="3" rx="1.5" fill="#8b7266"/>`;
      // رف المدفأة
      fg += `<rect x="${n(cx - FW * .57)}" y="${n(mantelY + th - 1)}" width="${n(FW * 1.14)}" height="${n(th * .55)}" fill="#3b2216"/>`
        + `<rect x="${n(cx - FW * .6)}" y="${n(mantelY)}" width="${n(FW * 1.2)}" height="${n(th)}" rx="3" fill="url(#fr-wood)"/>`
        + `<rect x="${n(cx - FW * .6)}" y="${n(mantelY)}" width="${n(FW * 1.2)}" height="2" fill="#b98058" opacity=".8"/>`;
      // جوارب
      const s = FW * .12;
      const sock = (x, color, flip) => `<g transform="translate(${n(x)} ${n(mantelY + th + FW * .042)}) scale(${flip ? -1 : 1} 1)">`
        + `<path d="M0 ${n(-FW * .03)}V2" stroke="#d9c08a" stroke-width="1.6"/>`
        + `<path d="M${n(-s * .23)} ${n(s * .16)}H${n(s * .23)}L${n(s * .2)} ${n(s * .78)}C${n(s * .2)} ${n(s * 1.04)} ${n(s * .04)} ${n(s * 1.18)} ${n(-s * .18)} ${n(s * 1.18)}H${n(-s * .34)}C${n(-s * .58)} ${n(s * 1.18)} ${n(-s * .6)} ${n(s * .84)} ${n(-s * .38)} ${n(s * .82)}L${n(-s * .2)} ${n(s * .78)}Z" fill="${color}"/>`
        + `<path d="M${n(-s * .46)} ${n(s * .86)}c${n(s * .2)} ${n(s * .02)} ${n(s * .22)} ${n(s * .22)} ${n(s * .12)} ${n(s * .32)}c${n(-s * .2)} 0 ${n(-s * .28)} ${n(-s * .24)} ${n(-s * .12)} ${n(-s * .32)}Z" fill="#eadfc6"/>`
        + `<rect x="${n(-s * .29)}" y="0" width="${n(s * .58)}" height="${n(s * .22)}" rx="${n(s * .06)}" fill="#efe5cf"/>`
        + `<path d="M${n(-s * .2)} ${n(s * .42)}H${n(s * .21)}M${n(-s * .2)} ${n(s * .52)}H${n(s * .21)}" stroke="#efe5cf" stroke-opacity=".75" stroke-width="${n(s * .035)}"/></g>`;
      const pc = ow / 2 + (FW - ow) / 4;
      if (FH > s * 1.45) fg += sock(cx - pc, '#a9343b', false) + sock(cx + pc, '#2f6a49', true);
      // زينة خضرا على الرف
      let gar = '';
      const g2 = rand(23), greens = ['#1c4631', '#2a5c3d', '#386f49', '#214e37'];
      const x0 = cx - FW * .58, seg = FW * 1.16 / 4, droop = FW * .035;
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i < 34; i++) {
          const u = i / 34 + g2() * .02;
          const x = x0 + seg * (k + u), y = mantelY + th * .75 + 4 * u * (1 - u) * droop + (g2() - .5) * th * .6;
          const len = FW * (.012 + g2() * .013);
          gar += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(len)}" ry="${n(len * .22)}" fill="${greens[(g2() * 4) | 0]}" transform="rotate(${n((g2() - .5) * 130)} ${n(x)} ${n(y)})"/>`;
        }
      }
      for (let k = 0; k <= 4; k++) {
        const x = x0 + seg * k, y = mantelY + th * .8;
        gar += `<circle cx="${n(x - 4)}" cy="${n(y)}" r="4" fill="#b3393b"/><circle cx="${n(x + 4)}" cy="${n(y + 1)}" r="3.6" fill="#c4494b"/><circle cx="${n(x)}" cy="${n(y + 6)}" r="3.2" fill="#9c2f33"/>`;
      }
      fg += gar;
    } else {
      // شاشة قصيرة: رف بسيط بدون مدفأة
      fg += '';
    }

    /* شموع على الرف */
    if (hasFire) {
      const candle = (x, h, w, d) => `<circle cx="${n(x)}" cy="${n(mantelY - h - w * .9)}" r="${n(w * 2.8)}" fill="url(#fr-bulb)" opacity=".75"/>`
        + `<rect x="${n(x - w / 2)}" y="${n(mantelY - h)}" width="${n(w)}" height="${n(h)}" rx="${n(w * .2)}" fill="#efe3c8"/><rect x="${n(x - w / 2)}" y="${n(mantelY - h)}" width="${n(w * .32)}" height="${n(h)}" fill="#fff6e2" opacity=".7"/>`
        + `<path d="M${n(x)} ${n(mantelY - h - w * 1.6)}c${n(w * .55)} ${n(w * .75)} ${n(w * .42)} ${n(w * 1.42)} 0 ${n(w * 1.45)}c${n(-w * .42)} -.03 ${n(-w * .55)} ${n(-w * .7)} 0 ${n(-w * 1.45)}Z" fill="#ffd577"/>`;
      const w = Math.max(7, FW * .022);
      for (const s of [-1, 1]) {
        const edge = cx + s * FW * .54;
        if (FW * .54 > R * 1.02 && FW * .54 + w * 2 < W / 2) fg += candle(edge, FW * .105, w, s > 0 ? 1.3 : .2) + candle(edge - s * w * 2, FW * .065, w, s > 0 ? 2.4 : 3.1);
      }
    }

    const ring = wreath(cx, cy, R, bulbs);
    fg += ring.svg;

    return { bg, fg, timer: { x: cx, y: cy, fs: R * .55 }, fire: fireRect, window: win, bulbs: ring.bulbs };
  }

  /* ========== 2) ليلة الشفق ========== */
  function ridge(W, base, top, count, seed) {
    const rnd = rand(seed), step = W / count, h = base - top;
    const pts = [[-step, base - h * .3]];
    for (let i = 0; i <= count; i++) {
      const x = i * step + (rnd() - .5) * step * .45;
      const y = i % 2 ? top + rnd() * h * .4 : base - h * .18 - rnd() * h * .24;
      pts.push([x, y]);
    }
    pts.push([W + step, base - h * .35]);
    return pts;
  }
  function mountains(pts, H, fill, cap, depth) {
    let d = `M${n(pts[0][0])} ${H}`;
    pts.forEach(p => d += `L${n(p[0])} ${n(p[1])}`);
    d += `L${n(pts[pts.length - 1][0])} ${H}Z`;
    let caps = '';
    const rnd = rand(31);
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i], [ax, ay] = pts[i - 1], [bx, by] = pts[i + 1];
      if (py >= ay || py >= by) continue;
      const ka = Math.min(.62, depth / (ay - py)), kb = Math.min(.62, depth / (by - py));
      const L = [px + (ax - px) * ka, py + (ay - py) * ka], Rr = [px + (bx - px) * kb, py + (by - py) * kb];
      let c = `M${n(L[0])} ${n(L[1])}L${n(px)} ${n(py)}L${n(Rr[0])} ${n(Rr[1])}`;
      for (let j = 1; j < 6; j++) {
        const u = j / 6, x = Rr[0] + (L[0] - Rr[0]) * u, y = Rr[1] + (L[1] - Rr[1]) * u;
        c += `L${n(x)} ${n(y + (j % 2 ? -1 : 1) * depth * (.12 + rnd() * .2))}`;
      }
      caps += c + 'Z';
    }
    return `<path d="${d}" fill="${fill}"/><path d="${caps}" fill="${cap}"/>`;
  }

  function aurora(L) {
    const { W, H, T, B, portrait, compact } = L;
    const cx = W / 2;
    const r = Math.max(28, Math.min(H * .07, W * .135, 90));
    const my = T + r + H * .028;
    const fs = Math.min(H * .2, W * .26, 230);
    const ty = my + r + fs * .68;
    const yS = H * (compact ? .76 : .8);

    const bg = `<defs>${lin('au-sky', [[0, '#040a18'], [.45, '#0a1a36'], [.75, '#163457'], [1, '#1d4563']])}</defs><rect width="${W}" height="${H}" fill="url(#au-sky)"/>`;

    let fg = `<defs>${lin('au-snow', [[0, '#365380'], [.35, '#1f355a'], [1, '#0b1629']])}`
      + `${rad('au-warm', [[0, '#ffbd5e', .5], [1, '#ffbd5e', 0]])}${rad('au-bulb', [[0, '#ffe0a0', 1], [.35, '#ffb648', .4], [1, '#ff9a2e', 0]])}</defs>`;

    // الجبال
    const count = Math.max(5, Math.round(W / 200));
    const k = compact ? .06 : 0;
    fg += mountains(ridge(W, H * (.76 + k), H * (.575 + k), count, 4), H, '#1b3358', '#5a7aa9', H * .05);
    fg += mountains(ridge(W, H * (.81 + k), H * (.665 + k), count + 2, 9), H, '#11243f', '#385480', H * .035);

    // مكان الكوخ
    const s = portrait ? Math.min(W * .24, 112) : Math.min(W * .115, H * .17, 180);
    const cxb = portrait ? W * .2 : W * .16;
    const cyb = portrait ? H - B - 2 : yS + H * (compact ? .04 : .075);

    // الغابة
    const rnd = rand(5);
    let forest = '';
    for (let x = -10; x < W + 20; x += 13 + rnd() * 20) {
      const h = H * (.035 + rnd() * .062);
      forest += pinePath(x, yS + H * .016 + rnd() * H * .012, h, h * .56, 3);
    }
    fg += `<path d="${forest}" fill="#091629"/>`;
    fg += `<path d="M0 ${n(yS + H * .01)}C${n(W * .2)} ${n(yS - H * .018)} ${n(W * .34)} ${n(yS + H * .03)} ${n(W * .55)} ${n(yS + H * .016)}S${n(W * .86)} ${n(yS - H * .02)} ${W} ${n(yS + H * .004)}V${H}H0Z" fill="url(#au-snow)"/>`;

    // الكوخ
    const cab = cabin(cxb, cyb, s, { chimney: '#2b1c18', wall: '#3b271f', line: 'rgba(0,0,0,.35)', roof: '#241711', snow: '#b4c8e8', light: '#ffc766', door: '#21140e' });
    fg += `<ellipse cx="${n(cxb - s * .2)}" cy="${n(cyb + s * .08)}" rx="${n(s * .95)}" ry="${n(s * .22)}" fill="url(#au-warm)" opacity=".75"/>${cab.svg}`;

    // شجرة منوّرة جنب الكوخ
    const tx = cxb + s * .96, th = s * 1.02, tw = th * .55;
    fg += `<path d="${pinePath(tx, cyb, th, tw, 4)}" fill="#0d2430"/><path d="${capPath(tx, cyb, th, tw, 4)}" fill="#7f9cc8" opacity=".55"/>`;
    const r2 = rand(41);
    for (let i = 0; i < 13; i++) {
      const u = .2 + .72 * (i / 13);
      const lx = tx + (r2() - .5) * tw * u * .9, ly = cyb - th + th * u;
      fg += `<g><circle cx="${n(lx)}" cy="${n(ly)}" r="${n(s * .05)}" fill="url(#au-bulb)"/><circle cx="${n(lx)}" cy="${n(ly)}" r="${n(Math.max(1.2, s * .011))}" fill="#fff1c9"/></g>`;
    }
    fg += `<circle cx="${n(tx)}" cy="${n(cyb - th)}" r="${n(s * .1)}" fill="url(#au-bulb)"/><circle cx="${n(tx)}" cy="${n(cyb - th)}" r="${n(Math.max(2, s * .022))}" fill="#fff1c9"/>`;

    // صنوبر في المقدمة
    const near = [[.855, .19, .09], [.915, .27, .12], [.975, .17, .1]];
    if (!portrait) near.push([.025, .2, .1]);
    else near.splice(0, 1);
    near.forEach(([px, ph, pb]) => {
      const h = H * ph, x = W * px, base = yS + H * pb;
      fg += `<path d="${pinePath(x, base, h, h * .5, 5)}" fill="#07111f"/><path d="${capPath(x, base, h, h * .5, 5)}" fill="#4a6896" opacity=".6"/>`;
    });

    return { bg, fg, timer: { x: cx, y: ty, fs }, moon: { x: cx, y: my, r }, chimney: cab.chimney };
  }

  /* ========== 3) صباح التلج ========== */
  function morning(L) {
    const { W, H, T, B, portrait, compact } = L;
    const cx = W / 2;
    const y0 = H * (portrait ? .645 : .665);
    const apex = T + Math.max(14, H * .028);
    const rx = W * .43, ry = y0 - apex;
    const fs = Math.min(H * .2, W * .25, 230);
    const ty = compact ? T + (H - T - B) * .52 : H * (portrait ? .425 : .415);
    const sr = Math.max(13, Math.min(H * .032, W * .048, 34));

    const bg = `<defs>${lin('mo-sky', [[0, '#97b2d1'], [.34, '#bdd0e5'], [.58, '#e6e8f0'], [.68, '#f4e3dc'], [1, '#f4e3dc']])}</defs><rect width="${W}" height="${H}" fill="url(#mo-sky)"/>`;

    let fg = `<defs>${lin('mo-near', [[0, '#ffffff'], [.4, '#eef4fb'], [1, '#d3e0ee']])}${lin('mo-mid', [[0, '#f4f8fd'], [1, '#d5e1ef']])}</defs>`;

    // تلال بعيدة
    fg += `<path d="M0 ${n(H * .655)}C${n(W * .16)} ${n(H * .585)} ${n(W * .3)} ${n(H * .69)} ${n(W * .5)} ${n(H * .665)}S${n(W * .8)} ${n(H * .595)} ${W} ${n(H * .64)}V${H}H0Z" fill="#cddbeb"/>`;
    const rnd = rand(13);
    let far = '';
    [[.02, .2], [.27, .36], [.6, .7], [.86, .99]].forEach(([a, b]) => {
      for (let x = W * a; x < W * b; x += 12 + rnd() * 16) {
        const h = H * (.025 + rnd() * .04);
        far += pinePath(x, H * .69 + rnd() * H * .012, h, h * .52, 3);
      }
    });
    fg += `<path d="${far}" fill="#8ea7c4"/>`;
    fg += `<path d="M0 ${n(H * .72)}C${n(W * .18)} ${n(H * .665)} ${n(W * .34)} ${n(H * .755)} ${n(W * .56)} ${n(H * .735)}S${n(W * .84)} ${n(H * .68)} ${W} ${n(H * .715)}V${H}H0Z" fill="url(#mo-mid)"/>`;

    const pine = (px, base, h) => `<ellipse cx="${n(px + h * .08)}" cy="${n(base + h * .07)}" rx="${n(h * .3)}" ry="${n(h * .035)}" fill="#9db4d0" opacity=".45"/>`
      + `<rect x="${n(px - h * .028)}" y="${n(base - h * .06)}" width="${n(h * .056)}" height="${n(h * .13)}" fill="#6a5244"/>`
      + `<path d="${pinePath(px, base, h, h * .54, 5)}" fill="#2f5b58"/><path d="${capPath(px, base, h, h * .54, 5)}" fill="#f8fbff"/>`;

    const s = portrait ? Math.min(W * .235, 108) : Math.min(W * .11, H * .165, 180);
    const cxb = portrait ? W * .76 : W * .795;
    const cyb = portrait ? H - B - 2 : H * (compact ? .8 : .772);
    const u = portrait ? Math.min(H, W * 1.5) : H;

    if (portrait) fg += pine(W * .09, cyb - 6, u * .2) + pine(W * .2, cyb + 2, u * .14) + pine(W * .95, cyb - 10, u * .18);
    else fg += pine(W * .062, H * .775, H * .235) + pine(W * .115, H * .79, H * .165) + pine(W * .162, H * .765, H * .11)
      + pine(cxb + s * .98, cyb - 4, H * .2) + pine(cxb + s * 1.42, cyb + 8, H * .14) + pine(cxb - s * .95, cyb - 10, H * .09);

    const cab = cabin(cxb, cyb, s, { chimney: '#8f4d40', wall: '#b4453e', line: 'rgba(70,12,12,.28)', roof: '#83302d', snow: '#fbfdff', light: '#ffd58c', door: '#5c392b' });
    fg += `<ellipse cx="${n(cxb + s * .1)}" cy="${n(cyb + s * .06)}" rx="${n(s * .85)}" ry="${n(s * .1)}" fill="#9db4d0" opacity=".45"/>${cab.svg}`;

    fg += `<path d="M0 ${n(H * .825)}C${n(W * .24)} ${n(H * .775)} ${n(W * .44)} ${n(H * .855)} ${n(W * .7)} ${n(H * .828)}S${n(W * .92)} ${n(H * .8)} ${W} ${n(H * .822)}V${H}H0Z" fill="url(#mo-near)"/>`;

    return { bg, fg, timer: { x: cx, y: ty, fs }, sun: { cx, cy: y0, rx, ry, r: sr }, chimney: cab.chimney };
  }

  return { fire, aurora, morning };
})();
