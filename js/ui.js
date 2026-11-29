/* Cesta pohybu – rozhraní, vykreslení stromu, zvuk, ukládání */
(function () {
  'use strict';
  const D = window.CPD, CP = window.CP;
  const KEY = 'cesta-pohybu-v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const PC = id => D.PILLARS[CP.GMAP[id] ? CP.GMAP[id].pillar : id];

  // ---------- čísla ----------
  const UNITS = [[1e33, 'kvintld.'], [1e30, 'kvintil.'], [1e27, 'kvadrld.'], [1e24, 'kvadril.'], [1e21, 'trld.'], [1e18, 'tril.'], [1e15, 'bld.'], [1e12, 'bil.'], [1e9, 'mld.'], [1e6, 'mil.'], [1e3, 'tis.']];
  function fmt(x, dec) {
    if (!isFinite(x)) return '∞';
    if (x < 1000) { if (dec && x < 100 && Math.abs(x - Math.round(x)) > 0.05) return x.toFixed(1).replace('.', ','); return String(Math.floor(x)); }
    if (x >= 1e36) return x.toExponential(2).replace('.', ',').replace('e+', 'e');
    for (const [u, n] of UNITS) if (x >= u) { const v = x / u; const s = v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v).toString(); return s.replace('.', ',') + ' ' + n; }
  }
  function fmtTime(sec) { sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (h) return h + ' h' + (m ? ' ' + m + ' min' : ''); if (m) return m + ' min' + (s && m < 10 ? ' ' + s + ' s' : ''); return s + ' s'; }

  // ---------- stav ----------
  let S, firstRun = false;
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw); if (o && o.v === 1) return Object.assign(CP.fresh(), o); } } catch (e) {}
    firstRun = true; return CP.fresh();
  }
  function save() { try { S.lastSave = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  S = load(); if (!S.seen) S.seen = {};

  // ---------- zvuk ----------
  let AC = null, master = null;
  function audio() { if (AC) return AC; try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination); } catch (e) { AC = null; } return AC; }
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  function tone(f, t0, dur, vol, type) { const a = audio(); if (!a || S.muted) return; const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05); }
  const sfx = {
    tap() { const a = audio(); if (!a || S.muted) return; const f = PENTA[Math.floor(Math.random() * 5)]; tone(f, a.currentTime, 0.28, 0.05); tone(f * 2, a.currentTime, 0.12, 0.012, 'triangle'); },
    buy() { const a = audio(); if (!a || S.muted) return; const t = a.currentTime; tone(659.25, t, 0.2, 0.06, 'triangle'); tone(987.77, t + 0.07, 0.3, 0.05, 'triangle'); },
    ms() { const a = audio(); if (!a || S.muted) return; const t = a.currentTime; [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.09, 0.6, 0.06)); },
    card() { const a = audio(); if (!a || S.muted) return; const t = a.currentTime; tone(1318.5, t, 1.0, 0.04); tone(1975.5, t + 0.05, 0.9, 0.02); tone(659.25, t, 0.8, 0.03); },
    no() { const a = audio(); if (!a || S.muted) return; tone(220, a.currentTime, 0.15, 0.04, 'triangle'); },
  };
  const vibe = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  // ---------- toasty ----------
  function toast(icon, html, onTap, ms) {
    const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `<span class="ti">${icon}</span><span>${html}</span>`;
    if (onTap) el.addEventListener('click', () => { onTap(); kill(); });
    const box = $('#toasts'); box.appendChild(el); while (box.children.length > 2) box.firstChild.remove();
    let k = setTimeout(kill, ms || 3200); function kill() { clearTimeout(k); el.classList.add('out'); setTimeout(() => el.remove(), 350); }
  }

  // ---------- modály ----------
  const modal = $('#modal'), sheet = $('#sheet'); let modalQueue = [], modalOpen = false;
  function openModal(html, bind) { if (modalOpen) { modalQueue.push([html, bind]); return; } modalOpen = true; sheet.innerHTML = html; modal.classList.remove('hidden'); sheet.scrollTop = 0; bind && bind(sheet); }
  function closeModal() { modal.classList.add('hidden'); sheet.innerHTML = ''; const n = modalQueue.shift();
    if (n) setTimeout(() => { modalOpen = false; openModal(n[0], n[1]); }, 120); else { modalOpen = false; renderSoon(); } }
  modal.addEventListener('click', e => { if (e.target === modal && !modal.dataset.lock) closeModal(); });

  function factHtml(id, kick) { const f = CP.FMAP[id]; const g = CP.GMAP[id.replace(/[12]$/, '')]; const p = g ? D.PILLARS[g.pillar] : { color: '#e8b33c', soft: '#fff3d6', name: 'Atlas pohybu' };
    return `<div class="fact"><div class="fi" style="background:${p.soft}">${f.icon}</div><div class="kick" style="color:${p.color}">${kick || p.name}</div><h2>${f.title}</h2><p>${f.text}</p>
      <div class="acts"><button class="btn" data-close>Rozumím</button></div></div>`; }
  function showFact(id, kick) { S.seen[id] = 1; sfx.card(); openModal(factHtml(id, kick), el => $('[data-close]', el).onclick = closeModal); }

  // ---------- strom pohybu (canvas) ----------
  const cv = $('#tree'), cx = cv.getContext('2d'); let W = 0, H = 0, DPR = 1, geo = null;
  const stage = $('#stage');
  const fig = { jump: 0, kick: 0 }; const parts = [];
  function rnd(seed) { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function layout() {
    const r = stage.getBoundingClientRect(); W = r.width; H = r.height; DPR = Math.min(2.5, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    const gy = H * 0.72, top = gy - H * 0.28, kx = Math.max(1, Math.min(1.8, W / H * 0.95));
    const pillars = ['control', 'intel', 'cap']; const bAng = { control: -1.12, intel: 0, cap: 1.12 };
    const branches = [];
    for (const p of pillars) { const gens = D.WIDE.filter(w => w.pillar === p); const a0 = bAng[p]; const bl = H * (p === 'intel' ? 0.12 : 0.15);
      const bx = W / 2 + Math.sin(a0) * bl * kx, by = top - Math.cos(a0) * bl;
      gens.forEach((g, k) => { const n = gens.length; const a = a0 + (k - (n - 1) / 2) * (p === 'intel' ? 0.3 : 0.36); branches.push({ id: g.id, p, a, bx, by, max: H * (p === 'intel' ? 0.22 : 0.27), i: CP.GMAP[g.id].tier }); });
    }
    const roots = D.DEEP.map((d, j) => ({ id: d.id, a: (j - 2.5) * 0.42, max: (H - gy) * 0.95 + W * 0.08, j }));
    geo = { gy, top, kx, branches, roots, bAng };
  }
  function lvlFrac(L, cap) { return L <= 0 ? 0 : Math.min(1, 0.32 + 0.68 * Math.log10(1 + L) / Math.log10(1 + cap)); }

  let tLast = 0;
  function draw(t) {
    if (!geo) return; const c = cx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    const { gy, top, kx } = geo;
    // obloha
    let g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#bfe7ee'); g.addColorStop(0.6, '#e6f5ef'); g.addColorStop(1, '#fbf3e3'); c.fillStyle = g; c.fillRect(0, 0, W, gy);
    // slunce
    const sx = W * 0.84, sy = H * 0.2; g = c.createRadialGradient(sx, sy, 2, sx, sy, H * 0.28); g.addColorStop(0, 'rgba(255,236,170,.95)'); g.addColorStop(0.25, 'rgba(255,226,150,.45)'); g.addColorStop(1, 'rgba(255,226,150,0)'); c.fillStyle = g; c.fillRect(0, 0, W, gy);
    // mraky
    c.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 3; i++) { const x = ((t * 0.006 * (1 + i * 0.4) + i * 170) % (W + 160)) - 80, y = H * (0.12 + i * 0.1); cloud(x, y, 14 + i * 4); }
    // hory v dálce
    c.fillStyle = 'rgba(150,200,190,.35)'; c.beginPath(); c.moveTo(0, gy); for (let x = 0; x <= W; x += 20) c.lineTo(x, gy - 18 - Math.sin(x * 0.02) * 10 - Math.sin(x * 0.051 + 1) * 8); c.lineTo(W, gy); c.fill();
    // půda
    g = c.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#d9c3a5'); g.addColorStop(1, '#b89a7c'); c.fillStyle = g; c.fillRect(0, gy, W, H - gy);
    // tráva
    c.fillStyle = '#8fd19e'; c.beginPath(); c.moveTo(0, gy + 4); for (let x = 0; x <= W; x += 16) c.lineTo(x, gy - 2 + Math.sin(x * 0.05) * 2); c.lineTo(W, gy + 6); c.lineTo(0, gy + 6); c.fill();
    c.fillStyle = '#7cc48d'; c.fillRect(0, gy + 4, W, 3);

    const open = CP.deepOpen(S); const sway = Math.sin(t * 0.0011) * 0.025 + fig.kick * Math.sin(t * 0.03) * 0.05;
    // kořeny = hluboká cesta
    for (const r of geo.roots) { const L = CP.lvl(S, r.id); const d = CP.GMAP[r.id]; const met = CP.reqMet(S, r.id);
      const len = L ? r.max * lvlFrac(L, 250) : r.max * 0.28; const ex = W / 2 + Math.sin(r.a) * len * 1.25, ey = gy + 4 + Math.cos(r.a) * len * 0.62;
      c.strokeStyle = L ? 'rgba(155,107,224,.85)' : (open ? 'rgba(120,90,70,.35)' : 'rgba(120,90,70,.2)'); c.lineWidth = L ? 3 + Math.min(4, L / 40) : 2; c.lineCap = 'round';
      if (!L) c.setLineDash([3, 5]); c.beginPath(); c.moveTo(W / 2, gy + 2); c.quadraticCurveTo(W / 2 + Math.sin(r.a) * len * 0.3, ey, ex, ey); c.stroke(); c.setLineDash([]);
      if (L) { const pulse = 0.6 + 0.4 * Math.sin(t * 0.003 + r.j); const rg = c.createRadialGradient(ex, ey, 1, ex, ey, 16); rg.addColorStop(0, `rgba(190,150,255,${0.7 * pulse})`); rg.addColorStop(1, 'rgba(190,150,255,0)'); c.fillStyle = rg; c.beginPath(); c.arc(ex, ey, 16, 0, 7); c.fill();
        c.font = '14px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d.icon, ex, ey); }
      else if (open && met) { c.fillStyle = 'rgba(155,107,224,.5)'; c.beginPath(); c.arc(ex, ey, 4, 0, 7); c.fill(); }
    }
    // kmen
    const tl = CP.GENS.reduce((a, x) => a + CP.lvl(S, x.id), 0); const tw = 7 + Math.min(10, Math.log2(1 + tl) * 1.1);
    c.fillStyle = '#8a6448'; c.beginPath(); c.moveTo(W / 2 - tw, gy + 3); c.quadraticCurveTo(W / 2 - tw * 0.45, (gy + top) / 2, W / 2 - tw * 0.35 + sway * 20, top); c.lineTo(W / 2 + tw * 0.35 + sway * 20, top); c.quadraticCurveTo(W / 2 + tw * 0.45, (gy + top) / 2, W / 2 + tw, gy + 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(W / 2 - tw * 0.2, top + 6, 2, gy - top - 10);
    // větve = široká cesta
    const vis = new Set(CP.visibleWide(S)); const leaves = [];
    const bough = {};
    for (const p of ['control', 'intel', 'cap']) { const a0 = geo.bAng[p] + sway; const any = D.WIDE.some(w => w.pillar === p && CP.lvl(S, w.id) > 0); if (!any && !D.WIDE.some(w => w.pillar === p && vis.has(w.id))) continue;
      const bl = H * (p === 'intel' ? 0.12 : 0.15); const bx = W / 2 + sway * 20 + Math.sin(a0) * bl * kx, by = top - Math.cos(a0) * bl; bough[p] = [bx, by];
      c.strokeStyle = '#8a6448'; c.lineWidth = any ? 6 : 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(W / 2 + sway * 20, top + 4); c.quadraticCurveTo(W / 2 + sway * 20 + Math.sin(a0) * bl * 0.3, top - bl * 0.6, bx, by); c.stroke(); }
    for (const b of geo.branches) { if (!vis.has(b.id) || !bough[b.p]) continue; const L = CP.lvl(S, b.id); const [bx, by] = bough[b.p];
      const a = b.a + sway * 1.4 + Math.sin(t * 0.0017 + b.i) * 0.03; const len = L ? b.max * lvlFrac(L, 300) : b.max * 0.15;
      const ex = bx + Math.sin(a) * len * kx, ey = by - Math.cos(a) * len;
      c.strokeStyle = L ? '#94704f' : 'rgba(148,112,79,.45)'; c.lineWidth = L ? 2.5 + Math.min(2.5, L / 60) : 1.5;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + Math.sin(a - 0.25) * len * 0.5 * kx, by - Math.cos(a - 0.25) * len * 0.5, ex, ey); c.stroke();
      const col = D.PILLARS[b.p].color;
      if (!L) { c.fillStyle = 'rgba(160,170,180,.7)'; c.beginPath(); c.arc(ex, ey, 3, 0, 7); c.fill(); continue; }
      const n = Math.min(22, 3 + CP.msCount(L) * 2 + Math.floor(Math.log2(L)));
      for (let k = 0; k < n; k++) { const f = 0.35 + 0.65 * rnd(b.i * 31 + k); const spr = 12 + len * 0.22; const ox = (rnd(b.i * 7 + k * 3) - 0.5) * spr * 1.3, oy = (rnd(b.i * 13 + k * 5) - 0.5) * spr;
        const lx = bx + (ex - bx) * f + ox, ly = by + (ey - by) * f + oy; const rr = 4 + rnd(b.i + k * 11) * 3.6 + Math.sin(t * 0.002 + k) * 0.4;
        leaves.push([lx, ly, rr, col]); }
      if (L >= 50) leaves.push([ex, ey, 5.5, 'flower']);
    }
    for (const [x, y, r, col] of leaves) { if (col === 'flower') { c.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.256 + t * 0.001) * 4, y + Math.sin(k * 1.256 + t * 0.001) * 4, 3, 0, 7); c.fill(); } c.fillStyle = '#f6c443'; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); continue; }
      c.fillStyle = col; c.globalAlpha = 0.88; c.beginPath(); c.ellipse(x, y, r, r * 0.78, 0.6, 0, 7); c.fill(); c.globalAlpha = 0.35; c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, 7); c.fill(); c.globalAlpha = 1; }
    // postavička
    drawFigure(c, W * 0.84, gy + 1, t);
    // částice
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= 0.016; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += 0.12; p.x += p.vx; p.y += p.vy; p.rot += p.vr; c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = p.col;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); c.ellipse(0, 0, p.r, p.r * 0.6, 0, 0, 7); c.fill(); c.restore(); c.globalAlpha = 1; }
    fig.kick = Math.max(0, fig.kick - 0.03);
    function cloud(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); c.arc(x + r * 0.9, y + 3, r * 0.8, 0, 7); c.arc(x - r * 0.9, y + 4, r * 0.7, 0, 7); c.fill(); }
  }
  function drawFigure(c, x, y, t) {
    const j = fig.jump > 0 ? Math.sin((1 - fig.jump) * Math.PI) : 0; fig.jump = Math.max(0, fig.jump - 0.045);
    const breath = Math.sin(t * 0.003) * 0.8; const s = Math.max(0.8, Math.min(1.25, H / 230));
    const by = y - j * 16 * s; c.save(); c.translate(x, by); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(0, (y - by) / s + 1, 11 - j * 4, 3, 0, 0, 7); c.fill();
    c.strokeStyle = '#2f3f5c'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    const hip = [0, -18], sh = [0, -33 + breath * 0.3];
    const legA = j ? 0.5 : 0.12; c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(-7 * (1 + legA), -2 - j * 6); c.moveTo(hip[0], hip[1]); c.lineTo(7 * (1 + legA), -2 - j * 6); c.stroke();
    c.strokeStyle = '#e8558a'; c.lineWidth = 6; c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(sh[0], sh[1]); c.stroke();
    c.strokeStyle = '#2f3f5c'; c.lineWidth = 3.5; const arm = j ? -1 : Math.sin(t * 0.002) * 0.15;
    c.beginPath(); c.moveTo(sh[0], sh[1] + 2); c.lineTo(-10, sh[1] + 12 + arm * 22); c.moveTo(sh[0], sh[1] + 2); c.lineTo(10, sh[1] + 12 + arm * 22); c.stroke();
    c.fillStyle = '#f2c9a5'; c.beginPath(); c.arc(0, sh[1] - 8, 6.5, 0, 7); c.fill(); c.fillStyle = '#4a3428'; c.beginPath(); c.arc(0, sh[1] - 10, 6.5, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    c.restore();
  }
  function burst(x, y) { for (let i = 0; i < 5; i++) { const cols = ['#4aa8e8', '#f0a43a', '#4fbf86', '#f6c860', '#9b6be0']; parts.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: -2 - Math.random() * 3, r: 3 + Math.random() * 3, col: cols[(Math.random() * 5) | 0], life: 0.9 + Math.random() * 0.4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3 }); } if (parts.length > 80) parts.splice(0, parts.length - 80); }

  // ---------- ťukání ----------
  const pops = $('#pops'); let popCount = 0;
  function pop(x, y, txt, big) { if (popCount > 14) return; const el = document.createElement('div'); el.className = 'pop' + (big ? ' big' : ''); el.textContent = txt; el.style.left = x + 'px'; el.style.top = y + 'px'; pops.appendChild(el); popCount++; setTimeout(() => { el.remove(); popCount--; }, 1000); }
  stage.addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (AC && AC.state === 'suspended') AC.resume();
    const r = stage.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
    const v = CP.tap(S); pop(x + (Math.random() - 0.5) * 20, y - 10, '+' + fmt(v, true), S.flow > 80); burst(x, y); fig.jump = 1; fig.kick = 1; sfx.tap();
    if (S.taps === 1 || S.taps % 5 === 0) $('#taphint').classList.add('hide'); updateHud(); });

  // ---------- panely ----------
  let tab = 'wide', dirty = true, refs = [];
  const list = $('#list'), panel = $('#panel');
  function renderSoon() { dirty = true; }
  function costLabel(id) { const L = CP.lvl(S, id); let n = S.buyMode === 'max' ? Math.max(1, CP.maxBuy(S, id)) : S.buyMode; return { n, c: CP.cost(id, L, n) }; }
  function genRow(id) { const g = CP.GMAP[id], p = D.PILLARS[g.pillar];
    return `<div class="row" data-gen="${id}"><div class="ic" style="background:${p.soft}">${g.icon}<span class="lv">0</span></div>
      <div class="mid"><div class="nm">${g.name}</div><div class="sub"></div><div class="bar"><i style="background:${p.color}"></i></div><div class="ms"></div></div>
      <button class="buy" data-buy="${id}"><span class="bl">Trénovat</span><small></small></button></div>`; }
  function renderWide() {
    const vis = CP.visibleWide(S); const order = ['intel', 'control', 'cap'].sort((a, b) => minTier(a, vis) - minTier(b, vis));
    let h = S.seen.wideIntro ? '' : `<div class="intro">🌿 <b>Široká cesta</b> rozvíjí všestranný pohybový základ ve třech pilířích. Trénuj disciplíny, sbírej ⚡ energii a na milnících se výkon zdvojnásobí.</div>`;
    for (const p of order) { const P = D.PILLARS[p]; const ids = D.WIDE.filter(w => w.pillar === p).map(w => w.id); const shown = ids.filter(id => vis.includes(id)); if (!shown.length) continue;
      h += `<div class="sec"><span class="pill" style="background:${P.color}"></span><h3>${P.name}</h3></div>`;
      for (const id of shown) h += CP.isTeaser(S, id) ? teaserRow(id) : genRow(id);
      const hid = ids.length - shown.length; if (hid) h += `<div class="more">+ ${hid} ${hid === 1 ? 'další disciplína čeká' : hid < 5 ? 'další disciplíny čekají' : 'dalších disciplín čeká'}</div>`; }
    return h; }
  function minTier(p, vis) { const t = D.WIDE.filter(w => w.pillar === p && vis.includes(w.id)).map(w => CP.GMAP[w.id].tier); return t.length ? Math.min(...t) : 99; }
  function teaserRow(id) { const g = CP.GMAP[id], prev = D.WIDE[g.tier - 1];
    return `<div class="row locked teaser"><div class="ic" style="background:#eef0f4">${g.icon}</div><div class="mid"><div class="nm">${g.name}</div><div class="sub">🔒 Odemkne se po prvním tréninku: ${prev.name}</div></div></div>`; }
  function renderDeep() {
    if (!CP.deepOpen(S)) return `<div class="intro">🌱 <b>Hluboká cesta</b> se otevře, až některá disciplína široké cesty dosáhne <b>úrovně 10</b>.<br><br>Pak budeš rozvíjet šest oborů, které širokou cestu uplatňují v praxi: Fyzickou připravenost, Atletiku, Akrobacii, Tanec, Boj a Vnitřní práci.</div>`
      + D.DEEP.map(d => `<div class="row locked"><div class="ic" style="background:#eef0f4">${d.icon}</div><div class="mid"><div class="nm">${d.name}</div><div class="sub">${d.tag}</div></div></div>`).join('');
    let h = `<div class="intro">🌱 <b>Hluboká cesta</b> uplatňuje širokou cestu v konkrétních oborech – ve stromu roste jako kořeny. Každý obor potřebuje dvě disciplíny na úrovni ${CP.T.DEEP_REQ} a každá jeho úroveň je posílí o +5 %.</div>`;
    for (const d of D.DEEP) { if (CP.reqMet(S, d.id)) { h += genRow(d.id); continue; }
      const rq = d.req.map(r => { const L = CP.lvl(S, r); return `<span class="${L >= CP.T.DEEP_REQ ? 'okc' : 'noc'}">${CP.GMAP[r].name} ${Math.min(L, CP.T.DEEP_REQ)}/${CP.T.DEEP_REQ}</span>`; }).join(' · ');
      h += `<div class="row locked"><div class="ic" style="background:#efe6fb">${d.icon}</div><div class="mid"><div class="nm">${d.name}</div><div class="sub">${d.tag}</div><div class="req">${rq}</div></div></div>`; }
    return h; }
  function renderUps() {
    const av = D.UPGRADES.filter(u => CP.upAvail(S, u)).sort((a, b) => a.cost - b.cost);
    const lock = D.UPGRADES.filter(u => !S.ups[u.id] && !CP.upAvail(S, u)).slice(0, 2);
    const done = D.UPGRADES.filter(u => S.ups[u.id]);
    let h = `<div class="intro">🎒 <b>Pomůcky a návyky</b> jsou jednorázová vylepšení. Odemykají se tréninkem disciplín.</div>`;
    if (!av.length) h += `<div class="more">Teď tu nic není – trénuj dál a brzy něco přibude.</div>`;
    for (const u of av) h += `<div class="row" data-up="${u.id}"><div class="ic" style="background:#fff3d6">${u.icon}</div><div class="mid"><div class="nm">${u.name}</div><div class="sub">${u.text}</div></div><button class="buy" data-bup="${u.id}"><span>Získat</span><small>⚡ ${fmt(u.cost)}</small></button></div>`;
    for (const u of lock) { const [k, n] = u.req; const why = k === 'deep' ? `${n}. obor hluboké cesty` : `${CP.GMAP[k].name} úroveň ${n}`;
      h += `<div class="row locked"><div class="ic" style="background:#eef0f4">${u.icon}</div><div class="mid"><div class="nm">${u.name}</div><div class="sub">🔒 Odemkne: ${why}</div></div></div>`; }
    if (done.length) { h += `<div class="sec"><h3>Získáno (${done.length})</h3></div>`; for (const u of done) h += `<div class="row done"><div class="ic" style="background:#e9f6ef">${u.icon}</div><div class="mid"><div class="nm">${u.name}</div><div class="sub">${u.text}</div></div></div>`; }
    return h; }
  function quizReady() { return Object.keys(S.cards).length >= 3 && Date.now() >= (S.quizNext || 0); }
  function renderAtlas() {
    const have = Object.keys(S.cards).length; const ready = quizReady();
    let h = `<div class="quizbox"><div class="qt"><b>🧠 Kvíz z Atlasu</b><br>${have < 3 ? 'Sesbírej aspoň 3 karty a odemkneš kvíz s odměnou.' : ready ? 'Odpověz správně a získáš energii za 3 minuty tréninku.' : 'Další otázka za <span id="qcd"></span>.'}</div>
      <button class="btn gold ${ready ? '' : 'off'}" id="btn-quiz">Hrát</button></div>`;
    h += `<div class="sec"><h3>Atlas pohybu</h3><p>${have} / ${D.FACTS.length} karet</p></div><div class="atlas-grid">`;
    for (const f of D.FACTS) { const got = S.cards[f.id]; h += got ? `<button class="acard ${S.seen[f.id] ? '' : 'new'}" data-card="${f.id}"><span class="ai">${f.icon}</span><span class="at">${f.title}</span></button>` : `<div class="acard lock"><span class="ai">❔</span><span class="at">???</span></div>`; }
    return h + '</div>'; }
  function renderSeason() {
    const gain = CP.prestigeGain(S), can = CP.canPrestige(S); const pct = Math.round(S.medals * CP.T.MEDAL_BONUS * 100);
    const prog = Math.min(1, S.season / CP.T.PRESTIGE_MIN);
    let h = `<div class="medalcard"><div class="big">🏅 ${fmt(S.medals)}</div><p><b>${CP.rank(S)}</b> · sezóna ${S.seasons + 1}</p><p>Medaile mistrovství trvale zvyšují veškerý zisk: teď <b>+${fmt(pct)} %</b>.</p></div>`;
    if (can) h += `<div class="intro">🗓️ Nová sezóna ti teď dá <b>+${fmt(gain)} 🏅</b> (+${fmt(gain * CP.T.MEDAL_BONUS * 100)} % trvale). Disciplíny a pomůcky začnou znovu od nuly, karty v Atlasu zůstanou. Čím déle sezónu protáhneš, tím víc medailí.</div>
      <button class="btn gold" id="btn-prestige" style="width:100%">Zahájit novou sezónu</button>`;
    else h += `<div class="intro">🗓️ Jako sportovec po sezóně si i tady můžeš odpočinout a začít nový cyklus z vyšší úrovně. Novou sezónu otevřeš po nasbírání <b>${fmt(CP.T.PRESTIGE_MIN)} ⚡</b> v této sezóně.<div class="bar" style="height:8px;border-radius:5px;background:rgba(34,49,74,.08);margin-top:8px;overflow:hidden"><i id="sprog" style="display:block;height:100%;width:${prog * 100}%;background:linear-gradient(90deg,#f3c654,#e2a531)"></i></div></div>`;
    h += `<div class="stats"><div class="stat"><b id="st-life">${fmt(S.lifetime)}</b><span>⚡ celkem</span></div><div class="stat"><b>${fmt(S.taps)}</b><span>ťuknutí</span></div>
      <div class="stat"><b>${Object.keys(S.cards).length}/${D.FACTS.length}</b><span>karet v Atlasu</span></div><div class="stat"><b>${S.quizOk || 0}</b><span>správných odpovědí</span></div></div>
      <div class="sec"><h3>Nastavení</h3></div>
      <div class="acts" style="display:flex;gap:8px"><button class="btn alt" id="btn-snd2" style="flex:1">${S.muted ? '🔇 Zvuk vypnutý' : '🔊 Zvuk zapnutý'}</button><button class="btn alt" id="btn-reset" style="flex:1">Smazat postup</button></div>
      <p class="small" style="margin-top:12px">Hra je volně inspirovaná širokou a hlubokou cestou z pohybové školy Marcella Palozza (Human Movement Studies). Nejde o oficiální materiál. Offline trénuješ až ${CP.fx(S).offline} h.</p>`;
    return h; }

  function render() {
    dirty = false; const st = panel.scrollTop; const prevTab = list.dataset.tab;
    $('#buybar').classList.toggle('hidden', !(tab === 'wide' || (tab === 'deep' && CP.deepOpen(S))));
    list.innerHTML = tab === 'wide' ? renderWide() : tab === 'deep' ? renderDeep() : tab === 'ups' ? renderUps() : tab === 'atlas' ? renderAtlas() : renderSeason();
    list.dataset.tab = tab; if (prevTab === tab) panel.scrollTop = st; else panel.scrollTop = 0;
    if (tab === 'wide') S.seen.wideIntro = S.seen.wideIntro || (CP.lvl(S, 'loko') >= 10 ? 1 : 0);
    refs = $$('[data-gen]', list).map(el => ({ id: el.dataset.gen, el, lv: $('.lv', el), sub: $('.sub', el), bar: $('.bar i', el), ms: $('.ms', el), btn: $('.buy', el), small: $('.buy small', el), bl: $('.buy .bl', el) }));
    update(true);
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('[data-buy]'); if (b) return doBuy(b.dataset.buy, b);
    const u = e.target.closest('[data-bup]'); if (u) return doBuyUp(u.dataset.bup);
    const c = e.target.closest('[data-card]'); if (c) { showFact(c.dataset.card); c.classList.remove('new'); return; }
    if (e.target.closest('#btn-quiz')) return quizReady() ? quiz() : sfx.no();
    if (e.target.closest('#btn-prestige')) return askPrestige();
    if (e.target.closest('#btn-snd2')) { toggleSound(); renderSoon(); return; }
    if (e.target.closest('#btn-reset')) return askReset();
  });
  $$('.seg').forEach(b => b.addEventListener('click', () => { S.buyMode = b.dataset.mode === 'max' ? 'max' : +b.dataset.mode; $$('.seg').forEach(x => x.classList.toggle('on', x === b)); update(true); }));
  $$('.tab').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; $$('.tab').forEach(x => x.classList.toggle('on', x === b)); render(); }));

  function doBuy(id, btn) {
    const { n } = costLabel(id); const ev = CP.buy(S, id, S.buyMode === 'max' ? 'max' : n);
    if (!ev) { sfx.no(); btn && btn.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 180 }); return; }
    sfx.buy(); const g = CP.GMAP[id]; const row = btn && btn.closest('.row'); if (row) { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
    handleEvents(ev, g); }
  function handleEvents(ev, g) {
    if (ev.ms > 0) { sfx.ms(); vibe([30, 40, 30]); toast('🎉', `Milník! <b>${g.name}</b> úroveň ${CP.prevMs(ev.to)} – výkon ×${Math.pow(2, ev.ms)}`); }
    let structural = ev.unlocked;
    for (const cid of ev.cards || []) { structural = true;
      if (/1$/.test(cid) || cid === 'hms') showFact(cid, ev.unlocked ? 'Nová disciplína · ' + D.PILLARS[(CP.GMAP[cid.replace(/1$/, '')] || { pillar: 'deep' }).pillar].name : null);
      else { const f = CP.FMAP[cid]; toast('📖', `Nová karta: <b>${f.title}</b><u>Přečíst ›</u>`, () => showFact(cid), 4500); } }
    if (ev.unlocked && g && g.deep) toast('🌱', `Nový kořen hluboké cesty: <b>${g.name}</b>`);
    const wasOpen = render._deepOpen; render._deepOpen = CP.deepOpen(S); if (!wasOpen && render._deepOpen && wasOpen !== undefined) { toast('🌱', 'Otevřela se <b>hluboká cesta</b>!', () => clickTab('deep'), 5000); structural = true; }
    if (structural || tab !== 'wide') renderSoon(); else update(true);
    save(); }
  render._deepOpen = CP.deepOpen(S);
  function clickTab(t) { $(`.tab[data-tab="${t}"]`).click(); }
  function doBuyUp(id) { const ev = CP.buyUp(S, id); if (!ev) { sfx.no(); return; } sfx.ms(); vibe(25); const u = CP.UMAP[id]; toast(u.icon, `<b>${u.name}</b>: ${u.text}`); handleEvents({ cards: ev.cards }, null); renderSoon(); }

  // ---------- průběžná aktualizace ----------
  let knownVis = '';
  function update(force) {
    for (const r of refs) { const L = CP.lvl(S, r.id), g = CP.GMAP[r.id];
      r.lv.textContent = L; const inc = CP.genInc(S, r.id);
      r.sub.textContent = L ? `+${fmt(inc, true)}/s · ${g.tag}` : g.tag;
      const nm = CP.nextMs(L), pm = CP.prevMs(L); r.bar.style.width = ((L - pm) / (nm - pm) * 100).toFixed(1) + '%'; r.ms.textContent = `Milník ${nm}: výkon ×2`;
      const { n, c } = costLabel(r.id); const ok = c <= S.energy; r.btn.classList.toggle('off', !ok);
      r.bl.textContent = L === 0 ? 'Začít' : (n > 1 ? `+${n}` : 'Trénovat'); r.small.textContent = '⚡ ' + fmt(c); }
    $$('[data-bup]', list).forEach(b => b.classList.toggle('off', CP.UMAP[b.dataset.bup].cost > S.energy));
    const qcd = $('#qcd'); if (qcd) { const left = (S.quizNext - Date.now()) / 1000; if (left <= 0) renderSoon(); else qcd.textContent = fmtTime(left); }
    const sp = $('#sprog'); if (sp) { sp.style.width = Math.min(100, S.season / CP.T.PRESTIGE_MIN * 100) + '%'; if (CP.canPrestige(S)) renderSoon(); }
    const v = CP.visibleWide(S).join() + '|' + CP.deepOpen(S) + D.DEEP.map(d => CP.reqMet(S, d.id) ? 1 : 0).join('') + D.UPGRADES.filter(u => CP.upAvail(S, u)).length;
    if (v !== knownVis) { if (knownVis) renderSoon(); knownVis = v; }
    badges(); goal();
  }
  function badges() {
    const e = S.energy; const dot = (t, on) => $(`.tab[data-tab="${t}"] .dot`).classList.toggle('show', !!on && tab !== t);
    dot('wide', CP.visibleWide(S).some(id => !CP.isTeaser(S, id) && CP.cost(id, CP.lvl(S, id), 1) <= e && CP.lvl(S, id) === 0));
    dot('deep', D.DEEP.some(d => CP.reqMet(S, d.id) && CP.lvl(S, d.id) === 0 && CP.cost(d.id, 0, 1) <= e));
    dot('ups', D.UPGRADES.some(u => CP.upAvail(S, u) && u.cost <= e));
    dot('atlas', D.FACTS.some(f => S.cards[f.id] && !S.seen[f.id]) || quizReady());
    dot('season', CP.canPrestige(S) && CP.prestigeGain(S) >= Math.max(5, S.medals * 0.5));
  }
  function goal() {
    let best = null; const consider = (c, txt) => { if (!best || c < best.c) best = { c, txt }; };
    for (const id of CP.visibleWide(S)) { if (CP.isTeaser(S, id)) continue; const L = CP.lvl(S, id), g = CP.GMAP[id];
      if (L === 0) consider(CP.cost(id, 0, 1), `odemkni <b>${g.name}</b>`); else { const m = CP.nextMs(L); consider(CP.cost(id, L, m - L), `${g.name} úroveň ${m} (×2)`); } }
    for (const d of D.DEEP) if (CP.reqMet(S, d.id) && !CP.lvl(S, d.id)) consider(CP.cost(d.id, 0, 1), `kořen <b>${d.name}</b>`);
    for (const u of D.UPGRADES) if (CP.upAvail(S, u)) consider(u.cost, `pomůcka <b>${u.name}</b>`);
    const el = $('#goal'); if (!best) { el.style.display = 'none'; return; } el.style.display = '';
    const inc = CP.income(S) * CP.flowMult(S) + CP.autoValue(S); const left = best.c - S.energy;
    const eta = left <= 0 ? 'teď!' : inc > 0 ? 'za ' + fmtTime(left / inc) : '';
    el.innerHTML = `Další cíl: ${best.txt}<br><span style="color:#5a6a82;font-weight:600">⚡ ${fmt(best.c)} · ${eta}</span>`;
  }
  function updateHud() {
    const F = CP.fx(S); const inc = CP.income(S, F); const fm = CP.flowMult(S, F);
    $('#energy').textContent = fmt(S.energy); $('#rate').textContent = fmt(inc * fm + CP.autoValue(S, F, inc), true);
    $('#flowtag').textContent = S.flow > 1 ? `Flow ×${fm.toFixed(2).replace('.', ',')}` : '';
    $('#flowbar').style.width = S.flow + '%'; $('#rankchip').textContent = S.medals ? `🏅 ${fmt(S.medals)} · ${CP.rank(S)}` : CP.rank(S);
  }

  // ---------- kvíz ----------
  function quiz() {
    const ids = Object.keys(S.cards); const id = ids[(Math.random() * ids.length) | 0]; const f = CP.FMAP[id];
    const opts = f.a.map((t, i) => ({ t, ok: i === 0 })).sort(() => Math.random() - 0.5);
    const reward = Math.max(50, CP.income(S) * 180);
    S.quizNext = Date.now() + 90 * 1000;
    openModal(`<div class="fact"><div class="fi" style="background:#fff3d6">🧠</div><div class="kick" style="color:#c58b1f">Kvíz · odměna ⚡ ${fmt(reward)}</div><h2>${f.q}</h2>
      <div class="qopts">${opts.map((o, i) => `<button class="qopt" data-i="${i}">${o.t}</button>`).join('')}</div><p class="small hidden" id="qexp"></p><div class="acts hidden" id="qact"><button class="btn" data-close>Pokračovat</button></div></div>`, el => {
      modal.dataset.lock = 1;
      $$('.qopt', el).forEach(b => b.onclick = () => { if (el.dataset.done) return; el.dataset.done = 1; const o = opts[+b.dataset.i];
        $$('.qopt', el).forEach(x => { if (opts[+x.dataset.i].ok) x.classList.add('ok'); }); if (!o.ok) b.classList.add('bad');
        if (o.ok) { CP.earn(S, reward); S.quizOk = (S.quizOk || 0) + 1; sfx.ms(); vibe(30); $('#qexp', el).innerHTML = `✅ Správně! +⚡ ${fmt(reward)}<br><br>${f.text}`; }
        else { sfx.no(); $('#qexp', el).innerHTML = `Tentokrát ne. Správně je: <b>${f.a[0]}</b>.<br><br>${f.text}`; }
        $('#qexp', el).classList.remove('hidden'); $('#qact', el).classList.remove('hidden'); save(); });
      $('[data-close]', el).onclick = () => { delete modal.dataset.lock; closeModal(); };
    });
  }

  // ---------- sezóna ----------
  function askPrestige() { const g = CP.prestigeGain(S);
    openModal(`<h2>🗓️ Nová sezóna?</h2><p class="lead">Získáš <b>+${fmt(g)} 🏅</b> a trvalý bonus <b>+${fmt(g * CP.T.MEDAL_BONUS * 100)} %</b> ke všemu.<br>Disciplíny, kořeny a pomůcky začnou od nuly. Karty v Atlasu a medaile zůstanou.</p>
      <div class="acts"><button class="btn alt" data-close>Zatím ne</button><button class="btn gold" id="p-ok">Začít sezónu</button></div>`, el => { $('[data-close]', el).onclick = closeModal; $('#p-ok', el).onclick = () => { closeModal(); doPrestige(); }; }); }
  function doPrestige() { const g = CP.prestige(S); if (!g) return 0; sfx.ms(); vibe([40, 60, 40, 60, 80]); save(); render._deepOpen = false; knownVis = '';
    toast('🏅', `Sezóna ${S.seasons + 1} začíná! +${fmt(g)} medailí`); clickTab('wide'); return g; }
  function askReset() { openModal(`<h2>Smazat postup?</h2><p class="lead">Přijdeš o všechnu energii, medaile i karty. Tohle nejde vrátit.</p><div class="acts"><button class="btn alt" data-close>Zpět</button><button class="btn" id="r-ok" style="background:#c0453a">Smazat</button></div>`,
    el => { $('[data-close]', el).onclick = closeModal; $('#r-ok', el).onclick = () => { localStorage.removeItem(KEY); location.reload(); }; }); }

  // ---------- offline ----------
  function checkOffline(force) {
    const r = CP.offline(S, Date.now()); if (!(r.t >= 60 || (force && r.t > 0)) || r.gain <= 0) return r;
    const firstSleep = !S.cards.spanek; if (firstSleep) S.cards.spanek = Date.now();
    openModal(`<h2>Vítej zpátky! 🌙</h2><p class="lead">Byl jsi pryč <b>${fmtTime(r.away)}</b>. Tvoje tělo mezitím trénovalo samo.</p><div class="gain">⚡ +${fmt(r.gain)}</div>
      ${r.capped ? `<p class="small" style="text-align:center">Offline se trénuje nejvýš ${r.capH} h. ${r.capH < 12 ? 'Limit zvýší pomůcky se spánkem a režimem.' : ''}</p>` : ''}
      ${firstSleep ? '<p class="small" style="text-align:center">📖 Nová karta v Atlasu: <b>Spánek a regenerace</b></p>' : ''}
      <div class="acts" style="margin-top:12px"><button class="btn" data-close>Pokračovat</button></div>`, el => $('[data-close]', el).onclick = closeModal);
    sfx.card(); save(); renderSoon(); return r;
  }

  // ---------- celá obrazovka / zvuk ----------
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('#btn-fs').addEventListener('click', () => {
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    if (standalone()) { toast('📱', 'Už hraješ přes celou obrazovku.'); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req && !isIOS) { try { const p = req.call(el); p && p.catch && p.catch(() => a2hs()); } catch (e) { a2hs(); } return; }
    a2hs(); });
  function a2hs() { openModal(`<h2>📱 Hraj přes celou obrazovku</h2><p class="lead">Safari na iPhonu neumí celou obrazovku tlačítkem. Přidej si hru na plochu:</p>
    <ol class="steps"><li>Klepni dole na <b>Sdílet</b> (čtvereček se šipkou ↑).</li><li>Vyber <b>Přidat na plochu</b>.</li><li>Spusť <b>Cestu pohybu</b> z plochy – poběží přes celý displej a i offline.</li></ol>
    <div class="acts"><button class="btn" data-close>Rozumím</button></div>`, el => $('[data-close]', el).onclick = closeModal); }
  function toggleSound() { S.muted = !S.muted; $('#btn-sound').textContent = S.muted ? '🔇' : '🔊'; if (!S.muted) { audio(); sfx.buy(); } save(); }
  $('#btn-sound').addEventListener('click', toggleSound); $('#btn-sound').textContent = S.muted ? '🔇' : '🔊';

  // ---------- smyčka ----------
  let lastT = performance.now(), uiAcc = 0, saveAcc = 0;
  function frame(now) {
    const dt = Math.min(1, (now - lastT) / 1000); lastT = now; const wall = Date.now();
    if (wall - S.lastSave > 5000 && !modalOpen) checkOffline(); else { CP.tick(S, dt); S.lastSave = wall; }
    uiAcc += dt; saveAcc += dt;
    if (dirty) render();
    if (uiAcc > 0.2) { uiAcc = 0; update(); }
    updateHud(); draw(now); if (saveAcc > 5) { saveAcc = 0; save(); }
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { lastT = performance.now(); checkOffline(); } });
  window.addEventListener('pagehide', save);
  window.addEventListener('resize', () => { layout(); });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });

  // ---------- start ----------
  layout();
  if (firstRun) { CP.checkCards(S); S.seen.hms = 1;
    openModal(`<div class="fact"><div class="fi" style="background:#e3f4f0">🌳</div><div class="kick" style="color:#2ea477">Vítej na cestě pohybu</div><h2>Široká a hluboká cesta</h2>
      <p>${CP.FMAP.hms.text}</p><p class="small">Ťukej na strom pro energii ⚡, trénuj disciplíny a sbírej karty do Atlasu pohybu. Hra trénuje i když je zavřená – až ${CP.T.OFFLINE_H} hodin.</p>
      <div class="acts"><button class="btn" data-close>Začít trénovat</button></div></div>`, el => $('[data-close]', el).onclick = () => { audio(); closeModal(); });
    save();
  } else { CP.checkCards(S); checkOffline(); }
  if (S.taps > 20) $('#taphint').classList.add('hide');
  $$('.seg').forEach(x => x.classList.toggle('on', String(S.buyMode) === x.dataset.mode));
  render(); requestAnimationFrame(frame);

  // ---------- testovací háčky ----------
  window.__cp = { get s() { return S; }, CP, render, fmt,
    give(n) { CP.earn(S, n); update(true); },
    addOffline(sec) { S.lastSave = Date.now() - sec * 1000; return checkOffline(true); },
    prestige() { if (!CP.canPrestige(S)) { const need = Math.max(CP.T.PRESTIGE_MIN, 1e13); S.season = Math.max(S.season, need); S.lifetime = Math.max(S.lifetime, need); } return doPrestige(); },
    tab: clickTab, closeModal, get modalOpen() { return modalOpen; } };
})();
