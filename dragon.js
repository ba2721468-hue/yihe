/* 一鹤点青山 · 墨龙：形体与行止 */
(function () {
  'use strict';
  var M = YH.M, clamp = YH.clamp, ss = YH.ss, mix = YH.mix, LEN = 78, HS = 1.12;

  /* 顶点 11 个数：[u 或 -1, 右, 上, 前] [法线] [走线或横向, 明暗或纵向, 相位（加 2 表示随下颌动）, 种类]
     种类 0 身 1 头颌 2 角 3 牙 4 腿 5 口舌 6 鬃 7 眼 8 须 9 爪尖 */
  var made = null;
  YH.dragonMesh = function () {
    if (made) return made; var DM = YH.DM, v = [], ix = [], i, j, k, rn = YH.rng(9), cut;
    function dec(b, T) { var c = atob(b), n = c.length, a = new Uint8Array(n); for (var q = 0; q < n; q++) a[q] = c.charCodeAt(q); return new T(a.buffer); }
    function P(u, x, y, z, nx, ny, nz, c0, c1, c2, c3) { v.push(u, x, y, z, nx, ny, nz, c0, c1, c2, c3); return v.length / 11 - 1; }
    function rad(u) { return 2.30 * (.84 + .16 * ss(-.02, .16, u)) * Math.pow(1 - ss(.40, 1.06, u), .74) * (1 - .04 * Math.sin(u * 9)); }
    /* 雕好的网格：直接摆上去；f 把点放到该在的地方 */
    function part(n, kind, flag, u, sx, sc, off) {
      var d = DM[n], p = dec(d[0], Int16Array), m = dec(d[1], Int8Array), ao = dec(d[2], Uint8Array), h = dec(d[3], Uint16Array), f = dec(d[4], Uint16Array), b0 = v.length / 11, q;
      for (q = 0; q < ao.length; q++) P(u, p[q * 3] / 1200 * sx * sc + off[0], p[q * 3 + 1] / 1200 * sc + off[1], p[q * 3 + 2] / 1200 * sc + off[2], m[q * 3] / 127 * sx, m[q * 3 + 1] / 127, m[q * 3 + 2] / 127, h[q] / 3000, ao[q] / 255, flag, kind);
      for (q = 0; q < f.length; q++) ix.push(b0 + f[q]);
    }
    function cr(a, b, c, d, t) { return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
    /* 曲线展开成面：鬃是中间鼓起的长叶，须、牙、爪是圆管 */
    function grow(p, N, w, kind, flag, u, rows, seg) {
      var n = p.length, m = (n - 1) * rows + 1, C = [], q, e, base = v.length / 11; for (q = 0; q < m; q++) { var g = q / rows, a = Math.min(n - 2, g | 0), t = g - a, o = []; for (e = 0; e < p[0].length; e++) o.push(cr(p[Math.max(0, a - 1)][e], p[a][e], p[a + 1][e], p[Math.min(n - 1, a + 2)][e], t)); C.push(o); }
      var cols = w ? 3 : seg + 1; for (q = 0; q < m; q++) {
        var A = C[Math.max(0, q - 1)], B = C[Math.min(m - 1, q + 1)], T = M.norm([B[0] - A[0], B[1] - A[1], B[2] - A[2]]), tt = q / (m - 1), c = C[q], S = M.norm(M.cross(T, w ? N : Math.abs(T[1]) > .8 ? [1, 0, 0] : [0, 1, 0])), K = M.cross(S, T);
        if (w) { var ww = q === m - 1 ? .003 : w * 1.12 * (.50 + .50 * ss(0, .22, tt)) * Math.pow(1 - tt, .55) + .004; for (e = -1; e <= 1; e++) { var hh = e ? 0 : .42 * ww, nn = M.norm([K[0] + S[0] * e * .95, K[1] + S[1] * e * .95, K[2] + S[2] * e * .95]); P(u, c[0] + S[0] * e * ww + K[0] * hh, c[1] + S[1] * e * ww + K[1] * hh, c[2] + S[2] * e * ww + K[2] * hh, nn[0], nn[1], nn[2], e, tt, flag, kind); } }
        else for (e = 0; e <= seg; e++) { var an = e / seg * 6.2832, r = Math.max(.005, c[3]), ca = Math.cos(an), sa = Math.sin(an), nx = S[0] * ca + K[0] * sa, ny = S[1] * ca + K[1] * sa, nz = S[2] * ca + K[2] * sa; P(u, c[0] + nx * r, c[1] + ny * r, c[2] + nz * r, nx, ny, nz, e / seg * 2 - 1, tt, flag, kind); }
      }
      for (q = 0; q < m - 1; q++) for (e = 0; e < cols - 1; e++) { var z = base + q * cols + e; ix.push(z, z + 1, z + cols, z + 1, z + cols + 1, z + cols); }
    }
    /* 现长的一缕：从根部出发，顺着流向弯，梢头打卷 */
    function lock(u, p0, d0, fl, N, len, w, amp, fq, curl, n, rows) {
      d0 = M.norm(d0); fl = M.norm(fl); N = M.norm(N); var p = p0.slice(), o = [p.slice()], ph = rn(), q, e; for (q = 0; q < n; q++) {
        var t = (q + .5) / n, s1 = ss(0, .5, t), b = M.norm([mix(d0[0], fl[0], s1), mix(d0[1], fl[1], s1), mix(d0[2], fl[2], s1)]), a = amp * Math.sin(6.2832 * (t * fq + ph)) * ss(0, .25, t) + curl * Math.pow(Math.max(0, t - .6), 1.3) * 9, c = Math.cos(a), sn = Math.sin(a), x = M.cross(N, b), dt = N[0] * b[0] + N[1] * b[1] + N[2] * b[2];
        for (e = 0; e < 3; e++) p[e] += (b[e] * c + x[e] * sn + N[e] * dt * (1 - c)) * len / n; o.push(p.slice()); }
      grow(o, N, w, 6, ph, u, rows || 1, 0);
    }
    /* 身：略高的椭圆 */
    var U = 176, A = 18; for (i = 0; i <= U; i++) for (j = 0; j <= A; j++) { var u = i / U, a = j / A * 6.2832, r = rad(u) + .02, c = Math.cos(a), sn = Math.sin(a), rg = 1 + .12 * Math.pow(Math.max(0, sn), 8); P(u, c * r * .92, sn * r * rg, 0, c, sn, 0, 0, j / A, 0, 0); }
    for (i = 0; i < U; i++) for (j = 0; j < A; j++) { var q = i * (A + 1) + j; ix.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1); }
    /* 头、角、下颌、舌 */
    part('head', 1, 0, -1, 1, 1, [0, 0, 0]); part('antler', 2, 0, -1, 1, 1, [0, 0, 0]); part('antler', 2, 0, -1, -1, 1, [0, 0, 0]); part('jaw', 1, 2, -1, 1, 1, [0, 0, 0]);
    /* 鬃、眉、髯、须、牙 */
    var st = dec(DM.st, Int16Array), z = 0; while (z < st.length) { var kd = st[z], jw = st[z + 1] ? 2 : 0, sd = st[z + 2] / 32000, w0 = st[z + 3] / 1200, N0 = [st[z + 4] / 32000, st[z + 5] / 32000, st[z + 6] / 32000], np = st[z + 7], wd = st[z + 8], pp = []; z += 9; for (i = 0; i < np; i++) { var o = []; for (j = 0; j < wd; j++) o.push(st[z++] / 1200); pp.push(o); } if (kd === 6) grow(pp, N0, w0, 6, jw + sd, -1, 2, 0); else grow(pp, N0, 0, kd, jw + sd * .9, -1, kd === 8 ? 4 : 2, kd === 8 ? 7 : 6); }
    cut = ix.length; /* 倒影里只画到这里 */
    /* 颈后再披几圈长鬃 */
    [[.022, .92], [.046, 1.0], [.072, 1.0], [.100, .86]].forEach(function (g, gi) { for (i = 0; i < 17; i++) { var a = -1.25 + 5.64 * (i + .5 * (gi % 2)) / 16.5, c = Math.cos(a), sn = Math.sin(a), r = rad(g[0]) * .92; lock(g[0], [c * r, sn * r, 0], [c * .8, sn * .8, -.35], [.34 * c, .30 * sn + .06, -1], [c, sn, .40], (6.6 + 2.6 * rn()) * g[1] * (sn < -.3 ? .72 : 1), .46, .66, 1.5, ((i + gi) % 2 ? 1 : -1) * (.6 + .6 * rn()), 10, 2); } });
    /* 背鳍：一朵接一朵往后卷的火焰 */
    for (i = 0; i < 46; i++) { var u0 = .10 + i / 46 * .87, r0 = rad(u0), sz = .42 + .16 * r0 + (i % 3 === 1 ? .16 : 0); lock(u0, [0, r0 * 1.02, 0], [.10 * (i % 2 ? 1 : -1), 1, -.1], [.26 * (i % 2 ? 1 : -1), .42, -1], [i % 2 ? 1 : -1, .25, 0], 4.0 * sz, .56 * sz, .35, 1.0, (i % 2 ? .9 : -.9), 7, 2); }
    /* 尾：一大把火焰 */
    for (i = 0; i < 17; i++) { var ta = (i / 16 - .5) * 2, el = ta * 1.25, s0 = i % 2 ? .5 : -.5; lock(.985, [0, Math.sin(el) * .2, .6], [s0 * .4, Math.sin(el), -Math.cos(el) * .9], [s0 * .35, Math.sin(el) * .75, -1], [i % 2 ? 1 : -1, 0, .1], 8.5 - 3 * Math.abs(ta) + rn(), .62, .5, 1.1, ta > 0 ? .7 : -.7, 11, 2); }
    /* 四足：肩肘腕爪，肘后飘火焰 */
    [[.150, 1.22, .3], [.560, 1.06, -.6]].forEach(function (L) { [-1, 1].forEach(function (s) {
      var u = L[0] + (s > 0 ? .012 : 0), b = rad(u), sc = L[1], of = [s * b * .55, -b * .30, L[2]]; part('leg', 4, 0, u, s, sc, of);
      DM.tal.forEach(function (t) { grow(t.map(function (q) { return [q[0] * s * sc + of[0], q[1] * sc + of[1], q[2] * sc + of[2], q[3] * sc * 1.12]; }), [0, 1, 0], 0, 9, 0, u, 3, 7); });
      for (var h = 0; h < 7; h++) { var e = h / 6; lock(u, [s * (1.9 + .8 * e) * sc + of[0], (-.75 - .8 * e) * sc + of[1], (-1.15 - .1 * e) * sc + of[2]], [s * .3, .35, -1], [s * .30, .45 - .5 * e, -1], [s, .3, .1], 3.6 + 1.6 * Math.sin(e * 3.1) + rn() * .6, .40, .5, 1.1, (h % 2 ? 1 : -1), 8, 2); }
    }); });
    part('tongue', 5, 2, -1, 1, 1, [0, 0, 0]);
    /* 眼 */
    [-1, 1].forEach(function (s) { var rows = 14, sg = 20, b0 = v.length / 11, od = M.norm([s * .50, .08, .86]); for (k = 0; k <= rows; k++) for (j = 0; j <= sg; j++) { var a = k / rows * 3.1416, b = j / sg * 6.2832, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; P(-1, s * 1.66 + n[0] * .72, 1.62 + n[1] * .72, 2.44 + n[2] * .72, n[0], n[1], n[2], (n[0] * od[2] - n[2] * od[0]) * s, 1, n[0] * od[0] + n[1] * od[1] + n[2] * od[2], 7); } for (k = 0; k < rows; k++) for (j = 0; j < sg; j++) { var q = b0 + k * (sg + 1) + j; ix.push(q, q + 1, q + sg + 2, q, q + sg + 2, q + sg + 1); } });
    YH.DM = null; made = { v: new Float32Array(v), i: new Uint16Array(ix), cut: cut }; return made;
  };

  /* 龙身沿着一条会游动的轨迹走；s 为卷上的位置，t 为时间 */
  YH.Dragon = function (W, need, ax, ay) {
    var N = 20, D = this; D.need = need; D.p = new Float32Array(N * 4); D.y = new Float32Array(N); D.paint = new Float32Array(N); D.seg = new Float32Array(need); D.live = 0; D.eye = 0; D.jaw = .15; D.jawT = .15; D.turn = 0; D.head = new Float32Array(16); D.lift = 0; D.first = 1; D.sh = 0; D.coil = 0; D.coilT = 0; D.cx = 0; D.cy = 0; D.pw = 0;
    D.curve = function (s, t) { return [W.cx(s) + ax * (.72 * Math.sin(s * .047 + t * .42) + .28 * Math.sin(s * .103 - t * .55)), ay * Math.sin(s * .058 + t * .6 + 1.3)]; };
    D.setPath = function (pts) {
      var o = [], n = pts.length, i, k, l = 0, a, b; function c3(p, q, r, s, t) { return .5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t); }
      for (i = 0; i < n - 1; i++) for (k = 0; k < 14; k++) { var t = k / 14, A = pts[Math.max(0, i - 1)], B = pts[i], C = pts[i + 1], E = pts[Math.min(n - 1, i + 2)]; o.push([c3(A[0], B[0], C[0], E[0], t), c3(A[1], B[1], C[1], E[1], t), c3(A[2], B[2], C[2], E[2], t), 0]); } o.push(pts[n - 1].concat(0));
      for (i = 1; i < o.length; i++) { a = o[i - 1]; b = o[i]; l += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); b[3] = l; } D.pt = o; D.pl = l; D.hd = 0; D.pw = 1;
    };
    /* 龙头之后 d 远处的位置；bs、by 是当前的卷上位置与高度 */
    D.path = function (d) {
      var o = D.pt, q = D.hd - d, i = 1, x, y, z; if (q <= 0) { var a0 = o[0], a1 = o[1], k0 = q / a1[3]; x = a0[0] + (a1[0] - a0[0]) * k0; y = a0[1] + (a1[1] - a0[1]) * k0; z = a0[2] + (a1[2] - a0[2]) * k0; }
      else { while (i < o.length - 1 && o[i][3] < q) i++; var a = o[i - 1], b = o[i], t = (q - a[3]) / (b[3] - a[3]); x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t; z = a[2] + (b[2] - a[2]) * t; }
      var S = D.ps + z, X = D.px + (W.cx(S) - W.cx(D.ps)) * .32 + x, Y = D.py + y; if (y > 3) Y = Math.max(Y, W.Hm(X, S, 3) + 5.6); return [X, Y, S];
    };
    D.place = function (sh, t, dt, face) {
      var i, k, y = [], x = [], c; D.sh = sh;
      for (i = 0; i < N; i++) { var s = sh - i * LEN / (N - 1); c = D.curve(s, t); x[i] = c[0]; var g = W.Hm(c[0], s, 3); y[i] = Math.max(g + 5.6, W.H(W.cx(s), s) + 8.2 + c[1]) + D.lift * (1 - i / N * .6); }
      /* 升龙：头在前正对着鹤，身子一折一折往后、往上游进云里，折与折之间留空 */
      D.coil += (D.coilT - D.coil) * Math.min(1, dt * 2.2); var cw = ss(0, 1, D.coil), zz = []; D.zz = zz;
      if (D.first) { D.cy = y[0]; }
      var hy0 = Math.max(W.Hm(D.cx, sh, 9), W.Hm(D.cx, sh - 12, 6)) + 9 + 1.0 * Math.sin(t * 1.2); if (D.fix) D.cy = hy0 = D.fix; D.cy += (hy0 - D.cy) * Math.min(1, dt * 2.5);
      var th = -.10 + .20 * Math.sin(t * .8), sg = D.sg || 1, x0 = Math.sin(th), qz = 0, qy = 0, ds = LEN / (N - 1);
      for (i = 0; i < N; i++) {
        var f0 = i / (N - 1), A = (5.0 + 8.6 * ss(.02, .30, f0)) * (1 - .22 * ss(.72, 1, f0)), cs = Math.cos(th), s2 = Math.sin(th) * Math.sin(th), vz = 3.0 + 3.4 * s2 + 4.6 * (1 - ss(0, .14, f0)), vy = 2.9 + 1.7 * s2; if (i) { var sp = ds / Math.sqrt(A * A * cs * cs + vz * vz + vy * vy); th += sp; qz += vz * sp; qy += vy * sp; }
        var ar = 3.6 * Math.sin(Math.min(1, f0 / .22) * 3.1416), qx = D.cx + sg * (A * Math.sin(th) - 5.0 * x0) + .5 * Math.sin(t * 1.1 - i * .4) * f0, yy = D.cy + qy + ar + .55 * Math.sin(t * 1.5 - i * .62) * f0; x[i] = mix(x[i], qx, cw); y[i] = mix(y[i], yy, cw); zz[i] = mix(-i * ds, qz, cw);
      }
      if (cw < .5) for (k = 0; k < 5; k++) for (i = 0; i < N; i++) { var a = y[Math.max(0, i - 1)], b = y[Math.min(N - 1, i + 1)]; y[i] = Math.max((a + b + y[i]) / 3, y[i] - .8); }
      if (D.pw > 0) for (i = 0; i < N; i++) { var pp = D.path(i * LEN / (N - 1)); x[i] = mix(x[i], pp[0], D.pw); y[i] = mix(y[i], pp[1], D.pw); zz[i] = mix(zz[i], pp[2] - sh, D.pw); }
      for (i = 0; i < N; i++) { D.y[i] = D.first || D.pw > .5 ? y[i] : D.y[i] + (y[i] - D.y[i]) * Math.min(1, dt * (4 + cw * 8)); D.p[i * 4] = x[i]; D.p[i * 4 + 1] = D.y[i]; D.p[i * 4 + 2] = -(sh + zz[i]); D.p[i * 4 + 3] = Math.max(D.live, D.paint[i]); }
      D.first = 0; D.jaw += (D.jawT - D.jaw) * Math.min(1, dt * 6);
      /* 头的朝向：平时向前，点睛时回望 */
      var hx = D.p[0], hy = D.p[1], hz = D.p[2], f = cw > .5 ? [0, 0, -1] : M.norm([hx - D.p[4], hy - D.p[5], hz - D.p[6]]);
      if (face && D.turn > 0) { var to = M.norm([face[0] - hx, face[1] - hy, face[2] - hz]), u = ss(0, 1, D.turn), sd = M.norm(M.cross(f, [0, 1, 0])); f = M.norm([f[0] * (1 - u) + to[0] * u + sd[0] * Math.sin(u * 3.14) * .9, f[1] * (1 - u) + to[1] * u, f[2] * (1 - u) + to[2] * u + sd[2] * Math.sin(u * 3.14) * .9]); }
      var r = M.norm(M.cross(f, [0, 1, 0])), up = M.cross(r, f), h = D.head, sc = D.sc || 1, z = HS * sc; for (k = 0; k < 3; k++) { h[k] = r[k] * z; h[4 + k] = up[k] * z; h[8 + k] = f[k] * z; } h[12] = hx + f[0] * .8 * sc; h[13] = hy + f[1] * .8 * sc; h[14] = hz + f[2] * .8 * sc; h[15] = 1; D.f = f; D.up = up; D.r = r;
    };
    /* 第 k 段中心 */
    D.at = function (k) { var u = (k + .5) / need * (N - 3) + .8, i = Math.min(N - 2, u | 0), t = u - i, p = D.p; return [p[i * 4] + (p[i * 4 + 4] - p[i * 4]) * t, p[i * 4 + 1] + (p[i * 4 + 5] - p[i * 4 + 1]) * t, -(p[i * 4 + 2] + (p[i * 4 + 6] - p[i * 4 + 2]) * t)]; };
    D.sync = function () { for (var i = 0; i < N; i++) { var k = clamp(((i - .8) / (N - 3)) * need - .5, 0, need - 1), a = k | 0, b = Math.min(need - 1, a + 1); D.paint[i] = mix(D.seg[a], D.seg[b], k - a); } };
    D.fr = new Float32Array(480);
    function cr(a, b, c, d, t) { return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
    D.frames = function () {
      var p = D.p, f = D.fr, i, k, X = D._x || (D._x = new Float32Array(126)), N1 = N - 1, lr = null; function pt(u, o) { u = clamp(u, 0, N1 - .0001); var a = u | 0, t = u - a, i0 = Math.max(0, a - 1) * 4, i1 = a * 4, i2 = (a + 1) * 4, i3 = Math.min(N1, a + 2) * 4; for (var e = 0; e < 3; e++) X[o + e] = cr(p[i0 + e], p[i1 + e], p[i2 + e], p[i3 + e], t); return p[i1 + 3] + (p[i2 + 3] - p[i1 + 3]) * t; }
      for (i = 0; i < 40; i++) f[i * 12 + 3] = pt(i / 39 * N1, i * 3);
      for (i = 0; i < 40; i++) {
        var a = Math.max(0, i - 1) * 3, b = Math.min(39, i + 1) * 3, t = M.norm([X[a] - X[b], X[a + 1] - X[b + 1], X[a + 2] - X[b + 2]]), r = [-t[2], 0, t[0]], w = Math.min(1, Math.hypot(r[0], r[2]) * 2.2);
        if (lr) { var dt = lr[0] * t[0] + lr[1] * t[1] + lr[2] * t[2], q = [lr[0] - t[0] * dt, lr[1] - t[1] * dt, lr[2] - t[2] * dt]; r = M.norm([r[0] * w + q[0] * (1.05 - w), r[1] * w + q[1] * (1.05 - w), r[2] * w + q[2] * (1.05 - w)]); } else r = M.norm(r); lr = r; var u = M.cross(r, t); k = i * 12;
        f[k] = X[i * 3]; f[k + 1] = X[i * 3 + 1]; f[k + 2] = X[i * 3 + 2]; f[k + 4] = r[0]; f[k + 5] = r[1]; f[k + 6] = r[2]; f[k + 8] = u[0]; f[k + 9] = u[1]; f[k + 10] = u[2];
      }
    };
    D.view = function () { D.frames(); return { fr: D.fr, pts: D.p, head: D.head, jaw: D.jaw, p0: Math.max(D.live, D.paint[0] * .6), eye: D.eye, live: D.live, sc: D.sc || 1 }; };
    D.brow = function () { var h = D.head, a = 2.9 * HS, b = 1.7 * HS; return [h[12] + D.f[0] * a + D.up[0] * b, h[13] + D.f[1] * a + D.up[1] * b, -(h[14] + D.f[2] * a + D.up[2] * b)]; };
  };
  YH.DLEN = LEN;
})();
