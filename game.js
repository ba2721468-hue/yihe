/* 一鹤点青山 · 玩法 */
(function () {
  'use strict';
  var R = YH.R, A = YH.A, clamp = YH.clamp, mix = YH.mix, ss = YH.ss, $ = function (i) { return document.getElementById(i); };
  var W = null, G = null, ST = 'load', T = 0, cv = $('cv'), CW = 1, CH = 1, dpr = 1, last = 0, cam = null, li = 0;
  var stick = { on: false, id: -1, lx: 0, ly: 0, dx: 0, dy: 0, px: 0, py: 0, sx: 0, sy: 0, jx: 0, jy: 0 }, keys = {}, ACT, CT;
  var GR = [[.88, '神品'], [.62, '妙品'], [.36, '能品']], MAXF = 7;

  /* 有键盘鼠标的电脑，提示换个说法 */
  var PC = false; try { PC = window.matchMedia('(hover:hover) and (pointer:fine)').matches; } catch (e) { }

  /* —— 存档 —— */
  var SV = { b: {}, snd: 1, seen: 0 };
  try { var sv = JSON.parse(localStorage.getItem('yihe-v2') || 'null'); if (sv && sv.b) SV = sv; } catch (e) { }
  function save() { try { localStorage.setItem('yihe-v2', JSON.stringify(SV)); } catch (e) { } }
  function grade(p) { for (var i = 0; i < 3; i++) if (p >= GR[i][0]) return i; return 3; }
  function passed(i) { var b = SV.b[YH.LV[i].id]; return !!b && b.p >= GR[2][0]; }

  /* —— 笔法：选了之后，飞法会变 —— */
  var PEN = {
    shuang: ['双鹤', '双', '对岸多一只影子鹤，两边山同时染'],
    feibai: ['飞白', '白', '先飞高蓄墨，再俯冲贴山，会炸开一大片'],
    huifeng: ['回锋', '锋', '急转弯会甩出一道墨浪'],
    chuanyun: ['穿云', '云', '穿墨圈后猛冲两秒，什么都不怕撞'],
    jinxian: ['金线', '金', '连吃五粒金粉，沿线的山全部染上'],
    hezhen: ['鹤阵', '阵', '多来一只鹤，鹤群会自己去撞墨鸦']
  };

  /* —— 开一卷 —— */
  function lvOf(i, n) {
    if (i < 5) return YH.LV[i];
    var b = YH.LV[[4, 1, 3, 2, 0][n % 5]], o = {}, k; for (k in b) o[k] = b[k]; for (k in YH.ENDLESS) if (k !== 'len') o[k] = YH.ENDLESS[k];
    o.storm = 3 + n; o.crow = 5 + n; o.V = b.V + n * 1.1; return o;
  }
  function start(i, demo, carry) {
    li = i; var lv = lvOf(i, carry ? carry.lap : 0); YH.daylight(lv, demo ? .8 : 0);
    W = YH.build(lv, demo ? lv.seed : (i < 5 ? lv.seed : lv.seed + (carry ? carry.lap * 97 : (Date.now() % 9973))));
    R.world(W); mkG(lv, demo, carry); if (!demo && !carry) { rehearse(); mkG(lv, demo, carry); warm(); }
    mini(true); hudAll(); $('hud').classList.remove('cine');
    document.body.className = lv.pal.night > .5 ? 'nite' : '';
    A.boss(0); A.play([0, 2, -1, -3, 0, 1][i], [.35, .33, .35, .37, .31, .31][i]);
  }
  function mkG(lv, demo, carry) {
    YH.daylight(lv, demo ? .8 : 0);
    G = {
      demo: demo, x: W.cx(6), y: 36, s: 6, ox: 0, ty: 36, v: lv.V + 4, vx: 0, vy: 0, yaw: 0, pitch: -.1, bank: 0, ph: 0, am: .5, spr: 1, inv: 0, fl: 0,
      fk: [], hist: [], cells: 0, score: 0, combo: 0, cT: 0, flow: 0, best: 0, gauge: 0, ink: 0, waves: [], pul: [0, 0, 0], shake: 0, slow: 0, time: 0, goldN: 0, goldC: 0, rings: 0,
      end: 0, dead: 0, lap: 0, form: null, act: null, ai: 0, lamp: 1, lampK: 0, hc: 12, gs: 0, ck: 1, drift: 0, pts: [], intro: demo ? 0 : 2.6, drain: demo ? 0 : 1.12, roll: 0, rollD: 1, rollC: 0, pen: {}, dash: 0, fb: 0, hfT: 0, lvx: 0, crows: [], orbs: [], bs: 0, bT: 0, hit: 0, eyeOK: 0, kills: 0, dodges: 0, skim: 0, stm: 0, ltn: 0, lt2: 0, nst: 9, bolts: [], shocks: [], shd: [], ray: 0, frz: 0, tut: {}
    };
    if (demo) { G.y = G.ty = 15; G.v = lv.V; }
    CT.G = G; CT.W = W; A.hush(0); mode('');
    if (carry) { for (var k in carry) G[k] = carry[k]; G.intro = 1.4; G.drain = 0; }
    var n = carry ? carry.fkN : 2; for (var f = 0; f < n; f++) G.fk.push(mkF(f));
    G.dr = lv.boss ? new YH.Dragon(W, Math.min(5, lv.boss.need), lv.boss.ax, lv.boss.ay) : null;
    if (G.dr && !demo && !carry) { G.dr.tease = 1; G.dr.place(G.s - 40, 0, 1); }
    cam = null; for (var q = 0; q < 6; q++) camera(1);
  }
  /* 开卷前先把最重的几幕悄悄画几遍：显卡提前备好，也量出这台手机吃得消多高的清晰度，免得龙一来就卡 */
  var PF = { boss: 1, lt: 9, hv: 12 }, px1 = new Uint8Array(4), TR = [[3, 3900000], [2.4, 2200000], [1.9, 1350000], [1.6, 900000]];
  function sync() { var gl = R.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1); }
  /* 连画几遍再等一次：量的是持续吞吐，不把显卡刚醒的那一下算进去 */
  function clock(o, n) { var t = performance.now(), q; R.draw(o); R.draw(o); sync(); if (performance.now() - t > 260) n = 2; t = performance.now(); for (q = 0; q < n; q++) R.draw(o); sync(); return Math.max(.5, (performance.now() - t) / n); }
  function pxOf(k) { var d = Math.min(window.devicePixelRatio || 1, TR[k][0]); return Math.min(CW * CH * d * d, TR[k][1]); }
  /* 在第 k 档画布上，每帧十二毫秒半以内能开多高的清晰度 */
  function fit(t, k) { return Math.sqrt(Math.max(.04, ((12.6 / (t * (SV.qk || 1)) - .08) / (pxOf(k) / (R.w * R.h)) - .14) / .78)); }
  function tune(lt, hv) { var k = 0, f, b; while (k < 3 && Math.min(fit(lt, k), fit(hv, k) * 1.14) < .72) k++; f = fit(lt, k); b = fit(hv, k); if (k !== Q.tier) { Q.tier = k; resize(); } setQ(f); PF.boss = clamp(b, .58, 1); Q.bad = Q.good = Q.n = Q.t = Q.up = 0; }
  function rehearse() {
    if (YH.norun || !G.dr || !R.ok) return; var g = G, D = g.dr, P, k, o; setQ(1);
    g.intro = g.drain = 0; g.s = W.BS + 40; g.x = W.cx(g.s); g.y = g.ty = 14; g.stm = 1; YH.daylight(W.lv, .6); YH.storm(W.lv, 1); P = W.lv.pal; g.bs = 1; g.bT = 1.6; D.tease = 0; D.px = g.x; D.py = g.y; D.ps = g.s; gate(); D.hd = D.pt[70][3]; D.turn = 1; D.first = 1; D.place(g.s + 100, 3, .016, [g.x, g.y + 2.5, -g.s]);
    cam = null; for (k = 0; k < 4; k++) camera(1); bolt([g.x - 20, 110, g.s + 150], [g.x, 6, g.s + 150], .8, [1, .34, .24], 1); shock(g.x, g.y + 6, g.s + 30, .05, 1, 1.4); g.shocks[0].t = .4; burst(g.x, g.y, g.s + 9, 120, 9, [P.gold, P.green, P.blue], 1, .24, {}); burst(g.x, g.y, g.s + 9, 40, 9, [P.gold], 2, .4, {});
    for (k = 0; k < 8; k++) pt(g.x + rnd(-9, 9), g.y + rnd(-4, 9), g.s + rnd(12, 26), 0, 0, 0, 1, 3, P.blue, k ? 6 : 14, { gr: 2 }); PF.hv = clock(view(), 3) * 1.05;
    /* 锦鲤、笔迹、墨云也先画一遍 */
    o = view(); o.koi = { m: R.model(g.x, 1, g.s + 8, 0, 0, 0, .66), k: [0, 1, 1, 0], sub: 1 }; R.stroke([[g.x - 4, 20, g.s + 30, 2, 0, .2, 1], [g.x, 20, g.s + 36, 2, 7, .2, 1], [g.x + 4, 20, g.s + 42, 2, 14, .2, 1]], 3); o.stk = [0, 14, 0, .3]; R.cloud(g.x, g.y + 6, -(g.s + 60), 9, 0, 1, 1, 0, 1); R.draw(o);
  }
  function warm() { if (YH.norun || !R.ok) return; PF.lt = clock(view(), 4); tune(PF.lt, PF.hv); }
  function mkF(k, o) { return { x: o ? o.x : G.x, y: o ? o.y : G.y, s: o ? o.s : G.s - 2, yaw: 0, pitch: 0, bank: 0, ph: Math.random() * 6, j: o ? 0 : 1, at: null }; }
  function slot(k) { var r = (k >> 1) + 1, sd = k % 2 ? 1 : -1; return [sd * (r * 2.15 + .3), r * 1.85, .30 * r]; }

  /* 若干秒之前的位置 */
  function back(t) { var H = G.hist, at = G.time - t, i = 1; while (i < H.length - 1 && H[i][6] > at) i++; var a = H[i - 1], b = H[i] || a, u = a[6] - b[6] > 1e-6 ? clamp((a[6] - at) / (a[6] - b[6]), 0, 1) : 0, o = [], k; for (k = 0; k < 6; k++) o.push(a[k] + (b[k] - a[k]) * u); return o; }

  function back3(t) { var a = back(Math.max(0, t - .035)), b = back(t), c = back(t + .035), o = [], k; for (k = 0; k < 6; k++) o.push((a[k] + 2 * b[k] + c[k]) / 4); return o; }

  /* —— 着色 —— */
  function paint(px, py, ps, rad, flat) {
    var NX = W.NX, i0 = Math.max(0, Math.floor(px + 80 - rad)), i1 = Math.min(NX - 1, Math.ceil(px + 80 + rad)), j0 = Math.max(0, Math.floor(ps - rad)), j1 = Math.min(W.NZ - 1, Math.ceil(ps + rad)), n = 0, r2 = rad * rad, h = W.h, hit = W.hit, j, i;
    for (j = j0; j <= j1; j++) {
      var dz = j - ps, q = j * NX + i0, c = W.cx(j);
      for (i = i0; i <= i1; i++, q++) {
        if (hit[q]) continue; var dx = i - 80 - px, hv = h[q], dy = flat ? 0 : (py - (hv > 0 ? hv : 0)) * .88;
        if (dx * dx + dz * dz + dy * dy > r2) continue; hit[q] = 1;
        if (hv > .3 && j >= 20 && j < W.BS && Math.abs(i - 80 - c) < W.band) n++;
      }
    }
    G.cells += n; return n;
  }
  function wave(x, s, m, r) { G.waves.push({ x: x, s: s, r: r || 2, m: m }); }
  function grow(dt) {
    var s0 = Math.max(0, Math.floor(G.s) - 60), s1 = Math.min(W.NZ, Math.ceil(G.s) + 110), NX = W.NX, m = W.mask, h = W.hit, nb = YH.noiseBufB, q, e = s1 * NX, up = 255 * dt, ch = false;
    for (q = s0 * NX; q < e; q++) {
      if (h[q]) { if (m[q] < 255) { var v = m[q] + up * (1.1 + 3 * nb[((((q / NX | 0) * 5) & 255) << 8) | (((q % NX) * 5) & 255)]) + 1; m[q] = v > 255 ? 255 : v; ch = true; } }
      else if (m[q]) { var u = m[q] - up * 1.5 - 1; m[q] = u < 0 ? 0 : u; ch = true; }
    }
    if (ch) R.maskRows(s0, s1);
  }
  /* 成绩：染山占七成半，墨龙占两成半 */
  function land() { return clamp(G.cells / (W.land * W.lv.par), 0, 1); }
  function dragonScore() { return W.lv.boss ? .4 * Math.min(1, G.hit / W.lv.boss.need) + .6 * G.eyeOK : 0; }
  function pct() { return W.lv.ride ? land() * .60 + .40 * Math.min(1, G.hit / W.lv.boss.need) : land() * .75 + dragonScore() * .25; }

  /* —— 粒子 —— */
  function pt(x, y, s, vx, vy, vs, life, size, col, kind, o) {
    if (G.pts.length > 440) G.pts.shift(); o = o || {};
    G.pts.push({ x: x, y: y, s: s, vx: vx, vy: vy, vs: vs, l: life, L: life, z: size, c: col, k: kind, g: o.g === undefined ? 14 : o.g, r: o.r === undefined ? Math.random() * 6.28 : o.r, w: (o.w === undefined ? 1 : o.w) * (Math.random() - .5) * 4, a: o.a || 1, asp: o.asp || 1, n: Math.random(), gr: o.gr || 0 });
  }
  function rnd(a, b) { return a + (b - a) * Math.random(); }
  function burst(x, y, s, n, sp, cols, kind, size, o) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, b = Math.acos(rnd(-1, 1)), v = sp * rnd(.35, 1); pt(x, y, s, Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v + (o && o.up || 0), Math.sin(b) * Math.sin(a) * v + (o && o.fw || 0), rnd(.5, 1.25), size * rnd(.6, 1.4), cols[i % cols.length], kind, o); } }
  /* —— 大动静：冲击波、闪电、碎云 —— */
  function shock(x, y, s, amp, L, sp, mv) { G.shocks.push({ x: x, y: y, s: s, a: amp * .40, L: L, sp: sp || 1.5, t: 0, mv: mv === undefined ? 1 : mv }); if (G.shocks.length > 3) G.shocks.shift(); }
  function zig(a, b, d, n) { var p = [a, b], k, i; for (k = 0; k < n; k++) { var o = [p[0]]; for (i = 1; i < p.length; i++) { var u = p[i - 1], v = p[i]; o.push([(u[0] + v[0]) / 2 + rnd(-d, d), (u[1] + v[1]) / 2 + rnd(-d, d) * .45, (u[2] + v[2]) / 2 + rnd(-d, d) * .4], v); } p = o; d *= .54; } return p; }
  function bolt(a, b, w, col, L, mv) { var l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), p = zig(a, b, l * .13, 4), q = [p], k; if (l > 40) for (k = 0; k < 3; k++) { var n = 3 + (Math.random() * 9 | 0), c = p[n], f = l * rnd(.16, .30), sd = Math.random() < .5 ? -1 : 1; q.push(zig(c, [c[0] + sd * f * .8, c[1] - f, c[2] + rnd(-f, f) * .3], f * .13, 3)); } G.bolts.push({ q: q, w: w, c: col, L: L || .42, t: 0, mv: mv || 0 }); if (G.bolts.length > 5) G.bolts.shift(); }
  function strike(x, d, w) { var g = G, s = g.s + d, X = W.cx(s) + x, e = X + rnd(-16, 16), y = Math.max(W.H(e, s), 0) + 1; bolt([X, 125, s], [e, y, s], w || .55, [1, .34, .24], .46); g.ltn = Math.max(g.ltn, w ? 1 : .75); g.lt2 = .13; A.fx('thunder'); }
  function shards(x, y, s, n, sp, h) { for (var i = 0; i < n; i++) { var a = i / n * 6.28 + rnd(-.2, .2), v = sp * rnd(.6, 1.2); G.shd.push({ x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 3, s: s + rnd(-4, 4), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, vs: G.v - rnd(18, 62), h: h * rnd(.5, 1.1), k: 3 - (Math.random() * 2 | 0), d: Math.cos(a) < 0 ? 1 : -1, t: 0, L: rnd(.9, 1.5) }); } while (G.shd.length > 18) G.shd.shift(); }
  function fxTick(dt) {
    var g = G, i, q; g.ltn *= Math.exp(-dt * 7.5); if (g.lt2 > 0) { g.lt2 -= dt; if (g.lt2 <= 0) g.ltn = Math.max(g.ltn, .42); }
    for (i = g.bolts.length - 1; i >= 0; i--) { q = g.bolts[i]; q.t += dt; q.o = (q.o || 0) + q.mv * g.v * dt; if (q.t > q.L) g.bolts.splice(i, 1); } for (i = g.shocks.length - 1; i >= 0; i--) { q = g.shocks[i]; q.t += dt; q.s += g.v * q.mv * dt; if (q.t > q.L) g.shocks.splice(i, 1); }
    for (i = g.shd.length - 1; i >= 0; i--) { q = g.shd[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.s += q.vs * dt; q.vx *= 1 - dt * 1.4; q.vy *= 1 - dt * 1.4; if (q.t > q.L || q.s < g.s - 12) g.shd.splice(i, 1); }
    /* 暗天里的火星，和远处不时落下的雷 */
    if (g.stm > .3) { if (Math.random() < dt * 24) pt(g.x + rnd(-20, 20), g.y + rnd(-7, 13), g.s + rnd(14, 56), rnd(-2, 2), rnd(1.5, 5), g.v * .5, rnd(1, 1.9), rnd(.05, .12), [1.3, .46, .16], 2, { g: -1.5 }); if (g.bs > 1 && g.bs < 5 || g.form === 'long') { g.nst -= dt; if (g.nst < 0) { g.nst = rnd(1.5, 2.9); strike((Math.random() < .5 ? -1 : 1) * rnd(24, 60), rnd(150, 230)); } } }
  }
  function INKC() { return [.055, .05, .07]; }

  /* —— 自动飞行：首页演示、开场俯冲、测试 —— 直接给出目标位置 */
  function auto(sk) {
    var g = G, tx = null, i, q, bd = 1e9; sk = sk === undefined ? 1 : sk;
    for (i = g.gi || 0; i < W.gold.length; i++) { q = W.gold[i]; if (!q.on || q.s < g.s + 5) continue; if (q.s > g.s + 60) break; if (q.s - g.s < bd) { bd = q.s - g.s; tx = q.x; } }
    if (sk > .7) W.rings.forEach(function (r) { if (r.on === 1 && r.s > g.s + 2 && r.s < g.s + 40) { tx = r.x; bd = r.s - g.s; } });
    if (tx === null) tx = W.cx(g.s + 34) + 13 * Math.sin(g.s * .03);
    if (g.bs === 2 && g.tgt) tx = g.tgt[0]; if (g.bs === 4 && g.tgt) tx = g.tgt[0];
    var h = 0, k; for (k = 2; k < 20; k += 3) h = Math.max(h, W.Hm(mix(g.x, tx, Math.min(1, k / 16)), g.s + k, 1.4) - Math.max(0, k - 12) * .5);
    var ty = h + 3.4 + (1 - sk) * 4; if (sk > .7) W.rings.forEach(function (r) { if (r.on === 1 && r.s > g.s && r.s < g.s + 30) ty = Math.max(h + 2, r.y); });
    if ((g.bs === 2 || g.bs === 4) && g.tgt) ty = Math.max(h + 2, g.tgt[1]);
    return [clamp(tx - W.cx(g.s), -38, 38), ty];
  }

  /* —— 一步 —— */
  function tick(dt) {
    var g = G, lv = W.lv, i, k, q, over = g.end > 0 || g.dead > 0, P = lv.pal; T += dt; g.time += dt;
    /* 天色 */
    if (!g.demo) { YH.daylight(lv, g.bs || lv.ride && g.s > W.BS ? .62 + .38 * clamp((g.s - W.BS) / (lv.boss.at * .72), 0, 1) : .62 * Math.min(1, g.s / W.BS)); g.stm += ((g.bs > 0 && g.bs < 5 || g.form === 'long' || g.act && g.act.nm === 'li' && g.act.ph === 3 ? 1 : 0) - g.stm) * Math.min(1, dt * (g.bs >= 5 ? 2.3 : 2.0)); g.ikn = (g.ikn === undefined ? 1 : g.ikn) + ((g.bs >= 5 ? 0 : 1 - ss(.04, .80, land())) - (g.ikn === undefined ? 1 : g.ikn)) * Math.min(1, dt * (g.bs >= 5 ? 1.6 : 1.2)); YH.inkish(lv.pal, g.ikn * (g.drain > 0 ? 1 - g.drain / 1.12 : 1)); YH.storm(lv, g.stm); P = lv.pal; YH.lit(P, (g.form === 'long' ? .42 * g.stm : 0) + g.ltn * g.stm * (g.form === 'long' ? .6 : 1)); var nt = P.night > .5 || g.stm > .5; if (nt !== g.nt) { g.nt = nt; document.body.className = nt ? 'nite' : ''; } }
    /* 夜里：灯在烧，越飞越暗，得去接孔明灯 */
    if (lv.lamp && !g.demo) lampT(dt, P);
    /* 玩法段落：轮到哪段就由哪段接管 */
    if (!g.demo && !over && !(g.intro > 0)) { if (!g.act && g.ai < W.acts.length && g.s >= W.acts[g.ai].a && W.acts[g.ai].t !== 'long') CT.begin(W.acts[g.ai].t); if (g.act) { var ga = g.act; ga.t += dt; var took = ACT[ga.nm].tick(ga, dt, P); if (g.act === ga && ga.done) { if (ACT[ga.nm].leave) ACT[ga.nm].leave(ga); g.act = null; } if (took) { restT(dt, P, ga); return; } } }
    /* 操作：摇杆推多少，鹤就往哪边飞；或者手指拖多少，鹤走多少 */
    var K = .078, moving = false;
    if (g.demo || g.intro > 0 || g.end > 0) {
      var au = auto(); if (g.intro > 0) { g.intro -= dt; au[1] = mix(au[1] + 2.5, 34, ss(.7, 2.5, g.intro)); if (g.drain > 0) g.drain = Math.max(0, 1.12 * ss(.25, 2.1, g.intro)); if (g.intro <= 0) { stick.dx = stick.dy = 0; g.drain = 0; g.gs = W.Hm(g.x, g.s + 8, 2.4); g.hc = Math.max(6, g.ty - g.gs); if (li === 0 && !SV.seen) say(PC ? '方向键飞行，空格泼彩' : SV.drag ? '按住拖动，手到哪，鹤到哪' : '按住屏幕，推动摇杆', 3.2); } }
      if (g.end > 0) au[1] += 6 + g.end * 5; g.ox += (au[0] - g.ox) * Math.min(1, dt * 3.2); g.ty += (au[1] - g.ty) * Math.min(1, dt * (g.intro > 0 ? 6 : 5));
    } else if (!g.dead) {
      var jo = CT.joy(dt), kb = CT.keyx() || CT.keyy(), gn = 0; for (k = 4; k < 34; k += 6) gn = Math.max(gn, W.Hm(g.x + g.vx * k / 60, g.s + k, 2.4) - Math.max(0, k - 10) * .5); g.gs += (gn - g.gs) * Math.min(1, dt * (gn > g.gs ? 6.5 : 2.4));
      if (SV.drag && !kb) { if (stick.on && (stick.dx || stick.dy)) { g.ox += stick.dx * K; g.ty -= stick.dy * K; g.moved = (g.moved || 0) + Math.abs(stick.dx) + Math.abs(stick.dy); } moving = stick.on; }
      else { moving = stick.on || !!kb; g.jx = (g.jx || 0) + (jo.x * 26 - (g.jx || 0)) * Math.min(1, dt * 9); g.jy = (g.jy || 0) + (jo.y * 18 - (g.jy || 0)) * Math.min(1, dt * 9); g.ox += g.jx * dt; g.hc = clamp(g.hc - g.jy * dt, 2.1, 46); if (moving) { g.moved = (g.moved || 0) + (Math.abs(jo.x) + Math.abs(jo.y)) * dt * 160; g.ty += (g.gs + g.hc - g.ty) * Math.min(1, dt * 12); } }
      stick.dx = stick.dy = 0;
      /* 松手会慢慢飞高：安全，但染不到山 */
      if (moving) g.free = 0; else { g.free = (g.free || 0) + dt; if (SV.drag) { if (g.free > .45) { var sf = W.Hm(g.x, g.s + 16, 3) + 15; if (g.ty < sf) g.ty += Math.min(sf - g.ty, 12 * dt); } } else { /* 松开摇杆：顺着山势飞，离山留出余地 */ if (g.free > .5 && g.hc < 9) g.hc += Math.min(9 - g.hc, 9 * dt); g.ty += (g.gs + g.hc - g.ty) * Math.min(1, dt * 7); } }
    } else g.ty = 0;
    g.ox = clamp(g.ox, -41, 41); g.ty = clamp(g.ty, 0, 60);
    /* 翻身 */
    if (g.rollC > 0) g.rollC -= dt; if (g.roll > 0) { g.roll -= dt; g.ox = clamp(g.ox + g.rollD * 17 * dt, -41, 41); }
    if (g.dash > 0) g.dash -= dt; if (g.inv > 0) g.inv -= dt; g.fl *= Math.exp(-dt * 5);
    /* 位置：很跟手的弹簧 */
    var tx = W.cx(g.s + 1.5) + g.ox, px = g.x, py = g.y, mvx = clamp((tx - g.x) * 12, -40, 40), mvy = clamp((g.ty - g.y) * 9, -21, 30);
    g.x += mvx * dt; g.y += (mvy + g.drift) * dt; g.drift *= Math.exp(-dt * 1.6); if (g.drift > 1) g.ty = Math.max(g.ty, g.y);
    var tv = lv.V + (g.dash > 0 ? 11 : 0) + (g.bs === 5 ? -4 : 0); g.v += (-(g.y - py) / dt * .20 + (tv - g.v) * (g.dash > 0 ? 2 : .9)) * dt; g.v = clamp(g.v, lv.V * .84, lv.V + 13); if (g.dead > 0) g.v *= 1 - dt * .7;
    var ps = g.s; g.s += g.v * dt;
    /* 地面：缓坡会把鹤托起来，陡崖会撞上 */
    var gr = W.H(g.x, g.s), cl = g.y - gr;
    if (g.dead > 0) { if (cl < .8) g.y = gr + .8; g.dead += dt; if (g.dead > 1.7 && !g.shown) { g.shown = 1; finish(false); } }
    else if (cl < 3.6) { var lift = Math.min(3.6 - cl, (g.dash > 0 || g.inv > 0 || g.demo || g.intro > 0 || g.end > 0 ? 80 : 22 + lv.cush) * dt * clamp((3.6 - cl) / 2.4, 0, 1)); g.y += lift; if (g.ty < g.y) g.ty = g.y; cl = g.y - gr; if (cl < -1.5) { if (g.inv > 0 || g.dash > 0 || over || g.demo || g.intro > 0) { g.y = gr + 1; } else crash(gr); } }
    if (!g.dead) { var fl2 = W.H(g.x, g.s) + 2.2; if (g.ty < fl2) g.ty = fl2; }
    cl = g.y - W.H(g.x, g.s); g.cl = cl;
    g.vx += ((g.x - px) / dt - g.vx) * Math.min(1, dt * 14); g.vy += ((g.y - py) / dt - g.vy) * Math.min(1, dt * 12);
    var rvx = g.vx - (W.cx(g.s + 2) - W.cx(g.s)) / 2 * g.v * .5; g.yaw += (Math.atan2(g.vx, g.v) * .8 - g.yaw) * Math.min(1, dt * 11); g.pitch += (Math.atan2(g.vy, g.v) - g.pitch) * Math.min(1, dt * 10); g.bank += (clamp(rvx * .040, -1.05, 1.05) - g.bank) * Math.min(1, dt * 7);
    var eff = clamp(.40 + g.pitch * 1.4 + (lv.V - g.v) * .04, .08, 1); g.am += (eff * .75 - g.am) * dt * 4; g.ph += dt * (3.8 + eff * 7); g.spr += ((g.pitch < -.22 || g.dash > 0 ? .2 : 1) - g.spr) * dt * 6;

    /* 着色：越贴山，笔越宽 */
    var close = ss(11, 3, cl), playing = !over && !(g.intro > .5);
    if (playing || g.demo) {
      var rad = 6.4 + close * 5.4 + g.fk.length * .95 + Math.min(g.combo, 12) * .16 + (g.dash > 0 ? 6 : 0), n = 0;
      if ((g.odd = !g.odd)) {
        n = paint(g.x + g.vx * .20, g.y + g.vy * .12, g.s + 8.5, rad); if (g.pen.shuang) n += paint(2 * W.cx(g.s + 8) - g.x, g.y, g.s + 8.5, rad * .92);
        g.flow += n; g.score += n * (1 + g.combo * .25); if (n > 2) { g.cT = 1.25; charge(dt * 2 * (2.2 + close * 8)); }
      }
      if (g.flow > 380 + g.combo * 70) { g.flow = 0; g.combo++; g.best = Math.max(g.best, g.combo); if (!g.demo) { A.fx('combo', Math.min(9, g.combo)); combo(); } }
      if (g.combo || g.flow) { if (g.bs < 2) g.cT -= dt; if (g.cT < 0) { if (g.combo > 2 && !g.demo) A.fx('break'); g.combo = 0; g.flow = 0; combo(); } }
      if (cl < rad && Math.random() < dt * (24 + close * 46)) { var sd = Math.random() < .5 ? -1 : 1, co = [P.blue, P.green, P.green, P.gold][Math.random() * 4 | 0], wd = rnd(.4, 1.5) * sd; pt(g.x + wd, g.y - .1, g.s + .3, g.vx * .5 + rnd(-1, 1), rnd(-2, .5), g.v * .6 + rnd(-1, 1), rnd(.5, .9), rnd(.06, .15), co, co === P.gold ? 2 : 1); }
      /* 擦着山飞：火星四溅，彩墨攒得飞快 */
      if (cl < 3.5 && !g.demo) { g.skim += dt; if (Math.random() < dt * 34) pt(g.x + rnd(-1.3, 1.3), g.y - 1.0, g.s + .6, rnd(-5, 5), rnd(1, 6), g.v * .5, rnd(.25, .5), rnd(.12, .24), P.gold, 2, { g: 12 }); } else g.skim = 0;
      if (g.pen.feibai) { if (cl > 11) g.fb = Math.min(1, g.fb + dt * .75); else if (cl < 4.6 && g.fb > .3) { wave(g.x, g.s + 12, 14 + 26 * g.fb); burst(g.x, g.y, g.s + 2, 26, 16, [P.blue, P.green, [1, 1, 1]], 1, .18, { up: 3, fw: g.v * .8 }); A.fx('ring'); g.shake = .5; g.fb = 0; say('飞白', .7); } }
      if (g.pen.huifeng) { g.hfT -= dt; if (g.hfT < 0 && Math.abs(rvx) > 17) { if (g.lvx * rvx < 0) { g.hfT = .75; wave(g.x + Math.sign(g.lvx) * 13, g.s + 11, 17); burst(g.x + Math.sign(g.lvx) * 3, g.y, g.s + 2, 16, 13, [P.blue, P.green], 1, .16, { fw: g.v * .8 }); A.fx('roll'); } g.lvx = rvx; } }
    }
    wavesT(dt); goldT(P); ringsT(ps, dt, P); lostT(P);
    if (!g.demo) fxTick(dt); g.ink -= dt; storms(dt, P, playing); crows(dt, P, playing);
    /* 风柱 */
    W.therm.forEach(function (q) { if (Math.abs(q.s - g.s) < q.r + 2 && Math.hypot(q.x - g.x, q.s - g.s) < q.r + 1.5) { if (g.drift < 4 && !g.demo) A.fx('lift'); g.drift = Math.min(17, g.drift + dt * 44); g.v = Math.min(lv.V + 13, g.v + dt * 12); g.cT = Math.max(g.cT, 1.6); } });
    if (g.dr && !g.demo) dragon(dt, P);
    if (g.demo && cam) { /* 首页：点了睛的龙盘在画面左上 */ var D = g.dr, fh = Math.cos(cam.pt), fx = Math.sin(cam.yw) * fh, fy = Math.sin(cam.pt), fs = Math.cos(cam.yw) * fh, fl0 = 1 / 66; D.coil = D.coilT = D.turn = D.live = D.eye = 1; D.jawT = .20 + .14 * Math.sin(T * .8); D.cx = cam.x + fx / fl0 - 4.6 * fs / fh; D.fix = cam.y + fy / fl0 + 11.5 + .5 * Math.sin(T * .9); D.place(g.s + cam.s + fs / fl0 + 4.6 * fx / fh, T, dt, [D.cx - 9 + 4 * Math.sin(T * .5), g.y, -g.s]); g.dcx = 1; }
    /* 选笔法 */
    if (!g.demo && playing && !g.picked && g.s > W.pick && ST === 'play') { g.picked = 1; pick(); }

    flockT(dt, eff); partsT(dt, P);
    /* 到卷尾 */
    if (!g.end && !g.dead && g.s > W.L - 14) { if (g.demo) g.reset = 1; else wrap(); }
    if (g.end > 0) { g.end += dt; if (g.end > (g.eyeOK ? 5.4 : 2.0) && !g.shown) { if (li === 5) { g.shown = 1; nextLap(); } else { g.shown = 1; finish(true); } } }
    if (g.tipS && !g.act && !g.bs) { g.tipS = 0; if (!SV.spl) say('彩墨满了，点泼彩', 60); }
    if (!g.demo && playing && li === 0 && !SV.seen) teach();
    A.heat(g.demo ? .3 : g.bs ? .95 : clamp(.14 + g.combo * .09, 0, 1)); A.wind(clamp((g.v - 18) / 30, .05, 1) * (g.demo ? .25 : .7));
  }
  /* 段落接管时，世界里其余的事照常走 */
  function restT(dt, P, a) { var g = G; g.odd2 = !g.odd2; wavesT(dt); lostT(P); fxTick(dt); g.ink -= dt; flockT(dt, .6, ACT[a.nm].histY ? ACT[a.nm].histY(a) : undefined); partsT(dt, P); if (g.combo && (g.cT -= dt) < 0) { g.combo = 0; g.flow = 0; } A.heat(a.nm === 'long' ? .95 : a.nm === 'li' ? .55 : .2); A.wind(clamp((g.v - 18) / 30, .03, 1) * .7); }
  /* 夜灯 */
  function lampT(dt, P) {
    var g = G, d = 0, i, q; if (!(g.intro > 0) && !g.lampK && !(g.act && g.act.nm === 'xing')) g.lamp = Math.max(0, g.lamp - dt / 13); if (g.bs) g.lamp += (1 - g.lamp) * dt * 1.5; d = 1 - Math.pow(g.lamp, .75); g.dk = (g.dk === undefined ? d : g.dk + (d - g.dk) * Math.min(1, dt * 2.4)); d = g.dk * ss(150, 330, g.s) * (1 - g.stm);
    P.fogD *= 1 - .74 * d; ['pap', 'pap2', 'fog', 'key', 'amb'].forEach(function (k) { for (i = 0; i < 3; i++) P[k][i] *= 1 - (k === 'key' || k === 'amb' ? .34 : .62) * d; });
    if (g.lamp < .22 && !g.lw && !g.bs && g.s > 330) { g.lw = 1; say('灯快灭了，去接孔明灯', 1.8); } if (g.lamp > .4) g.lw = 0;
    for (i = 0; i < W.lamps.length; i++) { q = W.lamps[i]; q.t += dt; if (q.on && Math.abs(q.s - g.s) < 3 && Math.hypot(q.x - g.x, q.y - g.y) < 5) { q.on = 0; q.t = 0; g.lamp = Math.min(1, g.lamp + .55); g.lampN = (g.lampN || 0) + 1; g.score += 400; charge(16); wave(q.x, q.s + 6, 26); burst(q.x, q.y, q.s, 26, 11, [[1, .72, .32], P.gold], 2, .34, { g: -2, up: 3, fw: g.v * .8 }); g.fl = .6; A.fx('lamp'); say('续上灯', .8); } }
  }
  function wavesT(dt) {
    var g = G, i, q;
    for (i = g.waves.length - 1; i >= 0; i--) {
      q = g.waves[i]; q.r += dt * (q.m > 30 ? 74 : 56); var nn = paint(q.x, 0, q.s, Math.min(q.r, q.m), true); g.score += nn * (1 + g.combo * .25); g.pul = [q.x, q.s, q.r]; if (nn) g.cT = Math.max(g.cT, 1.25);
      if (q.r > q.m) { g.waves.splice(i, 1); g.pul = [0, 0, 0]; }
    }

  }
  function goldT(P) {
    var g = G, i, q, k;
    /* 金粉 */
    for (i = g.gi || 0; i < W.gold.length; i++) {
      q = W.gold[i]; if (q.s < g.s - 6) { if (q.on && q.on !== 2) g.goldC = 0; g.gi = i + 1; continue; } if (q.s > g.s + 5) break; if (!q.on) continue;
      var dx = q.x - g.x, dy = q.y - g.y, ds = q.s - g.s; if (dx * dx + dy * dy * .7 + ds * ds < 12) {
        q.on = 0; g.goldN++; g.goldC++; charge(3.6); g.score += 40; g.cT = Math.max(g.cT, 1.25); burst(q.x, q.y, q.s + 1, 5, 4, [P.gold], 2, .22, { g: 4, fw: g.v * .7 }); if (!g.demo) A.fx('gold', q.n);
        if (g.pen.jinxian && g.goldC >= 5) { g.goldC = 0; for (k = i - 5; k < Math.min(W.gold.length, i + 7); k++) { var gq = W.gold[k]; if (gq && Math.abs(gq.s - q.s) < 45) wave(gq.x, gq.s, 13); } A.fx('ring'); say('金线', .7); }
      }
    }
  }
  function ringsT(ps, dt, P) {
    var g = G, lv = W.lv;
    /* 墨圈 */
    W.rings.forEach(function (q) {
      if (q.on === 1 && ps < q.s && g.s >= q.s) {
        if (Math.hypot(g.x - q.x, g.y - q.y) < q.r * 1.12) { q.on = 2; q.t = 0; g.rings++; charge(li === 0 && !g.spl ? 60 : 16); g.score += 300; g.cT = Math.max(1.25, g.cT); g.fl = .5; wave(q.x, q.s + 5, 24); g.v = Math.min(lv.V + 13, g.v + 5); if (g.pen.chuanyun) { g.dash = 2; A.fx('lift'); } burst(g.x, g.y, g.s + 2, 26, 11, [P.gold, P.green, P.blue], 1, .2, { g: 8, fw: g.v * .8 }); if (!g.demo) { A.fx('ring'); say(g.pen.chuanyun ? '穿云' : '穿圈', .7); } }
        else q.on = 0;
      } if (q.on !== 1) q.t += dt;
    });
  }
  function lostT(P) {
    var g = G;
    /* 救鹤 */
    W.lost.forEach(function (q) {
      if (!q.on || q.s < g.s - 40 || q.s > g.s + 90) return; var id = (q.s | 0) * W.NX + (q.x + 80 | 0);
      if (W.mask[id] > 110) { q.on = 0; burst(q.x, q.y + .5, q.s, 18, 6, [[1, 1, .97], P.gold], 3, .16, { g: 3 }); addF(q); g.score += 500; g.saved = (g.saved || 0) + 1; if (!g.demo) { A.fx('join'); say('救回一只鹤，笔更宽了', 1.5); } }
    });
  }
  function flockT(dt, eff, hy) {
    var g = G;
    /* 鹤群跟随 */
    g.hist.unshift([g.x, hy === undefined ? g.y : hy, g.s, g.yaw, g.pitch, g.bank, g.time]); while (g.hist.length > 2 && g.time - g.hist[g.hist.length - 1][6] > 1.3) g.hist.pop();
    g.fk.forEach(function (f, k) {
      if (hy !== undefined) { /* 主角在水里：鹤群飞在前头引路 */ var fs0 = g.s + 9 + k * 4, sd0 = k % 2 ? 1 : -1, ax = W.rc(fs0) + sd0 * (3.6 + 2.2 * ((k >> 1) + 1)), ay = Math.max(hy - 1.2 + (k % 3) * .8 + .4 * Math.sin(T * 1.3 + k * 2), W.H(ax, fs0) + 3), k9 = Math.min(1, dt * 2.6); f.s += g.v * dt; f.x += (ax - f.x) * k9; f.y += (ay - f.y) * k9; f.s += (fs0 - f.s) * k9; f.yaw *= 1 - dt * 3; f.pitch *= 1 - dt * 3; f.bank += (clamp((ax - f.x) * .12, -.5, .5) - f.bank) * dt * 4; f.ph += dt * 6; f.j = Math.min(1, f.j + dt * .55); return; }
      var sl = slot(k), h = back(sl[1] / Math.max(12, g.v)), tx = h[0] + Math.cos(h[3]) * sl[0], ts = h[2] + Math.sin(h[3]) * sl[0], ty = h[1] + sl[2] + .35 * Math.sin(T * 1.3 + k * 2), ke = 9;
      if (f.at) { if (f.at.dead || f.at.s < g.s - 2) f.at = null; else { tx = f.at.x; ty = f.at.y; ts = f.at.s; ke = 7; } }
      f.j = Math.min(1, f.j + dt * .55); if (f.j < 1) { ke = mix(1.6, 9, f.j * f.j); f.s += g.v * dt * .9; }
      var gd = W.H(f.x, f.s) + 1.3; f.x += (tx - f.x) * Math.min(1, dt * ke); f.y += (Math.max(ty, gd) - f.y) * Math.min(1, dt * ke * 1.2); f.s += (ts - f.s) * Math.min(1, dt * ke);
      f.yaw += (h[3] - f.yaw) * dt * 7; f.pitch += (h[4] - f.pitch) * dt * 6; f.bank += (h[5] - f.bank) * dt * 6; f.ph += dt * (4.4 + eff * 6 + (k % 3) * .25);
      if (f.at && Math.hypot(f.x - f.at.x, f.y - f.at.y, f.s - f.at.s) < 2.4) { kill(f.at); f.at = null; }
    });

  }
  function partsT(dt, P) {
    var g = G, lv = W.lv, i, q;
    /* 粒子推进 */
    for (i = g.pts.length - 1; i >= 0; i--) { q = g.pts[i]; q.l -= dt; if (q.l <= 0) { g.pts.splice(i, 1); continue; } q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.s += q.vs * dt; q.r += q.w * dt; if (q.k === 1 && q.y < W.H(q.x, q.s)) q.l = Math.min(q.l, .05); }
    if (Math.random() < dt * 8) pt(g.x + rnd(-14, 14), g.y + rnd(2, 10), g.s + rnd(20, 46), rnd(-2.5, -.5), rnd(-1.6, -.4), rnd(-3, 1), rnd(3, 5), rnd(.10, .17), lv.leaf[1] > lv.leaf[0] ? P.leafB : [.98, .82, .84], 3, { g: 0, a: .9 });
    if ((g.dash > 0 || g.skim > .1) && Math.random() < dt * 16) { var an2 = Math.random() * 6.28, r3 = rnd(6, 12); pt(g.x + Math.cos(an2) * r3, g.y + Math.sin(an2) * r3 * .45 - 1, g.s + rnd(8, 22), 0, 0, -8, .4, .045, P.night > .5 ? [.8, .9, 1] : [1, .98, .9], 7, { g: 0, a: .34 }); }
    g.shake *= Math.exp(-dt * 6); if (g.jump > 0) g.jump -= dt; g.white = (g.white || 0) * Math.exp(-dt * 6); g.hurt = (g.hurt || 0) * Math.exp(-dt * 3);
    if ((g.gt = !g.gt)) grow(dt * 2);

  }
  function wrap() { var g = G; g.end = .001; if (g.dr && g.bs < 5 && g.bs > 0 && !g.eyeOK) say('墨龙逃走了', 1.6); else if (pct() >= GR[2][0]) A.fx('win'); }
  function addF(q) { if (G.fk.length < MAXF) G.fk.push(mkF(G.fk.length, q)); flock(); }
  function charge(v) { var g = G; if (g.gauge >= 100) return; g.gauge = Math.min(100, g.gauge + v); if (g.gauge >= 100 && !g.demo) { A.fx('full'); g.tipS = 1; } }
  function splash() {
    var g = G; if (!g || g.gauge < 100 || ST !== 'play' || g.end || g.dead || g.intro > 0) return; g.gauge = 0; g.spl = 1; SV.spl = 1; gaugeUI();
    wave(g.x, g.s + 22, 50, 3); g.slow = .40; g.shake = .9; g.fl = .8; g.white = .22; g.inv = Math.max(g.inv, 1); g.cT = 2; g.v = Math.min(W.lv.V + 13, g.v + 5);
    var c = W.lv.pal; burst(g.x, g.y, g.s + 3, 110, 27, [c.blue, c.green, c.gold, c.green, c.blue], 1, .20, { g: 17, up: 5, fw: g.v }); burst(g.x, g.y, g.s + 2, 26, 18, [c.gold], 2, .34, { g: 6, fw: g.v });
    for (var k = 0; k < 12; k++) { var an = k / 12 * 6.28; pt(g.x + Math.cos(an) * 2, g.y - 1, g.s + 8 + Math.sin(an) * 2, Math.cos(an) * 22, rnd(-3, 3), g.v * 1.2 + Math.sin(an) * 22, rnd(.6, 1.0), 2.6, k % 2 ? c.blue : c.green, 6, { g: 1, a: .50, gr: 2.6 }); }
    g.crows.forEach(function (q) { if (!q.dead && q.s < g.s + 75) kill(q); }); g.orbs.forEach(function (o) { if (o.s < g.s + 60) o.dead = 1; });
    shock(g.x, g.y, g.s + 12, .07, .8, 1.4); A.fx('splash'); say('泼彩', .9);
  }
  function roll(dir) {
    var g = G; if (!g || ST !== 'play' || g.rollC > 0 || g.end || g.dead || g.intro > 0) return; g.rollD = dir || (Math.abs(g.vx) > 2 ? Math.sign(g.vx) : (g.ox > 0 ? -1 : 1)); g.roll = .40; g.rollC = 1.15; g.inv = Math.max(g.inv, .42); g.tut.roll = 1; A.fx('roll');
    var near = false; g.crows.forEach(function (q) { if (!q.dead && q.s - g.s < 20 && q.s > g.s - 1 && Math.hypot(q.x - g.x, q.y - g.y) < 7) near = true; }); g.orbs.forEach(function (q) { if (!q.dead && q.s - g.s < 24 && q.s > g.s - 1 && Math.hypot(q.x - g.x, q.y - g.y) < 6) { near = true; q.ok = 1; } });
    if (near) { g.slow = .34; g.dodges++; g.score += 250; charge(14); g.fl = .35; A.fx('dodge'); say('漂亮', .7); }
    var c = W.lv.pal; for (var i = 0; i < 12; i++) pt(g.x, g.y, g.s, rnd(-6, 6), rnd(-6, 6), g.v * .8, .45, .16, i % 2 ? [1, 1, .97] : c.gold, i % 2 ? 3 : 2, { g: 0 });
  }
  function crash(gr) {
    var g = G; g.combo = 0; g.flow = 0; combo(); g.shake = 1.1; g.hurt = .8;
    burst(g.x, g.y + 1, g.s, 22, 9, [[1, 1, .97], [.15, .15, .18]], 3, .17, { g: 5, up: 4 }); burst(g.x, g.y + 1, g.s, 16, 8, [W.lv.pal.ink], 1, .3, { g: 10, up: 3 }); A.fx('hit');
    if (g.fk.length) { var f = g.fk.pop(); burst(f.x, f.y, f.s, 12, 6, [[1, 1, .97]], 3, .15, { g: 3 }); say('撞山了，一只鹤飞散', 1.3); flock(); }
    else { g.dead = .001; say('笔断了', 1.6); return; }
    var top = 0, k; for (k = 0; k < 16; k += 2) top = Math.max(top, W.Hm(g.x, g.s + k, 3)); g.y = Math.max(g.y, gr + .6); g.ty = Math.min(58, top + 5); g.hc = Math.max(g.hc, 5); g.v = W.lv.V * .85; g.inv = 1.7; g.drift = 0; g.jump = 1;
  }
  function inked(t) { var g = G; g.ink = 1.4; g.gauge = Math.max(0, g.gauge - 25); g.combo = 0; g.flow = 0; combo(); gaugeUI(); g.shake = .6; g.hurt = 1; A.fx('ink'); say(t, 1.2); }

  /* —— 墨云 —— */
  function storms(dt, P, playing) {
    var g = G; W.storms.forEach(function (q) {
      if (q.s < g.s - 60 || q.s > g.s + 300) return; q.x = q.x0 + q.am * Math.sin(T * q.sp + q.ph); q.y = W.Hm(q.x, q.s, 4) * .5 + 15 + 1.5 * Math.sin(T * .9 + q.ph);
      if (Math.abs(q.s - g.s) < 90) { var a = Math.random() * 6.28, r = Math.random() * 9, cxx = Math.round(q.x + Math.cos(a) * r + 80), cs = Math.round(q.s + Math.sin(a) * r), e, f; for (e = -2; e <= 2; e++) for (f = -2; f <= 2; f++) { var id = (cs + e) * W.NX + cxx + f; if (cxx + f >= 0 && cxx + f < W.NX && cs + e >= 0 && W.hit[id]) { W.hit[id] = 0; if (W.h[id] > .3 && Math.abs(cxx + f - 80 - W.cx(cs + e)) < W.band && cs + e < W.BS && cs + e >= 20) G.cells--; } } }
      if (g.ink < 0 && playing && g.inv <= 0 && g.dash <= 0 && Math.hypot(q.x - g.x, (q.y - g.y) * 1.25, q.s - g.s) < q.r + .6) inked('沾了墨，连笔断了');
    });
  }
  /* —— 墨鸦：迎面扑来，翻身或泼彩可以撞散 —— */
  function crows(dt, P, playing) {
    var g = G, i, q, k;
    W.crows.forEach(function (c) { if (c.on && g.s > c.s - 92 && playing && !g.bs) { c.on = 0; A.fx('caw'); if (!g.tut.roll) { say('墨鸦来了，点翻身撞散它们', 2.4); g.tut.warn = 1; } for (k = 0; k < c.n; k++) g.crows.push({ x: g.x + (k - (c.n - 1) / 2) * 4.2 + rnd(-1, 1), y: Math.max(g.y + rnd(1, 5), W.Hm(g.x, g.s + 80, 3) + 6), s: g.s + 84 + k * 5, ph: Math.random() * 6, b: 0, w: Math.random() * 6 }); } });
    for (i = g.crows.length - 1; i >= 0; i--) {
      q = g.crows[i]; if (q.dead || q.s < g.s - 14) { g.crows.splice(i, 1); continue; }
      q.ph += dt * 13; q.s -= 9 * dt; var d = q.s - g.s; if (d > 7) { var hx = clamp((g.x + Math.sin(T * 2 + q.w) * 2.4 - q.x) * 1.5, -10, 10), hy = clamp((g.y - q.y) * 1.6, -9, 9); q.x += hx * dt; q.y += hy * dt; q.b += (hx * .07 - q.b) * dt * 5; } q.y = Math.max(q.y, W.H(q.x, q.s) + 1.6);
      if (Math.random() < dt * 9) pt(q.x, q.y, q.s, rnd(-1, 1), rnd(-1, 1), 3, .5, .35, INKC(), 6, { g: 0, a: .5, gr: 1 });
      var r = Math.hypot(q.x - g.x, q.y - g.y, d);
      if ((g.roll > 0 && r < 6.2) || (g.dash > 0 && r < 5)) kill(q); else if (r < 1.9 && playing && g.inv <= 0 && g.ink < 0) { q.dead = 1; inked('被墨鸦撞了，连笔断了'); }
      if (g.pen.hezhen && !q.at && d < 42 && d > 4) { for (k = 0; k < g.fk.length; k++) if (!g.fk[k].at && g.fk[k].j >= 1) { g.fk[k].at = q; q.at = 1; break; } }
    }
  }
  function kill(q) { if (q.dead) return; var g = G, c = W.lv.pal; q.dead = 1; g.kills++; g.score += 150; charge(9); burst(q.x, q.y, q.s, 20, 13, [c.blue, c.green, c.gold], 1, .17, { g: 10, fw: g.v * .8 }); burst(q.x, q.y, q.s, 6, 8, [c.gold], 2, .3, { g: 4, fw: g.v * .8 }); wave(q.x, q.s + 6, 13); A.fx('kill', g.kills); g.cT = Math.max(g.cT, 1.25); }

  /* 登场走的路，和它藏身的云堆 */
  function gate() {
    var g = G, D = g.dr; D.setPath([[-3, -26, 132], [-1, -4, 116], [0, 13, 99], [0, 14, 66], [0, 11.5, 40], [.5, 9.5, 24], [7, 9, 12], [14.5, 11, -4], [10, 16, -20], [-5, 19, -23], [-16, 17, -6], [-16, 15, 22], [-9, 17, 54], [-3, 16, 100]]);
    g.bank2 = [[-13, 3, 88, 9, 1, 1], [12, 2, 90, 9, 0, -1], [0, 14, 91, 10.5, 1, -1], [-20, 11, 94, 8.5, 0, 1], [20, 13, 95, 8.5, 1, 1], [-8, 21, 93, 8, 0, -1], [9, 22, 92, 7.5, 2, 1], [1, 3, 85, 7.5, 0, 1], [-25, 0, 96, 7, 2, 1], [25, 1, 97, 7, 2, -1]].map(function (q) { return [D.px + (W.cx(g.s + q[2]) - W.cx(g.s)) * .32 + q[0], D.py + q[1], g.s + q[2], q[3], q[4], q[5], q[0], q[1] - 13]; });
  }
  /* —— 墨龙：现身、追鳞、反扑、点睛 —— */
  function dragon(dt, P) {
    var g = G, D = g.dr, B = W.lv.boss, k; g.tgt = null;
    D.ps = g.s; D.px = D.px === undefined ? g.x : D.px + (g.x - D.px) * Math.min(1, dt * 1.6); D.py = D.py === undefined ? g.y : D.py + (Math.max(g.y, 6) - D.py) * Math.min(1, dt * (g.bs === 1 ? 1.5 : .9));
    if (D.tease) { /* 开场：从身侧掠到远处，把颜色一路吸走 */
      if (D.tease === 1) { if (!D.pt) { D.setPath([[26, 8, -34], [19, 3, -4], [12, -5, 22], [0, -10, 42], [-10, -10, 62], [-11, -5, 86], [-1, 4, 112], [9, 14, 146], [4, 30, 200], [-10, 52, 290]]); D.first = 1; } D.hd = 26 + 285 * Math.pow(clamp((2.62 - g.intro) / 2.8, 0, 1), 1.12); if (!D.rr && g.intro < 2.35) { D.rr = 1; A.fx('roar'); g.shake = .5; } D.jawT = .30; D.place(g.s, T, dt); if (g.intro < -.2 || g.intro === 0 || g.time > 3.4) { D.tease = 0; D.first = 1; D.pt = null; D.pw = 0; } }
      return;
    }
    if (!g.bs) {
      if (g.s < W.BS || g.end || g.dead || W.lv.ride) return; g.bs = 1; g.bT = 0; g.hit = 0; D.first = 1; g.rel = 100; g.ev = 0; g.nst = 2;
      gate(); if (R.rs > PF.boss) setQ(PF.boss); Q.up = 60; Q.bad = 0;
      combo(); D.hd = 0; A.boss(1); g.shake = .4; say('墨龙来了', 1.3); bossUI(); W.scale = []; for (k = 0; k < B.need; k++) W.scale.push({ u: .80 - .62 * k / Math.max(1, B.need - 1), st: 0, t: 0 });
    }
    g.bT += dt;
    if (g.bs === 1) { /* 云里亮起两只眼，三道雷，撞破云扑到脸前吼一声，再绕身一圈游向前方 */
      var bt = g.bT, kp = function (n) { return D.pt[n * 14][3]; }, K2 = kp(2), K5 = kp(5), eo = function (u) { u = 1 - clamp(u, 0, 1); return 1 - u * u * u; };
      D.hd = bt < 1.15 ? K2 - 5 + 5 * bt : bt < 1.85 ? mix(K2 + .75, K5, eo((bt - 1.15) / .70)) : bt < 2.75 ? K5 + 2.6 * (bt - 1.85) : mix(K5 + 2.34, D.pl, Math.pow(ss(2.75, 5.0, bt), .92));
      D.ps = g.s + (bt < 1.15 ? 0 : 0); D.turn = 1 - ss(2.75, 3.05, bt); D.jawT = bt > 1.62 && bt < 2.72 ? .92 : .14; D.place(g.s + g.rel, T, dt, [g.x * .5 + D.px * .5, g.y + 2.5, -g.s]);
      if (g.ev === 0 && bt > .12) { g.ev = 1; strike(-30, 190); } if (g.ev === 1 && bt > .62) { g.ev = 2; strike(34, 170); }
      if (g.ev === 2 && bt > 1.13) { g.ev = 3; strike(4, 128, .95); var h0 = D.head; shards(h0[12], h0[13], -h0[14] - 8, 12, 34, 6); shock(h0[12], h0[13], -h0[14], .05, .8, 1.3, 0); A.fx('boom'); g.shake = .8; }
      if (g.ev === 3 && bt > 1.74) { g.ev = 4; A.fx('roar'); g.shake = 1.5; var h1 = D.head, mo = [h1[12] + D.f[0] * 6, h1[13] + D.f[1] * 6, -(h1[14] + D.f[2] * 6)]; shock(mo[0], mo[1], mo[2], .085, .9, 1.5); for (k = 0; k < 46; k++) { var a0 = rnd(0, 6.28), r0 = rnd(3, 13); pt(mo[0] + Math.cos(a0) * r0 * .4, mo[1] + Math.sin(a0) * r0 * .4, mo[2] + rnd(-2, 10), Math.cos(a0) * r0 * 1.6, Math.sin(a0) * r0 * 1.6, g.v - rnd(46, 92), rnd(.3, .6), .05, [1, .93, .86], 7, { g: 0, a: .55 }); } }
      if (g.ev >= 4 && bt < 2.72) { D.jaw += .05 * Math.sin(T * 74); D.head[12] += .16 * Math.sin(T * 61); D.head[13] += .13 * Math.sin(T * 83); g.shake = Math.max(g.shake, .55); g.rg = (g.rg || 0) - dt; if (g.rg < 0) { g.rg = .13; var h2 = D.head, m2 = [h2[12] + D.f[0] * 6.5, h2[13] + D.f[1] * 6.5 - 1.5, -(h2[14] + D.f[2] * 6.5)]; pt(m2[0], m2[1], m2[2], 0, 0, g.v - 9, .62, 1.5, [1, .82, .72], 14, { g: 0, w: 0, gr: 13, a: .42 }); for (k = 0; k < 9; k++) { var a2 = rnd(0, 6.28); pt(m2[0], m2[1], m2[2], Math.cos(a2) * rnd(9, 24), Math.sin(a2) * rnd(7, 18), g.v - rnd(40, 84), rnd(.3, .55), .05, [1, .93, .86], 7, { g: 0, a: .5 }); } } }
      if (g.ev === 4 && bt > 2.02) { g.ev = 5; shock(D.head[12], D.head[13], -D.head[14], .06, .9, 1.4); } if (g.ev === 5 && bt > 2.3) { g.ev = 6; g.shake = Math.max(g.shake, .9); shock(D.head[12], D.head[13], -D.head[14], .045, .9, 1.4); }
      if (Math.random() < dt * 20) { var e = D.at(Math.random() * D.need); if (e[2] > g.s + 16) pt(e[0], e[1], e[2], rnd(-3, 3), rnd(-2, 3), g.v * .8, 1.1, 1.5, INKC(), 6, { g: 0, a: .42, gr: 1.5 }); }
      if (bt > 5.0) { g.bs = 2; g.bT = 0; D.turn = 0; D.jawT = .12; D.lift = 0; if (li === 0) say('贴着龙身飞，撞亮金鳞', 2.6); }
    } else if (g.bs === 2) { /* 三五片金鳞从尾到头依次掠过 */
      D.pw = Math.max(0, 1 - ss(0, 1.5, g.bT));       g.rel -= dt * (YH.DLEN * .62 / B.need / 2.35) ; if (g.rel > YH.DLEN * .80 + 3) g.rel -= dt * 13; D.place(g.s + g.rel, T, dt); var left = 0;
      W.scale.forEach(function (q, i) {
        q.t += dt; var p = pos(D, q.u); p[0] += (i % 2 ? -1 : 1) * 2.6; q.p = p; var d = p[2] - g.s; if (q.st === 0) { left++; if (!g.tgt && d > -1) g.tgt = p;
          if (Math.abs(d) < 2.6 && Math.hypot(p[0] - g.x, p[1] - g.y) < 3.7) { q.st = 1; q.t = 0; g.hit++; g.score += 800; charge(20); A.fx('scale', g.hit); g.fl = .5; g.shake = .6; wave(p[0], p[2] + 8, 34); shock(p[0], p[1], p[2], .040, .6, 1.2); var nx = W.scale[i + 1]; if (nx && nx.p) bolt(p, nx.p, .20, [1, .72, .22], .55, 1); A.fx('boom'); burst(p[0], p[1], p[2], 40, 17, [P.gold, P.blue, P.green], 1, .2, { g: 8, fw: g.v }); burst(p[0], p[1], p[2], 16, 12, [P.gold], 2, .4, { g: 3, fw: g.v }); say(g.hit === B.need ? '金鳞全亮' : '点亮金鳞', .8); bossUI(); }
          else if (d < -4) { q.st = 2; A.fx('break'); bossUI(); } }
      });
      for (k = 0; k < D.seg.length; k++) { var u = 1 - 0, want = 0; W.scale.forEach(function (q, i) { if (q.st === 1 && Math.abs((k + .5) / D.need * .86 + .06 - q.u) < .5 / D.need + .06) want = 1; }); D.seg[k] += (want - D.seg[k]) * Math.min(1, dt * 4); } D.sync();
      if (!left || g.rel < 3) { g.bs = 3; g.bT = 0; g.shots = 0; g.orbs = []; }
    } else if (g.bs === 3) { /* 回头盘身，吐墨 */
      D.coilT = 1; D.cx += (W.cx(g.s + g.rel) + (g.x - W.cx(g.s)) * .45 - D.cx) * Math.min(1, dt * (g.bT < .1 ? 9 : 1.6)); g.rel += (42 - g.rel) * Math.min(1, dt * 1.9); D.turn = Math.min(1, D.turn + dt * 1.1); D.place(g.s + g.rel, T, dt, [g.x, g.y, -g.s]);
      var iv = 1.25, st = 1.15 + g.shots * iv; D.jawT = g.bT > st - .45 && g.shots < B.shot ? .55 : .12;
      if (g.shots < B.shot && g.bT > st) { g.shots++; A.fx('spit'); if (g.shots === 1 && li === 0) say('它吐墨了，翻身躲开', 1.8); var h = D.head, m = [h[12] + D.f[0] * 6.5 - D.up[0] * 1.2, h[13] + D.f[1] * 6.5 - D.up[1] * 1.2, -(h[14] + D.f[2] * 6.5)]; for (k = 0; k < B.fan; k++) { var off = (k - (B.fan - 1) / 2) * 8, tt = 1.02; g.orbs.push({ x: m[0], y: m[1], s: m[2], vx: (g.x + g.vx * .25 + off - m[0]) / tt, vy: (g.y - m[1]) / tt, vs: (m[2] - g.s) / tt, r: 2.0, t: 0 }); } }
      if (g.bT > 1.15 + B.shot * iv + .75) { strike(-26, 150, .8); g.bs = 4; g.bT = 0; g.try = (g.try || 0) + 1; g.rel0 = g.rel; D.jawT = .2; A.fx('full'); say('飞进龙眼，点睛', 1.8); }
    } else if (g.bs === 4) { /* 点睛 */
      D.turn = 1; D.cx += (W.cx(g.s + g.rel) + (g.x - W.cx(g.s)) * .3 + 6 * Math.sin(T * 1.3) * ss(4, 26, g.rel) - D.cx) * Math.min(1, dt * 2.2); g.rel -= dt * (g.rel > 14 ? 14 : 11.5); D.place(g.s + g.rel, T, dt, [g.x, g.y - Math.min(.62 * g.rel, 13) * ss(0, .8, g.bT), -g.s]); var b = D.brow(), dd = b[2] - g.s; g.tgt = b; g.tr = clamp(2.6 + dd * .10, 2.6, 6.6);
      if (dd < 15 && !g.sl4) { g.sl4 = 1; g.slow = .55; }
      if (dd < 2.2) { if (Math.hypot(b[0] - g.x, b[1] - g.y) < 4.3) eye(P); else if (g.try < 2 && g.s < W.L - 190) { g.bs = 3; g.bT = .55; g.shots = B.shot - 1; g.sl4 = 0; g.shake = .8; A.fx('roar'); say('差一点，再来', 1.3); } else { g.bs = 6; g.bT = 0; A.boss(0); A.fx('roar'); say('墨龙逃走了', 1.6); g.end = .001; } }
    } else if (g.bs === 5) { /* 活过来，绕鹤而上 */
      if (!g.rise) { g.rise = 1; D.coil = D.coilT = 0; D.turn = 0; D.lift = 0; D.setPath([[14, -9, -58], [12, -5, -20], [8, -1.5, 6], [-1, 3, 25], [-11, 10, 41], [-14, 19, 58], [-5, 27, 70], [8, 28, 70], [14, 23, 60], [9, 17.5, 49], [1, 14.5, 41], [-1, 13.2, 36]]); D.hd = 50; D.first = 1; D.px = g.x; D.py = g.y; }
      if (g.sk2 > 0) { g.sk2 -= dt; if (g.sk2 <= 0) shock(g.x, g.y + 3, g.s + 16, .08, 1.1, 1.0); } if (g.bT > 2.55 && !g.r5) { g.r5 = 1; g.ry2 = 1; A.fx('roar'); g.shake = .8; shock(D.head[12], D.head[13], -D.head[14], .05, 1, 1.3); }
      D.live = Math.min(1, D.live + dt * 3); D.jawT = g.bT > 2.5 && g.bT < 3.7 ? .85 : .12; D.hd = 50 + (D.pl - 50) * (1 - Math.pow(1 - clamp(g.bT / 3.1, 0, 1), 1.9)) + .8 * Math.sin(T * 1.3) * ss(2.6, 3.2, g.bT); D.turn = ss(2.0, 2.9, g.bT); D.place(g.s + 30, T, dt, [g.x * .4 + D.px * .6, g.y + 5, -g.s]); D.px += (g.x - D.px) * Math.min(1, dt * .8);
      if (g.bT > g.nw) { g.nw += .5; wave(W.cx(g.s + 40), g.s + 40, 96, 6); } for (k = 0; k < 2; k++) if (Math.random() < dt * 60) { var e2 = D.at(Math.random() * D.need); if (e2[2] > g.s + 4) pt(e2[0] + rnd(-3, 3), e2[1] + rnd(-3, 3), e2[2], rnd(-3, 3), rnd(-1, 3), g.v * .8, rnd(.8, 1.5), rnd(.2, .42), P.gold, k ? 12 : 2, { g: k ? 5 : 0 }); }
    } else if (g.bs === 6) { D.coilT = 0; g.rel += dt * 40; D.lift += dt * 12; D.turn = 0; D.pw = 0; D.place(g.s + g.rel, T, dt); }
    /* 墨团 */
    for (k = g.orbs.length - 1; k >= 0; k--) { var o = g.orbs[k]; o.t += dt; if (o.dead || o.s < g.s - 12) { if (o.dead) burst(o.x, o.y, o.s, 12, 9, [P.blue, P.green], 1, .2, { fw: g.v }); g.orbs.splice(k, 1); continue; } o.x += o.vx * dt; o.y = Math.max(o.y + o.vy * dt, W.H(o.x, o.s) + 1); o.s += (g.v - o.vs) * dt; if (Math.random() < dt * 40) pt(o.x + rnd(-.6, .6), o.y + rnd(-.6, .6), o.s, rnd(-1, 1), rnd(-1, 1), g.v * .9, .5, .9, INKC(), 6, { g: 0, a: .7, gr: 1 }); if (!o.ok && g.inv <= 0 && g.dash <= 0 && g.ink < 0 && !g.end && Math.hypot(o.x - g.x, o.y - g.y, o.s - g.s) < o.r + .7) { o.dead = 1; inked('沾了墨'); } }
  }
  function pos(D, u) { var f = clamp(u, 0, 1) * 19, i = Math.min(18, f | 0), t = f - i, p = D.p; return [mix(p[i * 4], p[i * 4 + 4], t), mix(p[i * 4 + 1], p[i * 4 + 5], t) + 4.0, -mix(p[i * 4 + 2], p[i * 4 + 6], t)]; }
  function eye(P) {
    var g = G, D = g.dr; g.eyeOK = 1; g.bs = 5; g.bT = 0; g.nw = .05; D.eye = 1; D.jawT = .4; g.score += 5000; g.inv = 9; g.end = .001; g.orbs = []; g.frz = .44; g.shake = 0; A.fx('still'); bossUI(); $('hud').classList.add('cine'); $('say').classList.remove('on');
  }
  /* 定格结束的那一刻 */
  function burst5() {
    var g = G, P = W.lv.pal, k, D = g.dr, h = D.head, c = D.brow(); g.white = 1; g.slow = .95; g.shake = 1.7; g.fl = 1; g.ray = 1; g.bolts = [];
    shock(c[0], c[1], c[2] + 4, .10, 1.0, 1.3); g.sk2 = .16; burst(c[0], c[1], c[2] + 3, 120, 34, [P.gold, P.green, P.blue, P.gold], 1, .24, { g: 12, up: 4, fw: g.v }); burst(c[0], c[1], c[2] + 3, 70, 30, [P.gold], 2, .5, { g: 3, fw: g.v }); burst(c[0], c[1], c[2] + 3, 34, 20, [P.gold, [1, .86, .5]], 12, .30, { g: 4, up: 5, fw: g.v });
    for (k = 0; k < 16; k++) { var a = k / 16 * 6.28, v = rnd(24, 40); pt(c[0] + Math.cos(a) * 3, c[1] + Math.sin(a) * 2, c[2] + 6, Math.cos(a) * v, Math.sin(a) * v * .8, g.v + rnd(-6, 14), rnd(.9, 1.5), 3.4, [P.blue, P.green, P.gold][k % 3], 6, { g: 0, a: .62, gr: 3 }); }
    for (k = 0; k < 4; k++) pt(c[0], c[1], c[2] + 6 + k * 2, 0, 0, g.v, .55 + k * .20, 1.5, [1, .80, .34], 14, { g: 0, w: 0, gr: 17 + k * 5, a: 1 }); shards(c[0], c[1], c[2] + 14, 9, 40, 4.6);
    A.fx('roar2'); A.fx('boom'); say(g.fin || '画龙点睛', 2.4);
  }
  function bossUI() { var e = $('boss'), g = G; $('hud').classList.toggle('bs', !!g.bs && !g.demo); if (!g.bs || g.demo || W.lv.ride) { e.className = ''; e.innerHTML = ''; return; } var h = ''; for (var i = 0; i < W.lv.boss.need; i++) { var q = W.scale && W.scale[i]; h += '<b class="' + (q && q.st === 1 ? 'on' : q && q.st === 2 ? 'miss' : '') + '"></b>'; } e.innerHTML = h; e.className = 'on'; }

  function nextLap() {
    var g = G, c = { lap: g.lap + 1, score: g.score, best: g.best, gauge: g.gauge, fkN: Math.min(MAXF, g.fk.length + (g.eyeOK ? 1 : 0)), combo: g.combo, cT: 2, dist: (g.dist || 0) + g.s, eyes: (g.eyes || 0) + g.eyeOK, pen: g.pen, kills: g.kills }; ST = 'load'; $('lt').textContent = '铺开第 ' + (c.lap + 1) + ' 段'; show('load');
    setTimeout(function () { start(5, false, c); ST = 'play'; last = 0; show('hud'); mini(true); hudAll(); say('第 ' + (c.lap + 1) + ' 段', 1.6); }, 550);
  }
  /* —— 玩法段落的工具箱 —— */
  CT = {
    G: null, W: null, SV: SV, PC: PC, stick: stick, eye: null, save: save, say: say, pt: pt, burst: burst, wave: wave, paint: paint, shock: shock, bolt: bolt, strike: strike, charge: charge, join: addF, mode: mode,
    spring: spring, cut: cut, hold: hold, jump: function () { G.co = null; G.cb = null; G.cd = null; }, bend: bend, shards: function (x, y, s0, n, sp, h, dk) { var a = G.shd.length; shards(x, y, s0, n, sp, h); for (; a < G.shd.length; a++) G.shd[a].dk = dk || 0; }, gold: function () { goldT(W.lv.pal); }, rings: function (ps, dt) { ringsT(ps, dt, W.lv.pal); }, boss: function (b) { A.boss(b); },
    get T() { return T; }, get CW() { return CW; }, get CH() { return CH; }, combo: function (n) { G.combo = n; combo(); }, quality: function () { if (R.rs > PF.boss) setQ(PF.boss); Q.up = 60; Q.bad = 0; },
    begin: function (n) { var g = G, q = W.acts[g.ai]; if (g.act && ACT[g.act.nm].leave) ACT[g.act.nm].leave(g.act); while (q && q.t !== n) q = W.acts[++g.ai]; if (!q) { g.act = null; return; } g.ai++; g.act = { nm: n, q: q, t: 0, ph: 0 }; ACT[n].enter(g.act); },
    /* 摇杆：推出去的方向和力度；hold 只看有没有往下拉 */
    joyUI: function () { joyUI(); }, joy: function (dt) { var kx = CT.keyx(), ky = CT.keyy(), x = stick.on ? stick.jx : 0, y = stick.on ? stick.jy : 0, k = Math.min(1, dt * 16); if (kx) x = kx; if (ky) y = -ky; stick.ax = (stick.ax || 0) + (x - (stick.ax || 0)) * k; stick.ay = (stick.ay || 0) + (y - (stick.ay || 0)) * k; return { x: stick.ax, y: stick.ay }; },
    keyx: function () { return (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); }, keyy: function () { return (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0); },
    bump: function (t) { var g = G; g.combo = 0; g.flow = 0; combo(); A.fx('hit'); if (g.fk.length > 1) { var f = g.fk.pop(); burst(f.x, f.y, f.s, 12, 6, [[1, 1, .97]], 3, .15, { g: 3 }); flock(); } say(t, 1.2); },
    finale: function () { var g = G, D = g.dr; g.eyeOK = 1; g.bs = 5; g.bT = 0; g.nw = .05; D.jawT = .4; g.score += 5000; g.end = .001; g.frz = .44; g.shake = 0; g.rise = 0; A.fx('still'); $('hud').classList.add('cine'); $('say').classList.remove('on'); }
  };
  ACT = YH.mkActs(CT);
  /* 界面跟着玩法走：cine 全收起，joy 只留摇杆，one 什么都不挡 */
  function mode(m) { var h = $('hud'); ['cine', 'joy', 'one'].forEach(function (k) { h.classList.toggle(k, k === m); }); joyUI(); }
  /* —— 三选一 —— */
  function pick() {
    var have = Object.keys(PEN).filter(function (k) { return !G.pen[k]; }), o = [], i; if (!have.length) return;
    if (li === 0 && !SV.seen) o = ['feibai', 'shuang', 'huifeng']; else while (o.length < 3 && have.length) o.push(have.splice(Math.random() * have.length | 0, 1)[0]);
    $('cards').innerHTML = o.map(function (k) { return '<button class="card" data-k="' + k + '"><em class="bi">' + PEN[k][1] + '</em><div><strong class="bi">' + PEN[k][0] + '</strong><span>' + PEN[k][2] + '</span></div></button>'; }).join(''); ST = 'pick'; show('pk'); A.fx('full'); A.wind(0); G.opts = o;
  }
  function choose(k) { if (ST !== 'pick') return; G.pen[k] = 1; if (k === 'hezhen') addF({ x: G.x + 6, y: G.y + 6, s: G.s - 4 }); if (k === 'feibai') G.fb = 1; ST = 'play'; show('hud'); last = 0; stick.on = false; stick.dx = stick.dy = 0; G.inv = 1.2; A.fx('pick'); say(PEN[k][0], 1.1); }

  /* —— 新手引导：做到了才出下一句 —— */
  function teach() {
    var g = G, t = g.tut; if (g.time < 3) return;
    if (!t.a && (g.moved || 0) > 260) { t.a = 1; sayT = Math.min(sayT, .2); }
    if (t.a && !t.b && g.s > 105 && g.cells < 700) { t.b = 1; say(PC ? '往下飞，贴着山才能染色' : SV.drag ? '往下拖，贴着山才能染色' : '往下推，贴着山才能染色', 3); }
    if (g.gauge >= 100 && !SV.spl) { t.full = 1; } if (t.full && SV.spl && !t.c) { t.c = 1; }
    if (g.s > W.BS) { SV.seen = 1; save(); }
  }

  /* —— 镜头 —— 不抖、不歪、不变焦。只在鹤身后平平稳稳地走，朝向随着山谷缓缓地转；鹤自己在画面里动 */
  function spring(o, k, to, w, dt) { var a = 'v_' + k, x = o[k] - to, v = o[a] || 0, e = Math.exp(-w * dt), t = (v + w * x) * dt; o[k] = to + (x + t) * e; o[a] = (v - w * t) * e; }
  function bend(s) { var c = W.cx; return Math.atan2((c(s + 60) + c(s + 95) + c(s + 130)) / 3 - (c(s - 20) + c(s) + c(s + 25)) / 3, 93); }
  function camera(dt) {
    var g = G, tall = CW / CH < .8, D = tall ? 21 : 16.5, H = tall ? 6.8 : 5.3, pt = tall ? -.205 : -.175, yw = .62 * bend(g.s), i, t, h, m, q, r, cs, c, b;
    if (g.demo) { D = tall ? 19.6 : 16; H = 4.8; pt = -.184; yw = .075; }
    if (g.intro > 0 && !g.demo) pt -= .06 * ss(0, 2, g.intro);
    if (g.bs > 0 && g.bs < 5) { pt += tall ? .085 : .165; if (g.bs === 1) D += 3 * ss(.2, 1.6, g.bT) * (1 - ss(3.4, 4.9, g.bT)); }
    if (g.bs === 5) { D += 4 * ss(.3, 3.2, g.bT); H = mix(H, 7, ss(0, 2, g.bT)); pt = mix(pt, tall ? .05 : .10, ss(.2, 3, g.bT)); yw = 0; }
    if (!cam) cam = { x: g.x, y: g.y + H, s: -D, fx: g.x, D: D, H: H, yw: yw, pt: pt, f: tall ? 1.12 : .98, gv: g.v, lag: 0 };
    cam.f = tall ? 1.12 : .98; spring(cam, 'D', D, 1.8, dt); spring(cam, 'H', H, 1.8, dt); spring(cam, 'yw', yw, 1.1, dt); spring(cam, 'pt', pt, 1.6, dt);
    /* 前后：鹤往前窜，镜头过一会儿才跟上 */
    q = cam.ps !== undefined && dt < .5 && dt > 1e-4 ? (g.s - cam.ps) / dt : g.v; if (q > 90 || q < -9) q = g.v; cam.ps = g.s; cam.gv += (q - cam.gv) * (1 - Math.exp(-dt * 2.6)); cam.lag = clamp((cam.lag + (q - cam.gv) * dt) * Math.exp(-dt * 1.2), -4, 5); r = cam.D + cam.lag;
    /* 左右：弹簧跟随，速度也是连着的 */
    q = Math.abs(g.x - cam.fx) / (r * Math.tan(cam.f / 2) * CW / CH); spring(cam, 'fx', g.x + clamp(g.vx, -30, 30) * .11, 7 + 6 * ss(.55, .95, q), dt); cam.x = cam.fx - Math.sin(cam.yw) * r; cam.s = -Math.cos(cam.yw) * r; cs = g.s + cam.s;
    /* 上下：早早看见前头的山，慢慢抬起来；山脊挡住了鹤，也抬高一点 */
    m = g.y + cam.H; for (i = 0; i < 10; i++) {
      t = i * 5; q = Math.max(m, g.y + cam.H + (t > 5 ? 6 : 8.5));
      h = W.Hm(mix(cam.x, g.x, Math.min(1, t / r)), cs + t, 1.8) + 2.2 - Math.max(0, t - 4) * .42; if (h > m) m = Math.min(h, q);
      if (i < 5) { h = W.Hm(cam.x + clamp(cam.v_fx || 0, -30, 30) * Math.min(.6, t / 26), cs + t, 1.8) + 2.2 - Math.max(0, t - 3) * .62; if (h > m) m = Math.min(h, Math.max(m, g.y + cam.H + 7)); }
    }
    for (i = 3; i < 9; i++) { t = i / 10; q = (W.H(mix(cam.x, g.x, t), mix(cs, g.s, t)) + .9 - g.y * t) / (1 - t); if (q > m) m = Math.max(m, Math.min(q, g.y + cam.H + 7)); }
    /* 小起伏由鹤自己在画面里起伏，镜头只慢慢跟；离得太远、或者要碰山了，才跟紧 */
    q = Math.max(ss(3.5, 9.5, g.y + cam.H - cam.y), ss(g.bs ? 2.5 : 4.5, g.bs ? 7.5 : 10, cam.y - g.y - cam.H), ss(-1, 4, W.Hm(cam.x, cs + 3, 1.2) + 1.8 - cam.y)); spring(cam, 'y', m, 1.7 + 5 * q, dt);
    /* 段落有自己的镜头；换镜头时慢慢化过去 */
    q = g.act && ACT[g.act.nm].cam ? g.act.nm : ''; c = q ? ACT[q].cam(g.act, cam, dt) : cam; b = g.co; c = { x: c.x, y: c.y, s: c.s, yw: c.yw, pt: c.pt, f: c.f };
    if (q !== g.cn) { g.cb = null; if (b) { g.cb = { t: 0 }; for (i in c) { m = g.cd ? g.cd[i] : 0; g.cb[i + '0'] = b[i] + m * dt - c[i]; g.cb[i + '1'] = !q && g.pc && dt < .5 ? m - (cam[i] - g.pc[i]) / dt : 0; } } g.cn = q; }
    if (g.cb) { g.cb.t += dt; t = 1 - ss(0, 1.6, g.cb.t); if (t <= 0) g.cb = null; else for (i in c) c[i] += (g.cb[i + '0'] + g.cb[i + '1'] * g.cb.t) * t; }
    if (b && dt < .5 && dt > 1e-4) { g.cd = {}; for (i in c) g.cd[i] = (c[i] - b[i]) / dt; } g.co = c; g.pc = { x: cam.x, y: cam.y, s: cam.s, yw: cam.yw, pt: cam.pt, f: cam.f };
  }
  /* 换场：纸色漫上来，盖住的时候镜头已经换好 */
  function cut() { var g = G; g.co = null; g.cb = null; g.cd = null; cam = null; for (var q = 0; q < 5; q++) camera(1); }
  /* 段落的镜头从上一刻的位置和速度接着走 */
  function hold() { var b = G.co || cam, d = G.cd || {}, r = -b.s / Math.cos(b.yw); return { fx: b.x + Math.sin(b.yw) * r, y: b.y, D: r - cam.lag, yw: b.yw, pt: b.pt, v_fx: d.x || 0, v_y: d.y || 0, v_yw: d.yw || 0, v_pt: d.pt || 0 }; }
  function view() { return look(G.co || cam); }
  function look(cam) {
    var g = G, cs = g.s + cam.s, e = [cam.x, cam.y, -cs], up = [0, 1, 0], cp = Math.cos(cam.pt), fw = [Math.sin(cam.yw) * cp, Math.sin(cam.pt), -Math.cos(cam.yw) * cp], pc = W.lv.pal, i, q, cr = [], nt = pc.night, fm = g.form, ck = g.ck || 1, sh = Math.min(.8, g.shake) * .30, jx = Math.sin(T * 61) * sh, jy = Math.cos(T * 79) * sh;
    if (!g.demo) { var vr = YH.M.norm(YH.M.cross(fw, up)); CT.eye = { e: e, f: fw, r: vr, u: YH.M.cross(vr, fw), fov: cam.f }; }
    R.spn = 0; R.cl.length = 0;
    W.lost.forEach(function (q) { if (!q.on || q.s < g.s - 4 || q.s > g.s + 230) return; cr.push({ m: R.model(q.x, q.y, q.s, Math.sin(q.s) * 1.2, .18, 0, .58), ph: 1.4 + Math.sin(T * 1.2 + q.s) * .3, am: .5, spr: .4, grey: 1 }); R.spr(q.x, q.y + 14, -q.s, 15, pc.gold[0], pc.gold[1], pc.gold[2], .42 + .12 * Math.sin(T * 3), 5, 0, .075, 0); R.spr(q.x, q.y + .3, -q.s, 2.1, 1, .93, .70, .30, 0); });
    for (i = g.gi || 0; i < W.gold.length; i++) { q = W.gold[i]; if (q.s > g.s + 170) break; if (q.on && q.s > g.s - 6) R.spr(q.x, q.y + .2 * Math.sin(T * 2.4 + i), -q.s, 1.15 + .16 * Math.sin(T * 5 + i), pc.gold[0], pc.gold[1], pc.gold[2], ss(170, 120, q.s - g.s), 2, T * .8 + i); }
    for (i = W.rings.length - 1; i >= 0 && !g.demo; i--) {
      q = W.rings[i]; if (q.s < g.s - 12 || q.s > g.s + 240 || q.on === 0 && q.t > .7) continue; var fa = ss(240, 190, q.s - g.s) * mix(.16, 1, ss(8, 24, q.s - cs)) * (q.on === 0 ? 1 - q.t / .7 : 1);
      if (q.on === 2) { if (q.t > .8) continue; R.spr(q.x, q.y, -q.s, q.r * (1.3 + q.t * 2), pc.gold[0], pc.gold[1], pc.gold[2], 1 - q.t / .8, 4, q.a, 1, .3); }
      else { R.spr(q.x, q.y, -q.s, q.r * 1.5, 1, .90, .66, mix(.12, .24, nt) * fa, 0); R.spr(q.x, q.y, -q.s, q.r * 1.3, mix(.11, .96, nt), mix(.10, .90, nt), mix(.11, .74, nt), .93 * fa, 4, q.a + T * .15, 1, .3); }
    }
    W.therm.forEach(function (q) { if (q.s < g.s - 4 || q.s > g.s + 170) return; for (var k = 0; k < 18; k++) { var u = (k / 18 + T * .16) % 1, an = u * 9 + k * 2.1, rr = q.r * (.55 + .35 * u), hy = q.y + u * 34, an3 = an + .42; R.line([q.x + Math.cos(an) * rr, hy, q.s + Math.sin(an) * rr], [q.x + Math.cos(an3) * rr, hy + 1.2, q.s + Math.sin(an3) * rr], .11, nt > .5 ? [.86, .92, 1] : [1, .99, .95], .8 * Math.sin(u * 3.14)); } R.spr(q.x, q.y + 17, -q.s, 18, 1, .98, .92, .14, 5, 0, .36); });
    W.storms.forEach(function (q) { if (q.s < g.s - 10 || q.s > g.s + 240 || !q.y) return; var k, f = ss(240, 190, q.s - g.s); for (k = 0; k < 7; k++) { var a2 = k * .9 + q.ph; R.spr(q.x + Math.cos(a2) * (k ? 4.2 : 0), q.y + Math.sin(a2 * 1.7) * 1.6, -(q.s + Math.sin(a2) * 3), 5.4 - (k % 3) * .7, .07, .065, .085, .82 * f, 6, a2 + T * .05, 1.15, k * .13); } for (k = 0; k < 12; k++) { var u = (k * .37 + T * 1.7) % 1, rx = q.x + Math.sin(k * 2.4) * 6, rs = q.s + Math.cos(k * 3.1) * 4, ry = q.y - 2 - u * 14; R.line([rx, ry, rs], [rx - .3, ry - 1.8, rs], .035, [.08, .08, .1], .5 * f); } });
    /* 瀑布脚下的水雾 */
    W.falls.forEach(function (q) { if (q.s < g.s + 6 || q.s > g.s + 170) return; var m = W.mask[(q.s | 0) * W.NX + (q.x + 80 | 0)] / 255, f = ss(170, 110, q.s - g.s) * ss(6, 26, q.s - g.s), k; for (k = 0; k < 3; k++) { var u = (T * .22 + q.r + k / 3) % 1; R.spr(q.x + (k - 1) * .8 * q.w, q.y + .3 + u * 1.7, -q.s, q.w * (1.5 + u * 1.9), mix(pc.pap[0], .92, m) * (1 - .35 * nt), mix(pc.pap[1], .96, m) * (1 - .25 * nt), mix(pc.pap[2], .96, m), .34 * f * Math.sin(u * 3.14), 6, q.r * 6 + k * 2 + T * .1, 1.2, k * .33); } });
    /* 孔明灯 */
    W.lamps.forEach(function (q) { var d = q.s - g.s; if (d < -10 || d > 260 || !q.on) return; var y = q.y + .5 * Math.sin(T * 1.1 + q.ph), f = ss(260, 200, d); R.spr(q.x, y, -q.s, 7.5, 1, .56, .22, .36 * f, 0, 0); R.spr(q.x + .2 * Math.sin(T + q.ph), y, -q.s, 2.5, 1, 1, 1, f, 15, .05 * Math.sin(T * 1.3 + q.ph)); });
    if (g.dr) clouds(g.dr, nt);
    /* 闪电 */
    g.bolts.forEach(function (b) { var u = b.t / b.L, I = u < .16 ? 1 : u < .30 ? .30 : u < .46 ? .95 : Math.max(0, 1 - (u - .46) / .54) * .7, dz = b.o || 0; b.q.forEach(function (p, j) { var w = b.w * (j ? .5 : 1); for (var k = 1; k < p.length; k++) { var a = [p[k - 1][0], p[k - 1][1], p[k - 1][2] + dz], c = [p[k][0], p[k][1], p[k][2] + dz]; R.line(a, c, w * 5.5, b.c, .20 * I); R.line(a, c, w * (1 - .4 * k / p.length), [1.3, 1.22, 1.12], I); } }); });
    /* 云里的两只眼 */
    if (g.bs === 1 && g.bT < 1.7) { var hh = g.dr.head, ek = ss(.30, .55, g.bT) * ss(1.7, 1.3, g.bT) * (.8 + .2 * Math.sin(T * 30)); [-1, 1].forEach(function (s) { var x = hh[12] + hh[0] * 1.66 * s + hh[4] * 1.62 + hh[8] * 3.4, y = hh[13] + hh[1] * 1.66 * s + hh[5] * 1.62 + hh[9] * 3.4, z = hh[14] + hh[2] * 1.66 * s + hh[6] * 1.62 + hh[10] * 3.4; R.spr(x, y, z, 4.6, 1, .42, .22, .55 * ek, 0); R.spr(x, y, z, 1.9, 1.3, 1.15, .95, ek, 0); R.spr(x, y, z, 5.2, 1.3, .9, .7, ek * .9, 2, 0); }); }
    /* 金鳞与龙眼的靶 */
    if (g.bs === 2 && W.scale) W.scale.forEach(function (q) { if (!q.p || q.st !== 0) return; var p = q.p, near = g.tgt === p; R.spr(p[0], p[1], -p[2], near ? 3.2 : 2.0, 1.0, .74, .26, near ? .26 : .16, 0); R.spr(p[0], p[1], -p[2], near ? 2.6 : 1.7, 1.1, .82, .34, .95, 2, T * 1.4); if (near) R.spr(p[0], p[1], -p[2], 3.6, 1.12, .86, .38, .95, 9, 0); });
    if (g.bs === 4 && g.tgt) { R.spr(g.tgt[0], g.tgt[1], -g.tgt[2] + .8, g.tr * 1.1, 1, .70, .26, .16, 0); R.spr(g.tgt[0], g.tgt[1], -g.tgt[2] + .9, g.tr, 1.15, .86, .36, 1, 9, 0); }
    g.orbs.forEach(function (o) { for (var k = 0; k < 4; k++) R.spr(o.x + Math.cos(T * 7 + k * 1.6) * .6, o.y + Math.sin(T * 7 + k * 1.6) * .6, -o.s, 2.3 - k * .3, .05, .045, .07, .92, 6, T * 3 + k, 1, k * .2); R.spr(o.x, o.y, -o.s, 3.2, .75, .12, .10, .24, 0); });
    for (i = 0; i < g.pts.length; i++) { q = g.pts[i]; var al = Math.min(1, q.l / q.L * 2.2) * q.a, zz = q.z * (1 + q.gr * (1 - q.l / q.L)); if (q.k === 7) R.line([q.x, q.y, q.s], [q.x, q.y, q.s - 3.4], .022, q.c, al); else R.spr(q.x, q.y, -q.s, zz * (q.k === 1 ? 1.7 : q.k === 2 ? 1.7 : 1), q.c[0], q.c[1], q.c[2], al, q.k, q.r, q.asp, q.n); }
    /* 翼尖拖出的笔锋 */
    R.rbn = 0; if (g.hist.length > 4 && !fm && ck < 1.05) { var tc = g.dash > 0 ? pc.gold : nt > .5 ? [.85, .93, 1] : [1, .985, .93], TL = 20, pl = [], pr = [], span = Math.min(.55, g.time - g.hist[g.hist.length - 1][6]); for (i = 0; i <= TL; i++) { var ta = i / TL, h = i ? back3(ta * span) : [g.x, g.y, g.s, g.yaw, g.pitch, g.bank], wx = Math.cos(h[3]) * Math.cos(h[5]) * 1.94, wy = -Math.sin(h[5]) * 1.94, wz = Math.sin(h[3]) * 1.94, ww = (.041 + .080 * ta) * (1 - ta * ta * .4), wa = .60 * Math.pow(1 - ta, 1.3) * Math.min(1, ta * 9 + .15); pl.push(h[0] - wx, h[1] - wy + .06, h[2] - wz, ww, wa); pr.push(h[0] + wx, h[1] + wy + .06, h[2] + wz, ww, wa); } R.rib(pl, TL + 1, e, tc); R.rib(pr, TL + 1, e, tc); }
    if (!fm) R.spr(g.x, g.y, -(g.s + .5), 3.0 * ck, 1, .93, .74, .06 + Math.min(12, g.combo) * .007, 0);
    if (g.fb > .3) R.spr(g.x, g.y, -g.s, 1.2 + 1.6 * g.fb, .95, .98, 1, .35 * g.fb, 0);
    var bl = g.inv > 0 && g.jump !== undefined && Math.sin(g.inv * 22) > .35 && !g.end ? .5 : 0, rb = g.roll > 0 ? g.rollD * 6.2832 * (1 - g.roll / .40) : 0;
    if (!fm) cr.unshift({ m: R.model(g.x + jx, g.y + jy, g.s, g.yaw, g.pitch * .8, g.bank + rb, .60 * ck), ph: g.ph, am: g.am, spr: g.roll > 0 ? .15 : g.spr, grey: g.ink > 0 ? .8 : 0, fl: Math.max(g.fl, bl) });
    if (g.pen.shuang && !fm && ck < 1.05) { var mx = 2 * W.cx(g.s) - g.x, my = Math.max(g.y, W.H(mx, g.s) + 2); cr.push({ m: R.model(mx, my, g.s, -g.yaw, g.pitch * .8, -g.bank, .60), ph: g.ph, am: g.am, spr: g.spr, grey: .25, fl: .35 }); R.spr(mx, my, -(g.s + .5), 2.2, .7, .9, 1, mix(.05, .22, nt), 0); }
    if (fm !== 'long' && !g.fkh) g.fk.forEach(function (f) { cr.push({ m: R.model(f.x, f.y, f.s, f.yaw, f.pitch * .8, f.bank, .41), ph: f.ph, am: g.am * .95 + .06, spr: g.spr, grey: 1 - f.j, fl: g.fl * .5 }); });
    g.crows.forEach(function (q) { if (!q.dead) cr.push({ m: R.model(q.x, q.y, q.s, 3.1416, 0, q.b, .40), ph: q.ph, am: .8, spr: .8, crow: 1 }); });
        var o = { eye: e, fwd: fw, up: up, veil: g.vl || 0, ins: e[1] < W.H(e[0], cs) + .7, fov: cam.f, t: T, sc: g.s, s0: cs - 26, s1: g.s + 325, prog: g.demo ? 1 : (g.eyeOK ? 1 : pct()) * (1 - .92 * g.stm), bloom: g.demo ? 1.12 : g.drain || (g.bs === 5 ? 1.12 * ss(.02, 1.9, g.bT) : 0), pulse: g.pul, cranes: cr, flash: g.white > .01 ? g.white * .6 : 0, hurt: g.hurt > .02 ? g.hurt : 0, shd: [g.x, g.s, fm ? 0 : clamp(1.5 - (g.y - W.H(g.x, g.s)) * .035, .5, 1.5) * (ck > 1 ? ck * .8 : 1)] };
    o.half = g.bs > 0 || fm === 'long'; if (g.frz > 0 && g.frz <= .30) o.imp = [1, g.frz > .20 ? 1 : 0]; if (g.ray > .01 && g.dr) { var hd = g.dr.head; o.rayK = Math.min(1, g.ray); o.rayP = [hd[12], hd[13], hd[14]]; }
    if (g.shocks.length) o.shk = g.shocks.map(function (q) { var u = q.t / q.L; return [q.x, q.y, -q.s, q.sp * (1 - Math.pow(1 - u, 1.8)), q.a * (1 - u) * ss(0, .34, q.sp * (1 - Math.pow(1 - u, 1.8)))]; });
    if (g.dr && (g.dr.tease === 1 || g.bs || g.demo && g.dcx !== undefined)) o.dragon = g.dr.view(); if (g.act && ACT[g.act.nm].view) ACT[g.act.nm].view(g.act, o); return o;
  }
  /* 卷云：跟着龙身走，遮一截、露一截。每条：脊线位置、右、上、朝镜头、半高、花样、朝向 */
  var CF = [[.15, -9.5, -5.0, 6, 4.4, 0, 1], [.12, 10, -6.5, 6, 3.8, 2, -1], [.31, 7.5, -2.5, 5, 5.6, 1, 1], [.47, -8, -1, 5, 5.2, 0, -1], [.60, -2, 1.5, 5, 6.2, 1, -1], [.74, 6, 1, 5, 6.4, 0, 1], [.90, 0, 0, 5, 7.0, 1, 1], [1, 2, 1.5, 4, 7.4, 0, -1]],
    CB = [[.09, -6, -4.2, 0, 3.0, 2, 1], [.24, 6.5, -3.4, 0, 3.6, 0, -1], [.42, -6.5, -3, 0, 3.9, 1, 1], [.60, 6.5, -2.6, 0, 3.8, 2, -1], [.78, -4.5, -2, 0, 3.8, 0, 1], [.96, 0, 0, 0, 4.4, 1, -1]];
  function clouds(D, nt) {
    var g = G, r = R.right || [1, 0, 0], fx = r[2], fz = -r[0], cw = ss(.15, .95, D.coil), m = g.demo ? 1 : g.bs === 5 ? 1 : 0, on = g.demo ? 1 : g.bs > 0 && g.bs < 5 ? ss(0, 1.2, g.bs === 1 ? g.bT - 3.6 : 9) : g.bs === 5 ? ss(.8, 2, g.bT) : g.bs === 6 ? ss(1.6, 0, g.bT) : 0, i;
    function put(q, a, k) { var f = clamp(q[0], 0, 1) * 19, j = Math.min(18, f | 0), t = f - j, p = D.p, x = mix(p[j * 4], p[j * 4 + 4], t) + r[0] * q[1] - fx * q[3] * -1, y = mix(p[j * 4 + 1], p[j * 4 + 5], t) + q[2] + .4 * Math.sin(T * .7 + k * 2), z = mix(p[j * 4 + 2], p[j * 4 + 6], t) + r[2] * q[1] - fz * q[3] * -1; x += .7 * Math.sin(T * .35 + k * 1.7); var d = Math.hypot(x - cam.x, y - cam.y, z + g.s + cam.s); R.cloud(x, y, z, q[4], q[5], q[6], a * ss(9, 24, d), m); }
    if (on * cw > .01) for (i = 0; i < CF.length; i++) put(CF[i], on * cw, i); if (on * (1 - cw) > .01) for (i = 0; i < CB.length; i++) put(CB[i], on * (1 - cw), i + 9);
    /* 登场处的云堆：龙从里面钻出来 */
    if (g.bank2 && g.bs === 1) for (i = 0; i < g.bank2.length; i++) { var b = g.bank2[i], d2 = b[2] - g.s, u5 = ss(1.12, 2.0, g.bT), u6 = 1 - Math.pow(1 - clamp((g.bT - 1.12) / 1.1, 0, 1), 3), rr = Math.hypot(b[6], b[7]) || 1; if (d2 > 4) R.cloud(b[0] + Math.sin(T * .4 + i) * .8 + (b[6] / rr * 26 + b[6] * .5) * u6, b[1] - 12 * ss(.45, 0, g.bT) + (b[7] / rr * 17 + b[7] * .4) * u6, -b[2] + 16 * u6, b[3] * (1 + .30 * u6), b[4], b[5], ss(0, .40, g.bT) * (1 - ss(1.7, 2.7, g.bT)) * ss(8, 26, d2), 0); }
    g.shd.forEach(function (q) { R.cloud(q.x, q.y, -q.s, q.h * (.6 + .9 * q.t / q.L), q.k, q.d, Math.min(1, (1 - q.t / q.L) * 1.8) * ss(9, 26, q.s - g.s - cam.s), g.bs === 5 ? 1 : 0, q.dk || 0); });
  }
  /* 成卷：平行透视，自右向左徐徐展开；点了睛的龙会盘在画里 */
  var RS = { s: 0, v: 1, drag: 0, idle: 0, t0: .21, t1: .62, cx: 0 };
  function viewScroll(dt) {
    var s00 = RS.s, hh = 66 / Math.max(.2, RS.t1 - RS.t0), el = .70, bandC = .5 - (RS.t0 + RS.t1) / 2, off = bandC * 2 * hh, asp = R.w / R.h, hw = hh * asp, L = Math.min(W.L, G.s + 20);
    if (!RS.drag) { RS.idle += dt; if (RS.idle > .5) RS.s += dt * RS.v * (L / 22); }
    var lo = hw - 1, hi = Math.max(lo + 1, L - hw * (.5 - RS.cx * .8)); if (RS.s > hi) RS.s = hi; if (RS.s < lo) RS.s = lo; var mv = s00 > 0 ? RS.s - s00 : 0;
    var f = [Math.cos(el), -Math.sin(el), 0], up = [Math.sin(el), Math.cos(el), 0], c = [W.cx(RS.s) * .25, 12, -RS.s], e = [c[0] - f[0] * 190 - up[0] * off, c[1] - f[1] * 190 - up[1] * off, c[2]];
    R.spn = 0; R.cl.length = 0; RS.bl = Math.min(RS.bt, (RS.bl || 0) + dt * .42);
    var o = { eye: e, fwd: f, up: [0, 1, 0], ortho: hh, t: T, sc: RS.s, s0: RS.s - hw - 6, s1: RS.s + hw + 6, prog: 1, cranes: [], bloom: RS.bl };
    if (G.eyeOK) coilIn(o, c, f, up, dt, mv, hw); return o;
  }
  /* 画摆在哪儿：竖屏上下留字，横屏画在左、字在右 */
  function place() { var a = document.querySelector('#res .t').getBoundingClientRect(), b = document.querySelector('#res .b').getBoundingClientRect(), side = a.left > CW * .3; RS.t0 = side ? .02 : a.bottom / CH; RS.t1 = side ? .98 : b.top / CH; RS.cx = side ? a.left / CW * .5 - .5 : 0; $('grade').style.top = side ? 'auto' : 'calc(' + (RS.t1 * 100).toFixed(1) + '% - 104px)'; }
  /* 画里的龙：[右, 上, 朝你]，从尾到头。先从右上游进来，绕一大圈半，停在当中回头看你 */
  var DP = [[168, 58, -12], [132, 47, -14], [98, 40, -16], [66, 33, -18], [40, 39, -20], [15, 34, -20], [-11, 36, -18], [-35, 29, -13], [-48, 10, -7], [-40, -12, 0], [-16, -24, 6], [12, -25, 7], [33, -14, 6], [39, 6, 8], [26, 17.5, 14], [10, 13, 21], [1, 6, 30], [-4, 1, 40]], DS = null,
    DC = [[-52, -19, 34, 12.5, 0, 1], [31, -31, 34, 11.5, 2, -1], [49, 17, 30, 10.5, 1, -1], [-33, 38, 16, 8.5, 2, 1], [62, 34, 10, 9.5, 0, -1], [7, -40, 40, 6.5, 1, 1], [6, -4, -46, 24, 0, 1], [-26, 14, -48, 19, 2, -1], [40, 33, -44, 15, 1, 1], [-58, 8, -44, 15, 1, 1], [34, -8, -46, 16, 2, 1]];
  function coilIn(o, c, f, up, dt, mv, hw) {
    var D = G.dr, k, i, SL = 3.26, n = DP.length; if (!DS) { DS = [[DP[0][0], DP[0][1], DP[0][2], 0]]; for (k = 0; k < n - 1; k++) for (i = 1; i <= 12; i++) { var t = i / 12, q0 = DP[Math.max(0, k - 1)], q1 = DP[k], q2 = DP[k + 1], q3 = DP[Math.min(n - 1, k + 2)], q = [0, 1, 2].map(function (e) { return .5 * (2 * q1[e] + (q2[e] - q0[e]) * t + (2 * q0[e] - 5 * q1[e] + 4 * q2[e] - q3[e]) * t * t + (3 * q1[e] - q0[e] - 3 * q2[e] + q3[e]) * t * t * t); }), l = DS[DS.length - 1]; DS.push([q[0], q[1], q[2], l[3] + Math.hypot(q[0] - l[0], q[1] - l[1], q[2] - l[2])]); } }
    var PL = DS[DS.length - 1][3], cs = c[0], S0 = RS.s; RS.dn = Math.min(9, (RS.dn || 0) + dt); RS.dx = (RS.dx || 0) + (mv * .55 - (RS.dx || 0)) * Math.min(1, dt * 3);
    var u = clamp((RS.dn - .7) / 3.7, 0, 1), hd = PL * (1 - Math.pow(1 - u, 2.3)), sw = 1 - .72 * ss(.7, 1, u);
    function put(a, b, d) { d += 72; return [cs + up[0] * b - f[0] * d, 12 + up[1] * b - f[1] * d, S0 + RS.dx * 8 - a - RS.cx * 2 * hw]; }
    D.live = D.eye = 1; D.coil = D.coilT = 0; D.lift = 0; D.sc = 2.36; D.pw = 1; D.first = 1; D.turn = ss(.70, .98, u); D.jawT = u > .9 ? .24 + .10 * Math.sin(T * 1.1) : .10; if (u > .86 && !RS.rr) { RS.rr = 1; A.fx('roar'); } if (RS.dn > 4.0 && RS.dn < 5.1) D.jawT = .80;
    D.path = function (d) {
      var e = hd - d * SL, i = 1, a = DS[0], b = DS[1], h; if (e <= 0) h = e / b[3]; else { while (i < DS.length - 1 && DS[i][3] < e) i++; a = DS[i - 1]; b = DS[i]; h = (e - a[3]) / (b[3] - a[3]); }
      var w = ss(4, 26, d), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, g = w * (1.5 * Math.sin(d * .155 - T * 1.7) + 1.1 * sw * Math.sin(d * .24 - T * 5) * 1.6), v = w * 2.2 * Math.sin(d * .12 - T * 1.2 + 1); return put(a[0] + dx * h - dy / l * g, a[1] + dy * h + dx / l * g + .8 * Math.sin(T * .9) * (1 - w), a[2] + (b[2] - a[2]) * h + v);
    };
    var hp = D.path(0), fc = [hp[0] - f[0] * 200 - up[0] * (30 + 12 * Math.sin(T * .6)), hp[1] - f[1] * 200 - up[1] * (30 + 12 * Math.sin(T * .6)), -hp[2] - 46 + 22 * Math.sin(T * .43)]; D.place(hp[2], T, dt, fc); o.dragon = D.view();
    DC.forEach(function (q, i) { var al = ss(.35 + (i % 5) * .08, .70 + (i % 5) * .06, u), p = put(q[0] + 1.6 * Math.sin(T * .33 + i * 1.7) + (1 - al) * (q[0] < 0 ? -26 : 26), q[1] + .8 * Math.sin(T * .5 + i * 2.3), q[2]); R.cloud(p[0], p[1], -p[2], q[3] * 1.05, q[4], q[5], al * .98, 1, 0); });
  }

  /* —— 界面 —— */
  function show(id) { ['home', 'sel', 'hud', 'pau', 'res', 'load', 'pk'].forEach(function (k) { $(k).classList.toggle('on', k === id || ((id === 'pau' || id === 'pk') && k === 'hud')); }); $('hud').classList.toggle('mute', id === 'pk'); if (JY) joyUI(); }
  var sayT = 0; function say(t, d) { var e = $('say'); if (G && G.demo) return; if (!t) { e.classList.remove('on'); sayT = 0; return; } e.textContent = t; e.classList.add('on'); sayT = d; }
  function combo() { var e = $('cmb'), g = G; if (g.demo || g.combo < 2 || g.bs) { e.className = 'bi'; return; } e.textContent = '连笔 ' + g.combo; e.className = 'bi on'; void e.offsetWidth; e.className = 'bi on pop'; }
  function gaugeUI() { $('gg').style.strokeDashoffset = 264 * (1 - G.gauge / 100); $('sp').classList.toggle('full', G.gauge >= 100); var r = $('rl'); r.classList.toggle('cd', G.rollC > 0); var th = false; G.crows.forEach(function (q) { if (!q.dead && q.s - G.s < 45) th = true; }); G.orbs.forEach(function (q) { if (q.s - G.s < 45) th = true; }); r.classList.toggle('hot', th && G.rollC <= 0); }
  function flock() { if (G.demo) return; var n = G.fk.length + 1, one = '<svg viewBox="0 0 46 30"><path d="M23 16C17 6 9 3 2 7c7 0 12 4 16 11 1 3 3 5 5 6 2-1 4-3 5-6 4-7 9-11 16-11-7-4-15-1-21 9l1-9-1-3-1 3z"/></svg>', h = ''; if (n > 4) h = one + '<span>× ' + n + '</span>'; else while (n--) h += one; $('flock').innerHTML = h; }
  function hudAll() { flock(); combo(); gaugeUI(); pctUI(); bossUI(); }
  function pctUI() { var p = pct(), g = grade(p); $('pct').textContent = (li === 5 ? '第 ' + (G.lap + 1) + ' 段　' : (g < 3 ? GR[g][1] + '　' : '')) + '青绿 ' + Math.round(p * 100) + '%'; }
  var MN = $('mini'), mc = MN.getContext('2d'), mw = 0, mh = 0, base = null;
  function mini(full) {
    if (!W || !G || G.demo) return; var w = Math.max(60, Math.round((MN.clientWidth || CW - 86) * 1.5)), h = 45, i, j, L = W.L;
    if (full || mw !== w) { MN.width = mw = w; MN.height = mh = h; full = true; base = mc.createImageData(w, h); }
    var pc = YH.LV[0].pals[1][1], a = full ? 0 : Math.max(0, Math.floor((G.s - 70) / L * w)), b = full ? w : Math.min(w, Math.ceil((G.s + 80) / L * w)), d = base.data, pap = [.93, .87, .73], ik = [.17, .16, .17];
    for (i = a; i < b; i++) { var s = i / w * L | 0, c = W.cx(s); for (j = 0; j < h; j++) { var x = Math.round(c + (.5 - j / h) * -92 + 80), q = s * W.NX + clamp(x, 0, 160), hv = W.h[q], hu = W.h[Math.max(0, q - 1)], m = W.hit[q], t = clamp(hv / 40, 0, 1), sh = clamp((hv - hu) * .09, -.25, .25), o = ((j * w) + i) * 4, k; for (k = 0; k < 3; k++) { var v = hv < 0 ? (m ? mix(pc.blue[k], pap[k], .45) : pap[k] * .97) : (m ? mix(mix(pc.ochre[k], pc.green[k], Math.min(1, t * 5)), pc.blue[k], ss(.3, .75, t)) + sh : mix(pap[k], ik[k], .10 + t * .42 - sh)); d[o + k] = clamp(v, 0, 1) * 255; } d[o + 3] = 255; } }
    mc.putImageData(base, 0, 0);
    /* 龙的地盘：一条盘着的墨线 */
    if (W.lv.boss) { mc.strokeStyle = G.eyeOK ? '#e8b440' : 'rgba(28,24,26,.85)'; mc.lineWidth = 5; mc.lineCap = 'round'; mc.beginPath(); var x0 = (W.BS + 90) / L * w, x1 = w - 10; for (i = 0; i <= 24; i++) { var u = i / 24, yy = h / 2 + Math.sin(u * 12) * h * .24; if (i) mc.lineTo(mix(x0, x1, u), yy); else mc.moveTo(x0, yy); } mc.stroke(); }
    var px = G.s / L * w; mc.fillStyle = '#b23423'; mc.fillRect(px - 1.5, 0, 3, h); mc.beginPath(); mc.arc(px, clamp(h * (.5 + (G.x - W.cx(G.s)) / 92), 5, h - 5), 5.5, 0, 7); mc.fill(); mc.strokeStyle = '#fff6df'; mc.lineWidth = 2; mc.stroke();
  }
  var TIPS = ['越贴着山飞，染得越宽。', '彩墨满了就泼彩，一次染一大片。', '救回墨鹤，笔会变宽，也多一次机会。', '翻身能躲墨，也能撞散墨鸦。', '穿过墨圈，会溅开一圈颜色。', '点亮金鳞、点睛成功，评级会高很多。'];
  function finish(done) {
    var p = pct(), g = grade(p), id = W.lv.id, o = SV.b[id] || { p: 0, sc: 0 }, sc = Math.round(G.score), ok = done && g < 3, nw, dist = Math.round((G.dist || 0) + G.s);
    if (li === 5) { ok = false; nw = dist > (o.d || 0); }
    SV.b[id] = { p: li === 5 ? 0 : Math.max(o.p, done ? p : 0), sc: Math.max(o.sc, sc), d: Math.max(o.d || 0, dist), e: Math.max(o.e || 0, G.eyeOK) }; if (li === 0 && done) SV.seen = 1; save();
    ST = 'res'; A.boss(0); RS.bl = 0; RS.dn = 0; RS.rr = 0; RS.dx = 0; RS.bt = done ? (li === 5 ? .5 : [1.12, .70, .50, .20][g]) : .12; if (G.eyeOK && RS.bt < .7) RS.bt = .7; RS.s = 0; RS.v = 1; RS.idle = -.4; if (G.dr) { G.dr.first = 1; G.dr.sc = 1; } show('res'); place();
    YH.daylight(W.lv, W.lv.id === 'ye' ? .62 : .55);
    $('rn').textContent = W.lv.name; $('rs').textContent = W.lv.poem.join('，') + '。　' + W.lv.by; $('n1').textContent = li === 5 ? dist + '尺' : Math.round(p * 100) + '%'; $('n1').nextSibling.textContent = li === 5 ? '画长' : '青绿'; $('n2').textContent = li === 5 ? (G.eyes || 0) + G.eyeOK : Math.min(G.hit, W.lv.boss.need) + '/' + W.lv.boss.need; $('n2').nextSibling.textContent = li === 5 ? '点睛' : W.lv.ride ? '破阵' : '金鳞'; $('n3').textContent = sc;
    var need = Math.round(GR[2][0] * 100), t;
    if (li === 5) t = nw ? '新纪录，这是你画过最长的一卷。' : '最长纪录 ' + SV.b[id].d + ' 尺。'; else if (!done) t = '笔断在半路，没能成卷。' + TIPS[2]; else if (g === 3) t = '青绿到 ' + need + '% 才能成卷。' + TIPS[Math.random() * 2 | 0]; else if (W.lv.ride && g > 0) t = g === 1 ? '再撞碎几朵墨云，就是神品。' : '多跃起、多撞碎墨云，颜色铺得更宽。'; else if (g === 0) t = li === 4 ? '江山尽染。无尽长卷已经打开。' : '满卷青绿，可以落款了。'; else if (!G.eyeOK) t = '墨龙还没点睛，再来一次。'; else t = '再染 ' + Math.max(1, Math.ceil((GR[g - 1][0] - p) * 100)) + '% 就是' + GR[g - 1][1] + '。';
    $('tip').textContent = t; var nx = $('r2'); nx.style.display = li < 4 || (li === 4 && ok) || li === 5 ? '' : 'none'; nx.textContent = li === 5 ? '回首页' : li === 4 ? '无尽长卷' : '下一卷'; $('rh').style.display = li === 5 ? 'none' : ''; $('r1').className = nx.style.display ? 'btn bi' : 'btn q bi';
    var e = $('grade'); e.className = 'seal bi'; e.textContent = li === 5 ? '长卷' : (done && g < 3 ? GR[g][1] : '未成'); LT.length = 0; later(1, function () { e.className = 'seal bi on' + (li !== 5 && (g === 3 || !done) ? ' no' : ''); A.fx('stamp'); });
    A.setHeat(.65); A.wind(0);
  }
  function list() {
    var h = '', all = YH.LV.concat([YH.ENDLESS]); all.forEach(function (l, i) {
      var op = i < 5 || (SV.b.qian && SV.b.qian.p >= GR[2][0]), b = SV.b[l.id], p = (l.pals || YH.LV[4].pals)[1][1], c = function (a) { return 'rgb(' + a.map(function (v) { return Math.round(v * 255); }).join(',') + ')'; }, g = b && i < 5 ? grade(b.p) : 3;
      var pts = '', pt2 = '', r = YH.rng(l.seed), x; for (x = 0; x <= 400; x += 16) { pts += x + ',' + (66 - 40 * Math.abs(Math.sin(x * .013 + i)) * (.55 + .45 * r()) - 8 * r()) + ' '; pt2 += x + ',' + (80 - 34 * Math.abs(Math.sin(x * .019 + i * 2.1)) * (.5 + .5 * r())) + ' '; }
      h += '<button class="row bi' + (op ? '' : ' lock') + '" data-i="' + i + '"' + (op ? '' : ' disabled') + '><svg class="sw" viewBox="0 0 400 88" preserveAspectRatio="none" width="100%" height="100%"><rect width="400" height="88" fill="' + c(op ? p.pap : [.89, .85, .77]) + '"/><polygon points="0,88 ' + pts + '400,88" fill="' + (b && g < 3 ? c(p.blue) : c(p.ink)) + '" opacity="' + (b && g < 3 ? .55 : .20) + '"/><polygon points="0,88 ' + pt2 + '400,88" fill="' + (b && g < 3 ? c(p.green) : c(p.ink)) + '" opacity="' + (b && g < 3 ? .75 : .26) + '"/><rect width="230" height="88" fill="url(#f' + i + ')"/><defs><linearGradient id="f' + i + '"><stop offset="0" stop-color="#f8edd2" stop-opacity=".96"/><stop offset=".6" stop-color="#f8edd2" stop-opacity=".8"/><stop offset="1" stop-color="#f8edd2" stop-opacity="0"/></linearGradient></defs></svg><span class="tx"><b>' + l.name + '</b><span>' + (op ? l.play || l.hint : '画成《千里江山》后打开') + '</span></span>' + (g < 3 ? '<span class="seal gr">' + GR[g][1] + '</span>' : '') + '</button>';
    }); $('list').innerHTML = h;
  }
  var LT = []; function later(t, f) { LT.push([t, f]); }
  function play(i) {
    A.init(); show('load'); ST = 'load'; $('lt').textContent = '正在铺纸研墨';
    setTimeout(function () { start(i, false); show('hud'); ST = 'play'; last = 0; stick.on = false; stick.dx = stick.dy = 0; mini(true); hudAll(); $('say').classList.remove('on'); LT.length = 0; var n = $('name'); n.children[0].textContent = W.lv.name; n.children[1].textContent = W.lv.poem.join('，'); n.children[2].textContent = W.lv.play || '能飞多远，画多长'; later(.2, function () { n.classList.add('on'); }); later(2.1, function () { n.classList.remove('on'); }); if (li > 0 && W.lv.hint) later(4.2, function () { say(W.lv.hint, 2.6); }); }, 60);
  }
  function home() { show('home'); ST = 'home'; start(0, true); }
  function pause(b) { if (b && ST === 'play' && !G.end && !G.dead) { ST = 'pau'; show('pau'); A.wind(0); } else if (!b && ST === 'pau') { ST = 'play'; show('hud'); last = 0; } }
  function snd() { var on = SV.snd; [].forEach.call(document.querySelectorAll('.snd'), function (b) { b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5l5 4v-13l-5 4z"/>' + (on ? '<path d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.8a7.5 7.5 0 0 1 0 10.4"/>' : '<path d="M16.5 9.8l4.4 4.4M20.9 9.8l-4.4 4.4"/>') + '</svg>'; }); }
  function on(id, f) { $(id).addEventListener('click', function (e) { e.stopPropagation(); A.init(); A.fx('tap'); f(); }); }
  on('go', function () { var i = 0; while (i < 4 && passed(i)) i++; play(i); }); on('pick', function () { list(); show('sel'); }); on('back', function () { show('home'); });
  function up(e, box, at) { var t = e.target; while (t && t !== box && !t.hasAttribute(at)) t = t.parentNode; return t && t !== box && !t.disabled ? t.getAttribute(at) : null; }
  $('list').addEventListener('click', function (e) { var k = up(e, this, 'data-i'); if (k !== null) { A.init(); A.fx('tap'); play(+k); } });
  $('cards').addEventListener('click', function (e) { var k = up(e, this, 'data-k'); if (k) choose(k); });
  on('pz', function () { pause(true); }); on('con', function () { pause(false); }); on('again', function () { play(li); }); on('quit', home); on('rh', home);
  function ctlUI() { $('ctl').textContent = SV.drag ? '操控：拖动' : '操控：摇杆'; } ctlUI(); on('ctl', function () { SV.drag = SV.drag ? 0 : 1; save(); ctlUI(); });
  on('r1', function () { play(li); }); on('r2', function () { if (li === 5) home(); else play(li + 1); });
  [].forEach.call(document.querySelectorAll('.snd'), function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); SV.snd = SV.snd ? 0 : 1; save(); A.init(); A.mute(!SV.snd); snd(); }); });
  $('sp').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); A.init(); if (G.gauge < 100) say('彩墨还没攒满', .9); else splash(); });
  $('rl').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); A.init(); roll(); });

  /* —— 摇杆 —— 按在哪儿，就在哪儿出现；推远了，底座跟着手走 */
  var JY = $('joy'), JR = 46; function joyUI() {
    var h = $('hud'), v = ST === 'play' && (!SV.drag || h.classList.contains('joy')) && G && !G.demo && !h.classList.contains('cine') && !h.classList.contains('one') && !G.end && !G.dead, on = v && stick.on, x = on ? stick.sx : Math.min(96, CW * .24), y = on ? stick.sy : CH - (CH < 480 ? 118 : 196);
    JY.className = on ? 'on' : v ? 'rest' : ''; if (v) { JY.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; JY.firstChild.style.transform = 'translate(' + (on ? stick.jx * JR : 0).toFixed(1) + 'px,' + (on ? stick.jy * JR : 0).toFixed(1) + 'px)'; }
  }
  function joyAt(x, y) { stick.px = x; stick.py = y; var dx = x - stick.sx, dy = y - stick.sy, d = Math.hypot(dx, dy), m; if (d > JR * 1.25) { m = 1 - JR * 1.25 / d; stick.sx += dx * m; stick.sy += dy * m; dx = x - stick.sx; dy = y - stick.sy; d = JR * 1.25; } m = d < 5 ? 0 : Math.pow(Math.min(1, (d - 5) / (JR - 5)), 1.15) / Math.max(d, 1); stick.jx = dx * m; stick.jy = dy * m; }
  /* —— 手势 —— */
  cv.addEventListener('pointerdown', function (e) { A.init(); if (stick.on && ST === 'play') return; stick.on = true; stick.id = e.pointerId; stick.lx = stick.px = stick.sx = e.clientX; stick.ly = stick.py = stick.sy = e.clientY; stick.dx = stick.dy = stick.jx = stick.jy = 0; if (ST === 'res') RS.drag = 1; joyUI(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
  cv.addEventListener('pointermove', function (e) {
    if (!stick.on || e.pointerId !== stick.id) return; var dx = e.clientX - stick.lx, dy = e.clientY - stick.ly; stick.lx = e.clientX; stick.ly = e.clientY;
    if (ST === 'res') { RS.s += dx * (2 * 66 / Math.max(.2, RS.t1 - RS.t0)) / CH; RS.idle = -1.5; return; }
    var k = 390 / clamp(Math.min(CW, CH), 320, 620); stick.dx += dx * k; stick.dy += dy * k; joyAt(e.clientX, e.clientY); joyUI();
  });
  function upx(e) { if (e.pointerId !== stick.id) return; stick.on = false; stick.id = -1; stick.jx = stick.jy = 0; RS.drag = 0; joyUI(); }
  cv.addEventListener('pointerup', upx); cv.addEventListener('pointercancel', upx);
  document.addEventListener('touchmove', function (e) { var t = e.target; while (t && t !== document) { if (t.id === 'list') return; t = t.parentNode; } if (e.cancelable) e.preventDefault(); }, { passive: false });
  window.addEventListener('keydown', function (e) { if (!e.repeat) { if (e.code === 'Space') splash(); if (e.code === 'ShiftLeft' || e.code === 'KeyE') roll(); } keys[e.code] = 1; if (e.code === 'Space') e.preventDefault(); if (e.code === 'Escape') { if (ST === 'play') pause(true); else pause(false); } });
  window.addEventListener('keyup', function (e) { keys[e.code] = 0; });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pause(true); A.sleep(true); } else { A.sleep(false); last = 0; } });
  function resize() { if (!R.ok) return; CW = Math.max(1, window.innerWidth); CH = Math.max(1, window.innerHeight); var d = dpr = Math.sqrt(pxOf(Q.tier) / (CW * CH)); R.size(CW, CH, Math.max(.75, d)); if (G && !G.demo) mini(true); if (ST === 'res') place(); }
  window.addEventListener('resize', resize);
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); R.ok = false; });
  cv.addEventListener('webglcontextrestored', function () { var w = R.restore(cv); resize(); if (w) R.world(w); last = 0; });

  /* —— 主循环 —— */
  var hudN = 0;
  /* 清晰度管家：真的掉帧才降，一步步缓过来再升；不重建画布，所以不会顿。
     手机省电模式会把刷新锁在 30 帧，那不是画面拖的：先降到最低试一下，没变快就原样放回去 */
  var Q = { n: 0, t: 0, bad: 0, good: 0, up: 0, probe: 0, was: 1, cap: 0, tier: 1 };
  function govern(dt) {
    if (dt > .12) { Q.n = Q.t = 0; return; } Q.n++; Q.t += dt; if (Q.n < 22) return; var a = Q.t / Q.n; Q.n = Q.t = 0; if (Q.cap > 0) Q.cap--; if (Q.up > 0) Q.up--;
    if (Q.probe) { Q.probe = 0; if (a < .0275) { setQ(.68); Q.up = 8; } else { setQ(Q.was); Q.cap = 90; } return; }
    if (a > .0295 && !Q.cap) { if (R.rs <= .60) return; Q.was = R.rs; Q.probe = 1; setQ(.58); return; }
    if (a > .0186 && a <= .0295) { Q.good = 0; if (++Q.bad >= 2) { Q.bad = 0; setQ(R.rs * .90); SV.qk = Math.min(3, (SV.qk || 1) * 1.07); if (Q.jump) { Q.up = 60; Q.jump = 0; } } return; }
    Q.bad = 0; if (a < .0174) { if (++Q.good >= 7 && !Q.up) { Q.good = 0; SV.qk = Math.max(.6, (SV.qk || 1) * .975); if (R.rs < 1) { Q.jump = 1; setQ(R.rs * 1.07); } } else if (Q.good === 3) Q.jump = 0; }
  }
  function setQ(v) { R.rs = clamp(v, .58, 1); if (R.rs > .97) R.rs = 1; R.reflect = R.rs < .72 ? 2 : 1; }
  /* 步子走匀：屏幕按固定的拍子刷新，每帧的时间贴到整拍上，零头记账慢慢还，画面就不会一顿一顿 */
  var BT = { p: 1 / 60, a: 0, n: 0, m: 0 };
  function even(dt) {
    if (dt < .003 || dt > .09) return dt; var n, e; if (dt < BT.p * .8) { BT.m += dt; if (++BT.n > 9) { BT.p = BT.m / BT.n; BT.n = BT.m = 0; } } else BT.n = BT.m = 0;
    n = Math.max(1, Math.round(dt / BT.p)); e = dt / n; if (Math.abs(e - BT.p) > BT.p * .2 / n + .0004) return dt; BT.p += (e - BT.p) * .012; BT.a += dt - n * BT.p; e = BT.a * .06; BT.a -= e; return n * BT.p + e;
  }
  function frame(now) {
    requestAnimationFrame(frame); if (!R.ok || !G || document.hidden || ST === 'load') { last = now; return; }
    if (!last) last = now; var dt = Math.min(.1, (now - last) / 1000); last = now;
    if (ST === 'play' || ST === 'home') govern(dt); dt = even(dt);
    if (ST === 'play' || ST === 'res') for (var l2 = LT.length - 1; l2 >= 0; l2--) { LT[l2][0] -= dt; if (LT[l2][0] <= 0) { var lf = LT[l2][1]; LT.splice(l2, 1); lf(); } }
    if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('say').classList.remove('on'); }
    if (ST === 'play' || ST === 'home') {
      if (G.frz > 0) { G.frz -= dt; if (G.frz <= 0) burst5(); else if (G.frz > .30) { var fz = dt * (G.frz - .30) / .14; tick(fz); camera(fz); } draw(0); return; } if (G.ray > 0) G.ray = G.bs === 5 ? Math.max(.02, 1.25 - G.bT * .75, .85 * ss(2.3, 2.8, G.bT)) : 0; var sp = 1; if (G.slow > 0) { G.slow -= dt; sp = G.bs === 5 ? .30 : .62; } g_sp += (sp - g_sp) * Math.min(1, dt * 8); if (Math.abs(sp - g_sp) < .02) g_sp = sp; var rest = dt * g_sp; while (rest > 1e-5 && (ST === 'play' || ST === 'home')) { var st = Math.min(rest, .018); if (rest - st < .003) st = rest; tick(st); rest -= st; }
      if (G.reset) { home(); return; } camera(dt * g_sp);
      if (ST === 'play' && ++hudN % 5 === 0) { gaugeUI(); pctUI(); if (hudN % 10 === 0) mini(false); }
    } else if (ST === 'res' || ST === 'pick') T += dt * (ST === 'pick' ? .15 : 1);
    draw(dt);
  }
  var g_sp = 1;
  function draw(dt) { if (ST === 'res') R.draw(viewScroll(dt)); else R.draw(view()); }
  function boot() {
    snd(); A.on = !!SV.snd;
    var ok = false; try { ok = R.init(cv); } catch (e) { ok = false; }
    if (!ok) { $('lt').textContent = '这台设备打不开画卷，请升级系统或换一台手机试试'; return; }
    resize(); home(); if (!YH.norun) { var t0 = clock(view(), 3); tune(t0, t0 * 1.25); } requestAnimationFrame(frame);
  }
  var arts = 0, fnt = 0; function both() { if (arts && fnt === 1) { fnt = 2; setTimeout(boot, 20); } } YH.loadArt(function () { arts = 1; both(); });
  if (document.fonts && document.fonts.load) { var go = 0, f = function () { if (!go) { go = 1; fnt = 1; both(); } }; Promise.all([document.fonts.load('40px YHbi', '鹤'), document.fonts.load('16px YHsong', '鹤')]).then(f, f); setTimeout(f, 1500); } else { fnt = 1; both(); }
})();
