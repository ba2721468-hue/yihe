/* 一鹤点青山 · 渲染 */
(function () {
  'use strict';
  var M = YH.M, gl, P = {}, T = {}, W = null, quad, ptV, ptB, rbV, rbB, crV, crB, crN = 0, dragon, grid = [], meshes = {}, sets = [], fl = null, gc = null, wat, koi, stV, stB, wf = null, ub, ubR, UF = new Float32Array(YH.UBN), F = {}, tiles = [], dirty = [1e9, -1];
  var mix = YH.mix, NOSK = new Float32Array(12);
  var R = YH.R = { w: 1, h: 1, px: 1, rs: 1, ok: false, hq: 1, aa: 1, reflect: 1, bloom: 1 }, MAXP = 900, MAXR = 1400, MAXC = 26;
  R.sp = new Float32Array(MAXP * 12); R.spn = 0; R.MAXP = MAXP; R.rb = new Float32Array(MAXR * 8); R.rbn = 0; R.cl = []; R.st = new Float32Array(420 * 8); R.stn = 0; var clB, clV, CL = new Float32Array(60 * 8); var CA = new Float32Array(MAXC * 24), TI = new Float32Array(400 * 4);

  /* —— 贴图：先解码，再拼成显卡要的格式 —— */
  YH.loadArt = function (done) {
    var A = {}, keys = Object.keys(YH.IMG), left = keys.length; keys.forEach(function (k) { var m = new Image(); m.onload = m.onerror = function () { A[k] = m; if (--left === 0) { cook(A); done(); } }; m.src = YH.IMG[k]; });
  };
  function gray(im, w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d', { willReadFrequently: true }); if (im.width) x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }
  function cook(A) {
    var a = gray(A.cun, 2048, 1024), b = gray(A.soft, 1024, 512), o = new Uint8Array(1024 * 1024 * 4), x, y, k, q; YH.ART = {};
    for (y = 0; y < 1024; y++) for (x = 0; x < 1024; x++) {
      k = (y * 1024 + x) * 4; o[k] = a[(y * 2048 + x) * 4]; o[k + 3] = a[(y * 2048 + 1024 + x) * 4];
      var x0 = x >> 1, y0 = y >> 1, x1 = (x0 + (x & 1)) & 511, y1 = (y0 + (y & 1)) & 511; o[k + 1] = (b[(y0 * 1024 + x0) * 4] + b[(y1 * 1024 + x1) * 4]) >> 1; o[k + 2] = (b[(y0 * 1024 + 512 + x0) * 4] + b[(y1 * 1024 + 512 + x1) * 4]) >> 1;
    }
    YH.ART.st = o; a = gray(A.tile, 2048, 512); o = new Uint8Array(512 * 512 * 4); for (y = 0; y < 512; y++) for (x = 0; x < 512; x++) for (q = 0; q < 4; q++) o[(y * 512 + x) * 4 + q] = a[(y * 2048 + q * 512 + x) * 4]; YH.ART.tile = o;
    a = gray(A.sky, 1024, 1024); o = new Uint8Array(1024 * 512 * 2); for (k = 0; k < 1024 * 512; k++) { o[k * 2] = a[k * 4]; o[k * 2 + 1] = a[(k + 1024 * 512) * 4]; } YH.ART.sky = o;
    a = gray(A.fx, 2048, 1024); o = new Uint8Array(1024 * 1024 * 2); for (y = 0; y < 1024; y++) for (x = 0; x < 1024; x++) { k = (y * 1024 + x) * 2; o[k] = Math.max(0, a[(y * 2048 + x) * 4] - 7) * 1.029; o[k + 1] = a[(y * 2048 + 1024 + x) * 4]; } YH.ART.fx = o; a = gray(A.cld, 2048, 1280); b = gray(A.cla, 2048, 1280); o = new Uint8Array(2048 * 1280 * 2); for (k = 0; k < 2048 * 1280; k++) { o[k * 2] = a[k * 4]; o[k * 2 + 1] = Math.max(0, b[k * 4] - 6) * 1.024; } YH.ART.cld = o; a = gray(A.rka, 2048, 1024); b = gray(A.rkb, 2048, 1024); o = new Uint8Array(1024 * 1024 * 4); for (y = 0; y < 1024; y++) for (x = 0; x < 1024; x++) { k = (y * 1024 + x) * 4; q = (y * 2048 + x) * 4; o[k] = a[q]; o[k + 1] = a[q + 4096]; o[k + 2] = b[q + 4096]; o[k + 3] = b[q]; } YH.ART.rk = o; YH.ART.tree = A.tree; YH.IMG = null;
  }
  /* 远山的轮廓线 */
  function profile() {
    var N = 2048, o = new Float32Array(N * 4), f, i, r = YH.rng(77);
    function ns(per) { var g = [], k; for (k = 0; k < per; k++) g.push(r()); return function (u) { u = (u - Math.floor(u)) * per; var a = u | 0, t = u - a; t = t * t * (3 - 2 * t); return g[a % per] * (1 - t) + g[(a + 1) % per] * t; }; }
    for (f = 0; f < 4; f++) { var e = ns(7), a = ns(13), b = ns(29), c = ns(67), d = ns(151), g = ns(331); for (i = 0; i < N; i++) { var u = i / N, w = u + .012 * (c(u) - .5), rg = function (q, z) { return Math.pow(1 - Math.abs(2 * q(z) - 1), 1.25); }; o[f * N + i] = .035 + .33 * Math.pow(e(u), 1.25) * (.35 + .65 * rg(a, w)) + .085 * rg(b, w) + .030 * rg(c, u) + .011 * rg(d, u) + .004 * g(u); } }
    return o;
  }
  function buf(d, t, dyn) { var b = gl.createBuffer(); gl.bindBuffer(t || gl.ARRAY_BUFFER, b); gl.bufferData(t || gl.ARRAY_BUFFER, d, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }
  function at(l, n, st, of, div) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, st, of); if (div) gl.vertexAttribDivisor(l, 1); }
  function vao(f) { var v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; }
  /* 地形网格三档：近处每格半尺，远处两尺；四周加一圈裙边遮缝 */
  function mkGrid(st) {
    var n = 32 / st, v = [], ix = [], r, c, w = n + 3; for (r = -1; r <= n + 1; r++) for (c = -1; c <= n + 1; c++) v.push(YH.clamp(c, 0, n) * st, YH.clamp(r, 0, n) * st, r < 0 || c < 0 || r > n || c > n ? 1 : 0);
    for (r = 0; r < w - 1; r++) for (c = 0; c < w - 1; c++) { var q = r * w + c; ix.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
    var ib = buf(new Float32Array(400 * 4), 0, 1), o = { n: ix.length, ib: ib }; o.vao = vao(function () { buf(new Float32Array(v)); at(0, 3, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, ib); at(1, 4, 0, 0, 1); buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); }); return o;
  }
  function meshVAO(m) { return { n: m.i.length, vao: vao(function () { buf(new Float32Array(m.v)); at(0, 3, 40, 0); at(1, 3, 40, 12); at(2, 4, 40, 24); gl.enableVertexAttribArray(3); gl.enableVertexAttribArray(4); gl.vertexAttribDivisor(3, 1); gl.vertexAttribDivisor(4, 1); buf(new Uint16Array(m.i), gl.ELEMENT_ARRAY_BUFFER); }) }; }
  function aniso(v) { var e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, v); }

  R.init = function (cv) {
    gl = R.gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) return false;
    var S = YH.S, k, A = YH.ART; P = {};
    [['ter', 'terVS', 'terFS'], ['tr', 'trVS', 'trFS'], ['wa', 'waVS', 'waFS'], ['sk', 'skVS', 'skFS'], ['fl', 'flVS', 'flFS'], ['obj', 'objVS', 'objFS'], ['cr', 'crVS', 'crFS'], ['dr', 'drVS', 'drFS'], ['wf', 'wfVS', 'wfFS'], ['ko', 'koVS', 'koFS'], ['st', 'stVS', 'stFS'], ['pt', 'ptVS', 'ptFS'], ['cl', 'clVS', 'clFS'], ['rb', 'rbVS', 'rbFS'], ['br', 'fsVS', 'brFS'], ['bl', 'fsVS', 'blFS'], ['sh', 'fsVS', 'shFS'], ['fn', 'fsVS', 'fnFS']].forEach(function (q) { P[q[0]] = YH.prog(gl, S[q[1]], S[q[2]]); });
    T.N = YH.tex(gl, 256, 256, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, YH.noise(20261229), { rep: 1, mip: 1 });
    T.S = YH.tex(gl, 1024, 1024, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, A.st, { rep: 1, mip: 1 }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    T.T = YH.tex(gl, 512, 512, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, A.tile, { rep: 1, mip: 1 }); aniso(4);
    T.Y = YH.tex(gl, 1024, 512, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, A.sky, { rep: 1, mip: 1 });
    T.F = YH.tex(gl, 1024, 1024, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, A.fx, { mip: 1 });
    T.K = YH.tex(gl, 2048, 1280, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, A.cld, { mip: 1 });
    T.Q = YH.tex(gl, 1024, 1024, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, A.rk, { rep: 1, mip: 1 }); aniso(4);
    T.P = YH.tex(gl, 2048, 4, gl.R16F, gl.RED, gl.FLOAT, profile(), { rep: 1 });
    T.A = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.A); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); if (A.tree.width) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, A.tree); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40, 90, 70, 255])); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ub = gl.createBuffer(); ubR = gl.createBuffer(); [ub, ubR].forEach(function (b) { gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, UF.byteLength, gl.DYNAMIC_DRAW); });
    var qb; quad = vao(function () { qb = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); at(0, 2, 0, 0); });
    ptB = buf(R.sp, 0, 1); ptV = vao(function () { gl.bindBuffer(gl.ARRAY_BUFFER, qb); at(0, 2, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, ptB); for (k = 0; k < 3; k++) at(k + 1, 4, 48, k * 16, 1); });
    clB = buf(CL, 0, 1); clV = vao(function () { gl.bindBuffer(gl.ARRAY_BUFFER, qb); at(0, 2, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, clB); at(1, 4, 32, 0, 1); at(2, 4, 32, 16, 1); });
    rbB = buf(R.rb, 0, 1); rbV = vao(function () { gl.bindBuffer(gl.ARRAY_BUFFER, rbB); at(0, 4, 32, 0); at(1, 4, 32, 16); });
    stB = buf(R.st, 0, 1); stV = vao(function () { gl.bindBuffer(gl.ARRAY_BUFFER, stB); at(0, 4, 32, 0); at(1, 4, 32, 16); });
    var km = YH.koiMesh(); koi = { n: km.i.length, vao: vao(function () { buf(km.v); at(0, 3, 40, 0); at(1, 3, 40, 12); at(2, 4, 40, 24); buf(km.i, gl.ELEMENT_ARRAY_BUFFER); }) };
    grid = [mkGrid(.5), mkGrid(1), mkGrid(2)];
    meshes = {}; ['p0', 'p1'].forEach(function (n) { meshes[n] = meshVAO(YH.meshes.pav(n === 'p1')); }); meshes.p2 = meshVAO(YH.gateMesh()); meshes.p3 = meshVAO(YH.chainMesh());
    var cm = YH.meshes.crane(); crB = buf(CA, 0, 1); crN = cm.i.length; crV = vao(function () { buf(new Float32Array(cm.v)); at(0, 3, 40, 0); at(1, 3, 40, 12); at(2, 3, 40, 24); at(3, 1, 40, 36); gl.bindBuffer(gl.ARRAY_BUFFER, crB); for (k = 0; k < 6; k++) at(4 + k, 4, 96, k * 16, 1); buf(new Uint16Array(cm.i), gl.ELEMENT_ARRAY_BUFFER); });
    var dm = YH.dragonMesh(); dragon = { n: dm.i.length, cut: dm.cut, vao: vao(function () { buf(dm.v); at(0, 4, 44, 0); at(1, 3, 44, 16); at(2, 4, 44, 28); buf(dm.i, gl.ELEMENT_ARRAY_BUFFER); }) };
    var wv = [], wi = [], x, y; for (y = 0; y <= 72; y++) for (x = 0; x <= 10; x++) wv.push(x / 10 * 164 - 82, y / 72); for (y = 0; y < 72; y++) for (x = 0; x < 10; x++) { k = y * 11 + x; wi.push(k, k + 1, k + 11, k + 1, k + 12, k + 11); }
    wat = { n: wi.length, vao: vao(function () { buf(new Float32Array(wv)); at(0, 2, 0, 0); buf(new Uint16Array(wi), gl.ELEMENT_ARRAY_BUFFER); }) };
    for (k in P) P[k].ready();
    var U = { tG: 0, tM: 1, tN: 2, tS: 3, tT: 4, tH: 5, tR: 6, tY: 7, tP: 8, tA: 9, tF: 10, tC: 11, tD: 12, tB: 13, tK: 14, tQ: 15 }; for (k in P) { P[k].use(); for (var u in U) P[k].set(u, U[u]); }
    R.U = U; R.ok = true; return true;
  };
  /* 切后台太久显卡资源被收走时，重新铺一遍 */
  R.restore = function (cv) { F = {}; wf = null; sets = []; fl = gc = null; tiles = []; T = {}; var w = W; W = null; R.w = R.h = 1; R.init(cv); return w; };
  function target(w, h, dp) {
    var o = { w: w, h: h, t: YH.tex(gl, w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null), f: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
    if (dp === 2) { o.d = YH.tex(gl, w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, { near: 1 }); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, o.d, 0); }
    else if (dp) { o.r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.r); } return o;
  }
  function kill(o) { if (!o) return; gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.d) gl.deleteTexture(o.d); if (o.r) gl.deleteRenderbuffer(o.r); }
  R.size = function (cw, ch, dpr) {
    var w = Math.max(2, Math.round(cw * dpr)), h = Math.max(2, Math.round(ch * dpr)); if (w === R.w && h === R.h && F.s) return; R.w = w; R.h = h; R.px = dpr; gl.canvas.width = w; gl.canvas.height = h;
    kill(F.s); kill(F.r); kill(F.a); kill(F.b); F.s = target(w, h, 2); var rw = Math.max(64, Math.round(Math.min(w * .50, w > 900 ? 620 : 400))); F.r = target(rw, Math.max(64, Math.round(rw * h / w)), 1); F.a = target(Math.max(2, w >> 2), Math.max(2, h >> 2)); F.b = target(F.a.w, F.a.h); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  function free() { ['G', 'M', 'H'].forEach(function (k) { if (T[k]) gl.deleteTexture(T[k]); T[k] = null; }); sets.concat([fl, gc]).forEach(function (s) { if (s) { gl.deleteBuffer(s.b); if (s.v) gl.deleteVertexArray(s.v); } }); sets = []; fl = gc = null; if (wf) { gl.deleteVertexArray(wf.vao); gl.deleteBuffer(wf.a); gl.deleteBuffer(wf.b); wf = null; } }
  function flora(d) {
    if (!d.length) return null; var a = new Float32Array(d.length * 12), z = new Float32Array(d.length), i; for (i = 0; i < d.length; i++) { var t = d[i], m = YH.TREE[t[4]], o = i * 12; a[o] = t[0]; a[o + 1] = t[1]; a[o + 2] = t[2]; a[o + 3] = m[5] * t[3]; a[o + 4] = m[0]; a[o + 5] = m[1]; a[o + 6] = m[2]; a[o + 7] = m[3]; a[o + 8] = m[6] * t[3] * t[5]; a[o + 9] = m[4]; a[o + 10] = t[6]; a[o + 11] = t[7]; z[i] = t[2]; }
    var b = buf(a); return { b: b, z: z, n: d.length, v: vao(function () { buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])); at(0, 2, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (var k = 0; k < 3; k++) at(k + 1, 4, 48, k * 16, 1); }) };
  }
  R.world = function (w) {
    free(); W = w; var i, j, NX = W.NX, NZ = W.NZ;
    T.G = YH.tex(gl, NX, NZ, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, W.G); for (i = 0; i < NX * NZ; i++) W.MK[i * 4] = W.mask[i]; T.M = YH.tex(gl, NX, NZ, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, W.MK); T.H = YH.tex(gl, NX, NZ, gl.R32F, gl.RED, gl.FLOAT, W.h, { near: 1 }); dirty = [1e9, -1];
    tiles = []; for (j = 0; j + 32 < NZ; j += 32) for (i = 0; i < 5; i++) { var hi = -9, lo = 99; for (var a = 0; a <= 32; a += 2) for (var b = 0; b <= 32; b += 2) { var v = W.h[Math.min(NZ - 1, j + a) * NX + i * 32 + b]; if (v > hi) hi = v; if (v < lo) lo = v; } tiles.push({ x: i * 32, s: j, y0: lo - 1, y1: hi + 1.5, d: 0 }); }
    if (W.wfI.length) { wf = { n: W.wfI.length }; wf.vao = vao(function () { wf.a = buf(W.wfV); at(0, 3, 28, 0); at(1, 4, 28, 12); wf.b = buf(W.wfI, gl.ELEMENT_ARRAY_BUFFER); }); }
    [['p0', W.pav0], ['p1', W.pav1], ['p2', W.gates || []], ['p3', W.chains || []]].forEach(function (q) { if (!q[1].length) return; var a = new Float32Array(q[1].length * 8); q[1].forEach(function (t, i) { a.set(t, i * 8); }); sets.push({ b: buf(a), m: meshes[q[0]], d: q[1], n: q[1].length, far: q[0] === 'p2' ? 420 : q[0] === 'p3' ? 240 : 300 }); });
    fl = flora(W.FL); gc = flora(W.GC);
  };
  /* 记下哪些行变了，画之前一次送进显卡 */
  R.maskRows = function (s0, s1) { dirty[0] = Math.min(dirty[0], Math.max(0, s0 | 0)); dirty[1] = Math.max(dirty[1], Math.min(W.NZ, s1 | 0)); };
  function flushMask() { var a = dirty[0], b = dirty[1], NX = W.NX; if (b <= a) return; for (var i = a * NX, e = b * NX; i < e; i++) W.MK[i * 4] = W.mask[i]; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.M); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, NX, b - a, gl.RGBA, gl.UNSIGNED_BYTE, W.MK, a * NX * 4); dirty = [1e9, -1]; }
  function lower(d, v) { var a = 0, b = d.length; while (a < b) { var m = (a + b) >> 1; if (d[m][2] < v) a = m + 1; else b = m; } return a; }
  function desc(z, v) { var a = 0, b = z.length; while (a < b) { var m = (a + b) >> 1; if (z[m] > v) a = m + 1; else b = m; } return a; }

  /* 一只精灵：位置、大小、颜色、类型、转角、长宽比、随机 */
  R.spr = function (x, y, z, sz, r, g, b, a, kind, rot, asp, rnd) {
    if (R.spn >= MAXP) return; var o = R.spn++ * 12, q = R.sp;
    q[o] = x; q[o + 1] = y; q[o + 2] = z; q[o + 3] = sz; q[o + 4] = r; q[o + 5] = g; q[o + 6] = b; q[o + 7] = a; q[o + 8] = kind; q[o + 9] = rot || 0; q[o + 10] = asp || 1; q[o + 11] = rnd || 0;
  };
  /* 一团卷云：位置、半高、花样、朝向、浓淡、是否着色 */
  R.cloud = function (x, y, z, h, k, dir, a, m, dk) { if (R.cl.length < 60 && a > .01) R.cl.push([x, y, z, h, a * (dir < 0 ? -1 : 1), m || 0, dk || 0, k, 0]); };
  /* 两点之间的一笔 */
  R.line = function (a, b, w, col, al) {
    if (R.spn >= MAXP) return; var o = R.spn++ * 12, q = R.sp; q[o] = (a[0] + b[0]) / 2; q[o + 1] = (a[1] + b[1]) / 2; q[o + 2] = -(a[2] + b[2]) / 2; q[o + 3] = w;
    q[o + 4] = col[0]; q[o + 5] = col[1]; q[o + 6] = col[2]; q[o + 7] = al; q[o + 8] = 8; q[o + 9] = (b[0] - a[0]) / 2; q[o + 10] = (b[1] - a[1]) / 2; q[o + 11] = -(b[2] - a[2]) / 2;
  };
  /* 一条连续的飘带：p=[x,y,s,半宽,浓度]… */
  R.rib = function (p, n, eye, col) {
    if (n < 3 || R.rbn + n * 2 + 2 > MAXR) return; var q = R.rb, k, o, s; for (k = 0; k < n; k++) {
      var a = Math.max(0, k - 1) * 5, b = Math.min(n - 1, k + 1) * 5, i = k * 5, tx = p[b] - p[a], ty = p[b + 1] - p[a + 1], tz = -(p[b + 2] - p[a + 2]), ex = eye[0] - p[i], ey = eye[1] - p[i + 1], ez = eye[2] + p[i + 2], x = ty * ez - tz * ey, y = tz * ex - tx * ez, z = tx * ey - ty * ex, de = Math.sqrt(ex * ex + ey * ey + ez * ez), l = p[i + 3] * Math.min(1, de / 13) / (Math.sqrt(x * x + y * y + z * z) || 1), fa = Math.max(0, Math.min(1, (de - 4.5) / 8));
      for (s = -1; s <= 1; s += 2) { if (k === 0 && s < 0 && R.rbn) { o = R.rbn * 8; q.copyWithin(o, o - 8, o); q[o + 7] = 0; R.rbn++; put(); } put(); }
      if (k === n - 1) s = 1;
    }
    function put() { o = R.rbn++ * 8; q[o] = p[i] + x * l * s; q[o + 1] = p[i + 1] + y * l * s; q[o + 2] = -p[i + 2] + z * l * s; q[o + 3] = s; q[o + 4] = col[0]; q[o + 5] = col[1]; q[o + 6] = col[2]; q[o + 7] = p[i + 4] * fa; }
  };
  R.model = function (x, y, s, yaw, pit, bank, sc) {
    var cp = Math.cos(pit), f = [Math.sin(yaw) * cp, Math.sin(pit), -Math.cos(yaw) * cp], r0 = [Math.cos(yaw), 0, Math.sin(yaw)], u0 = M.cross(r0, f), cb = Math.cos(bank), sb = Math.sin(bank), o = new Float32Array(16), k;
    for (k = 0; k < 3; k++) { o[k] = (r0[k] * cb - u0[k] * sb) * sc; o[4 + k] = (u0[k] * cb + r0[k] * sb) * sc; o[8 + k] = -f[k] * sc; }
    o[12] = x; o[13] = y; o[14] = -s; o[15] = 1; return o;
  };

  function bindT(u, t) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }
  /* 成卷时一律当作绢本，在日光下看 */
  function silk(p) { var o = {}, k; for (k in p) o[k] = p[k]; o.lp = null; o.pap = [.90, .80, .59]; o.pap2 = [.88, .78, .57]; o.fog = [.885, .785, .575]; o.night = 0; o.key = [1.04, .97, .84]; o.amb = [.62, .64, .66]; o.mist = 5; return o; }
  function constants(c, VP, IV, pxA, vw, vh, refl) {
    var L = c.ortho ? silk(W.lv.pal) : W.lv.pal, u = UF, i; u.set(VP, 0); u.set(IV, 16); i = 32;
    function v(a, w) { u[i] = a[0]; u[i + 1] = a[1]; u[i + 2] = a[2]; u[i + 3] = w; i += 4; }
    v(refl ? [c.eye[0], -c.eye[1], c.eye[2]] : c.eye, c.t); if (refl) u[33] = c.eye[1];
    v(L.pap, L.night); v(L.pap2, L.fogY); v(L.ink, L.mist); v(L.fog, L.fogD); v(L.blue, c.ortho ? 1 : 0); v(L.green, c.bloom || 0); v(L.ochre, c.prog || 0); v(L.gold, R.ray); v(L.sunC, c.ortho ? 0 : L.ik || 0); v(L.key, refl ? 0 : YH.clamp((R.rs - .84) * 8, 0, 1)); v(L.amb, 0);
    v(L.sunD, L.sun[2]); v(L.L, L.L[1] / Math.hypot(L.L[0], L.L[2])); v(c.pulse || [0, 0, 0], W.lv.sea && !refl ? W.lv.sea : 0); var sh = c.shd || [0, 0, 0]; v([sh[0], sh[1], c.ortho || refl ? 0 : sh[2]], c.seaN || 0); v([1 / W.NX, 1 / W.NZ, 1 / vw], 1 / vh); v([L.sun[0], L.sun[1], L.sun[2]], Math.log2(1024 * pxA)); v(R.right, refl ? 1 : 0); v(L.lp || L.pap, 0);
  }
  /* 视锥裁剪 */
  function planes(m) { var o = [], k, s; for (k = 0; k < 3; k++) for (s = -1; s <= 1; s += 2) o.push([m[3] + s * m[k], m[7] + s * m[4 + k], m[11] + s * m[8 + k], m[15] + s * m[12 + k]]); return o; }
  function seen(pl, x0, y0, z0, x1, y1, z1) { for (var k = 0; k < 6; k++) { var p = pl[k]; if (p[0] * (p[0] > 0 ? x1 : x0) + p[1] * (p[1] > 0 ? y1 : y0) + p[2] * (p[2] > 0 ? z1 : z0) + p[3] < 0) return false; } return true; }
  function drawTiles(lod, list) { if (!list.length) return; var g = grid[lod], i, n = Math.min(list.length, 400); for (i = 0; i < n; i++) { TI[i * 4] = list[i].x; TI[i * 4 + 1] = list[i].s; TI[i * 4 + 2] = lod === 2 ? 7 : 3; } gl.bindBuffer(gl.ARRAY_BUFFER, g.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, TI, 0, n * 4); gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0, n); }
  function drawFlora(q, a, b, cut, lim) { if (!q) return; var i0 = desc(q.z, b), i1 = desc(q.z, a), n = i1 - i0; if (n <= 0) return; if (lim && n > lim) { i0 = i1 - lim; n = lim; } P.fl.set('uCut', [cut === 95 ? 1 : 0, cut]); gl.bindVertexArray(q.v); gl.bindBuffer(gl.ARRAY_BUFFER, q.b); for (var k = 0; k < 3; k++) gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, 48, i0 * 48 + k * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  function cranes(n) { if (n) { P.cr.use(); gl.bindVertexArray(crV); gl.drawElementsInstanced(gl.TRIANGLES, crN, gl.UNSIGNED_SHORT, 0, n); } }
  function drawKoi(k, w) { P.ko.use().set('uM', k.m).set('uK', k.k).set('uW', [w, 0, 0, 0]); gl.bindVertexArray(koi.vao); gl.drawElements(gl.TRIANGLES, koi.n, gl.UNSIGNED_SHORT, 0); }
  /* 一笔墨：沿路铺一条带子 */
  R.stroke = function (p, n) { var o = 0, k, q = R.st; R.stn = 0; if (n < 2) return; n = Math.min(n, 210); for (k = 0; k < n; k++) { var a = p[Math.max(0, k - 1)], b = p[Math.min(n - 1, k + 1)], c = p[k], tx = b[0] - a[0], tz = -(b[2] - a[2]), l = Math.hypot(tx, tz) || 1, w = c[3]; for (var s = -1; s <= 1; s += 2) { q[o++] = c[0] - tz / l * w * s; q[o++] = c[1]; q[o++] = -c[2] + tx / l * w * s; q[o++] = s; q[o++] = c[4]; q[o++] = c[5]; q[o++] = c[6] === undefined ? 1 : c[6]; q[o++] = 0; } } R.stn = n * 2; };
  function drawDragon(D, rf) { P.dr.use().set('uHd', D.head).set('uJaw', D.jaw).set('uDP0', D.p0).set('uEyeG', D.eye).set('uLive', D.live).set('uSc', D.sc || 1).set('uDen', Math.max(4.4, 2.3 * R.px * R.rs)); gl.uniform4fv(P.dr.u.uDF.l, D.fr); gl.bindVertexArray(dragon.vao); gl.drawElements(gl.TRIANGLES, rf ? dragon.cut : dragon.n, gl.UNSIGNED_SHORT, 0); }

  R.draw = function (c) {
    var L = c.ortho ? silk(W.lv.pal) : W.lv.pal, near = c.ortho ? 1 : .6, far = c.ortho ? 420 : 460, rs = c.ortho ? 1 : R.rs, vw = Math.max(2, Math.round(R.w * rs)), vh = Math.max(2, Math.round(R.h * rs)), asp = R.w / R.h, i, n;
    var V = M.look(c.eye, c.fwd, c.up), Pm = c.ortho ? M.ortho(c.ortho * asp, c.ortho, near, far) : M.persp(c.fov, asp, near, far), VP = M.mul(Pm, V), IV = M.inv(VP); R.VP = VP; var hr = Math.hypot(V.right[0], V.right[2]) || 1; R.right = [V.right[0] / hr, 0, V.right[2] / hr];
    var pxA = c.ortho ? 2 * c.ortho / vh / 62 : 2 * Math.tan(c.fov / 2) / vh;
    var sd = L.sunD, sp4 = [0, 0, 0, 0]; for (i = 0; i < 4; i++) sp4[i] = VP[i] * (c.eye[0] + sd[0] * 300) + VP[4 + i] * (c.eye[1] + sd[1] * 300) + VP[8 + i] * (c.eye[2] + sd[2] * 300) + VP[12 + i];
    var ahead = sp4[3] > 0 && !c.ortho, spx = ahead ? [sp4[0] / sp4[3] * .5 + .5, sp4[1] / sp4[3] * .5 + .5] : [.5, 1.4]; R.ray = ahead ? L.ray : 0;
    /* 点睛之后，光从龙头四面射出来 */
    if (c.rayK > .01) { var rp = c.rayP, rx = VP[0] * rp[0] + VP[4] * rp[1] + VP[8] * rp[2] + VP[12], ry = VP[1] * rp[0] + VP[5] * rp[1] + VP[9] * rp[2] + VP[13], rw = VP[3] * rp[0] + VP[7] * rp[1] + VP[11] * rp[2] + VP[15]; if (rw > 0) { spx = [mix(spx[0], rx / rw * .5 + .5, c.rayK), mix(spx[1], ry / rw * .5 + .5, c.rayK)]; R.ray = mix(R.ray, 2.6, c.rayK); } }
    flushMask();
    /* 鹤与鸦：一次画完 */
    n = Math.min(MAXC, c.cranes ? c.cranes.length : 0); for (i = 0; i < n; i++) { var k = c.cranes[i], o = i * 24; CA.set(k.m, o); CA[o + 16] = k.ph; CA[o + 17] = k.am; CA[o + 18] = k.spr; CA[o + 19] = k.grey || 0; CA[o + 20] = k.fl || 0; CA[o + 21] = k.crow || 0; } if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, crB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, CA, 0, n * 24); }
    var refl = R.reflect && W.lv.river && !c.ortho, list = [[], [], []], rl = [];
    bindT(0, T.G); bindT(1, T.M); bindT(2, T.N); bindT(3, T.S); bindT(4, T.T); bindT(5, T.H); bindT(6, null); bindT(7, T.Y); bindT(8, T.P); bindT(9, T.A); bindT(10, T.F); bindT(11, null); bindT(12, null); bindT(13, null); bindT(14, T.K); bindT(15, T.Q);
    var pl = planes(VP); tiles.forEach(function (t) { if (t.s + 32 < c.s0 || t.s > c.s1) return; if (!seen(pl, t.x - 80, t.y0, -(t.s + 32), t.x - 48, t.y1, -t.s)) return; var dx = Math.max(t.x - 80 - c.eye[0], 0, c.eye[0] - (t.x - 48)), dz = Math.max(t.s + c.eye[2], 0, -c.eye[2] - (t.s + 32)); t.d = dx * dx + dz * dz; list[c.ortho ? 1 : t.d < 1500 ? 0 : t.d < 16000 ? 1 : 2].push(t); });
    list.forEach(function (l) { l.sort(function (a, b) { return a.d - b.d; }); });
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    if (refl && (R.reflect === 1 && !c.half || (R.fc = (R.fc || 0) + 1) % 2 || !R.had)) {
      R.had = 1; var MR = M.mul(VP, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])); constants(c, MR, M.inv(MR), pxA * 3, F.r.w, F.r.h, 1); gl.bindBuffer(gl.UNIFORM_BUFFER, ubR); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, UF); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, F.r.f); gl.viewport(0, 0, F.r.w, F.r.h); gl.clearColor(L.fog[0], L.fog[1], L.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); cranes(Math.min(n, 9)); if (c.koi) drawKoi(c.koi, 0); if (c.dragon) drawDragon(c.dragon, 1);
      var pr = planes(MR); tiles.forEach(function (t) { if (t.s + 32 < c.s0 + 10 || t.s > c.sc + 250 || t.y1 < .5) return; if (seen(pr, t.x - 80, 0, -(t.s + 32), t.x - 48, t.y1, -t.s)) rl.push(t); }); P.tr.use(); drawTiles(2, rl);
      P.sk.use(); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); P.fl.use(); drawFlora(fl, c.sc - 8, c.sc + 130, 300, 260); gl.depthMask(true); gl.disable(gl.BLEND); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    }
    constants(c, VP, IV, pxA, vw, vh, 0); gl.bindBuffer(gl.UNIFORM_BUFFER, ub); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, UF); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ub);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.s.f); gl.viewport(0, 0, vw, vh); gl.clearColor(L.fog[0], L.fog[1], L.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (refl) bindT(6, F.r.t); else bindT(6, T.Y);
    /* 由近及远：被挡住的不再算 */
    cranes(n); if (c.koi) drawKoi(c.koi, 0); if (c.dragon) drawDragon(c.dragon);
    P.obj.use(); sets.forEach(function (s) { var a = lower(s.d, Math.max(c.s0, c.so || 0)), b = lower(s.d, Math.min(c.s1, c.ortho ? 1e9 : c.sc + s.far)); if (b <= a) return; gl.bindVertexArray(s.m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, s.b); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 32, a * 32); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, a * 32 + 16); gl.drawElementsInstanced(gl.TRIANGLES, s.m.n, gl.UNSIGNED_SHORT, 0, b - a); });
    P.ter.use(); if (c.ins) gl.enable(gl.CULL_FACE); for (i = 0; i < 3; i++) drawTiles(i, list[i]); gl.disable(gl.CULL_FACE);
    if (W.lv.river || c.ortho) { P.wa.use().set('uS', [Math.max(0, c.s0 - 8), Math.min(W.NZ, c.s1 + 40)]); gl.bindVertexArray(wat.vao); gl.drawElements(gl.TRIANGLES, wat.n, gl.UNSIGNED_SHORT, 0); }
    P.sk.use(); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    /* 半透明的：草木由远及近，然后是瀑布、飘带、精灵 */
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    if (c.koi && c.koi.sub) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); drawKoi(c.koi, 1); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); }
    if (wf && !c.ortho) { P.wf.use(); gl.bindVertexArray(wf.vao); gl.drawElements(gl.TRIANGLES, wf.n, gl.UNSIGNED_SHORT, 0); }
    gl.depthMask(false); P.fl.use(); drawFlora(fl, Math.max(c.s0, c.so || 0), c.s1, c.ortho ? 1e5 : 330); if (!c.ortho) drawFlora(gc, c.sc - 20, c.sc + 95, 95);
    n = R.cl.length; if (n) { for (i = 0; i < n; i++) { var q = R.cl[i]; q[8] = (q[0] - c.eye[0]) * V.fwd[0] + (q[1] - c.eye[1]) * V.fwd[1] + (q[2] - c.eye[2]) * V.fwd[2]; } R.cl.sort(function (a, b) { return b[8] - a[8]; }); for (i = 0; i < n; i++) for (k = 0; k < 8; k++) CL[i * 8 + k] = R.cl[i][k]; gl.bindBuffer(gl.ARRAY_BUFFER, clB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, CL, 0, n * 8); P.cl.use().set('uR', V.right).set('uU', V.up).set('uTf', c.ortho ? 1 : 0); gl.bindVertexArray(clV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    if (R.rbn && !c.ortho) { gl.bindBuffer(gl.ARRAY_BUFFER, rbB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.rb, 0, R.rbn * 8); P.rb.use(); gl.bindVertexArray(rbV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, R.rbn); }
    if (R.spn && !c.ortho) { gl.bindBuffer(gl.ARRAY_BUFFER, ptB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.sp, 0, R.spn * 12); P.pt.use().set('uR', V.right).set('uU', V.up); gl.bindVertexArray(ptV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, R.spn); }
    if (c.stk && R.stn > 3) { gl.bindBuffer(gl.ARRAY_BUFFER, stB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.st, 0, R.stn * 8); P.st.use().set('uB', c.stk); gl.bindVertexArray(stV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, R.stn); /* 鹤飞在笔迹之上 */ gl.disable(gl.BLEND); gl.depthMask(true); gl.depthRange(0, .02); cranes(1); gl.depthRange(0, 1); gl.depthMask(false); gl.enable(gl.BLEND); }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    /* 泛光与光束：四分之一大小就够 */
    var K = [vw / F.s.w, vh / F.s.h, 1 / F.s.w, 1 / F.s.h], A = F.a, B = F.b; gl.bindVertexArray(quad); gl.viewport(0, 0, A.w, A.h); bindT(12, F.s.d);
    function pass(src, dst) { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); bindT(11, src); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    /* 冲击波的圆心换算到屏幕上 */
    var SK = NOSK; if (c.shk) { SK = new Float32Array(12); c.shk.forEach(function (q, j) { var w4 = VP[3] * q[0] + VP[7] * q[1] + VP[11] * q[2] + VP[15]; if (w4 < .5 || j > 2) return; SK[j * 4] = (VP[0] * q[0] + VP[4] * q[1] + VP[8] * q[2] + VP[12]) / w4 * .5 + .5; SK[j * 4 + 1] = (VP[1] * q[0] + VP[5] * q[1] + VP[9] * q[2] + VP[13]) / w4 * .5 + .5; SK[j * 4 + 2] = q[3]; SK[j * 4 + 3] = q[4]; }); }
    P.br.use().set('uK', K).set('uSP', [spx[0], spx[1], asp]); pass(F.s.t, A);
    P.bl.use().set('uDir', [1.6 / A.w, 0]); pass(A.t, B); P.bl.set('uDir', [0, 1.6 / A.h]); pass(B.t, A); P.bl.set('uDir', [4.4 / A.w, 0]); pass(A.t, B); P.bl.set('uDir', [0, 4.4 / A.h]); pass(B.t, A);
    P.sh.use().set('uSP', spx); pass(A.t, B);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, R.w, R.h); bindT(11, F.s.t); bindT(13, B.t);
    P.fn.use().set('uK', K).set('uZ', [near, far, 2 * near * far, 0]).set('uAsp', asp).set('uIm', [c.imp ? c.imp[0] : 0, c.imp ? c.imp[1] : 0, c.veil || 0]).set('uSk', SK).set('uFx', [c.flash || 0, c.hurt || 0, 1 / R.px, YH.clamp(R.px * rs * .62, .9, 1.7)]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); bindT(6, null); bindT(11, null); bindT(12, null); bindT(13, null);
  };
})();
