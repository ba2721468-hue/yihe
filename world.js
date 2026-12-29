/* 一鹤点青山 · 山河：五卷关卡、地形、草木楼阁、仙鹤 */
(function () {
  'use strict';
  var NX = 161, clamp = YH.clamp, ss = YH.ss;
  function hex(s) { return [parseInt(s.substr(0, 2), 16) / 255, parseInt(s.substr(2, 2), 16) / 255, parseInt(s.substr(4, 2), 16) / 255]; }

  /* 色谱：绢、墨、石青、石绿、赭石、泥金；再加一套天光（key 日光 / amb 天光） */
  var HEX = ['pap', 'pap2', 'ink', 'fog', 'blue', 'green', 'ochre', 'gold', 'sunC', 'leafA', 'leafB'];
  function pal(o) {
    var d = {
      pap: 'ecdcb8', pap2: 'dcc393', ink: '2b2a2b', fog: 'eee2c6', blue: '1e5b88', green: '4b9076', ochre: 'cfa463', gold: 'f0c763',
      sunC: 'e8553a', leafA: 'ee93a6', leafB: 'e0602f', sun: [.17, .47, .062], le: .85, key: [1.16, 1.04, .86], amb: [.50, .57, .64],
      fogY: 3, mist: 5, fogD: 225, night: 0, ray: .55
    }, k;
    for (k in o) d[k] = o[k];
    HEX.forEach(function (k) { d[k] = hex(d[k]); });
    return d;
  }
  function mixPal(a, b, t, la) {
    var o = {}, k, i; for (k in a) { if (Array.isArray(a[k])) { o[k] = []; for (i = 0; i < a[k].length; i++) o[k][i] = a[k][i] + (b[k][i] - a[k][i]) * t; } else o[k] = a[k] + (b[k] - a[k]) * t; }
    o.L = YH.M.norm([Math.sin(la), o.le, -Math.cos(la)]); o.sunD = YH.M.norm([Math.sin(o.sun[0]), o.sun[1], -Math.cos(o.sun[0])]); return o;
  }
  /* 天色随画卷推进：t 从 0 到 1 */
  YH.daylight = function (lv, t) {
    var p = lv.pals, i = 0; t = clamp(t, 0, 1); while (i < p.length - 2 && t > p[i + 1][0]) i++;
    var u = p.length < 2 ? 0 : clamp((t - p[i][0]) / (p[i + 1][0] - p[i][0]), 0, 1); lv.pal = mixPal(p[i][1], p[Math.min(i + 1, p.length - 1)][1], u * u * (3 - 2 * u), lv.la); return lv.pal;
  };
  /* 没上色时是一张水墨：纸白、墨黑，只剩一轮红日；青绿越多，天色越透出来 */
  YH.inkish = function (P, k) {
    P.lp = P.night > .5 ? [.250, .262, .290] : [.955, .948, .925]; if (k < .002) return; var n = P.night, i, T = n > .5 ? [['pap', .235, .245, .27], ['pap2', .105, .110, .125], ['fog', .46, .475, .50], ['ink', .035, .036, .045], ['key', .82, .85, .92], ['amb', .40, .42, .47]] : [['pap', .960, .955, .935], ['pap2', .885, .880, .862], ['fog', .950, .945, .925], ['ink', .060, .058, .064], ['key', 1.06, 1.05, 1.02], ['amb', .54, .55, .57], ['sunC', 1, .965, .92]];
    T.forEach(function (q) { for (i = 0; i < 3; i++) P[q[0]][i] += (q[i + 1] - P[q[0]][i]) * k; }); P.ik = n > .5 ? k * .15 : k; P.ray *= 1 - .7 * k;
  };
  /* 墨龙一到，天色压成暗朱；点睛之后再散开 */
  YH.storm = function (lv, k) {
    if (k < .002) return; var a = lv.pal, s = {}, q; for (q in a) s[q] = a[q]; s.pap = [.205, .050, .056]; if (a.lp) s.lp = [.205, .050, .056]; s.pap2 = [.415, .098, .088]; s.fog = [.395, .122, .108]; s.ink = [.035, .022, .028]; s.sunC = [1, .34, .20]; s.key = [1.00, .80, .70]; s.amb = [.44, .36, .40]; s.ray = .35;
    lv.pal = mixPal(a, s, k, lv.la);
  };
  /* 闪电照亮的一瞬 */
  YH.lit = function (P, f) { if (f < .01) return; [['pap', .42, .30, .30], ['pap2', .46, .34, .33], ['fog', .40, .30, .30]].forEach(function (q) { for (var i = 0; i < 3; i++) P[q[0]][i] += q[i + 1] * f; }); for (var i = 0; i < 3; i++) { P.key[i] *= 1 + .55 * f; P.amb[i] *= 1 + .95 * f; } };
  var DAWN = { pap: 'f2d9b8', pap2: 'f0b088', fog: 'f7dcc2', sunC: 'ff7a4a', sun: [.15, .24, .080], le: .42, key: [1.18, .88, .64], amb: [.46, .48, .60], fogY: 4, mist: 7, ray: .8 },
    MORN = { pap: 'd6bb78', pap2: 'f1dba4', fog: 'f0e3c0', sunC: 'ffb765', sun: [.15, .50, .062], le: .80, key: [1.14, 1.02, .82], amb: [.47, .55, .60], ray: .34 },
    NIGHT = { pap: '46618c', pap2: '1f3155', ink: '0d1524', fog: '6f8cab', blue: '3277ae', green: '3f9a88', ochre: '9d8f80', gold: 'ffd98a', sunC: 'fff1cf', leafA: 'f6b8cc', sun: [-.12, .48, .092], le: .95, key: [.66, .80, 1.06], amb: [.30, .38, .56], fogY: 4, mist: 6, night: 1, fogD: 215, ray: .50 },
    GOLD = { pap: 'eccb8e', pap2: 'e9a45c', fog: 'f4d6a0', ink: '2a2320', blue: '1f5a90', green: '478c70', ochre: 'd0964f', gold: 'ffd672', sunC: 'ff6a32', sun: [0, .34, .092], le: .55, key: [1.22, .92, .62], amb: [.44, .46, .56], fogY: 3, mist: 6, ray: .85 };
  function mk(b, o) { var r = {}, k; for (k in b) r[k] = b[k]; for (k in o || {}) r[k] = o[k]; return pal(r); }

  /* boss：墨龙登场的位置（离卷尾多远）、龙身要染的段数、摆幅、是否吐墨 */
  YH.LV = [
    { id: 'chun', flora: { peachA: 3, peachB: 2.2, peachC: 2.4, pineB: 1.4, pineC: 1.4, leafA: 2, willow: .9, pineD: .8 }, lotus: 0.5, name: '春山', num: '卷一', len: 1700, seed: 71, hint: '',
      poem: ['春山多胜事', '赏玩夜忘归'], by: '于良史《春山夜月》',
      vw: 20, row: [[17, 27, 13, 25], [26, 38, 28, 46]], mid: .55, midH: [6, 14], pil: 0, river: 10, wind: .8, amp: 12, tree: 1.5, leaf: [.55, 0], storm: 0, therm: 0, ring: 6, crane: 3, crow: 2, V: 25, par: .61, cush: 11, la: -1.40, boss: { at: 880, need: 3, ax: 7, ay: 3, shot: 2, fan: 1 }, play: '一笔连墨渍', acts: [{ t: 'bi', a: 470, n: 6 }],
      pals: [[0, mk(DAWN)], [.42, mk(MORN)], [1, mk(MORN, { sun: [.12, .62, .060], pap: 'd2b46c', pap2: 'f4dea4', key: [1.16, 1.05, .86] })]] },
    { id: 'xia', flora: { pineA: 1.6, pineC: 1.8, pineD: 1.6, leafA: 1.6, bamboo: 1.8, willow: .7, leafB: 1.4, mapleA: 2.2, mapleB: 1.8 }, lotus: 0.8, name: '江峡', num: '卷二', len: 1960, seed: 206, hint: '',
      poem: ['两岸猿声啼不住', '轻舟已过万重山'], by: '李白《早发白帝城》',
      vw: 15, row: [[17, 25, 24, 40], [24, 36, 40, 60]], mid: .32, midH: [7, 16], pil: .30, river: 16, wind: 1.25, amp: 16, tree: 1.4, leaf: [.05, .30], storm: 0, therm: 0, ring: 8, crane: 3, crow: 4, V: 27, par: .36, cush: 10, la: 1.45, boss: { at: 950, need: 13, ax: 9, ay: 4, shot: 3, fan: 1 }, ride: 1, play: '化鲤，跃龙门', acts: [{ t: 'li', a: 330, b: 1010, gate: 1 }, { t: 'long', a: 1010, b: 1770 }],
      pals: [[0, mk(MORN, { pap: 'd8c88e', pap2: 'ece0ae', fog: 'ece6c8', fogY: 5, mist: 8, fogD: 190, sun: [-.14, .52, .055] })], [.5, mk(MORN, { pap: 'd4b974', pap2: 'f2dfa8', fog: 'efe6c6', sun: [-.14, .62, .055], blue: '1d5f8c', key: [1.14, 1.06, .90] })], [1, mk(GOLD, { sun: [-.12, .36, .08] })]] },
    { id: 'yun', sea: 5.2, flora: { pineA: 3, pineB: 2.4, pineC: 3, pineD: 3.4, peachB: .7, leafA: 1 }, lotus: 0, name: '云海', num: '卷三', len: 1960, seed: 333, hint: '',
      poem: ['只在此山中', '云深不知处'], by: '贾岛《寻隐者不遇》',
      vw: 17, row: [[13, 21, 26, 44], [18, 30, 44, 64]], mid: .22, midH: [14, 24], pil: .85, river: 0, wind: 1.0, amp: 14, tree: 1.6, leaf: [0, .10], storm: 0, therm: 6, ring: 8, crane: 4, crow: 5, V: 28, par: .69, cush: 9, la: -1.45, boss: { at: 920, need: 4, ax: 10, ay: 5, shot: 3, fan: 2 }, pick: 170, play: '七弦踏音', acts: [{ t: 'qin', a: 330, b: 850 }],
      pals: [[0, mk(DAWN, { fogY: 13, mist: 8, fogD: 245, pap: 'f3dfc4', fog: 'fdebd8', sun: [.10, .26, .095] })], [.55, mk(MORN, { fogY: 13, mist: 8, fogD: 250, pap: 'bcd8e2', pap2: 'fbe6c4', fog: 'fdf6ea', sun: [.10, .46, .07] })], [1, mk(GOLD, { fogY: 12, mist: 8, fogD: 245, fog: 'ffe3bb', sun: [.08, .30, .10] })]] },
    { id: 'ye', flora: { leafB: 2.6, pineC: 2, pineD: 2, peachB: 2.4, bamboo: 1, willow: .6, pineA: 1 }, lotus: 0.5, name: '夜月', num: '卷四', len: 1960, seed: 418, hint: '天黑了，去接孔明灯',
      poem: ['月出惊山鸟', '时鸣春涧中'], by: '王维《鸟鸣涧》',
      vw: 17, row: [[17, 26, 18, 34], [24, 36, 34, 56]], mid: .45, midH: [7, 17], pil: .28, river: 12, wind: 1.35, amp: 15, tree: 1.5, leaf: [.22, 0], storm: 6, therm: 2, ring: 8, crane: 4, crow: 5, V: 28, par: .65, cush: 9, la: 1.40, boss: { at: 920, need: 5, ax: 11, ay: 5, shot: 3, fan: 2 }, pick: 170, lamp: 1, play: '续灯，连北斗', acts: [{ t: 'xing', a: 560 }],
      pals: [[0, mk(GOLD, { pap: 'c99ab0', pap2: 'f08a5c', fog: 'e9b79c', sun: [-.12, .16, .085], sunC: 'ff5a3c', key: [1.20, .72, .62], amb: [.46, .44, .64], fogY: 4, mist: 7 })], [.30, mk(NIGHT, { sun: [-.12, .36, .092], pap: '5a6a98', pap2: '34406c' })], [1, mk(NIGHT)]] },
    { id: 'qian', flora: { mapleA: 2.4, mapleB: 2, pineA: 1.4, pineC: 1.6, pineD: 1.6, leafA: 1.6, peachA: .8, bamboo: .6 }, lotus: 0.4, name: '千里江山', num: '卷五', len: 2420, seed: 577, hint: '最后一卷，把整片江山都点亮',
      poem: ['江山如画', '一时多少豪杰'], by: '苏轼《念奴娇·赤壁怀古》',
      vw: 16, row: [[17, 27, 20, 42], [24, 38, 38, 64]], mid: .42, midH: [8, 18], pil: .42, river: 15, wind: 1.4, amp: 17, tree: 1.5, leaf: [.12, .14], storm: 5, therm: 4, ring: 11, crane: 5, crow: 7, V: 29, par: .60, cush: 8.5, la: -1.45, boss: { at: 940, need: 5, ax: 12, ay: 6, shot: 4, fan: 3 }, pick: 170, play: '万里江山，一卷看尽', acts: [{ t: 'bi', a: 400, n: 8 }, { t: 'li', a: 660, b: 1040 }, { t: 'xing', a: 1230 }],
      pals: [[0, mk(MORN, { pap: 'd0b26a', pap2: 'f4dca0', sun: [0, .56, .06], ink: '2a2320', green: '4a9074' })], [.25, mk(GOLD)], [.40, mk(GOLD, { sun: [0, .13, .10], pap: 'd8928a', pap2: 'f27a48', fog: 'f0b088', sunC: 'ff4c2a', key: [1.25, .74, .52], amb: [.46, .44, .62] })], [.49, mk(NIGHT, { sun: [0, .40, .10] })], [.64, mk(NIGHT, { sun: [0, .52, .10] })], [.90, mk(GOLD, { sun: [0, .30, .10] })], [1, mk(GOLD, { sun: [0, .40, .095] })]] }
  ];
  YH.LV.forEach(function (l) { YH.daylight(l, 0); });
  YH.ENDLESS = { id: 'wu', name: '无尽长卷', num: '别卷', len: 1500, seed: 900, hint: '能飞多远，画就有多长', poem: ['黄鹤一去不复返', '白云千载空悠悠'], by: '崔颢《黄鹤楼》' };

  /* —— 生成一卷 —— */
  YH.build = function (lv, seed) {
    var R = YH.rng(seed), L = lv.len, EXT = 340, NZ = L + EXT, h = new Float32Array(NX * NZ), rel = new Float32Array(NX * NZ), i, j, k;
    var a1 = R() * 6.28, a2 = R() * 6.28, a3 = R() * 6.28;
    function cx(s) {
      var e = ss(0, 130, s);
      return e * lv.amp * (.62 * Math.sin(s * .0105 * lv.wind + a1) + .38 * Math.sin(s * .0231 * lv.wind + a2)) - e * 0 ;
    }
    var N = YH.n2, A = YH.noiseBuf, B = YH.noiseBufB, ox = R() * 256, oz = R() * 256, R2 = YH.rng(seed * 7 + 3);
    /* 玩法段落：ACT(s, 前留, 后留, 种类) 问这一处归不归某一段 */
    var acts = (lv.acts || []).map(function (q) { var o = {}, k; for (k in q) o[k] = q[k]; if (!o.b) o.b = o.a + (o.t === 'bi' ? 190 : o.t === 'xing' ? 40 : 0); return o; });
    function inAct(s, f, b, t) { for (var k = 0; k < acts.length; k++) if ((!t || t.indexOf(acts[k].t) >= 0) && s > acts[k].a - f && s < acts[k].b + b) return acts[k]; return null; }
    /* 江心线 */
    function rc(s) { return cx(s) + 7 * Math.sin(s * .031 + a3); }
    /* 起伏的底 */
    for (j = 0; j < NZ; j++) {
      var rc0 = rc(j), rw = lv.river * (.8 + .35 * Math.sin(j * .017 + a1));
      for (i = 0; i < NX; i++) {
        var x = i - 80, g = 1.2 + N(A, x * .62 + ox, j * .62 + oz) * 7.5 - 2.2;
        if (lv.river) {
          var rd = Math.abs(x - rc0 + (N(B, x * .5, j * .5 + ox) - .5) * 9);
          g = g * ss(rw * .7, rw * 1.9, rd) - 3.2 * (1 - ss(rw * .45, rw * 1.05, rd));
        } else g = g * .8 + .4;
        h[j * NX + i] = g;
      }
    }
    /* 预先铺好几层噪声，叠山时直接取用 */
    var F1 = new Float32Array(NX * NZ), F2 = new Float32Array(NX * NZ), F3 = new Float32Array(NX * NZ);
    for (j = 0; j < NZ; j++) for (i = 0; i < NX; i++) { var qn = j * NX + i; F1[qn] = (N(B, i * 1.7 + ox, j * 1.7) - .5) * .34; F2[qn] = (N(B, i * 1.7, j * 1.7 + oz) - .5) * .34; F3[qn] = .90 + .20 * N(A, i * 2.6 + oz, j * 2.6 + ox); }
    /* 叠山：每座峰先算好一圈的褶子，再铺下去 */
    var peaks = [], TN = 192, RT = new Float32Array(TN + 2), C1 = new Float32Array(TN + 2), C2 = new Float32Array(TN + 2), DN = 128, E0 = [new Float32Array(DN + 2), new Float32Array(DN + 2)], E1 = new Float32Array(DN + 2), E2 = new Float32Array(DN + 2);
    for (i = 0; i <= DN + 1; i++) { var q9 = i / DN, b9 = 1 - q9; b9 = b9 > 0 ? b9 * b9 * (3 - 2 * b9) : 0; E0[0][i] = .80 * Math.pow(b9, .92) + .20 * Math.pow(Math.max(0, 1 - q9), 1.5); E0[1][i] = 1 - ss(.42, 1, q9) * .97 - .10 * q9; E1[i] = ss(.03, .30, q9) * (1 - ss(.80, 1, q9)); E2[i] = ss(.30, .58, q9) * (1 - ss(.84, 1, q9)); }
    function lobe(u) { u -= Math.floor(u); u = Math.abs(2 * u - 1); return Math.pow(u, 1.8); }
    function peak(x, s, r, a, t, sub) {
      var p1 = R() * 6.28, p2 = R() * 6.28, p3 = R() * 6.28, sx = .85 + R() * .35, sz = .85 + R() * .35, R1 = Math.ceil(r * 1.45), nf = t === 1 ? 6 + (R() * 3 | 0) : clamp(Math.round(r / 2.9), 4, 12), am = [], w1 = R() * 6.28, w2 = R() * 6.28, k, e0 = E0[t], A1 = t === 1 ? .10 : .20, A2 = t === 1 ? .05 : .085;
      if (!sub) peaks.push({ x: x, s: s, r: r, a: a, t: t }); for (k = 0; k < nf; k++) am.push(.5 + .5 * R());
      for (k = 0; k <= TN + 1; k++) { var th = k / TN * 6.2832, ph = nf * k / TN + .34 * Math.sin(2 * th + w1) + .17 * Math.sin(5 * th + w2) + p3; RT[k] = 1 / (1 + .13 * Math.sin(3 * th + p1) + .08 * Math.sin(7 * th + p2)); C1[k] = lobe(ph) * am[((Math.floor(ph) % nf) + nf) % nf] * A1; C2[k] = lobe(ph * 2 + .5) * A2; }
      var j0 = Math.max(0, Math.floor(s - R1)), j1 = Math.min(NZ - 1, Math.ceil(s + R1)), i0 = Math.max(0, Math.floor(x + 80 - R1)), i1 = Math.min(NX - 1, Math.ceil(x + 80 + R1)), rm = r * 1.28, ir = 1 / r;
      for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
        var qi = j * NX + i, dx = (i - 80 - x) * sx + F1[qi] * r, dz = (j - s) * sz + F2[qi] * r, d = Math.sqrt(dx * dx + dz * dz); if (d > rm) continue;
        var tq = (Math.atan2(dz, dx) + 3.14159265) * TN / 6.2831853, ti = tq | 0, tf = tq - ti, q = d * ir * (RT[ti] + (RT[ti + 1] - RT[ti]) * tf); if (q >= 1) continue;
        var dq = q * DN, di = dq | 0, df = dq - di, f = e0[di] + (e0[di + 1] - e0[di]) * df - (C1[ti] + (C1[ti + 1] - C1[ti]) * tf) * E1[di] - (C2[ti] + (C2[ti + 1] - C2[ti]) * tf) * E2[di];
        if (f <= 0) continue; f *= F3[qi];
        var v = a * f - 3.7 * (1 - ss(0, .11, f)), o = h[qi], kk = (t === 1 ? 5 : 7) * Math.min(1, f * 3), sq = Math.sqrt((o - v) * (o - v) + kk); h[qi] = .5 * (o + v + sq) - Math.sqrt(kk) * .12;
        var wv = ss(-2.5, 2.5, v - o); rel[qi] = rel[qi] * (1 - wv) + Math.min(1, f) * wv;
      }
    }
    /* 主峰旁边再生几座矮峰，才像一丛山 */
    function kids(x, s, r, a, t) {
      if (t === 1) return; var m = R() * 3.4 | 0; for (var k = 0; k < m; k++) { var an = R() * 6.28, d = r * rr(.40, .62), x2 = x + Math.cos(an) * d, s2 = s + Math.sin(an) * d, r2 = r * rr(.34, .52); if (s2 < 2 || Math.abs(x2 - cx(s2)) - r2 * .9 < lv.vw * .75) continue; peak(x2, s2, r2, a * rr(.52, .80), 0, 1); }
    }
    function rr(a, b) { return a + (b - a) * R(); }
    var s, side;
    for (side = -1; side <= 1; side += 2) {
      for (s = side * 7 + 16; s < NZ + 10; s += rr(17, 27)) {
        var rw0 = lv.row[0], r0 = rr(rw0[0], rw0[1]), easy = 1 - .45 * (1 - ss(60, 260, s));
        var px0 = cx(s) + side * (lv.vw + r0 * rr(.42, .85)), pa0 = rr(rw0[2], rw0[3]) * easy, pt0 = lv.pil > .6 && R() < .45 ? 1 : 0; peak(px0, s, r0, pa0, pt0); kids(px0, s, r0, pa0, pt0);
      }
      for (s = rr(0, 20); s < NZ + 10; s += rr(20, 31)) {
        var rw1 = lv.row[1], r1 = rr(rw1[0], rw1[1]);
        var px1 = cx(s) + side * (lv.vw + r1 * .9 + rr(16, 30)), pa1 = rr(rw1[2], rw1[3]), pt1 = lv.pil > .6 && R() < .3 ? 1 : 0; peak(px1, s, r1, pa1, pt1); kids(px1, s, r1, pa1, pt1);
      }
    }
    /* 谷中的小山与石柱：路线的主角 */
    for (s = 120; s < NZ - 20; s += rr(34, 52)) {
      var u = R(), px = cx(s) + rr(-.62, .62) * lv.vw; if (inAct(s, 24, 24, 'li qin')) continue;
      if (u < lv.mid) peak(px, s, rr(12, 19), rr(lv.midH[0], lv.midH[1]), 0);
      else if (u < lv.mid + lv.pil * .8 && (!lv.boss || s < L - lv.boss.at - 20 || s > L)) peak(px, s, rr(5.5, 9), rr(20, 38), 1);
    }
    /* 化鲤那一段：江面拓宽，两岸收成峭壁，江心留几块礁石 */
    acts.forEach(function (q) {
      if (q.t === 'qin') for (j = Math.max(0, q.a - 30); j < Math.min(NZ, q.b + 40); j++) { var kq = ss(q.a - 30, q.a + 6, j) * (1 - ss(q.b + 6, q.b + 40, j)), cq = cx(j); for (i = 0; i < NX; i++) { var lq = 1 + 74 * Math.pow(ss(17, 34, Math.abs(i - 80 - cq)), 1.2); if (h[j * NX + i] > lq) h[j * NX + i] += (lq - h[j * NX + i]) * kq; } }
      if (q.t !== 'li') return; q.rock = []; q.chain = []; q.leap = [];
      for (j = Math.max(0, q.a - 40); j < Math.min(NZ, q.b + 70); j++) { var kw = ss(q.a - 40, q.a - 4, j) * (1 - ss(q.b + 34, q.b + 70, j)), c0 = rc(j), wd = 12.6 + 1.6 * Math.sin(j * .05 + a1); for (i = 0; i < NX; i++) { var rd2 = Math.abs(i - 80 - c0) + (N(B, i * .9, j * .9 + ox) - .5) * 4, lim = -3.3 * (1 - ss(wd - 3, wd + .6, rd2)) + 62 * Math.pow(ss(wd - .2, wd + 30, rd2), 1.25); i0(j * NX + i, lim, kw); } }
      function i0(qi, lim, kw) { if (h[qi] > lim) { h[qi] += (lim - h[qi]) * kw; } }
      /* 一拍一拍排好：铁锁要钻过去或跳过去，礁石要绕开，金圈要跃起来穿 */
      var seq = q.gate ? ['ring', 'chain', 'rock', 'ring', 'chain', 'rock', 'ring', 'chain', 'ring', 'rock', 'chain', 'ring'] : ['ring', 'chain', 'rock', 'ring', 'chain', 'ring'], gp = (q.b - q.a - 150) / seq.length;
      seq.forEach(function (t, n) {
        var s1 = q.a + 78 + n * gp + (R2() - .5) * 5, sd = R2() < .5 ? -1 : 1; if (t === 'chain') q.chain.push({ s: s1, on: 1, t: 0 }); else if (t === 'ring') q.leap.push({ s: s1, x: rc(s1) + sd * 4.6 * R2(), y: 6.2 + R2() * 1.6 });
        else [sd, -sd * .35].forEach(function (e, z) { var s2 = s1 + z * 15, x2 = rc(s2) + e * 6.2, r2 = z ? 2.5 : 3.1; q.rock.push({ s: s2, x: x2, r: r2 }); for (var jj = Math.floor(s2 - 6); jj <= s2 + 6; jj++) for (var ii = Math.floor(x2 + 80 - 6); ii <= x2 + 86; ii++) { var d0 = Math.hypot(ii - 80 - x2, jj - s2) / r2 + (N(B, ii * 7, jj * 7) - .5) * .5, hr = 11.5 * Math.pow(Math.max(0, 1 - d0 / 1.35), .82) + (N(B, ii * 11, jj * 11 + 40) - .5) * 2.2 - 3.3; var q0 = jj * NX + ii; if (hr > h[q0]) { h[q0] = hr; rel[q0] = clamp(hr / 7, 0, 1); } } });
      });
    });
    /* 细皴起伏 */
    for (j = 0; j < NZ; j++) for (i = 0; i < NX; i++) {
      var q = j * NX + i, v0 = h[q];
      if (v0 > 1) h[q] = v0 + (N(B, i * 4.1, j * 4.1) - .5) * Math.min(3.4, v0 * .24);
    }
    /* 墨龙的地盘：正中的山压矮些，别挡着龙 */
    if (lv.boss) for (j = Math.max(0, Math.floor(L - lv.boss.at) - 12); j < NZ; j++) { var ar = ss(-12, 22, j - (L - lv.boss.at)), ac = cx(j); for (i = 0; i < NX; i++) { q = j * NX + i; if (h[q] > 9) { var aw = ar * (1 - ss(15, 36, Math.abs(i - 80 - ac))); if (aw > 0) h[q] += ((9 + (h[q] - 9) * .30) - h[q]) * aw; } } }
    /* 法线、山影的地平角、凹处的遮蔽、褶线、离水高度：都存进贴图，逐像素取用 */
    var G = new Uint8Array(NX * NZ * 4), MK = new Uint8Array(NX * NZ * 4), nyA = new Float32Array(NX * NZ), hzA = new Float32Array(NX * NZ), land = 0, bl = new Float32Array(NX * NZ), b2 = new Float32Array(NX * NZ), RB = 5, acc;
    for (j = 0; j < NZ; j++) { acc = 0; for (i = -RB; i < NX + RB; i++) { acc += Math.max(0, h[j * NX + clamp(i + RB, 0, NX - 1)]); if (i - RB - 1 >= -RB) acc -= Math.max(0, h[j * NX + clamp(i - RB - 1, 0, NX - 1)]); if (i >= 0 && i < NX) bl[j * NX + i] = acc / (2 * RB + 1); } }
    for (i = 0; i < NX; i++) for (j = 0; j < NZ; j++) { acc = 0; for (k = -RB; k <= RB; k += 2) acc += bl[clamp(j + k, 0, NZ - 1) * NX + i]; b2[j * NX + i] = acc / (RB + 1); }
    var sdx = Math.sin(lv.la), sds = Math.cos(lv.la), ST2 = [1.5, 3, 5, 7.5, 11, 15, 20, 27, 36, 48];
    for (j = 0; j < NZ; j++) { var jm = j > 1 ? -2 * NX : 0, jp = j < NZ - 2 ? 2 * NX : 0, ja = j ? -NX : 0, jb = j < NZ - 1 ? NX : 0; for (i = 0; i < NX; i++) {
      q = j * NX + i;
      var hv0 = h[q], c0 = hv0 > 0 ? hv0 : 0, xl = Math.max(0, h[i ? q - 1 : q]), xr = Math.max(0, h[i < NX - 1 ? q + 1 : q]), zl = Math.max(0, h[q + ja]), zr = Math.max(0, h[q + jb]);
      var nx0 = (xl - xr) * .5, nz0 = (zr - zl) * .5, nl = 1 / Math.sqrt(nx0 * nx0 + 1 + nz0 * nz0), hz = 0;
      for (k = 0; k < 10; k++) { var ii = Math.round(i + sdx * ST2[k]), jj = Math.round(j + sds * ST2[k]); if (ii < 0 || ii >= NX || jj < 0 || jj >= NZ) break; var ta = (h[jj * NX + ii] - c0) / ST2[k]; if (ta > hz) hz = ta; }
      var cv0 = (Math.max(0, h[i > 1 ? q - 2 : q]) + Math.max(0, h[i < NX - 2 ? q + 2 : q]) + Math.max(0, h[q + jm]) + Math.max(0, h[q + jp])) * .125 + (xl + xr + zl + zr) * .125 - c0;
      var o4 = q * 4; nyA[q] = nl; hzA[q] = hz; G[o4] = (nx0 * nl * .5 + .5) * 255; G[o4 + 1] = (nz0 * nl * .5 + .5) * 255; G[o4 + 2] = Math.min(255, hz / 3 * 255); G[o4 + 3] = clamp(.62 + (c0 - b2[q]) * .085, 0, 1) * 255;
      MK[o4 + 1] = clamp(.5 - cv0 * .30, 0, 1) * 255; MK[o4 + 2] = clamp(hv0 / 6 + .5, 0, 1) * 255; MK[o4 + 3] = rel[q] * 255;
    } }
    var W = { acts: acts, rc: rc, inAct: inAct, lv: lv, L: L, NX: NX, NZ: NZ, h: h, G: G, MK: MK, cx: cx, peaks: peaks, mask: new Uint8Array(NX * NZ), hit: new Uint8Array(NX * NZ), band: 46 };
    W.H = function (x, s) {
      x += 80; if (x < 0) x = 0; if (x > NX - 1.01) x = NX - 1.01; if (s < 0) s = 0; if (s > NZ - 1.01) s = NZ - 1.01;
      var i = x | 0, j = s | 0, fx = x - i, fz = s - j, q = j * NX + i;
      var v = (h[q] * (1 - fx) + h[q + 1] * fx) * (1 - fz) + (h[q + NX] * (1 - fx) + h[q + NX + 1] * fx) * fz;
      return v > 0 ? v : 0;
    };
    W.Hm = function (x, s, r) {
      var m = 0, a; for (a = 0; a < 9; a++) m = Math.max(m, W.H(x + (a % 3 - 1) * r, s + ((a / 3 | 0) - 1) * r)); return m;
    };
    function ny(x, s) { return nyA[(s | 0) * NX + (x + 80 | 0)]; }
    var BS = lv.boss ? L - lv.boss.at : L; for (j = 20; j < BS; j++) { var c = cx(j); for (i = 0; i < NX; i++) if (Math.abs(i - 80 - c) < W.band && h[j * NX + i] > .3) land++; }
    W.land = land;

    /* 草木：三五成林；山脊立孤松，水边有芦荷，路旁有花石 */
    var x1, s1, hh, eL = lv.pals[1][1].le, FL = [], GC = [], TK = YH.TREE, fl0 = lv.flora, fsum = 0, fk;
    function shade(x, s) { return hzA[(s | 0) * NX + (x + 80 | 0)] > eL ? -1 : 1; }
    for (fk in fl0) fsum += fl0[fk];
    function pickT() { var u = R() * fsum; for (var k in fl0) { u -= fl0[k]; if (u <= 0) return k; } return 'pineA'; }
    function plant(arr, k, x, s, sc, sink) { if (s < 2 || s > NZ - 4 || Math.abs(x) > 77) return; var hh = W.H(x, s), t = TK[k]; arr.push([x, hh - (sink === undefined ? .22 * sc * .3 : sink), s, sc, k, R() < .5 ? -1 : 1, R(), shade(x, s)]); }
    var cl = Math.round(NZ * .34 * lv.tree);
    for (k = 0; k < cl; k++) {
      var cs1 = R() * NZ, cx1 = (R() - .5) * 150, near0 = Math.abs(cx1 - cx(cs1)); if (near0 < 26 && R() < .35) continue; var hh1 = W.H(cx1, cs1), n1 = ny(cx1, cs1); if (hh1 < .9 || n1 < .52 || rel[(cs1 | 0) * NX + (cx1 + 80 | 0)] > .80 && R() < .7) continue;
      var ka = pickT(), kb = pickT(), m1 = 2 + (R() * R() * 8 | 0), sp1 = 2.2 + R() * 3.2; for (var z1 = 0; z1 < m1; z1++) { var ax1 = cx1 + (R() + R() - 1) * sp1 * 2, as1 = cs1 + (R() + R() - 1) * sp1 * 2; if (Math.abs(ax1) > 76 || as1 < 3 || as1 > NZ - 5) continue; if (ny(ax1, as1) < .50 || W.H(ax1, as1) < .7) continue; plant(FL, R() < .72 ? ka : kb, ax1, as1, rr(2.0, 3.5) * (z1 ? .92 : 1.12)); }
    }
    var R3 = YH.rng(seed * 13 + 5), R0 = R; R = R3; for (k = 0; k < cl * .9; k++) {
      var cs3 = R() * NZ, cx3 = cx(cs3) + (R() + R() - 1) * 62; if (Math.abs(cx3) > 74 || inAct(cs3, 6, 6, 'qin')) continue; var hh3 = W.H(cx3, cs3), n3 = ny(cx3, cs3); if (hh3 < .9 || n3 < .50) continue; var hi3 = rel[(cs3 | 0) * NX + (cx3 + 80 | 0)] > .55, k3 = hi3 ? ['pineA', 'pineC', 'pineD', 'pineB'][R() * 4 | 0] : pickT(), m3 = 1 + (R() * R() * 6 | 0);
      for (z1 = 0; z1 < m3; z1++) { ax1 = cx3 + (R() + R() - 1) * 5; as1 = cs3 + (R() + R() - 1) * 5; if (Math.abs(ax1) > 76 || as1 < 3 || as1 > NZ - 5 || ny(ax1, as1) < .48 || W.H(ax1, as1) < .7) continue; plant(FL, R() < .8 ? k3 : pickT(), ax1, as1, (hi3 ? rr(1.5, 2.6) : rr(1.9, 3.3)) * (z1 ? .88 : 1.1)); }
    } R = R0;
    peaks.forEach(function (p) { if (p.t !== 1 && R() < .55 || p.t === 1 && R() < .85) { var an = R() * 6.28, d = p.r * (p.t === 1 ? .15 : rr(.10, .30)); plant(FL, ['pineA', 'pineB', 'pineC', 'pineD'][R() * 4 | 0], p.x + Math.cos(an) * d, p.s + Math.sin(an) * d, rr(2.6, 4.2)); } });
    for (k = 0; k < NZ * 1.5; k++) {
      s = R() * (NZ - 6) + 3; var wx1 = cx(s) + (R() + R() - 1) * 40; if (Math.abs(wx1) > 76) continue; q = (s | 0) * NX + (wx1 + 80 | 0); var hv1 = h[q];
      if (hv1 > .8 && nyA[q] > .80) { var u1 = R(); plant(GC, u1 < .70 ? 'tuft' : 'stone', wx1, s, u1 < .70 ? rr(1.5, 2.7) : rr(1.6, 3.8), u1 < .70 ? .05 : .3); }
      else if (hv1 > -.35 && hv1 <= .6 && lv.river) plant(GC, 'reed', wx1, s, rr(1.8, 3.0), .12);
      else if (hv1 < -.5 && hv1 > -2.2 && lv.lotus && R() < lv.lotus) GC.push([wx1, -.06, s, rr(1.7, 3.0), 'lotus', R() < .5 ? -1 : 1, R(), 1]);
    }
    /* 村舍：平缓的岸边 */
    for (s = 90; s < NZ - 20; s += rr(70, 130)) for (var tv = 0; tv < 16; tv++) { var vx = cx(s) + (R() < .5 ? -1 : 1) * rr(10, 34), vs = s + rr(-16, 16); if (Math.abs(vx) > 74 || vs < 40) continue; q = (vs | 0) * NX + (vx + 80 | 0); if (h[q] > .9 && h[q] < 7 && nyA[q] > .90) { plant(FL, 'village', vx, vs, rr(4.2, 5.6), .25); break; } }
    var desc = function (a, b) { return b[2] - a[2]; }; function clr(t) { var a = inAct(t[2], 8, 8, 'qin'); return !(a && W.H(t[0], t[2]) < 9); } FL = FL.filter(clr); GC = GC.filter(clr); FL.sort(desc); GC.sort(desc); W.FL = FL; W.GC = GC;
    /* 楼阁：建在山顶、水边 */
    var P = [], last = -99;
    peaks.slice().sort(function (a, b) { return a.s - b.s; }).forEach(function (p) {
      if (p.s < 60 || p.s > NZ - 10 || p.s - last < 46 || Math.abs(p.x - cx(p.s)) > 40 || p.a > 46) return;
      var bx = p.x, bs = p.s, bh = -1, a, b; /* 找最高的平处 */
      for (a = -5; a <= 5; a++) for (b = -5; b <= 5; b++) { var hv = W.H(p.x + a, p.s + b); if (hv > bh) { bh = hv; bx = p.x + a; bs = p.s + b; } }
      if (bh < 4) return;
      P.push([bx, bh - .72, bs, 1.25 + R() * .5, R() * 6.28, R() < .5 ? 0 : 1, .92, shade(bx, bs) * .01]); last = p.s;
    });
    /* 江上小舟 */
    if (lv.river) for (s = 60; s < NZ - 10; s += rr(60, 120)) { x1 = cx(s) + 7 * Math.sin(s * .031 + a3) + rr(-3, 3); q = (s | 0) * NX + (x1 + 80 | 0); if (h[q] < -1 && !inAct(s, 30, 40, 'li')) GC.push([x1, -.10, s, 3.2, 'boat', R() < .5 ? -1 : 1, R(), 1]); } GC.sort(desc);
        W.pav0 = P.filter(function (p) { return !p[5]; }); W.pav1 = P.filter(function (p) { return p[5]; });

    /* 瀑布：从崖口顺着最陡的方向挂下去，到了缓坡就散成水雾 */
    var wf = [], wi = []; W.falls = [];
    for (s = 60; s < NZ - 30; s += rr(55, 95)) {
      var bw = null, bs2 = 9;
      for (var tr2 = 0; tr2 < 26; tr2++) { var fx0 = cx(s) + (R() < .5 ? -1 : 1) * rr(14, 40), fs = s + rr(-14, 14), top0 = W.H(fx0, fs); if (top0 < 14) continue; var dr = fx0 > cx(fs) ? -1 : 1, lowh = W.H(fx0 + dr * 13, fs); if (top0 - lowh > bs2) { bs2 = top0 - lowh; bw = [fx0, fs, dr]; } }
      if (!bw) continue; var fx1 = bw[0], fz1 = bw[1], ux = bw[2], uz = 0, fp = [], flat = 0, rnd = R(), wd = rr(.50, .95);
      for (k = 0; k < 80; k++) {
        var h0 = W.H(fx1, fz1), gx0 = (W.H(fx1 + 1.4, fz1) - W.H(fx1 - 1.4, fz1)) / 2.8, gz0 = (W.H(fx1, fz1 + 1.4) - W.H(fx1, fz1 - 1.4)) / 2.8, gg = Math.hypot(gx0, gz0); fp.push([fx1, h0, fz1, gg]); if (h0 < 1.1) break; if (gg < .45 && k > 4) { if (++flat > 3) break; } else flat = 0;
        if (gg > .05) { ux += (-gx0 / gg - ux) * .36; uz += (-gz0 / gg - uz) * .36; var ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul; } fx1 += ux * .55; fz1 += uz * .55; if (Math.abs(fx1) > 76 || fz1 < 4 || fz1 > NZ - 6) break;
      }
      var fn = fp.length; if (fn < 10 || fp[0][1] - fp[fn - 1][1] < 8) continue;
      for (var ps0 = 0; ps0 < 3; ps0++) for (k = 1; k < fn - 1; k++) { fp[k][0] = (fp[k - 1][0] + 2 * fp[k][0] + fp[k + 1][0]) / 4; fp[k][2] = (fp[k - 1][2] + 2 * fp[k][2] + fp[k + 1][2]) / 4; fp[k][3] = (fp[k - 1][3] + 2 * fp[k][3] + fp[k + 1][3]) / 4; }
      var base = wf.length / 7, dd = 0; for (k = 0; k < fn; k++) {
        var fa = fp[Math.max(0, k - 1)], fb = fp[Math.min(fn - 1, k + 1)], tx0 = fb[0] - fa[0], tz0 = fb[2] - fa[2], tl = Math.hypot(tx0, tz0) || 1, u0 = k / (fn - 1), w0 = wd * (.45 + .85 * u0) * (1 + .22 * Math.sin(k * .9 + rnd * 9)), al0 = ss(.40, 1.05, fp[k][3]) * ss(0, .10, u0) * ss(1, .90, u0); if (k) dd += Math.hypot(tl * .5, fp[k][1] - fp[k - 1][1]);
        for (q = -1; q <= 1; q++) { var qx = fp[k][0] - tz0 / tl * w0 * q, qz = fp[k][2] + tx0 / tl * w0 * q; wf.push(qx, W.H(qx, qz) + .24 + (q ? 0 : .10), -qz, q * .5 + .5, dd, rnd, al0); }
        if (k) for (q = 0; q < 2; q++) { var v4 = base + (k - 1) * 3 + q; wi.push(v4, v4 + 1, v4 + 3, v4 + 1, v4 + 4, v4 + 3); }
      }
      W.falls.push({ s: fp[fn - 1][2], x: fp[fn - 1][0], y: fp[fn - 1][1], w: wd, r: rnd });
    }
    W.wfV = new Float32Array(wf); W.wfI = new Uint16Array(wi);

    W.BS = BS; W.pick = lv.pick || (lv.acts ? 1e9 : Math.round(BS * .46)); var cr0 = lv.pick ? 250 : lv.acts ? 260 : W.pick;
    W.crows = []; for (k = 0; k < (lv.crow || 0); k++) { s = cr0 + 95 + (k + R() * .4) * (BS - cr0 - 190) / lv.crow; var cn = 3 + (R() * 2.4 | 0) + (k > 3 ? 1 : 0); var ia = inAct(s, 40, 34); if (ia) s = k % 2 ? ia.a - 78 : ia.b + 62; if (s > 200 && s < BS - 60 && !inAct(s, 40, 34) && !W.crows.some(function (c) { return Math.abs(c.s - s) < 60; })) W.crows.push({ s: s, n: cn, on: 1 }); }
    /* 金粉：沿山势的引路线 */
    W.gold = [];
    for (s = 262; s < BS - 70; s += rr(66, 96)) {
      var best = null, bs0 = -1e9, tr;
      for (tr = 0; tr < 7; tr++) {
        var off = rr(-24, 24), am = rr(-7, 7), pts = [], sc2 = 0, pm = null;
        for (k = 0; k < 10; k++) {
          var gs = s + k * 5.2, gx = cx(gs) + off + am * Math.sin(k * .5), gy = Math.max(W.Hm(gx, gs, 2.2), 1) + 4.2;
          if (pm !== null) { var dy = gy - pm; sc2 -= Math.max(0, Math.abs(dy) - 3) * 3; } sc2 += Math.min(gy, 20) * .28; if (gy > 34) sc2 -= 20;
          pm = gy; pts.push([gx, gy, gs]);
        }
        sc2 -= Math.abs(off) * .12;
        if (sc2 > bs0) { bs0 = sc2; best = pts; }
      }
      for (var ps = 0; ps < 3; ps++) for (k = 1; k < 9; k++) best[k][1] = Math.max(best[k][1], (best[k - 1][1] + best[k + 1][1]) / 2);
      best.forEach(function (p, n) { W.gold.push({ x: p[0], y: p[1], s: p[2], n: n, on: 1 }); });
    }
    for (k = 0; k < 13; k++) { var os = 62 + k * 7, ox2 = cx(os) + 9 * Math.sin(k * .42); W.gold.push({ x: ox2, y: Math.max(W.Hm(ox2, os, 3) + 4.4, 5.5), s: os, n: k % 10, on: 1 }); }
    for (var ps2 = 0; ps2 < 4; ps2++) for (k = W.gold.length - 12; k < W.gold.length - 1; k++) W.gold[k].y = Math.max(W.gold[k].y, (W.gold[k - 1].y + W.gold[k + 1].y) / 2);
    /* 玩法段落里只留它自己要的金粉 */
    W.gold = W.gold.filter(function (q) { return !inAct(q.s, 16, 10); });
    acts.forEach(function (q) { if (q.t !== 'li') return; q.leap.forEach(function (l) { for (k = -5; k <= 5; k++) { var u = k / 5, gs2 = l.s + u * 19; W.gold.push({ x: rc(gs2) + (l.x - rc(l.s)), y: Math.max(.5, l.y * (1 - u * u) + .3), s: gs2, n: k + 5, on: 1 }); } }); });
    W.gold.sort(function (a, b) { return a.s - b.s; });
    /* 墨圈 */
    W.rings = [];
    [168, 206].forEach(function (os, k) { var gx2 = cx(os) + (k ? 6 : -4); W.rings.push({ x: gx2, s: os, y: W.Hm(gx2, os, 5) + 7.5, r: 5.6, on: 1, a: R() * 6.28, t: 0 }); });
    var gap = (BS - 330) / Math.max(1, lv.ring - 2);
    for (k = 0; k < lv.ring - 2; k++) {
      s = 290 + k * gap + rr(0, gap * .4); x1 = cx(s) + rr(-13, 13);
      W.rings.push({ x: x1, s: s, y: W.Hm(x1, s, 5) + rr(7, 11), r: 5.4, on: 1, a: R() * 6.28, t: 0 });
    }
    W.rings = W.rings.filter(function (q) { return !inAct(q.s, 14, 12); });
    acts.forEach(function (q) { if (q.t === 'li') q.leap.forEach(function (l) { W.rings.push({ x: l.x, s: l.s, y: l.y, r: 4.6, on: 1, a: R2() * 6.28, t: 0, li: 1 }); }); });
    /* 被墨封住的鹤 */
    W.lost = [];
    gap = (BS - 260) / lv.crane;
    for (k = 0; k < lv.crane; k++) {
      var bz = null, bv = -1e9;
      for (tr = 0; tr < 40; tr++) {
        s = 230 + (k + R() * .75) * gap; x1 = cx(s) + rr(-26, 26); hh = W.H(x1, s); if (hh < 5) continue;
        var vv = -Math.abs(hh - 15) + ny(x1, s) * 12 - Math.abs(x1 - cx(s)) * .15; if (vv > bv) { bv = vv; bz = { x: x1, y: hh + 1.5, s: s, on: 1, t: 0 }; }
      }
      if (bz && !inAct(bz.s, 12, 8)) W.lost.push(bz);
    }
    /* 墨云与风柱 */
    W.storms = []; W.therm = [];
    for (k = 0; k < lv.storm; k++) {
      s = 300 + (k + R() * .6) * (BS - 340) / Math.max(1, lv.storm);
      if (!inAct(s, 30, 24)) W.storms.push({ s: s, x0: cx(s) + rr(-8, 8), x: 0, y: 0, am: rr(9, 16), sp: rr(.5, .85), ph: R() * 6.28, r: 6.5 });
    }
    for (k = 0; k < lv.therm; k++) {
      s = 230 + (k + R() * .5) * (BS - 280) / Math.max(1, lv.therm); x1 = cx(s) + rr(-12, 12);
      if (!inAct(s, 24, 16)) W.therm.push({ x: x1, s: s, r: 6.5, y: W.H(x1, s) });
    }
    W.gates = []; W.lamps = []; W.chains = []; acts.forEach(function (q) {
      if (q.chain) q.chain.forEach(function (c) { W.chains.push([rc(c.s), 0, c.s, 1, 0, 0, 1, 1]); });
      if (q.t === 'bi') { /* 墨渍：左右错开，得拐着弯才连得上 */
        q.tg = []; var sd = R2() < .5 ? -1 : 1, px = cx(q.a), ps = q.a, L = 0; for (k = 0; k < q.n; k++) { var u = q.n > 1 ? k / (q.n - 1) : 0, ts = q.a + 30 + u * 124 + (R2() - .5) * 7, tx = cx(ts) + sd * (9 + R2() * 15) * (k % 3 === 2 ? .35 : 1); sd = -sd; q.tg.push({ x: tx, s: ts, y: W.Hm(tx, ts, 3) + 1.5, r: 5.4 }); L += Math.hypot(tx - px, ts - ps); px = tx; ps = ts; } q.max = L * 1.42 + 34;
      }
      if (q.t === 'qin') { /* 一小段自写的曲子：数字是弦，横线是空拍，~ 是滑音 */
        q.e = 7.5; q.s0 = q.a + 48; q.m = q.a + (q.b - q.a) * .55; q.sw = 5.5; q.nt = []; var M = ('0-2-3-4-|3-2-0---|2-3-4-5-|6-5-4---|65435-3-|23420---|0~~~4-6-|5~~~2---|64646-5-|35354---').split('|'), n0 = 0, last = 0; M.forEach(function (b) { for (k = 0; k < 8; k++, n0++) { var c = b[k], s2 = q.s0 + n0 * q.e; if (s2 > q.b - 12) return; if (c === '-' || c === undefined) continue; if (c === '~') { var nx = last, z; for (z = k; z < 8; z++) if (/\d/.test(b[z])) { nx = +b[z]; break; } var t0 = k; while (b[t0 - 1] === '~') t0--; for (z = 0; z < 2; z++) { var u2 = (k - t0 + 1 + z * .5) / (4 - .0); q.nt.push({ s: s2 + z * q.e * .5, l: last + (nx - last) * Math.min(1, u2), d: last + (nx - last) * u2, k: 1, on: 1, t: 0 }); } continue; } last = +c; q.nt.push({ s: s2, l: last, d: last, k: 0, on: 1, t: 0 }); } });
      }
      if (q.t === 'long') { /* 墨云：左右高低错开 */
        q.blk = []; var n1 = 8, gp1 = (q.b - q.a - 210) / (n1 - 1), sx = R2() < .5 ? -1 : 1; for (k = 0; k < n1; k++) { var bs1 = q.a + 96 + k * gp1, bx1 = cx(bs1) + sx * (7 + R2() * 14); if (R2() < .78) sx = -sx; q.blk.push({ x: bx1, s: bs1, y: Math.max(W.Hm(bx1, bs1, 5) + 9, 12 + R2() * 14), r: 6.4 + R2() * 1.4, k: k % 3, on: 1, t: 0 }); }
      }
      if (q.gate) { var gx1 = rc(q.b); W.gates.push([gx1, 0, q.b, 1, Math.atan2(cx(q.b + 6) - cx(q.b - 6), 12) * -.6, 0, 1, 1]); FL.push([gx1, 18.9, q.b - 2.3, 8.9, 'plaque', 1, .5, 2]); }
    });
    FL.sort(desc); if (lv.lamp) for (s = 230; s < BS - 40; s += rr(58, 76)) { if (inAct(s, 26, 10)) continue; x1 = cx(s) + rr(-19, 19); W.lamps.push({ x: x1, s: s, y: W.Hm(x1, s, 4) + rr(6, 10), on: 1, t: 0, ph: R2() * 6 }); }
    return W;
  };

  /* —— 网格工具 —— */
  function Mesh() { this.v = []; this.i = []; }
  Mesh.prototype.add = function (p, n, c, w) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], w || 0); return this.v.length / 10 - 1; };
  Mesh.prototype.tri = function (a, b, c, col, w) {
    var n = YH.M.norm(YH.M.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    var k = this.add(a, n, col, w); this.add(b, n, col, w); this.add(c, n, col, w); this.i.push(k, k + 1, k + 2);
  };
  Mesh.prototype.quad = function (a, b, c, d, col, w) { this.tri(a, b, c, col, w); this.tri(a, c, d, col, w); };
  /* 环状放样：rings=[{c:[x,y,z],rx,ry}] 沿 z；wfn 可改颜色 */
  Mesh.prototype.lathe = function (rings, seg, colf, w) {
    var base = [], k, a, me = this;
    rings.forEach(function (r, q) {
      var row = []; for (a = 0; a <= seg; a++) {
        var t = a / seg * 6.2832, x = Math.cos(t), y = Math.sin(t);
        var pr = rings[Math.max(0, q - 1)], nx = rings[Math.min(rings.length - 1, q + 1)], dz = nx.c[2] - pr.c[2], dr = nx.rx - pr.rx;
        var n = YH.M.norm([x, y, dz ? -dr / Math.abs(dz) * (dz > 0 ? 1 : -1) : 0]);
        row.push(me.add([r.c[0] + x * r.rx, r.c[1] + y * r.ry, r.c[2]], n, colf(q, t), w));
      } base.push(row);
    });
    for (k = 0; k < base.length - 1; k++) for (a = 0; a < seg; a++) this.i.push(base[k][a], base[k][a + 1], base[k + 1][a + 1], base[k][a], base[k + 1][a + 1], base[k + 1][a]);
  };
  /* 竖直回转体 */
  Mesh.prototype.turn = function (prof, seg, col, m, sq) {
    var k, a, rows = [];
    for (k = 0; k < prof.length; k++) {
      var row = []; for (a = 0; a <= seg; a++) {
        var t = (a + (sq ? .5 : 0)) / seg * 6.2832, x = Math.cos(t), z = Math.sin(t), p = prof[k], q = prof[Math.min(k + 1, prof.length - 1)], o = prof[Math.max(0, k - 1)];
        var n = YH.M.norm([x * (q[1] - o[1] + .001), -(q[0] - o[0]), z * (q[1] - o[1] + .001)]);
        row.push(this.add([x * p[0], p[1], z * p[0]], n, col, m));
      } rows.push(row);
    }
    for (k = 0; k < rows.length - 1; k++) for (a = 0; a < seg; a++) this.i.push(rows[k][a], rows[k + 1][a], rows[k + 1][a + 1], rows[k][a], rows[k + 1][a + 1], rows[k][a + 1]);
  };

  YH.meshes = {
    pine: function () {
      var m = new Mesh(), t = [0, 0, 0], k;
      m.turn([[.10, -.3], [.07, .6], [.04, 1.5]], 4, t, 0);
      [[.02, .55, .02, .62], [.16, .95, -.1, .50], [-.08, 1.32, .06, .40], [.02, 1.66, 0, .25]].forEach(function (p, q) {
        var b = m.v.length / 10, n = 10, a, r = p[3];
        var c = m.add([p[0], p[1] + r * .42, p[2]], [0, 1, 0], t, 1), lo = [], mid = [];
        for (a = 0; a <= n; a++) {
          var th = a / n * 6.2832 + q, wv = 1 + .13 * Math.sin(a * 2.9 + q * 2), x = Math.cos(th), z = Math.sin(th);
          mid.push(m.add([p[0] + x * r * .66 * wv, p[1] + r * .30, p[2] + z * r * .66 * wv], YH.M.norm([x * .6, .8, z * .6]), t, 1));
          lo.push(m.add([p[0] + x * r * wv, p[1], p[2] + z * r * wv], YH.M.norm([x, .25, z]), t, 1));
        }
        for (a = 0; a < n; a++) m.i.push(c, mid[a + 1], mid[a], mid[a], mid[a + 1], lo[a + 1], mid[a], lo[a + 1], lo[a]);
      });
      return m;
    },
    plum: function () {
      var m = new Mesh(), t = [0, 0, 0], k, a, b;
      m.turn([[.09, -.3], [.06, .5], [.03, 1.0]], 4, t, 0);
      [[-.05, 1.12, .02, .46], [.34, .92, .12, .33], [-.36, .86, -.10, .35], [.06, .82, -.34, .31], [.02, .80, .36, .30], [.14, 1.42, -.05, .28]].forEach(function (p, q) {
        var n = 7, rows = [], r = p[3];
        for (k = 0; k <= 4; k++) { var row = [], v = k / 4 * 3.1416, y = Math.cos(v), rr = Math.sin(v); for (a = 0; a <= n; a++) { var th = a / n * 6.2832 + q, wv = 1 + .13 * Math.sin(a * 3.1 + k * 2 + q), x = Math.cos(th) * rr, z = Math.sin(th) * rr; row.push(m.add([p[0] + x * r * wv, p[1] + y * r * .72, p[2] + z * r * wv], YH.M.norm([x, y * 1.3 + .2, z]), t, 1)); } rows.push(row); }
        for (k = 0; k < 4; k++) for (a = 0; a < n; a++) m.i.push(rows[k][a], rows[k][a + 1], rows[k + 1][a + 1], rows[k][a], rows[k + 1][a + 1], rows[k + 1][a]);
      });
      return m;
    },
    pav: function (tall) {
      var m = new Mesh(), stone = [.40, .37, .33], red = [.70, .20, .14], wall = [.93, .86, .70], tile = [.16, .40, .50], gold = [.95, .74, .30], n = tall ? 6 : 4, lv = tall ? 3 : 1, y = 0, k, a;
      m.turn([[1.18, -1.2], [1.18, .16], [0, .16]], n, stone, 2, 1);
      for (k = 0; k < lv; k++) {
        var s = 1 - k * .2, hh = tall ? .72 : .95, y0 = y + .16;
        m.turn([[.66 * s, y0], [.66 * s, y0 + hh]], n, k === 0 && !tall ? wall : [1, .86, .55], k === 0 && !tall ? 2 : 3, 1);
        for (a = 0; a < n; a++) {
          var t = (a + .5) / n * 6.2832, x = Math.cos(t) * .98 * s, z = Math.sin(t) * .98 * s, w = .055;
          m.quad([x - w, y0, z], [x + w, y0, z], [x + w, y0 + hh, z], [x - w, y0 + hh, z], red, 2);
          m.quad([x, y0, z - w], [x, y0, z + w], [x, y0 + hh, z + w], [x, y0 + hh, z - w], red, 2);
        }
        /* 起翘的屋顶 */
        var rr = [], top = y0 + hh + (k === lv - 1 ? .74 : .42), ey = y0 + hh + .02, S = 4, R0 = 1.42 * s, R1 = k === lv - 1 ? .05 : .55 * s;
        for (a = 0; a < n; a++) for (var b = 0; b < S; b++) {
          var P = function (u, q) {
            var t0 = (a + .5) / n * 6.2832, t1 = (a + 1.5) / n * 6.2832, e = Math.abs(u * 2 - 1);
            var rx = Math.cos(t0) * (1 - u) + Math.cos(t1) * u, rz = Math.sin(t0) * (1 - u) + Math.sin(t1) * u, r = R0 + (R1 - R0) * q, l = Math.pow(e, 2.4) * (1 - q);
            r *= 1 + .10 * l; return [rx * r, ey + (top - ey) * Math.pow(q, 1.7) + .30 * s * l * (1 - q), rz * r];
          };
          for (var c = 0; c < 3; c++) {
            var u0 = b / S, u1 = (b + 1) / S, q0 = c / 3, q1 = (c + 1) / 3;
            m.quad(P(u0, q0), P(u0, q1), P(u1, q1), P(u1, q0), tile, 2);
          }
        }
        y += hh + .36;
      }
      m.turn([[.05, y + .1], [.09, y + .62], [.13, y + .72], [.03, y + 1.05], [0, y + 1.1]], 5, gold, 2);
      return m;
    },
    boat: function () {
      var m = new Mesh(), w = [.42, .30, .20], c = [.80, .68, .44], k, P = [];
      for (k = 0; k <= 8; k++) { var t = k / 8 * 2 - 1, wd = .34 * (1 - t * t * .85), up = .05 + .30 * t * t; P.push([[-wd, up, t * 1.5], [wd, up, t * 1.5], [0, -.12 + up * .5, t * 1.5]]); }
      for (k = 0; k < 8; k++) { m.quad(P[k][0], P[k + 1][0], P[k + 1][2], P[k][2], w, 2); m.quad(P[k][1], P[k][2], P[k + 1][2], P[k + 1][1], w, 2); m.quad(P[k][0], P[k][1], P[k + 1][1], P[k + 1][0], [.55, .42, .28], 2); }
      for (k = 0; k < 5; k++) { var a = k / 5 * 3.1416, b = (k + 1) / 5 * 3.1416; m.quad([Math.cos(a) * .32, .10 + Math.sin(a) * .42, -.55], [Math.cos(b) * .32, .10 + Math.sin(b) * .42, -.55], [Math.cos(b) * .32, .10 + Math.sin(b) * .42, .45], [Math.cos(a) * .32, .10 + Math.sin(a) * .42, .45], c, 2); }
      return m;
    },
    crane: function () {
      var m = new Mesh(), wh = [.98, .965, .93], bl = [.10, .11, .14], rd = [.86, .16, .10], gy = [.80, .80, .79];
      /* 身、颈、头、喙 */
      var body = [[0, .02, 1.25, .05, .04], [0, .04, .95, .20, .17], [0, .02, .45, .33, .30], [0, 0, -.10, .36, .33], [0, .01, -.55, .27, .26], [0, .05, -.88, .155, .15], [0, .12, -1.25, .095, .095], [0, .20, -1.70, .075, .075], [0, .24, -2.15, .066, .066], [0, .24, -2.50, .075, .078], [0, .25, -2.68, .098, .100], [0, .24, -2.84, .080, .080], [0, .22, -2.95, .040, .040], [0, .20, -3.42, .008, .010]];
      m.lathe(body.map(function (b) { return { c: [b[0], b[1], b[2]], rx: b[3], ry: b[4] }; }), 9, function (q, t) {
        if (q >= 12) return [.52, .50, .40];
        if ((q === 10 || q === 11) && Math.sin(t) > .35) return rd;
        if (q >= 6 && q <= 9) return Math.sin(t) > .6 && q > 8 ? wh : bl;
        return wh;
      });
      /* 腿 */
      [-1, 1].forEach(function (sd) { var x = sd * .09; m.quad([x - .022, -.10, .8], [x + .022, -.10, .8], [x + .016, -.02, 2.75], [x - .016, -.02, 2.75], bl); m.quad([x, -.13, .8], [x, -.07, .8], [x, 0, 2.75], [x, -.04, 2.75], bl); });
      /* 尾 */
      for (var k = -3; k <= 3; k++) feather([k * .05, .05, .95], k * .16, .62, .075, wh, gy, 0, 0);
      function feather(o, an, len, wd, c0, c1, sd, lift) {
        /* an=0 指向后方(+z)，正值偏外侧 */
        var dx = Math.sin(an) * (sd || 1), dz = Math.cos(an), nx = Math.cos(an) * (sd || 1), nz = -Math.sin(an), S = 5, L = [], C = [], Rr = [], q;
        function W(x) { return sd ? sd * clamp((Math.abs(x) - .22) / 3.55, 0, 1) : 0; }
        for (q = 0; q <= S; q++) {
          var t = q / S, w = wd * (t < .65 ? .72 + .28 * Math.sin(t / .65 * 1.57) : Math.sqrt(Math.max(0, 1 - Math.pow((t - .65) / .35, 2))) * .98 + .02), x = o[0] + dx * len * t, y = o[1] + lift * t, z = o[2] + dz * len * t;
          var mixc = c0.map(function (v, e) { return v + (c1[e] - v) * t; }), ed = mixc.map(function (v) { return v * .84; });
          C.push(m.add([x, y + .012, z], [0, 1, 0], mixc, W(x))); L.push(m.add([x - nx * w, y, z - nz * w], [-nx * .35, 1, -nz * .35], ed, W(x - nx * w))); Rr.push(m.add([x + nx * w, y, z + nz * w], [nx * .35, 1, nz * .35], ed, W(x + nx * w)));
        }
        for (q = 0; q < S; q++) m.i.push(L[q], C[q], C[q + 1], L[q], C[q + 1], L[q + 1], C[q], Rr[q], Rr[q + 1], C[q], Rr[q + 1], C[q + 1]);
      }
      [-1, 1].forEach(function (sd) {
        var k, t;
        /* 三级、次级飞羽（黑） */
        for (k = 0; k < 11; k++) { t = k / 10; feather([sd * (.24 + t * 1.75), -.012 - k * .001, .18 - t * .10], -.10 + t * .22, 1.02 - .20 * t + .16 * Math.sin(t * 3.1), .135, bl, [.05, .06, .09], sd, -.02); }
        /* 初级飞羽（白） */
        for (k = 0; k < 10; k++) { t = k / 9; feather([sd * (2.0 + .22 * t), -.006 + k * .002, -.02 - t * .26], .24 + t * 1.26, 1.05 + .62 * Math.sin(.35 + t * 1.9), .118, wh, [.90, .89, .86], sd, .03); }
        /* 覆羽 两层 */
        for (k = 0; k < 10; k++) { t = k / 9; feather([sd * (.26 + t * 1.95), .035, -.20 - .10 * Math.sin(t * 2.6)], -.04 + t * .42, .60 - .06 * t, .150, wh, [.93, .92, .885], sd, -.02); }
        for (k = 0; k < 9; k++) { t = k / 8; feather([sd * (.28 + t * 1.98), .062, -.40 - .12 * Math.sin(t * 2.6)], .02 + t * .40, .40, .145, wh, [.95, .94, .91], sd, -.02); }
        /* 翼前缘 */
        var pr = null; for (k = 0; k <= 8; k++) {
          t = k / 8; var x = sd * (.20 + t * 2.10), z = -.42 - .15 * Math.sin(t * 2.7), r = .085 * (1 - .6 * t), w = sd * clamp((Math.abs(x) - .22) / 3.55, 0, 1);
          var A = [m.add([x, .04, z - r], [0, .1, -1], wh, w), m.add([x, .04 + r, z], [0, 1, -.2], wh, w), m.add([x, .06, z + .14], [0, 1, .2], wh, w), m.add([x, -.01, z], [0, -1, 0], gy, w)];
          if (pr) for (var e = 0; e < 4; e++) { var f = (e + 1) % 4; m.i.push(pr[e], pr[f], A[f], pr[e], A[f], A[e]); } pr = A;
        }
      });
      return m;
    }
  };
})();
