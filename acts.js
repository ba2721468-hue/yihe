/* 一鹤点青山 · 各卷的玩法：落笔、化鲤、化龙、踏弦、连星 */
(function () {
  'use strict';
  var clamp = YH.clamp, mix = YH.mix, ss = YH.ss, R = YH.R, A = YH.A;
  function rnd(a, b) { return a + (b - a) * Math.random(); }

  YH.mkActs = function (C) {
    var X = {}, WH = [1, 1, .97], INK = [.055, .05, .07];
    function pal() { return C.W.lv.pal; }
    function first(k) { return !C.SV['f_' + k]; }
    function learnt(k) { if (!C.SV['f_' + k]) { C.SV['f_' + k] = 1; C.save(); } }
    /* 屏幕上一点，落在山上的哪里 */
    function onLand(px, py) {
      var v = C.eye, th = Math.tan(v.fov / 2), nx = (px / C.CW * 2 - 1) * th * C.CW / C.CH, ny = (1 - py / C.CH * 2) * th, d = [0, 1, 2].map(function (k) { return v.f[k] + v.r[k] * nx + v.u[k] * ny; }), y = 8, x = 0, s = 0, k, t;
      if (d[1] > -.05) return null; for (k = 0; k < 4; k++) { t = (y - v.e[1]) / d[1]; x = v.e[0] + d[0] * t; s = -(v.e[2] + d[2] * t); y = C.W.Hm(clamp(x, -76, 76), s, 3) * .55 + 2; } return [clamp(x, -44 + C.W.cx(s), 44 + C.W.cx(s)), y, s];
    }
    /* 一圈往外扩的水纹：贴着水面看是扁的 */
    function ripple(x, s, r, L, a, c) { C.pt(x, .12, s, 0, 0, 0, L || .8, r, c || WH, 14, { g: 0, w: 0, r: 0, gr: 2.6, a: a || .8, asp: 2.9 }); }
    function spray(x, y, s, n, up, sp, fw) { for (var i = 0; i < n; i++) { var a = rnd(0, 6.28), v = sp * rnd(.3, 1); C.pt(x + Math.cos(a) * .5, y, s + Math.sin(a) * .5, Math.cos(a) * v, up * rnd(.35, 1), fw + Math.sin(a) * v, rnd(.4, .95), rnd(.06, .19), i % 4 ? [.93, .98, 1] : pal().blue, 1, { g: 26 }); } }

    /* ============ 落笔：时间停住，在山上画一笔 ============ */
    X.bi = {
      enter: function (a) {
        var g = C.G; a.p = []; a.L = 0; a.tl = first('bi') ? 16 : 11; a.u = 0; a.hit = 0; a.hd = 0;
        a.tg = a.q.tg.map(function (q) { return { x: q.x, y: q.y, s: q.s, r: q.r, on: 1, t: 0, w: q.w }; }); a.max = a.q.max; C.mode('cine'); C.stick.on = false; A.fx('still'); C.say(first('bi') ? '按住屏幕，一笔连起墨渍' : '一笔连起墨渍', 60); g.fl = 0;
      },
      add: function (a, p) {
        var l = a.p[a.p.length - 1], d, n, k, W = C.W; if (!l) { a.p.push([p[0], p[1], p[2], 0]); return; } d = Math.hypot(p[0] - l[0], p[2] - l[2]); if (d < 1.5) return; n = Math.min(60, Math.ceil(d / 1.7));
        for (k = 1; k <= n && a.L < a.max; k++) {
          var x = mix(l[0], p[0], k / n), s = mix(l[2], p[2], k / n), st = d / n; a.L += st; a.p.push([x, W.Hm(x, s, 2.4) * .6 + 2.4, s, a.L]);
          a.tg.forEach(function (q) { if (q.on === 1 && Math.hypot(q.x - x, q.s - s) < q.r + 2.4) { q.on = 2; q.t = 0; q.d = a.L; a.hit++; A.fx('dot', a.hit); C.G.shake = .12; } });
        }
        if ((a.br = (a.br || 0) - d) < 0) { a.br = 16; A.fx('brush'); }
      },
      commit: function (a) {
        var g = C.G, W = C.W, P = [[g.x, g.y, g.s]], k, q, i, o; if (a.p.length < 4) { a.p = []; for (k = 0; k < 40; k++) { var s1 = a.s0 + 6 + k * 3; a.p.push([W.cx(s1), 0, s1, k * 3]); } a.L = 120; }
        a.tg.forEach(function (t) { t.d = undefined; }); for (k = 0; k < a.p.length; k++) P.push([a.p[k][0], a.p[k][1], a.p[k][2]]);
        for (q = 0; q < 5; q++) for (i = 1; i < P.length - 1; i++) { P[i][0] = (P[i - 1][0] + 2 * P[i][0] + P[i + 1][0]) / 4; P[i][2] = (P[i - 1][2] + 2 * P[i][2] + P[i + 1][2]) / 4; }
        for (i = 0; i < P.length; i++) P[i][1] = i ? Math.max(W.Hm(P[i][0], P[i][2], 3.4) + 5, 8) : g.y; for (q = 0; q < 12; q++) for (i = 1; i < P.length - 1; i++) P[i][1] = Math.max(P[i][1], (P[i - 1][1] + P[i + 1][1]) / 2 - .05);
        o = 0; P[0][3] = 0; for (i = 1; i < P.length; i++) { o += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); P[i][3] = o; } a.path = P; a.pl = o;
        a.tg.forEach(function (t) { if (t.on !== 2) return; var bd = 1e9; P.forEach(function (p) { var d = Math.hypot(p[0] - t.x, p[2] - t.s); if (d < bd) { bd = d; t.d = p[3]; } }); }); a.lead = Math.hypot(a.p[0][0] - g.x, a.p[0][2] - g.s);
        a.ph = 2; a.t = 0; a.hd = 0; a.lp = 0; a.dur = clamp(a.pl / 104, 1.5, 3.1); a.gx = 0; a.done1 = 0; $say(''); A.fx('dash'); learnt('bi');
      },
      at: function (a, d) { var P = a.path, i = 1; while (i < P.length - 1 && P[i][3] < d) i++; var p = P[i - 1], q = P[i], t = clamp((d - p[3]) / Math.max(.01, q[3] - p[3]), 0, 1); return [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)]; },
      tick: function (a, dt, P) {
        var g = C.G, W = C.W, st = C.stick, k, q, me = X.bi; P.fogD *= 1 + 1.7 * a.u; P.fogY -= 9 * a.u; if (a.ph === 4) return me.back(a, dt); g.ph += dt * 5; g.am += (.42 - g.am) * dt * 4; g.spr += (1 - g.spr) * dt * 6; g.ck = 1 + 2.9 * a.u; g.fkh = a.u > .3; C.stick.dx = C.stick.dy = 0;
        a.tg.forEach(function (t) { t.t += dt; });
        if (a.ph === 0) { g.v *= Math.exp(-dt * 4.5); g.s += g.v * dt; g.x += g.vx * dt; g.y += g.vy * dt; k = Math.exp(-dt * 6); g.y = Math.max(g.y, W.H(g.x, g.s) + 2.6); } if (a.ph < 2) { if (a.ph) g.v = 0; else { q = g.vx * k; k *= g.vy; } g.bank += (0 - g.bank) * dt * 5; g.pitch += (0 - g.pitch) * dt * 5; g.yaw += (0 - g.yaw) * dt * 5; g.vx = a.ph ? 0 : q; g.vy = a.ph ? 0 : k; }
        if (a.ph === 0) { g.vl = clamp(a.t / .42, 0, 1); if (a.t > .44) { a.ph = 1; a.t = 0; a.u = 1; a.s0 = g.s; a.cx = 0; for (k = 0; k <= 8; k++) a.cx += W.cx(a.s0 + 14 + k * 19) / 9; g.ck = 3.9; g.fkh = 1; C.cut(); } }
        else if (a.ph === 1) {
          g.vl = 1 - clamp((a.t - .02) / .60, 0, 1); a.tl -= dt; if (a.t < .30) return true; if (st.on) { if (!a.pen) { a.pen = 1; a.p = []; a.L = 0; a.hit = 0; a.tg.forEach(function (t) { t.on = 1; }); C.say('', 0); } q = onLand(st.px, st.py); if (q) me.add(a, q); }
          else if (a.pen) { if (a.L > 36) me.commit(a); else { a.pen = 0; a.p = []; a.L = 0; a.tg.forEach(function (t) { t.on = 1; }); C.say('画长一点，一笔连起墨渍', 60); } }
          if (a.ph === 1 && (a.L >= a.max || a.tl < 0)) me.commit(a);
        } else if (a.ph === 2) {
          var u = clamp(a.t / a.dur, 0, 1), e = u * .55 + .45 * u * u * (3 - 2 * u); a.hd = a.pl * e; var p = me.at(a, a.hd), f = me.at(a, a.hd + 4), b = me.at(a, Math.max(0, a.hd - 4)), ya = Math.atan2(f[0] - b[0], f[2] - b[2]), dy = ya - g.yaw; while (dy > 3.1416) dy -= 6.2832; while (dy < -3.1416) dy += 6.2832;
          g.x = p[0]; g.y = p[1]; g.s = p[2]; g.yaw += dy * Math.min(1, dt * 14); g.bank += (clamp(dy * 3.4, -1.2, 1.2) - g.bank) * Math.min(1, dt * 9); g.pitch = 0; g.ph += dt * 9; g.am = .7;
          while (a.lp < a.hd) { q = me.at(a, a.lp); C.paint(q[0], 0, q[2], 15.5, true); for (k = 0; k < 3; k++) { var sd = k % 2 ? 1 : -1, c = Math.cos(ya) * sd, s = -Math.sin(ya) * sd; C.pt(q[0], q[1], q[2], c * rnd(8, 26), rnd(5, 17), s * rnd(8, 26), rnd(.6, 1.2), rnd(.35, .95), [P.blue, P.green, P.gold][k], k === 2 ? 2 : 1, { g: 26 }); } a.lp += 4.5; }
          a.tg.forEach(function (t) { if (t.on === 2 && t.d <= a.hd) { t.on = 3; t.t = 0; a.done1++; C.wave(t.x, t.s, 34, 5); C.shock(t.x, t.y, t.s, .045, .7, .9, 0); C.burst(t.x, t.y + 2, t.s, 34, 30, [P.blue, P.green, P.gold], 1, .75, { g: 20, up: 12 }); C.burst(t.x, t.y + 2, t.s, 12, 20, [P.gold], 2, 1.5, { g: 6, up: 8 }); C.pt(t.x, t.y + 2, t.s, 0, 0, 0, .6, 5, [1, .82, .36], 14, { g: 0, w: 0, gr: 3.4, a: .9 }); g.score += 500 * a.done1; g.shake = .5; A.fx('kill', a.done1); } });
          if (u >= 1) {
            a.ph = 4; a.t = 0; var n = a.tg.length, all = a.done1 >= n; g.bi = (g.bi || 0) + a.done1; if (a.done1) C.say(all ? '一气呵成' : '一笔连了 ' + a.done1 + ' 处', 1.9); if (all) { C.wave(g.x, g.s - 60, 96, 8); C.wave(g.x, g.s - 10, 80, 5); g.white = .4; g.score += 3000; C.charge(100); A.fx('win'); } else if (a.done1) A.fx('ring'); a.all = all;
            a.tg.forEach(function (t) { if (t.on === 1) { t.on = 4; t.t = 0; } });
          }
        }
        return true;
      },
      /* 一笔走完：停一停看看，再合上纸，回到鹤身后 */
      back: function (a, dt) {
        var g = C.G, W = C.W, sp; a.tg.forEach(function (t) { t.t += dt; });
        if (!a.bk) {
          sp = 60 * (1 - ss(0, .5, a.t)) + W.lv.V; g.yaw *= Math.exp(-dt * 4); g.bank *= Math.exp(-dt * 5); g.s += Math.cos(g.yaw) * sp * dt * .6; g.x += Math.sin(g.yaw) * sp * dt * .6; g.y += (Math.max(W.Hm(g.x, g.s + 6, 4) + 9, 12) - g.y) * Math.min(1, dt * 4); g.ph += dt * 6; g.vl = clamp((a.t - .38) / .44, 0, 1);
          if (a.t > .84) { a.bk = 1; a.t = 0; a.u = 0; g.ck = 1; g.fkh = 0; g.v = W.lv.V; g.vx = g.vy = 0; g.ox = clamp(g.x - W.cx(g.s), -36, 36); g.x = W.cx(g.s) + g.ox; g.ty = g.y; g.gs = W.Hm(g.x, g.s + 6, 3); g.hc = Math.max(6, g.y - g.gs); g.inv = 2.4; g.yaw = 0; g.bank = 0; g.hist.length = 0; g.cT = 2; g.fk.forEach(function (f, k) { f.x = g.x + (k % 2 ? 3 : -3); f.y = g.y; f.s = g.s - 3; }); if (a.all) C.join({ x: g.x + 6, y: g.y + 5, s: g.s - 5 }); C.mode(''); C.stick.on = false; C.stick.jx = C.stick.jy = 0; while ((g.gi || 0) < W.gold.length && W.gold[g.gi || 0].s < g.s - 6) g.gi = (g.gi || 0) + 1; C.cut(); }
          return true;
        }
        g.vl = 1 - clamp((a.t - .02) / .60, 0, 1); if (a.t > .64) { g.vl = 0; a.done = 1; } return false;
      },
      cam: function (a, c) {
        var g = C.G, asp = C.CW / C.CH, y = asp < .8 ? 136 : 120, f = asp < .8 ? 67 : 88, e; if (a.u < .5) return c;
        e = a.ph === 2 ? ss(0, 1, a.t / a.dur) : a.ph === 4 ? 1 : 0; return { x: a.cx, y: y - 9 * e, s: a.s0 + 4 + 4 * e - g.s, yw: 0, pt: -Math.atan2(y, f), f: 1.12 };
      },
      view: function (a, o) {
        var P = pal(), T = C.T, u = a.u, k, q, pts = []; if (u < .02) return;
        a.tg.forEach(function (t, i) {
          if (t.on > 2) { if (t.on === 4 && t.t < .8) R.spr(t.x, t.y + 1, -t.s, 6, .05, .045, .06, u * (1 - t.t / .8), 6, i, 1, i * .33); return; }
          var br = 1 + .06 * Math.sin(T * 3 + i * 2); for (k = 0; k < 3; k++) R.spr(t.x + (k ? Math.cos(i + k * 2.6) * 1.5 : 0), t.y + 1, -(t.s + (k ? Math.sin(i + k * 2.6) * 1.5 : 0)), (7.6 - k * 1.5) * br, .045, .04, .052, .97 * u, 6, i * 1.3 + k * 2 + T * .10 * (k % 2 ? 1 : -1), 1.12, ((i + k) % 3) * .34); for (k = 0; k < 9; k++) { var an = i * 2 + k * .7 + .6 * Math.sin(k * 5.1), rr = 4.0 + 2.6 * (((k * 37 + i * 11) % 10) / 10); R.spr(t.x + Math.cos(an) * rr, t.y + 1.1, -(t.s + Math.sin(an) * rr), .34 + .62 * (((k * 53 + i * 7) % 10) / 10), .05, .045, .058, .96 * u, 1, an, 1.1, .1); }
          if (t.on === 2) { R.spr(t.x, t.y + 2, -t.s, 8.6 - 1.6 * ss(0, .25, t.t), 1.1, .82, .32, u, 14, 0); R.spr(t.x, t.y + 2, -t.s, 6.5, 1.15, .86, .40, .9 * u, 2, T * 2); } else { var w = (T * .9 + i * .17) % 1; R.spr(t.x, t.y + 2, -t.s, 7.2 + 3 * w, .80, .17, .11, .85 * u * (1 - w), 14, 0); }
        });
        /* 头一回：一点金光替你先走一遍 */
        if (a.ph === 1 && !a.pen && first('bi')) { var L = [[C.G.x, 0, C.G.s]].concat(a.tg.map(function (t) { return [t.x, t.y, t.s]; })), n = L.length - 1, w1 = (a.t * .42) % 1.25; for (k = 0; k < 46; k++) { var v = k / 46; if (v > w1) break; var j = Math.min(n - 1, v * n | 0), h = v * n - j, x = mix(L[j][0], L[j + 1][0], h), s = mix(L[j][2], L[j + 1][2], h); R.spr(x, C.W.Hm(x, s, 2) * .6 + 3, -s, .95, .75, .20, .12, .8 * (1 - ss(1, 1.25, w1)), 1, 0, 1, .1); } if (w1 < 1) { j = Math.min(n - 1, w1 * n | 0); h = w1 * n - j; x = mix(L[j][0], L[j + 1][0], h); s = mix(L[j][2], L[j + 1][2], h); R.spr(x, 9, -s, 4.4, 1, .86, .5, .9, 14, 0); R.spr(x, 9, -s, 3, 1, .8, .4, .9, 2, T); } }
        /* 笔迹 */
        var p = a.p, m = p.length; if (m > 2) { var st = Math.max(1, Math.ceil(m / 200)), sm = function (k, e) { var w = Math.min(5, k, m - 1 - k), v = 0, n = 0, z; for (z = -w; z <= w; z++) { var g = 1 + w - Math.abs(z); v += p[k + z][e] * g; n += g; } return v / n; }; for (k = 0; k < m; k += st) { q = p[k]; var f = q[3] / Math.max(1, a.L), tp = a.ph === 1 ? 1 : ss(1.02, .90, f); pts.push([sm(k, 0), sm(k, 1), sm(k, 2), (2.9 + .8 * Math.sin(q[3] * .083 + 1) + .5 * Math.sin(q[3] * .19)) * (.35 + .65 * ss(0, 9, q[3])) * (.22 + .78 * tp) * (a.ph === 1 ? .30 + .70 * ss(-.5, 6, a.L - q[3]) : 1), q[3], .06 + .94 * Math.pow(q[3] / a.max, .9), u]); } R.stroke(pts, pts.length); o.stk = [a.ph >= 2 ? Math.max(.6, a.hd - a.lead) : 0, a.L, 0, a.ph >= 2 ? .4 : .15 + .15 * Math.sin(T * 5)]; q = p[m - 1]; if (a.ph === 1) { var lf = 1 - a.L / a.max; R.spr(q[0], q[1] + 1, -q[2], 3.2 + 7 * lf, 1.05, .80, .34, .95, 14, 0); R.spr(q[0], q[1] + 1, -q[2], 2.6, 1, .84, .46, .7, 0, 0); } }
      }
    };
    function $say(t) { C.say(t, 0); }

    /* ============ 化鲤：下潜、跃起，最后跃龙门 ============ */
    X.li = {
      enter: function (a) { var g = C.G; a.y0 = g.y; a.x0 = g.x; a.kx = 0; a.ch = 0; a.vy = 0; a.cy = 2; a.w = 0; a.air = 0; a.leaps = 0; a.lk = 0; C.mode('cine'); C.say('', 0); A.fx('lift'); g.fx0 = 1; },
      /* 从鹤变成鲤，或变回来：都藏在一团水花和白光里 */
      morph: function (a) { var g = C.G; g.form = 'li'; g.white = .45; g.fl = .8; a.y = -.4; a.vy = -12; g.y = a.y; spray(g.x, .2, g.s, 60, 21, 9, g.v * .8); ripple(g.x, g.s + 2, 3, .9, 1); ripple(g.x, g.s + 3, 1.6, .7, 1); C.wave(g.x, g.s + 6, 34, 4); C.shock(g.x, 1, g.s + 4, .05, .7, 1.1); A.fx('plunge', 1); g.shake = .7; g.hist.length = 0; C.mode('joy'); C.say(first('li') ? (C.PC ? '按住下键潜水，松开跃出水面' : '往下拉潜水，松手跃出水面') : '化鲤', first('li') ? 4.2 : 1.1); },
      hurt: function (a, t) { var g = C.G; if (g.inv > 0) return; g.inv = 1.5; g.shake = .9; g.hurt = .8; g.v *= .72; C.bump(t); spray(g.x, Math.max(g.y, .2), g.s, 26, 13, 8, g.v * .7); },
      tick: function (a, dt, P) {
        var g = C.G, W = C.W, V = W.lv.V + 2, q = a.q, k, ps = g.s, j = C.joy(dt), y1; g.dash = 0; if (g.inv > 0) g.inv -= dt; g.fl *= Math.exp(-dt * 5);
        a.w = Math.min(1, a.w + dt / 1.2);
        if (a.ph === 0) { /* 收翅，扎下去 */
          var u = clamp(a.t / 1.25, 0, 1); g.v += (V + 1 - g.v) * dt * 3; g.s += g.v * dt; g.x += (mix(a.x0 - W.cx(ps) + W.cx(g.s), W.rc(g.s), ss(0, 1, u)) - g.x) * Math.min(1, dt * 12); y1 = Math.max(a.y0 * (1 - u * u) + .4 * u, Math.min(W.H(g.x, g.s) + 1.6, 40 * (1 - u) + .4)); g.pitch += (-.95 * ss(0, .4, u) - g.pitch) * Math.min(1, dt * 9); g.y = y1; g.spr += (.12 - g.spr) * dt * 7; g.bank *= 1 - dt * 5; g.yaw *= 1 - dt * 5; g.ph += dt * 3; g.am *= 1 - dt * 5; if (u >= 1) { a.ph = 1; a.t = 0; X.li.morph(a); } a.cy = g.y; return true;
        }
        /* 左右 */
        a.jx = (a.jx || 0) + (j.x * 21 - (a.jx || 0)) * Math.min(1, dt * 10); a.kx = clamp(a.kx + a.jx * dt, -9.2, 9.2); if (a.ph >= 2) a.kx *= 1 - dt * 3;
        var tx = W.rc(g.s + 1.5) + a.kx, px = g.x, vt = V + (a.boost > 0 ? 3 : 0); if (a.boost > 0) a.boost -= dt; g.v += (vt - g.v) * dt * 2.2; g.s += g.v * dt; g.x += (tx - g.x) * Math.min(1, dt * 11);
        g.vx += ((g.x - px) / dt - g.vx) * Math.min(1, dt * 12); var y0 = a.y, wet = a.y <= .15, hold = j.y > .30 || j.hold;
        if (a.ph === 1) {
          if (wet && a.up) { a.air = 0; if (a.y > -.7) { a.up = 0; a.wo = 1; spray(g.x, .2, g.s + .6, 16 + 26 * a.pw | 0, 9 + 11 * a.pw, 5, g.v * .82); ripple(g.x, g.s + 1.4, 1.6 + a.pw, .8, .9); g.shake = Math.max(g.shake, .22 * a.pw); } }
          else if (wet && a.wo) { /* 正穿过水面 */ }
          else if (wet) {
            a.air = 0; if (hold) { a.ch = Math.min(1, a.ch + dt / .50); a.vy += ((-1.5 - 1.8 * Math.max(j.y, .5) - a.y) * 7 - a.vy) * Math.min(1, dt * 9); a.lk = 0; }
            else if (a.ch > .12 || j.y < -.45 && a.lk <= 0) { var pw = Math.max(a.ch, .30); a.vy = 12.5 + 12.5 * pw; a.up = 1; a.ch = 0; a.lk = .45; a.leaps++; a.spin = pw > .85 ? 1 : 0; a.pw = pw; A.fx('leap', pw); if (a.leaps > 2) learnt('li'); }
            else a.vy += ((-.25 + .12 * Math.sin(C.T * 5) - a.y) * 8 - a.vy) * Math.min(1, dt * 8); if (a.lk > 0) a.lk -= dt;
          } else { a.wo = 0; a.air += dt; a.vy -= (hold && a.vy < 6 ? 54 : 31) * dt; }
        } else if (a.ph === 2) { /* 龙门前：沉到底，蓄足了力 */
          a.vy += ((-3.0 - a.y) * 6 - a.vy) * Math.min(1, dt * 8); a.ch = Math.min(1, a.ch + dt * 1.1); hold = hold || C.stick.on; if (hold) a.held = 1; var gd = a.b0 - 37 - g.s, go = gd < -7 || (a.held && !hold && gd < 13) || (j.y < -.4 && gd < 13);
          if (go) { a.ph = 3; a.t = 0; a.good = 1 - clamp(Math.abs(gd) / 11, 0, 1); var ds = a.b0 - g.s, tm = ds / (V + 3); a.G = 2 * 13.4 / (tm * tm); a.vy = a.G * tm; a.oy = a.y; a.y3 = 0; a.tm = tm; A.fx('leap', 1); A.fx('boom'); spray(g.x, .2, g.s, 90, 27, 11, g.v * .85); ripple(g.x, g.s + 1, 3.4, 1, 1); ripple(g.x, g.s + 2, 2, .8, 1); C.wave(g.x, g.s + 6, 44, 6); C.shock(g.x, 1, g.s + 3, .06, .9, 1.1); g.shake = 1; C.say(a.good > .55 ? '好一跃' : '跃', .9); g.score += Math.round(2000 * a.good); C.strike(-24, 120, .7); }
        } else if (a.ph === 3) { a.vy -= a.G * dt;  if (g.ltk === undefined && a.t > a.tm * .4) { g.ltk = 1; C.strike(22, 90, .8); } }
        else if (a.ph === 4) { a.vy -= 30 * dt; a.spin = 1; }
        a.y += a.vy * dt; if (a.ph === 3) { a.y3 += a.vy * dt; a.y = a.y3 + a.oy * Math.exp(-a.t * 15); } if (a.ph === 1 && a.y < -3.6) { a.y = -3.6; a.vy = Math.max(a.vy, 0); }
        if (y0 > .15 && a.y <= .15 && a.ph === 1) { /* 落水 */ var f = clamp(-a.vy / 24, .2, 1); spray(g.x, .2, g.s, 20 + 40 * f | 0, 8 + 13 * f, 8, g.v * .8); ripple(g.x, g.s + 1.5, 1.6 + 2 * f, .9, 1); ripple(g.x, g.s + 1.5, .8 + f, .7, .9); C.wave(g.x, g.s + 7, 17 + 20 * f, 4); A.fx('plunge', f); g.shake = Math.max(g.shake, .4 * f); a.vy *= .42; a.boost = .35 + .5 * f; g.cT = 2; }
        g.y = a.y; g.vy = a.vy; a.cy += (Math.max(a.y, 0) - a.cy) * Math.min(1, dt * 6);
        g.pitch += (clamp(Math.atan2(a.vy, g.v) * 1.05, -.9, .62) - g.pitch) * Math.min(1, dt * 11); g.yaw += (Math.atan2(g.vx, g.v) * .9 - g.yaw) * Math.min(1, dt * 10); g.bank += (clamp(g.vx * .045, -.8, .8) - g.bank) * Math.min(1, dt * 8);
        g.ph += dt * (a.y < .2 ? 10.5 : 5); if (a.ph === 3) a.rot = 6.2832 * ss(0, .58, a.t / a.tm); else if (a.y > .3 && a.spin) a.rot = (a.rot || 0) + dt * 6.2832 / Math.max(.8, (a.pw || 1) * 1.45); else a.rot = 0;
        /* 染色、水纹 */
        if ((g.odd = !g.odd) && a.y < 3.5) { var n = C.paint(g.x + g.vx * .1, 0, g.s + 6, 13.5, true); g.score += n; if (n > 2) { g.cT = 1.4; C.charge(dt * 14); } }
        if (a.y < .3) { a.rp = (a.rp || 0) - dt; if (a.rp < 0) { a.rp = a.y < -1 ? .22 : .10; ripple(g.x - .4 * Math.sin(g.ph), g.s - 1.4, a.y < -1 ? .9 : .62, .8, a.y < -1 ? .30 : .55); } if (a.y > -.8 && Math.random() < dt * 30) C.pt(g.x + rnd(-.5, .5), .1, g.s - 1.2, rnd(-2.6, 2.6), rnd(1, 4), g.v * .55, .35, rnd(.05, .10), WH, 1, { g: 18 }); }
        else if (Math.random() < dt * 26) C.pt(g.x + rnd(-.4, .4), g.y - .3, g.s - .8, rnd(-1, 1), rnd(-2, 1), g.v * .82, rnd(.3, .6), rnd(.05, .11), [.90, .97, 1], 1, { g: 20 });
        C.gold(); C.rings(ps, dt);
        /* 铁锁、礁石 */
        q.chain.forEach(function (c) { c.t += dt; if (c.on === 1 && ps < c.s && g.s >= c.s) { c.t = 0; if (a.y > -.95 && a.y < 1.75 && g.inv <= 0) { c.on = 2; X.li.hurt(a, '撞上铁锁'); } else { c.on = 3; g.score += 300; C.charge(12); g.hit++; A.fx('dodge'); C.say(a.y > 0 ? '跃过铁锁' : '潜过铁锁', .8); } } });
        if (a.ph === 1 && W.H(g.x, g.s + 1.2) > Math.max(a.y, 0) + .9) { q.rock.forEach(function (r) { if (Math.abs(r.s - g.s) < 9 && Math.abs(r.x - g.x) < 7) { a.kx += (g.x < r.x ? -1 : 1) * dt * 60; if (g.inv <= 0) { X.li.hurt(a, '撞上礁石'); a.jx = g.x < r.x ? -30 : 30; } } }); }
        /* 段尾 */
        if (a.ph === 1 && q.gate && g.s > q.b - 76) { a.ph = 2; a.t = 0; a.b0 = q.b; a.held = 0; C.say('按住蓄力', 9); }
        if (a.ph === 2 && a.held && !a.tip2 && q.b - 37 - g.s < 13) { a.tip2 = 1; C.say('松手，跃过龙门', 9); }
        if (a.ph === 3 && g.s > q.b - 1.2) { a.done = 1; g.good = a.good; if (a.good > .4) g.hit++; g.form = null; C.begin('long'); return true; }
        if (a.ph === 1 && !q.gate && g.s > q.b - 26) { a.ph = 4; a.t = 0; a.vy = 25; a.y = .3; A.fx('leap', 1); spray(g.x, .2, g.s, 50, 20, 8, g.v * .8); C.say('化鹤', 1.2); C.mode('cine'); }
        if (a.ph === 4 && a.vy < 4) { g.form = null; g.white = .6; g.fl = .9; a.done = 1; g.ox = clamp(g.x - W.cx(g.s), -36, 36); g.ty = g.y + 3; g.hc = g.ty - W.H(g.x, g.s); g.inv = 2; g.bank = 0; g.hist.length = 0; C.burst(g.x, g.y, g.s, 40, 14, [WH, P.gold], 3, .2, { g: 3, fw: g.v * .8 }); A.fx('join'); C.mode(''); }
        return true;
      },
      histY: function (a) { return 7.5 + .55 * Math.max(0, a.y || 0); },
      cam: function (a, c, dt) {
        /* 贴着江心走，鱼左右游、上下跃，镜头只跟一小半 */
        var g = C.G, W = C.W, tall = C.CW / C.CH < .8, D = tall ? 17.5 : 15, H = tall ? 6.7 : 5.4, m = a.cm, k, h, x, s;
        x = W.rc(g.s); if (!m) { m = a.cm = C.hold(); m.of = m.fx - x; m.v_of = m.v_fx - (W.rc(g.s + 1) - x) * g.v; m.kx = 0; } C.spring(m, 'D', D, 2.2, dt); C.spring(m, 'pt', tall ? -.165 : -.145, 1.8, dt); C.spring(m, 'yw', c.yw * .8, 1.5, dt);
        /* 江怎么弯，镜头就怎么走；鱼往两边游，镜头跟六成 */
        C.spring(m, 'of', a.ph ? 0 : (g.x - x) * (1 - ss(.2, 1, a.w)), 3.4, dt); C.spring(m, 'kx', a.ph ? (a.kx || 0) * .68 : 0, 6.5, dt); m.fx = x + m.of + m.kx; h = Math.max(g.y > 1 && a.ph === 0 ? g.y * .8 : 0, 0) + H + (a.ph === 3 ? .55 : .20) * Math.max(a.cy || 0, 0) * (a.ph ? 1 : 0);
        x = m.fx - Math.sin(m.yw) * (m.D + c.lag); s = -Math.cos(m.yw) * (m.D + c.lag); for (k = 0; k < 8; k++) h = Math.max(h, Math.min(13, W.Hm(x, g.s + s + k * 4, 1.3) + 1.6 - k * 1.5)); C.spring(m, 'y', h, 3.0 + 3 * ss(0, 3, W.H(x, g.s + s) + 1 - m.y), dt);
        return { x: x, y: m.y, s: s, yw: m.yw, pt: m.pt, f: c.f };
      },
      view: function (a, o) {
        var g = C.G, T = C.T, P = pal(), q = a.q, k;
        if (g.form === 'li') { var m = R.model(g.x, a.y + .12, g.s, g.yaw, g.pitch, g.bank * .7 + (a.rot || 0), .86); o.koi = { m: m, k: [g.ph, a.y < .3 ? 1 : .62, a.y > .4 ? 1 : .55, Math.max(g.fl, g.inv > 0 && Math.sin(g.inv * 24) > .3 && a.ph < 2 ? .4 : 0)], sub: a.y < .8 }; if (a.y < .2 && a.ch > .05) R.spr(g.x, .1, -g.s, 1.6 + 2.6 * a.ch, 1.05, .84, .40, .75 * a.ch, 14, 0, 2.6); }
        q.chain.forEach(function (c) { var d = c.s - g.s; if (d < -2 || d > 74 || c.on !== 1) return; var x0 = C.W.rc(c.s), n = 34, w = 17, sh = c.on === 3 || c.on === 2 ? .5 * Math.exp(-c.t * 3) * Math.sin(c.t * 34) : 0, hot = c.on === 1 && d < 62 ? .5 + .5 * Math.sin(T * 9) : 0, pr = null; for (k = 0; k <= n; k++) { var u = k / n * 2 - 1, y = 1.35 + 3.0 * Math.pow(Math.abs(u), 2.4) - .75 * (1 - u * u) + sh * (1 - u * u), p = [x0 + u * w, y, c.s + .12 * (k % 2 ? 1 : -1)]; if (pr) R.line(pr, p, .75, [.95, .20, .10], .30 * hot * ss(74, 50, d)); pr = p; } });
        if (q.gate) { var dg = q.b - g.s; if (dg > -14 && dg < 420) { var gx = C.W.rc(q.b), af = ss(420, 300, dg); for (k = 0; k < 72; k++) { var h = ((k * .618) % 1), v = (h * 3.7 + T * (1.1 + h)) % 1, xx = gx + (((k * .381) % 1) * 2 - 1) * 12.6, yy = 17.2 * (1 - v * v), le = 1.4 + 3.6 * v; R.line([xx, yy, q.b], [xx + .06, yy - le, q.b], .026 + .030 * h, k % 5 ? [.92, .98, 1] : [1.1, .86, .44], .60 * af); R.spr(xx + .06, yy - le, -q.b, .10 + .10 * h, .95, .99, 1, .5 * af, 0, 0); } R.spr(gx, 10, -q.b, 17, 1, .84, .48, (.20 + .10 * Math.sin(T * 2)) * af, 0, 0, .95); R.spr(gx, 24, -q.b, 22, 1, .78, .40, .22 * af, 5, 0, .5); } }
        if (a.ph === 2) { var gd = q.b - 37 - g.s, rr = 1.8 + Math.max(0, gd) * .30; R.spr(g.x, .2, -g.s, rr, 1.15, .84, .34, .95, 14, 0, 2.0); R.spr(g.x, .2, -g.s, 1.8, 1.2, 1.0, .6, gd < 11 ? 1 : .5, 14, 0, 2.0); }
      }
    };

    /* ============ 化龙：你就是龙 ============ */
    X.long = {
      enter: function (a) {
        var g = C.G, W = C.W, D = g.dr, k; g.form = 'long'; a.vx = a.vy = 0; a.ty = 15; a.ox = g.x - W.cx(g.s); a.tr = []; a.n = 0; a.jaw = 0; C.mode('joy'); g.white = 1; g.shake = 1.6; g.stk = 1; g.inv = 99; g.y = 13.4;
        /* 身子还在水里：顺着刚才那一跃的弧线，一节一节从江面抽出来 */
        for (k = 0; k < 130; k++) { var d = k * .8, u = d / 40; a.tr.push([mix(g.x, W.rc(g.s - d), Math.min(1, u * 1.5)), 13.4 - 13.4 * u * u - (u > 1 ? (u - 1) * 26 : 0), g.s - d]); }
        D.path0 = D.path; D.path = function (d) { return X.long.at(a, d); }; D.pt = [[0, 0, 0, 0], [0, 0, 1, 1]]; D.live = 1; D.eye = 1; D.coil = D.coilT = 0; D.turn = 0; D.lift = 0; D.pw = 1; D.first = 1; D.tease = 0; D.jawT = .9;
        C.quality(1); A.fx('roar2'); A.fx('boom'); C.boss(1); C.shock(g.x, 13, g.s + 4, .10, 1, 1.2); C.burst(g.x, 13, g.s + 4, 90, 30, [pal().gold, WH, pal().blue], 1, .22, { g: 14, up: 5, fw: g.v }); C.burst(g.x, 13, g.s + 4, 50, 26, [pal().gold], 2, .55, { g: 3, fw: g.v }); C.say('你就是龙，撞碎墨云', 2.6);
      },
      at: function (a, d) {
        var t = a.tr, i = 0, l = 0, n = t.length, p, q, e = d; while (i < n - 2) { l = Math.hypot(t[i][0] - t[i + 1][0], t[i][1] - t[i + 1][1], t[i][2] - t[i + 1][2]); if (e <= l) break; e -= l; i++; } p = t[i]; q = t[i + 1]; var k = l > .001 ? e / l : 0, w = ss(5, 24, d) * ss(.7, 2.4, a.t), T = C.T;
        return [mix(p[0], q[0], k) + 2.3 * w * Math.sin(d * .135 - T * 5.4), mix(p[1], q[1], k) + 1.5 * w * Math.sin(d * .110 - T * 4.6 + 1), mix(p[2], q[2], k)];
      },
      smash: function (a, q, big) {
        var g = C.G, P = pal(), k; q.on = 0; q.t = 0; a.n++; g.hit++; g.score += 400 + 60 * a.n; a.jaw = .42; g.shake = 1; g.white = .12; g.ltn = 1; C.shards(q.x, q.y, q.s, 9, 34, 5.2, 1); C.shock(q.x, q.y, q.s, .075, .8, 1.3); C.wave(q.x, q.s + 10, 50, 6);
        C.burst(q.x, q.y, q.s, 60, 30, [P.blue, P.green, P.gold], 1, .26, { g: 14, fw: g.v }); C.burst(q.x, q.y, q.s, 20, 22, [P.gold], 2, .5, { g: 4, fw: g.v }); for (k = 0; k < 8; k++) { var b = k / 8 * 6.28; C.pt(q.x + Math.cos(b) * 3, q.y + Math.sin(b) * 3, q.s, Math.cos(b) * 26, Math.sin(b) * 20, g.v * .8, rnd(.5, .9), 3, k % 2 ? P.blue : P.green, 6, { g: 0, a: .5, gr: 2.4 }); }
        C.bolt([q.x - 12, q.y + 26, q.s + 10], [q.x + 8, q.y - 8, q.s + 10], .5, [1, .62, .26], .4, .8); A.fx('boom'); A.fx('scale', Math.min(8, a.n)); C.say('碎云 ' + a.n, .8);
      },
      tick: function (a, dt, P) {
        var g = C.G, W = C.W, D = g.dr, j = C.joy(dt), q = a.q, k, px = g.x, V = 39, left = q.b - g.s; g.fl *= Math.exp(-dt * 5); g.v += (V - g.v) * dt * 1.6;
        var pull = ss(95, 20, left); a.vx += (j.x * 31 * (1 - pull) - a.vx) * Math.min(1, dt * 5); a.vy += (-j.y * 22 * (1 - pull) - a.vy) * Math.min(1, dt * 5); a.ox = clamp(a.ox + a.vx * dt, -29, 29); a.ty = clamp(a.ty + a.vy * dt, 8, 40); if (a.t < 1.2) a.ty = 13; if (pull > 0) { a.ox += (0 - a.ox) * dt * 3 * pull; a.ty += (17 - a.ty) * dt * 3 * pull; }
        g.s += g.v * dt; g.x += (W.cx(g.s) + a.ox - g.x) * Math.min(1, dt * 7); var gy = W.Hm(g.x, g.s + 12, 5) + 7.5; a.gy = Math.max(gy, (a.gy || 0) - dt * 16); g.y += (Math.max(a.ty, a.gy) - g.y) * Math.min(1, dt * 5.5); g.vx += ((g.x - px) / dt - g.vx) * Math.min(1, dt * 9);
        a.tr.unshift([g.x, g.y, g.s]); if (a.tr.length > 420) a.tr.length = 420; if (a.jaw > 0) a.jaw -= dt; D.jawT = a.t < 1.1 ? .95 : a.jaw > 0 ? .9 : .16 + .08 * Math.sin(C.T * 3);
        D.px = g.x; D.py = g.y; D.ps = g.s; D.place(g.s, C.T, dt); if (a.t < 1.0) g.shake = Math.max(g.shake, .5);
        if ((g.odd = !g.odd)) { var n = C.paint(g.x, 0, g.s + 8, 25, true); g.score += n * 2; if (g.gt) C.paint(g.x - 12, 0, g.s - 14, 20, true); else C.paint(g.x + 12, 0, g.s - 14, 20, true); } g.cT = 2;
        for (k = 0; k < 2; k++) if (Math.random() < dt * 46) { var e = D.at(Math.random() * D.need * .5); C.pt(e[0] + rnd(-2.5, 2.5), e[1] + rnd(-2, 3), e[2], rnd(-3, 3), rnd(-1, 3), g.v * .55, rnd(.5, 1), rnd(.16, .34), P.gold, 2, { g: 2 }); }
        q.blk.forEach(function (b) { if (b.on) { if (b.s < g.s - 12) { b.on = 0; b.miss = 1; b.t = 9; return; } if (Math.abs(b.s - g.s - 4) < 6 && Math.hypot(b.x - g.x, (b.y - g.y) * .9) < b.r + 5.2) X.long.smash(a, b); } else b.t += dt; });
        if (left < 150 && !a.w1) { a.w1 = 1; C.say('冲破它', 3); A.fx('roar'); C.strike(-20, 150, .8); C.strike(26, 160, .7); }
        if (left < 5) { /* 撞开墨障：天光大亮 */ a.done = 1; D.path = D.path0; g.form = null; g.stk = 0; g.fin = '冲破墨障'; g.inv = 9; g.y = Math.max(g.y - 3, 9); g.ox = a.ox; g.ty = g.y; C.finale(); }
        return true;
      },
      leave: function (a) { var D = C.G.dr; if (D.path0) { D.path = D.path0; D.path0 = null; } },
      cam: function (a, c, dt) {
        /* 退得远远的，整条龙都在画里 */
        var g = C.G, W = C.W, tall = C.CW / C.CH < .8, m = a.cm, k, h, x, s; if (!m) { m = a.cm = { fx: g.x, y: g.y + 9.5, D: 30, pt: -.15, yw: c.yw }; C.jump(); }
        C.spring(m, 'D', tall ? 52 : 41, .95, dt); C.spring(m, 'pt', tall ? -.175 : -.165, 1.2, dt); C.spring(m, 'yw', c.yw * .6, 1, dt); C.spring(m, 'fx', g.x + a.vx * .16, 4.2, dt); x = m.fx - Math.sin(m.yw) * (m.D + c.lag); s = -Math.cos(m.yw) * (m.D + c.lag);
        h = g.y + mix(9.5, tall ? 16.5 : 12.5, ss(30, 50, m.D)); for (k = 0; k < 6; k++) h = Math.max(h, W.Hm(x, g.s + s + k * 6, 3) + 4.5 - Math.max(0, k * 6 - 6) * .4); C.spring(m, 'y', h, 2.4 + 3 * ss(0, 4, W.H(x, g.s + s) + 2 - m.y), dt);
        return { x: x, y: m.y, s: s, yw: m.yw, pt: m.pt, f: c.f };
      },
      view: function (a, o) {
        var g = C.G, T = C.T, q = a.q, k; o.dragon = g.dr.view(); g.hideCr = 1; o.so = q.a + 4;
        q.blk.forEach(function (b, i) { var d = b.s - g.s; if (!b.on || d < -6 || d > 270) return; var f = ss(270, 215, d) * ss(6, 26, d + 40), r = b.r; for (k = 0; k < 4; k++) { var an = k * 1.7 + i; R.cloud(b.x + (k ? Math.cos(an) * r * .62 : 0) + .5 * Math.sin(T + k), b.y + (k ? Math.sin(an) * r * .42 : 0), -(b.s + (k - 1.5) * 1.2), r * (k ? .72 : .98), (b.k + k) % 3, k % 2 ? 1 : -1, f, 0, 1); } var near = d < 90 && d > 0 && Math.hypot(b.x - g.x, b.y - g.y) < 26; R.spr(b.x, b.y, -b.s, r * 1.7, .95, .26, .12, .30 * f, 0, 0); if (near) R.spr(b.x, b.y, -(b.s - 3), r * 1.18 + .4 * Math.sin(T * 8), 1.12, .80, .32, .9, 9, 0); });
        var dw = q.b - g.s; if (dw < 330 && dw > -4) { var fw = ss(330, 240, dw), cx = C.W.cx(q.b), i; for (i = 0; i < 17; i++) { var c2 = i % 6, r2 = Math.floor(i / 6); R.cloud(cx + (c2 - 2.5) * 13 + (r2 % 2) * 6 + Math.sin(T * .8 + i) * .8, 5 + r2 * 13 + Math.sin(i * 2.1) * 2, -(q.b + r2 * 2 + (i % 2) * 3), 11.5 + 2 * Math.sin(i * 1.7), i % 3, i % 2 ? 1 : -1, fw, 0, 1); } R.spr(cx, 17, -q.b, 34, 1, .22, .10, .34 * fw, 0, 0); if (dw < 150) R.spr(cx, 17, -(q.b - 6), 11 + Math.sin(T * 7), 1.15, .82, .32, .95 * ss(150, 120, dw), 9, 0); }
      }
    };

    /* ============ 踏弦：七根弦，踩着音符飞 ============ */
    var LN = 3.3;
    X.qin = {
      lane: function (a, l, s) { return C.W.cx(s) + (l - 3) * LN + a.q.sw * .35 * ss(a.q.m, a.q.m + 40, s) * ss(a.q.b, a.q.b - 40, s) * Math.sin((s - a.q.m) * .034); },
      enter: function (a) { var g = C.G; g.v_x = g.vx; a.vib = [0, 0, 0, 0, 0, 0, 0]; a.vt = [0, 0, 0, 0, 0, 0, 0]; a.bi = -1; a.ok = a.all = a.run = 0; a.y = C.W.lv.sea ? C.W.lv.sea + 8 : 13; A.hush(1); C.mode('one'); C.say(first('qin') ? '点哪根弦，鹤就飞到哪' : '踏弦', first('qin') ? 4 : 1.4); A.fx('gliss'); },
      tick: function (a, dt, P) {
        var g = C.G, W = C.W, q = a.q, st = C.stick, k, V = 30, ps = g.s, px = g.x, j; g.fl *= Math.exp(-dt * 5); if (g.inv > 0) g.inv -= dt; g.v += (V - g.v) * Math.min(1, dt * 6); if (a.t > .4) g.v = V; g.s += g.v * dt;
        /* 点哪根弦就飞去哪根弦：从手指处望出去，看它落在哪根上。手指按着不动，选的弦也不动 */
        if (a.ln === undefined) a.ln = clamp(Math.round((g.x - X.qin.lane(a, 3, g.s)) / LN) + 3, 0, 6);
        if (st.on && C.eye && (!a.was || Math.hypot(st.px - a.tpx, st.py - a.tpy) > 7)) {
          var v = C.eye, th = Math.tan(v.fov / 2), nx = (st.px / C.CW * 2 - 1) * th * C.CW / C.CH, ny = (1 - st.py / C.CH * 2) * th, r = [0, 1, 2].map(function (k) { return v.f[k] + v.r[k] * nx + v.u[k] * ny; }), tt = r[1] < -.004 ? (a.y - 1.15 - v.e[1]) / r[1] : 1e4, z0 = Math.max(.2, -r[2]);
          tt = clamp(tt, (g.s + 1 + v.e[2]) / z0, (g.s + 118 + v.e[2]) / z0); var S = -(v.e[2] + r[2] * tt); a.ln = clamp(Math.round((v.e[0] + r[0] * tt - X.qin.lane(a, 3, S)) / LN) + 3, 0, 6); a.tpx = st.px; a.tpy = st.py;
        } a.was = st.on; j = C.keyx(); if (j) { a.kj = (a.kj || 0) - dt; if (a.kj <= 0) { a.ln = clamp(a.ln + j, 0, 6); a.kj = .13; } } else a.kj = 0;
        var t0 = X.qin.lane(a, a.ln, g.s) - W.cx(g.s);
        C.spring(g, 'x', W.cx(g.s) + t0, mix(5, 20, ss(.2, 1.4, a.t)), dt); var fy = Math.max(a.y + .4 * Math.sin(C.T * 1.7), W.Hm(g.x, g.s + 6, 2) + 2.6); g.y += (fy - g.y) * Math.min(1, dt * 5); g.ox = g.x - W.cx(g.s); g.ty = g.y; g.hc = g.y - W.H(g.x, g.s);
        g.vx += ((g.x - px) / dt - g.vx) * Math.min(1, dt * 14); g.vy = 0; g.yaw += (Math.atan2(g.vx, g.v) * .6 - g.yaw) * Math.min(1, dt * 11); g.pitch += (0 - g.pitch) * dt * 8; g.bank += (clamp(g.vx * .040, -1.1, 1.1) - g.bank) * Math.min(1, dt * 10); g.am += (.34 - g.am) * dt * 4; g.ph += dt * 6.5; g.spr = 1;
        if ((g.odd = !g.odd)) { var n = C.paint(g.x, g.y - 4, g.s + 8, 11, true); g.score += n; }
        var bt = Math.floor((g.s - q.s0) / q.e); if (bt !== a.bi && bt >= 0) { a.bi = bt; if (g.s < q.b - 6) A.fx('tick', bt); }
        for (k = 0; k < 7; k++) { a.vib[k] *= Math.exp(-dt * 3.2); a.vt[k] += dt; }
        for (k = a.ni || 0; k < q.nt.length; k++) {
          var z = q.nt[k]; if (z.s < g.s - 9) { a.ni = k + 1; continue; } if (z.s > g.s + 1.5) break; if (z.on !== 1) continue; var X1 = X.qin.lane(a, z.l, z.s), d = Math.abs(g.x - X1), sl = z.k === 1;
          if (g.s >= z.s - .6 && d < (sl ? 2.3 : 1.95)) { z.on = 2; z.t = 0; if (!sl) { a.ok++; a.all++; a.run++; learntQ(a); } a.vib[Math.round(z.l)] = sl ? .5 : 1; a.vt[Math.round(z.l)] = 0; A.fx(sl ? 'slide' : 'note', z.d); g.score += sl ? 30 : 120 + 20 * a.run; g.cT = 2; C.charge(sl ? .8 : 4); if (!sl) { [-1, 1].forEach(function (e) { C.wave(W.cx(z.s + 72) + e * 33, z.s + 72, 23 + Math.min(13, a.run), 2); if (a.ok < 9) C.wave(W.cx(z.s + 30) + e * 33, z.s + 30, 24, 2); }); C.pt(X1, a.y, z.s, 0, 0, g.v, .55, 1.5, [1, .82, .40], 14, { g: 0, w: 0, gr: 2.4, a: .95 }); C.burst(X1, a.y, z.s, 7, 7, [P.gold, P.green, P.blue], 2, .26, { g: 3, fw: g.v * .8 }); C.combo(a.run); } else C.pt(X1, a.y, z.s, rnd(-1, 1), rnd(0, 2), g.v * .7, .5, .22, P.gold, 2, { g: 2 }); }
          else if (g.s > z.s + 1.2) { z.on = 0; z.t = 0; if (!sl) { a.all++; if (a.run > 3) A.fx('break'); a.run = 0; C.combo(0); } }
        }
        if (g.s > q.b) { a.done = 1; A.hush(0); C.combo(0); var r = a.ok / Math.max(1, a.all); g.qin = r; if (r > .9) { C.say('余音绕梁', 1.8); A.fx('win'); C.wave(g.x, g.s + 20, 90, 8); C.join({ x: g.x + 6, y: g.y + 5, s: g.s - 5 }); g.score += 4000; g.white = .3; } else if (r > .6) { C.say('弹得好', 1.4); A.fx('ring'); C.wave(g.x, g.s + 20, 60, 8); g.score += 1500; } else C.say('曲终', 1.2); C.mode(''); g.inv = 1.5; }
        return true;
      },
      leave: function () { A.hush(0); },
      /* 镜头退高一些，七根弦都看得见 */
      cam: function (a, c, dt) {
        var g = C.G, W = C.W, tall = C.CW / C.CH < .8, D = tall ? 27 : 18, m = a.cm, k, h, x, s, mid; if (!m) m = a.cm = C.hold();
        mid = X.qin.lane(a, 3, g.s); C.spring(m, 'D', D, 1.8, dt); C.spring(m, 'pt', tall ? -.175 : -.185, 1.6, dt); C.spring(m, 'yw', c.yw * .8, 1, dt); C.spring(m, 'fx', mix(mid, g.x, tall ? .56 : .25), 4.6, dt); x = m.fx - Math.sin(m.yw) * (m.D + c.lag); s = -Math.cos(m.yw) * (m.D + c.lag);
        h = a.y + (tall ? 9.4 : 6.6); for (k = 0; k < 4; k++) h = Math.max(h, W.Hm(x, g.s + s + k * 5, 2) + 3 - k * 2); C.spring(m, 'y', h, 2.4, dt); return { x: x, y: m.y, s: s, yw: m.yw, pt: m.pt, f: c.f };
      },
      view: function (a, o) {
        var g = C.G, T = C.T, q = a.q, P = pal(), nt = P.night, l, k, i, e = o.eye, col = nt > .5 ? [1, .92, .66] : [.92, .62, .20], f0 = ss(0, .8, a.t) * ss(q.b, q.b - 14, g.s); o.seaN = .9 * f0;
        for (l = 0; l < 7; l++) { var pts = [], n = 40, on = a.ln === l, vb = a.vib[l], w = (on ? .17 : .105) + .06 * vb, al = (on ? .95 : .62) * f0; for (k = 0; k < n; k++) { var s = g.s - 20 + Math.pow(k / (n - 1), 1.45) * 188, d = s - g.s, v = vb * .55 * Math.sin(d * .42) * Math.sin(a.vt[l] * 62) * Math.exp(-Math.abs(d) * .022), x = X.qin.lane(a, l, s) + v * .5, fd = ss(q.b + 4, q.b - 26, s) * ss(168, 120, d) * ss(-20, -6, d); pts.push(x, a.y - 1.15 + v, s, w * (1 + d * .012), al * fd); } R.rib(pts, n, e, vb > .1 ? [mix(col[0], 1.3, vb), mix(col[1], 1.05, vb), mix(col[2], .6, vb)] : col); }
        for (i = a.ni || 0; i < q.nt.length; i++) { var z = q.nt[i], dz = z.s - g.s; if (dz > 172) break; if (z.on === 0) { continue; } if (z.on === 2 || dz < -4) continue; var X1 = X.qin.lane(a, z.l, z.s), fa = ss(172, 130, dz) * f0, y = a.y - .4; if (z.k === 1) { R.spr(X1, y - .5, -z.s, .85, 1.1, .82, .34, .9 * fa, 2, T + i); R.spr(X1, y - .5, -z.s, .35, 1, .74, .28, fa, 0, 0); } else { var pu = 1.62 + .12 * Math.sin(T * 6 + i); R.spr(X1, y + 3.6, -z.s, 5.2, 1, .78, .36, .30 * fa, 5, 0, .10); R.spr(X1, y, -z.s, 1.25 * pu, 1.15, .84, .36, fa, 14, 0); R.spr(X1, y, -z.s, .80 * pu, z.d > 5 ? .86 : .16, z.d > 5 ? .24 : .46, z.d > 5 ? .14 : .52, fa, 1, 0, 1, .1); R.spr(X1, y, -z.s, 1.95, 1.15, .90, .50, .8 * fa, 2, T * 1.5 + i); } }
      }
    };
    function learntQ(a) { if (a.ok > 6) learnt('qin'); }

    /* ============ 连星：把七颗星连成北斗 ============ */
    var DIP = [[.66, .16], [.62, -.26], [.20, -.36], [.13, .00], [-.20, .10], [-.46, .24], [-.82, .10]], SN = ['天枢', '天璇', '天玑', '天权', '玉衡', '开阳', '摇光'];
    X.xing = {
      enter: function (a) { var g = C.G; a.u = 0; a.lo = a.hi = -1; a.n = 0; a.tl = first('xing') ? 17 : 12; a.st = DIP.map(function (q, i) { return { x: q[0] + rnd(-.03, .03), y: q[1] + rnd(-.03, .03), on: 0, t: 9, i: i }; }); if (Math.random() < .5) a.st.forEach(function (q) { q.x *= -1; }); a.bg = []; for (var k = 0; k < 46; k++) a.bg.push([rnd(-1.05, 1.05), rnd(-.9, 1.1), rnd(.5, 1.3), rnd(0, 6.28)]); C.mode('cine'); C.stick.on = false; A.fx('still'); C.say(first('xing') ? '按住屏幕，把七颗星连起来' : '连成北斗', 60); },
      /* 星星在屏幕上的位置 */
      scr: function (q) { return [C.CW * .5 + Math.min(C.CW, C.CH * 1.25) * .41 * q.x, C.CH * .40 - Math.min(C.CW, C.CH * .62) * .44 * q.y]; },
      pos: function (sx, sy, d) { var v = C.eye, th = Math.tan(v.fov / 2), nx = (sx / C.CW * 2 - 1) * th * C.CW / C.CH, ny = (1 - sy / C.CH * 2) * th; return [0, 1, 2].map(function (k) { return v.e[k] + (v.f[k] + v.r[k] * nx + v.u[k] * ny) * d; }); },
      tick: function (a, dt, P) {
        var g = C.G, W = C.W, st = C.stick, k, q; g.ph += dt * 5; g.am += (.42 - g.am) * dt * 4; g.spr = 1; C.stick.dx = C.stick.dy = 0; a.st.forEach(function (s) { s.t += dt; });
        if (a.ph < 3) { g.v *= 1 - dt * 5; g.s += g.v * dt; g.vx *= Math.exp(-dt * 5); g.vy *= Math.exp(-dt * 5); q = ss(0, .5, a.t + (a.ph ? 1 : 0)); g.x += g.vx * dt + (W.cx(g.s) + g.ox - g.x) * dt * 4 * q; g.y += g.vy * dt + (Math.max(W.Hm(g.x, g.s, 4) + 9, 13) - g.y) * dt * 2.4 * q; g.bank *= 1 - dt * 4; g.pitch *= 1 - dt * 4; g.yaw *= 1 - dt * 4; }
        if (a.ph === 0) { g.vl = clamp(a.t / .42, 0, 1); if (a.t > .44) { a.ph = 1; a.t = 0; a.u = 1; C.cut(); } }
        else if (a.ph === 1) {
          g.vl = 1 - clamp((a.t - .02) / .60, 0, 1); a.tl -= dt; if (st.on && a.t > .30) {
            a.pen = [st.px, st.py]; var rd = Math.max(30, C.CW * .085), lp = a.lp || a.pen, seg = 6;
            for (var z = 1; z <= seg; z++) { var mx = mix(lp[0], a.pen[0], z / seg), my = mix(lp[1], a.pen[1], z / seg); for (k = 0; k < 7; k++) { q = a.st[k]; if (q.on) continue; if (a.n && k !== a.lo - 1 && k !== a.hi + 1) continue; var c = X.xing.scr(q); if (Math.hypot(c[0] - mx, c[1] - my) < rd) { q.on = 1; q.t = 0; a.n++; a.lo = a.lo < 0 ? k : Math.min(a.lo, k); a.hi = Math.max(a.hi, k); a.end = k; A.fx('star', a.n); C.say(SN[k], 1.2); g.shake = .10; } } } a.lp = a.pen;
          } else { a.pen = null; a.lp = null; }
          if (a.n === 7 || a.tl < 0) { a.ph = 2; a.t = 0; a.full = a.n === 7; if (a.full) { learnt('xing'); A.fx('stars'); g.white = .35; C.say('北斗指路', 1.8); g.score += 4000; g.hitx = 1; } else { A.fx('break'); C.say('星光散了', 1.3); } }
        } else if (a.ph === 2) {
          if (a.full) { /* 斗柄一倾，星河落进山谷 */ if (a.t > .55 && !a.w1) { a.w1 = 1; C.wave(W.cx(g.s + 50), g.s + 50, 96, 6); C.wave(W.cx(g.s + 130), g.s + 130, 96, 6); A.fx('splash'); g.shake = .8; } for (k = 0; k < 5; k++) { var s0 = a.st[(Math.random() * 4) | 0], c0 = X.xing.scr(s0), p0 = X.xing.pos(c0[0], c0[1], 120), tt = .85, x1 = W.cx(g.s + 60) + rnd(-26, 26), s1 = g.s + rnd(24, 120); C.pt(p0[0], p0[1], -p0[2], (x1 - p0[0]) / tt, (8 - p0[1]) / tt, (s1 + p0[2]) / tt, tt, rnd(.5, 1.6), k % 2 ? [1, .92, .66] : [.72, .88, 1], 2, { g: 0 }); } }
          g.vl = clamp((a.t - (a.full ? 1.20 : .30)) / .42, 0, 1); if (a.t > (a.full ? 1.64 : .74)) { a.ph = 3; a.t = 0; a.u = 0; C.cut(); g.lamp = a.full ? 1 : Math.min(1, g.lamp + .4); g.lampK = a.full ? 1 : 0; g.v = W.lv.V; g.ox = clamp(g.x - W.cx(g.s), -36, 36); g.ty = g.y; g.hc = g.y - W.H(g.x, g.s); g.inv = 1.8; C.mode(''); if (a.full) C.join({ x: g.x + 6, y: g.y + 5, s: g.s - 5 }); }
        }
        if (a.ph === 3) { g.vl = 1 - clamp((a.t - .02) / .60, 0, 1); if (a.t > .64) { a.done = 1; g.vl = 0; } return false; }
        return true;
      },
      cam: function (a, c) { return a.u < .5 ? c : { x: c.x, y: c.y - .5, s: c.s, yw: c.yw, pt: .42, f: c.f }; },
      view: function (a, o) {
        if (a.u < .3 || !C.eye) return; var T = C.T, f = ss(.3, 1, a.u) * (a.ph === 3 ? a.u : 1), k, q, p, sc = 1; if (o.dim === undefined) o.dim = 0;
        a.bg.forEach(function (b) { p = X.xing.pos(C.CW * (.5 + .5 * b[0]), C.CH * (.36 - .30 * b[1]), 170); R.spr(p[0], p[1], p[2], 1.3 * b[2], .86, .92, 1, f * (.35 + .25 * Math.sin(T * 2 + b[3])), 2, b[3]); });
        var S = a.st.map(function (s) { var c = X.xing.scr(s); return X.xing.pos(c[0], c[1], 160); }), gl = a.ph === 2 ? 1 + .5 * Math.sin(a.t * 12) : 1;
        function seg(A1, B1, w, al) { R.line([A1[0], A1[1], -A1[2]], [B1[0], B1[1], -B1[2]], w * 3.0, [.45, .66, 1], .16 * al); R.line([A1[0], A1[1], -A1[2]], [B1[0], B1[1], -B1[2]], w, [1.1, 1.0, .74], al); }
        for (k = 0; k < 6; k++) { if (a.st[k].on && a.st[k + 1].on) seg(S[k], S[k + 1], .46 * gl, f * .92); else if (a.ph === 1) for (q = 1; q < 8; q++) { var h = q / 8; R.spr(mix(S[k][0], S[k + 1][0], h), mix(S[k][1], S[k + 1][1], h), mix(S[k][2], S[k + 1][2], h), .42, .75, .85, 1, .38 * f, 0, 0); } } if (a.st[0].on && a.st[3].on && a.n >= 4) seg(S[0], S[3], .4, f * .8);
        a.st.forEach(function (s, i) { p = S[i]; var hot = s.on ? 1 : 0, r = s.on ? 6.0 + 5 * Math.exp(-s.t * 5) : 4.8 + .8 * Math.sin(T * 3 + i * 1.3); R.spr(p[0], p[1], p[2], r * 1.5, hot ? .9 : .5, hot ? .70 : .70, hot ? .36 : 1, .26 * f, 0, 0); R.spr(p[0], p[1], p[2], r, 1.2, 1.12, hot ? .72 : 1.1, f, 2, T * .3 + i); if (!s.on && a.ph === 1) { var w = (T * .8 + i * .14) % 1; R.spr(p[0], p[1], p[2], 5 + 5 * w, .95, .88, .60, .7 * f * (1 - w), 14, 0); } else if (s.t < .5) R.spr(p[0], p[1], p[2], 6 + 26 * s.t, 1.1, .9, .5, f * (1 - s.t * 2), 14, 0); });
        if (a.ph === 1 && a.pen && a.n) { p = X.xing.pos(a.pen[0], a.pen[1], 160); q = S[a.end]; seg(q, p, .42, .8 * f); R.spr(p[0], p[1], p[2], 5, 1.1, .95, .6, .8 * f, 2, T * 2); }
        if (a.ph === 1 && !a.pen && !a.n && first('xing')) { var w2 = (a.t * .34) % 1.2, v2 = Math.min(.999, w2) * 6, i2 = v2 | 0, h2 = v2 - i2; if (w2 < 1) { p = [mix(S[i2][0], S[i2 + 1][0], h2), mix(S[i2][1], S[i2 + 1][1], h2), mix(S[i2][2], S[i2 + 1][2], h2)]; R.spr(p[0], p[1], p[2], 8, 1.1, .85, .4, f, 14, 0); R.spr(p[0], p[1], p[2], 5, 1.1, .85, .4, f, 0, 0); } }
      }
    };
    return X;
  };
})();
