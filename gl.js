/* 一鹤点青山 · 底层：矩阵、着色器、噪声 */
var YH = {};
(function () {
  'use strict';
  var M = YH.M = {};
  M.mul = function (a, b) {
    var o = new Float32Array(16), i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++)
      o[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3];
    return o;
  };
  M.persp = function (fy, asp, n, f) {
    var t = 1 / Math.tan(fy / 2), o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
    return o;
  };
  M.ortho = function (hw, hh, n, f) {
    var o = new Float32Array(16);
    o[0] = 1 / hw; o[5] = 1 / hh; o[10] = 2 / (n - f); o[14] = (f + n) / (n - f); o[15] = 1;
    return o;
  };
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  M.norm = norm; M.cross = cross;
  M.look = function (e, fwd, up) {
    var f = norm(fwd), r = norm(cross(f, up)), u = cross(r, f), o = new Float32Array(16);
    o[0] = r[0]; o[4] = r[1]; o[8] = r[2]; o[1] = u[0]; o[5] = u[1]; o[9] = u[2];
    o[2] = -f[0]; o[6] = -f[1]; o[10] = -f[2]; o[15] = 1;
    o[12] = -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]);
    o[13] = -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]);
    o[14] = f[0] * e[0] + f[1] * e[1] + f[2] * e[2];
    o.right = r; o.up = u; o.fwd = f;
    return o;
  };
  M.inv = function (m) {
    var a = m, o = new Float32Array(16), b = [];
    b[0] = a[0] * a[5] - a[1] * a[4]; b[1] = a[0] * a[6] - a[2] * a[4]; b[2] = a[0] * a[7] - a[3] * a[4];
    b[3] = a[1] * a[6] - a[2] * a[5]; b[4] = a[1] * a[7] - a[3] * a[5]; b[5] = a[2] * a[7] - a[3] * a[6];
    b[6] = a[8] * a[13] - a[9] * a[12]; b[7] = a[8] * a[14] - a[10] * a[12]; b[8] = a[8] * a[15] - a[11] * a[12];
    b[9] = a[9] * a[14] - a[10] * a[13]; b[10] = a[9] * a[15] - a[11] * a[13]; b[11] = a[10] * a[15] - a[11] * a[14];
    var d = b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6];
    d = 1 / d;
    o[0] = (a[5] * b[11] - a[6] * b[10] + a[7] * b[9]) * d; o[1] = (a[2] * b[10] - a[1] * b[11] - a[3] * b[9]) * d;
    o[2] = (a[13] * b[5] - a[14] * b[4] + a[15] * b[3]) * d; o[3] = (a[10] * b[4] - a[9] * b[5] - a[11] * b[3]) * d;
    o[4] = (a[6] * b[8] - a[4] * b[11] - a[7] * b[7]) * d; o[5] = (a[0] * b[11] - a[2] * b[8] + a[3] * b[7]) * d;
    o[6] = (a[14] * b[2] - a[12] * b[5] - a[15] * b[1]) * d; o[7] = (a[8] * b[5] - a[10] * b[2] + a[11] * b[1]) * d;
    o[8] = (a[4] * b[10] - a[5] * b[8] + a[7] * b[6]) * d; o[9] = (a[1] * b[8] - a[0] * b[10] - a[3] * b[6]) * d;
    o[10] = (a[12] * b[4] - a[13] * b[2] + a[15] * b[0]) * d; o[11] = (a[9] * b[2] - a[8] * b[4] - a[11] * b[0]) * d;
    o[12] = (a[5] * b[7] - a[4] * b[9] - a[6] * b[6]) * d; o[13] = (a[0] * b[9] - a[1] * b[7] + a[2] * b[6]) * d;
    o[14] = (a[13] * b[1] - a[12] * b[3] - a[14] * b[0]) * d; o[15] = (a[8] * b[3] - a[9] * b[1] + a[10] * b[0]) * d;
    return o;
  };

  /* 每帧只送一次的公共常量 */
  YH.UB = 'layout(std140) uniform Fr {\n highp mat4 uVP; highp mat4 uIV; highp vec4 uE;\n highp vec4 uPap; highp vec4 uPap2; highp vec4 uInk; highp vec4 uFog; highp vec4 uBlue; highp vec4 uGreen; highp vec4 uOchre; highp vec4 uGold; highp vec4 uSunC; highp vec4 uKey; highp vec4 uAmb;\n highp vec4 uSD; highp vec4 uL; highp vec4 uPul; highp vec4 uShd; highp vec4 uMs; highp vec4 uSun; highp vec4 uRt; highp vec4 uLp;\n};\n';
  YH.UBN = 32 + 4 * 20;
  /* 先把所有着色器一起交给显卡编译，再逐个检查，启动更快 */
  YH.prog = function (gl, vs, fs) {
    function sh(t, s) {
      var o = gl.createShader(t), v = t === gl.VERTEX_SHADER;
      gl.shaderSource(o, '#version 300 es\nprecision ' + (v ? 'highp' : 'mediump') + ' float;\nprecision highp int;\nprecision ' + (v ? 'highp' : 'mediump') + ' sampler2D;\n' + YH.UB + s);
      gl.compileShader(o); return o;
    }
    var p = gl.createProgram(), A = sh(gl.VERTEX_SHADER, vs), B = sh(gl.FRAGMENT_SHADER, fs), u = null;
    gl.attachShader(p, A); gl.attachShader(p, B); gl.linkProgram(p);
    function ready() {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(A) || '') + (gl.getShaderInfoLog(B) || '') + gl.getProgramInfoLog(p));
      u = {}; var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i, bi = gl.getUniformBlockIndex(p, 'Fr');
      if (bi !== gl.INVALID_INDEX && bi < 1000) gl.uniformBlockBinding(p, bi, 0);
      for (i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, a.name); if (l) u[a.name.replace('[0]', '')] = { l: l, t: a.type }; }
      q.u = u;
    }
    var q = {
      p: p, ready: ready, use: function () { gl.useProgram(p); return this; },
      set: function (k, v) {
        var e = u[k]; if (!e) return this;
        switch (e.t) {
          case gl.FLOAT: gl.uniform1f(e.l, v); break;
          case gl.FLOAT_VEC2: gl.uniform2fv(e.l, v); break;
          case gl.FLOAT_VEC3: gl.uniform3fv(e.l, v); break;
          case gl.FLOAT_VEC4: gl.uniform4fv(e.l, v); break;
          case gl.FLOAT_MAT4: gl.uniformMatrix4fv(e.l, false, v); break;
          default: gl.uniform1i(e.l, v);
        }
        return this;
      }
    };
    return q;
  };

  /* 可复现的随机数 */
  YH.rng = function (s) {
    s = s >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* 可平铺的噪声图：R 大块晕染  G 山石皴纹  B 纸纤维  A 细颗粒 */
  YH.noise = function (seed) {
    var N = 256, r = YH.rng(seed), out = new Uint8Array(N * N * 4);
    function layer(per) {
      var g = new Float32Array(per * per), i; for (i = 0; i < g.length; i++) g[i] = r();
      return function (x, y) {
        x = x * per / N; y = y * per / N;
        var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        var a = xi % per, b = (xi + 1) % per, c = (yi % per) * per, d = ((yi + 1) % per) * per;
        return (g[c + a] * (1 - fx) + g[c + b] * fx) * (1 - fy) + (g[d + a] * (1 - fx) + g[d + b] * fx) * fy;
      };
    }
    function fbm(f, oct) {
      var ls = [], i; for (i = 0; i < oct; i++) ls.push(layer(f << i));
      var buf = new Float32Array(N * N), lo = 9, hi = -9, x, y;
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var v = 0, a = .5; for (i = 0; i < oct; i++) { v += ls[i](x, y) * a; a *= .52; }
        buf[y * N + x] = v; if (v < lo) lo = v; if (v > hi) hi = v;
      }
      for (i = 0; i < buf.length; i++) buf[i] = (buf[i] - lo) / (hi - lo);
      return buf;
    }
    var A = fbm(4, 5), B = fbm(8, 5), C = fbm(32, 3), i;
    /* 纤维：随机短线 */
    var F = new Float32Array(N * N), k, t;
    for (k = 0; k < 900; k++) {
      var px = r() * N, py = r() * N, an = r() * 6.28, le = 6 + r() * 22, cv = (r() - .5) * .12, w = .25 + r() * .6;
      for (t = 0; t < le; t++) {
        px += Math.cos(an); py += Math.sin(an); an += cv;
        F[((py | 0) & 255) * N + ((px | 0) & 255)] += w * Math.sin(3.14 * t / le);
      }
    }
    for (i = 0; i < N * N; i++) {
      out[i * 4] = A[i] * 255; out[i * 4 + 1] = B[i] * 255;
      out[i * 4 + 2] = Math.min(255, F[i] * 150 + C[i] * 60); out[i * 4 + 3] = C[i] * 255;
    }
    YH.noiseBuf = A; YH.noiseBufB = B;
    return out;
  };
  /* CPU 侧双线性取噪声，0..1 */
  YH.n2 = function (b, x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
    var a = b[y0 + x0], c = b[y1 + x0]; a += (b[y0 + x1] - a) * fx; c += (b[y1 + x1] - c) * fx; return a + (c - a) * fy;
  };
  YH.tex = function (gl, w, h, ifmt, fmt, type, data, o) {
    o = o || {}; var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.near ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : (o.near ? gl.NEAREST : gl.LINEAR));
    if (o.mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };
  YH.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  YH.mix = function (a, b, t) { return a + (b - a) * t; };
  YH.ss = function (a, b, v) { v = YH.clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
})();
