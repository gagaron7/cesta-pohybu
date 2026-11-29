/* Cesta pohybu – herní logika bez DOM (použitelná i v Node pro simulaci) */
(function (root) {
  const D = root.CPD;
  const T = {
    C0: 10, CR: +(globalThis.process&&process.env.CR||8.5),        // základní cena stupně a poměr mezi stupni
    I0: 0.5, IR: +(globalThis.process&&process.env.IR||5),       // základní příjem a poměr
    GROW: +(globalThis.process&&process.env.GROW||1.14), GROW_DEEP: 1.18,
    MS: [10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000],
    SYN: 0.05,              // hluboká cesta: +5 % za úroveň pro obě disciplíny široké cesty
    DEEP_REQ: 25,
    TAP_PCT: 0.02,
    FLOW_GAIN: 5, FLOW_DECAY: 6,
    OFFLINE_H: 8,
    MEDAL_BONUS: 0.02,
    PRESTIGE_MIN: 1e10, MEDAL_K: 5,   // medaile = floor(K * cbrt(celkem / 1e10))
  };

  const GENS = [];
  D.WIDE.forEach((w, i) => GENS.push(Object.assign({}, w, { tier: i, deep: false,
    baseCost: T.C0 * Math.pow(T.CR, i), baseInc: T.I0 * Math.pow(T.IR, i), grow: T.GROW })));
  D.DEEP.forEach((d, j) => { const i = 14 + j * 1.0 + 1; GENS.push(Object.assign({}, d, { tier: i, deep: true,
    baseCost: T.C0 * Math.pow(T.CR, i) * 0.6, baseInc: T.I0 * Math.pow(T.IR, i) * 1.6, grow: T.GROW_DEEP })); });
  const GMAP = Object.fromEntries(GENS.map(g => [g.id, g]));
  // cena vylepšení se odvozuje od stupně, který ho odemyká
  D.UPGRADES.forEach(u => { const [k, n] = u.req; const base = k === 'deep' ? GENS[15 + n - 1].baseCost * 30 : GMAP[k].baseCost * Math.pow(GMAP[k].grow, n) * 8;
    u.cost = Number((base * (u.k || 1)).toPrecision(2)); });
  const UMAP = Object.fromEntries(D.UPGRADES.map(u => [u.id, u]));
  const FMAP = Object.fromEntries(D.FACTS.map(f => [f.id, f]));

  function fresh() {
    return { v: 1, energy: 0, season: 0, lifetime: 0, medals: 0, seasons: 0,
      gens: {}, ups: {}, cards: {}, flow: 0, taps: 0, quizOk: 0, quizNext: 0,
      lastSave: Date.now(), started: Date.now(), muted: false, buyMode: 1, playTime: 0 };
  }

  const lvl = (s, id) => s.gens[id] || 0;
  function msCount(L) { let n = 0; for (const m of T.MS) { if (L >= m) n++; else break; } if (L > 1000) n += Math.floor((L - 1000) / 100); return n; }
  function nextMs(L) { for (const m of T.MS) if (L < m) return m; return (Math.floor(L / 100) + 1) * 100; }
  function prevMs(L) { let p = 0; for (const m of T.MS) { if (L >= m) p = m; else break; } return p; }

  function fx(s) {
    const r = { tap: 1, tapPct: T.TAP_PCT, all: 1, offline: T.OFFLINE_H, auto: 0, flow: 0, pillar: { control: 1, intel: 1, cap: 1, deep: 1 } };
    for (const id in s.ups) { const u = UMAP[id]; if (!u) continue; const f = u.fx;
      if (f.tap) r.tap *= f.tap; if (f.tapPct) r.tapPct += f.tapPct; if (f.all) r.all *= f.all;
      if (f.offline) r.offline += f.offline; if (f.auto) r.auto += f.auto; if (f.flow) r.flow += f.flow;
      if (f.pillar) r.pillar[f.pillar[0]] *= f.pillar[1]; }
    return r;
  }
  const medalMult = s => 1 + s.medals * T.MEDAL_BONUS;

  function synergy(s, id) { let m = 1; for (const d of D.DEEP) if (d.req.includes(id)) m *= 1 + T.SYN * lvl(s, d.id); return m; }
  function genInc(s, id, F, L) {
    const g = GMAP[id]; L = L == null ? lvl(s, id) : L; if (!L) return 0; F = F || fx(s);
    return g.baseInc * L * Math.pow(2, msCount(L)) * F.pillar[g.pillar] * (g.deep ? 1 : synergy(s, id)) * F.all * medalMult(s);
  }
  function income(s, F) { F = F || fx(s); let t = 0; for (const g of GENS) t += genInc(s, g.id, F); return t; }
  function flowMult(s, F) { F = F || fx(s); return 1 + (s.flow / 100) * (F.flow ? 1.0 : 0.5); }
  function tapValue(s, F, inc) { F = F || fx(s); inc = inc == null ? income(s, F) : inc;
    return (1 * F.tap * medalMult(s) + inc * F.tapPct) * flowMult(s, F); }
  function autoValue(s, F, inc) { F = F || fx(s); inc = inc == null ? income(s, F) : inc; return F.auto * (F.tap * medalMult(s) + inc * F.tapPct); }

  function cost(id, L, n) { const g = GMAP[id]; n = n || 1; const r = g.grow; return g.baseCost * Math.pow(r, L) * (Math.pow(r, n) - 1) / (r - 1); }
  function maxBuy(s, id) { const g = GMAP[id], L = lvl(s, id), r = g.grow; const c0 = g.baseCost * Math.pow(r, L);
    const n = Math.floor(Math.log(s.energy * (r - 1) / c0 + 1) / Math.log(r)); return Math.max(0, n); }

  function deepOpen(s) { return D.WIDE.some(w => lvl(s, w.id) >= 10) || D.DEEP.some(d => lvl(s, d.id) > 0); }
  function reqMet(s, id) { const g = GMAP[id]; if (!g.deep) return true; return g.req.every(r => lvl(s, r) >= T.DEEP_REQ); }
  function visibleWide(s) { const out = []; for (let i = 0; i < D.WIDE.length; i++) { const id = D.WIDE[i].id; if (i === 0 || lvl(s, D.WIDE[i - 1].id) > 0) out.push(id); else { out.push(id); break; } } return out; }
  function isTeaser(s, id) { const g = GMAP[id]; if (g.deep) return false; return g.tier > 0 && lvl(s, D.WIDE[g.tier - 1].id) === 0; }
  function deepCount(s) { return D.DEEP.filter(d => lvl(s, d.id) > 0).length; }
  function upAvail(s, u) { if (s.ups[u.id]) return false; const [k, n] = u.req; if (k === 'deep') return deepCount(s) >= n; return lvl(s, k) >= n; }

  function earn(s, x) { s.energy += x; s.season += x; s.lifetime += x; }

  // Karty: vrací nově odemčené karty
  function checkCards(s) {
    const out = []; const add = id => { if (!s.cards[id] && FMAP[id]) { s.cards[id] = Date.now(); out.push(id); } };
    add('hms');
    for (const g of GENS) { const L = lvl(s, g.id); if (L >= 1) add(g.id + '1'); if (L >= 25) add(g.id + '2'); }
    if (Object.keys(s.ups).length >= 1) add('cviceni');
    const tl = GENS.reduce((a, g) => a + lvl(s, g.id), 0); if (tl >= 150) add('skola');
    if (canPrestige(s)) add('sezona');
    return out;
  }

  function buy(s, id, n) {
    const g = GMAP[id]; if (!g || !reqMet(s, id) || isTeaser(s, id)) return null;
    const L = lvl(s, id); if (n === 'max') n = maxBuy(s, id); n = n || 1; if (n < 1) return null;
    const c = cost(id, L, n); if (c > s.energy + 1e-9) return null;
    s.energy -= c; s.gens[id] = L + n;
    const ev = { id, from: L, to: L + n, ms: msCount(L + n) - msCount(L), unlocked: L === 0 };
    ev.cards = checkCards(s); return ev;
  }
  function buyUp(s, id) { const u = UMAP[id]; if (!u || !upAvail(s, u) || s.energy < u.cost) return null; s.energy -= u.cost; s.ups[id] = 1; return { id, cards: checkCards(s) }; }

  function tap(s) { const F = fx(s); const v = tapValue(s, F); earn(s, v); s.taps++; s.flow = Math.min(100, s.flow + T.FLOW_GAIN); return v; }

  function tick(s, dt) { const F = fx(s); const inc = income(s, F); const fm = flowMult(s, F);
    const g = inc * fm * dt + autoValue(s, F, inc) * dt; earn(s, g);
    s.flow = Math.max(0, s.flow - (F.flow ? T.FLOW_DECAY / 2 : T.FLOW_DECAY) * dt); s.playTime += dt; return g; }

  function offline(s, now) { now = now || Date.now(); const F = fx(s); const away = Math.max(0, (now - s.lastSave) / 1000);
    const capS = F.offline * 3600; const t = Math.min(away, capS); const inc = income(s, F);
    const g = (inc + autoValue(s, F, inc)) * t; earn(s, g); s.flow = 0; s.lastSave = now; return { away, t, gain: g, capped: away > capS, capH: F.offline }; }

  function medalsFor(total) { return Math.floor(T.MEDAL_K * Math.cbrt(Math.max(0, total) / 1e10)); }
  function prestigeGain(s) { return Math.max(0, medalsFor(s.lifetime) - s.medals); }
  function canPrestige(s) { return s.season >= T.PRESTIGE_MIN && prestigeGain(s) >= 1; }
  function prestige(s) { const g = prestigeGain(s); if (!canPrestige(s)) return 0;
    s.medals += g; s.seasons++; s.energy = 0; s.season = 0; s.gens = {}; s.ups = {}; s.flow = 0; return g; }
  function rank(s) { const R = D.RANKS; const i = Math.min(R.length - 1, s.seasons === 0 ? 0 : 1 + Math.floor(Math.log(1 + s.medals / 4) / Math.log(3))); return R[i]; }

  root.CP = { T, GENS, GMAP, UMAP, FMAP, fresh, lvl, msCount, nextMs, prevMs, fx, income, genInc, flowMult, tapValue, autoValue,
    cost, maxBuy, deepOpen, reqMet, visibleWide, isTeaser, deepCount, upAvail, checkCards, buy, buyUp, tap, tick, offline,
    medalsFor, prestigeGain, canPrestige, prestige, rank, earn, medalMult, synergy };
})(typeof window !== 'undefined' ? window : globalThis);
