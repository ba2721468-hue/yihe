/* 一鹤点青山 · 声音：拨弦、箫、鼓、风，全部实时合成；曲子为本作原创 */
(function () {
  'use strict';
  var A = YH.A = { on: true, ready: false }, ctx, out, mus, sfx, rev, wind, windG, windF, KS = {}, T = null, step = 0, nextT = 0, song = 0, heat = 0, boss = 0, playing = false, hush = 0;
  function rnd(a, b) { return a + (b - a) * Math.random(); }
  /* D 宫五声：以半音计 */
  var SC = [0, 2, 4, 7, 9];
  function deg(d) { var o = Math.floor(d / 5); return SC[d - o * 5] + o * 12; }
  A.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { ctx = new C(); } catch (e) { return; }
    A.build(ctx); A.ctx = ctx; if (ctx.state === 'suspended') ctx.resume();
    A.mute(!A.on);
  };
  A.build = function (c) {
    ctx = c;
    var cp = ctx.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 7; cp.attack.value = .003; cp.release.value = .22;
    out = ctx.createGain(); out.gain.value = 2.4; out.connect(cp); var lm = ctx.createGain(); lm.gain.value = .25; cp.connect(lm);
    /* 末级软限幅：最热闹的点睛一刻也不爆音 */ var sc = ctx.createWaveShaper(), cv = new Float32Array(1025), ci; for (ci = 0; ci < 1025; ci++) { var vv = (ci / 512 - 1) * 2, av = Math.abs(vv); cv[ci] = (vv < 0 ? -1 : 1) * (av < .6 ? av : .6 + .36 * Math.tanh((av - .6) / .36)); } sc.curve = cv; lm.connect(sc); sc.connect(ctx.destination);
    mus = ctx.createGain(); mus.gain.value = .72; mus.connect(out);
    sfx = ctx.createGain(); sfx.gain.value = .85; sfx.connect(out);
    /* 山谷混响 */
    var n = ctx.sampleRate * 2.4 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate), ch, i, d, lp;
    for (ch = 0; ch < 2; ch++) { d = ir.getChannelData(ch); lp = 0; for (i = 0; i < n; i++) { var t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .42 * t); d[i] = lp * Math.pow(1 - t, 2.6); } }
    rev = ctx.createConvolver(); rev.buffer = ir; var rg = ctx.createGain(); rg.gain.value = .55; rev.connect(rg); rg.connect(out);
    /* 拨弦采样：三个音区 */
    [[146.83, 0], [293.66, 12], [587.33, 24]].forEach(function (q) { KS[q[1]] = string(q[0], q[1] === 24 ? 1.5 : 2.4); });
    /* 风 */
    var nb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), nd = nb.getChannelData(0), b0 = 0; for (i = 0; i < nd.length; i++) { b0 = b0 * .97 + (Math.random() * 2 - 1) * .1; nd[i] = b0; }
    var fl = 4000; for (i = 0; i < fl; i++) { var k = i / fl; nd[nd.length - fl + i] = nd[nd.length - fl + i] * (1 - k) + nd[i] * k; }
    A.nb = nb; wind = ctx.createBufferSource(); wind.buffer = nb; wind.loop = true; windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 420; windF.Q.value = .7; windG = ctx.createGain(); windG.gain.value = 0;
    wind.connect(windF); windF.connect(windG); windG.connect(out); wind.start();
    A.ready = true;
  };
  function string(f, dur) {
    var sr = ctx.sampleRate, n = sr * dur | 0, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), N = sr / f, L = Math.floor(N), buf = new Float32Array(L), i, p = 0, lp = 0, frac = N - L;
    for (i = 0; i < L; i++) { lp += ((Math.random() * 2 - 1) - lp) * .62; buf[i] = lp; }
    /* 拨弦点：梳状滤波 */
    var c = buf.slice(), pk = Math.floor(L * .17); for (i = 0; i < L; i++) buf[i] = c[i] - c[(i + pk) % L] * .8;
    var dc = 0; for (i = 0; i < L; i++) dc += buf[i] / L; for (i = 0; i < L; i++) buf[i] -= dc; var g = Math.pow(.001, 1 / (f * dur * .92)), prev = 0;
    for (i = 0; i < n; i++) { var a = buf[p], q = buf[(p + 1) % L], v = a * (1 - frac * .5) + q * frac * .5; var y = g * (.5 * v + .5 * prev); prev = v; buf[p] = y; d[i] = a; p = (p + 1) % L; }
    var mx = 0; for (i = 900; i < 4500; i++) mx = Math.max(mx, Math.abs(d[i])); for (i = 0; i < n; i++) d[i] = Math.tanh(d[i] / mx * .62) * Math.min(1, i / 24) * Math.min(1, (n - i) / 2000);
    return b;
  }
  function pluck(semi, when, vol, dest, pan, wet) { if (semi > 18) vol *= 1.15;
    var b = semi < 7 ? 0 : semi < 19 ? 12 : 24, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = KS[b]; s.playbackRate.value = Math.pow(2, (semi - b) / 12); g.gain.value = vol;
    s.connect(g); var o = g; if (pan && ctx.createStereoPanner) { o = ctx.createStereoPanner(); o.pan.value = pan; g.connect(o); }
    o.connect(dest || mus); if (wet !== 0) { var w = ctx.createGain(); w.gain.value = wet || .5; o.connect(w); w.connect(rev); } s.start(when);
  }
  function flute(semi, when, dur, vol) {
    var f = 293.66 * Math.pow(2, semi / 12), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.setValueAtTime(f * .985, when); o.frequency.linearRampToValueAtTime(f, when + .09); o2.frequency.value = f * 2; g2.gain.value = .16;
    v.frequency.value = 5.1; vg.gain.setValueAtTime(0, when); vg.gain.linearRampToValueAtTime(f * .007, when + Math.min(.5, dur * .6)); v.connect(vg); vg.connect(o.frequency);
    lp.type = 'lowpass'; lp.frequency.value = f * 3.2; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + .11); g.gain.setValueAtTime(vol * .86, when + dur * .7); g.gain.linearRampToValueAtTime(0, when + dur);
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(mus); var w = ctx.createGain(); w.gain.value = .8; g.connect(w); w.connect(rev);
    var ns = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain(); ns.buffer = A.nb; ns.loop = true; nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 5; ng.gain.value = .5; ns.connect(nf); nf.connect(ng); ng.connect(g);
    [o, o2, v, ns].forEach(function (x) { x.start(when); x.stop(when + dur + .05); });
  }
  function drum(when, vol, f0, dest) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0 * 2.1, when); o.frequency.exponentialRampToValueAtTime(f0, when + .07); g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(.001, when + .55);
    o.connect(g); g.connect(dest || mus); var w = ctx.createGain(); w.gain.value = .25; g.connect(w); w.connect(rev); o.start(when); o.stop(when + .6);
  }
  function whoosh(when, dur, vol, f0, f1) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = A.nb; s.loop = true; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(f0, when); f.frequency.exponentialRampToValueAtTime(f1, when + dur);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + dur * .25); g.gain.linearRampToValueAtTime(0, when + dur); s.connect(f); f.connect(g); g.connect(sfx); var w = ctx.createGain(); w.gain.value = .5; g.connect(w); w.connect(rev); s.start(when, Math.random() * 2); s.stop(when + dur + .05);
  }
  /* 龙吟：低沉的簧片音穿过会移动的共鸣腔 */
  function roar(when, dur, vol, f0) {
    var g = ctx.createGain(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), n = ctx.createBufferSource(), ng = ctx.createGain(), sh = ctx.createWaveShaper(), c = new Float32Array(257), i;
    for (i = 0; i < 257; i++) { var x = i / 128 - 1; c[i] = Math.tanh(x * 2.6); } sh.curve = c;
    o.type = o2.type = 'sawtooth'; [o, o2].forEach(function (q, k) { var m = k ? 1.012 : 1; q.frequency.setValueAtTime(f0 * .72 * m, when); q.frequency.linearRampToValueAtTime(f0 * 1.35 * m, when + dur * .32); q.frequency.linearRampToValueAtTime(f0 * .62 * m, when + dur); });
    l.frequency.value = 27; lg.gain.value = f0 * .10; l.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    f1.type = 'bandpass'; f1.Q.value = 2.4; f1.frequency.setValueAtTime(260, when); f1.frequency.linearRampToValueAtTime(720, when + dur * .35); f1.frequency.linearRampToValueAtTime(240, when + dur); f2.type = 'bandpass'; f2.Q.value = 3; f2.frequency.setValueAtTime(900, when); f2.frequency.linearRampToValueAtTime(1500, when + dur * .35); f2.frequency.linearRampToValueAtTime(700, when + dur);
    n.buffer = A.nb; n.loop = true; ng.gain.value = 1.6; n.connect(ng); ng.connect(sh); o.connect(sh); o2.connect(sh); sh.connect(f1); sh.connect(f2); f1.connect(g); f2.connect(g);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + dur * .14); g.gain.setValueAtTime(vol * .9, when + dur * .5); g.gain.linearRampToValueAtTime(0, when + dur); g.connect(sfx); var w = ctx.createGain(); w.gain.value = .9; g.connect(w); w.connect(rev);
    [o, o2, l, n].forEach(function (q) { q.start(when); q.stop(when + dur + .05); });
  }
  function pad(root, when, dur, vol) {
    [0, 7, 12, 16].forEach(function (s, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = 73.42 * Math.pow(2, (root + (i === 3 ? 14 : s)) / 12) * (1 + (i - 1.5) * .0012); f.type = 'lowpass'; f.frequency.value = 520;
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol * (1 - i * .16), when + dur * .4); g.gain.linearRampToValueAtTime(0, when + dur * 1.18); o.connect(f); f.connect(g); g.connect(mus); var w = ctx.createGain(); w.gain.value = .6; g.connect(w); w.connect(rev); o.start(when); o.stop(when + dur * 1.2);
    });
  }
  /* —— 乐谱：音级（0=宫），. 休止；每句 16 个八分音符 —— */
  var MEL = [
    '7 . 5 6 . 5 3 . 5 . . . 3 2 . .', '3 . 5 6 . 7 8 . 7 . . . . . 5 .', '10 . 8 7 . 8 7 5 6 . . . 5 3 . .', '5 . 3 2 . 3 1 . 0 . . . . . . .',
    '5 . 7 8 . 10 8 . 7 . . 5 7 . . .', '8 . 7 5 . 3 5 . 6 . . . . 5 3 .', '10 . 12 10 . 8 7 . 8 . . 7 5 . . .', '3 . 5 3 . 2 1 . 0 . . . . . . .'
  ].map(function (l) { return l.split(' '); });
  var ROOT = [0, -3, 5, 0, 2, -3, 5, 0];
  var FL = [[[10, 6], [8, 2], [7, 7]], [[8, 4], [10, 4], [12, 7]], [[12, 6], [10, 2], [8, 7]], [[7, 4], [6, 4], [5, 8]]];
  function sched() {
    if (!ctx || !playing) return;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + .05;
    while (nextT < ctx.currentTime + .28) { note(step, nextT); step++; nextT += A.beat; }
  }
  A.beat = .36; A.key = 0;
  function note(st, w) {
    if (hush) return;
    var bar = (st >> 4) % 8, k = st & 15, c = MEL[bar][k], K = A.key, h = heat;
    if (k === 0) { pad(ROOT[bar] + K, w, A.beat * 16, .055); pluck(ROOT[bar] + K - 12, w, .34, mus, -.1, .4); }
    if (k === 8) pluck(ROOT[bar] + K - 5, w, .22, mus, -.1, .4);
    if (c !== '.') pluck(deg(+c) + K, w + Math.random() * .012, .40 + (k % 4 === 0 ? .1 : 0), mus, .16, .55);
    /* 热度越高，声部越多 */
    if (h > .22 && k % 2 === 1) { var ar = [0, 2, 4, 5, 7, 5, 4, 2]; pluck(deg(ar[(k >> 1) % 8] + 5) + ROOT[bar] * 0 + K, w, .10 + h * .10, mus, -.35, .5); }
    if (h > .45 && (k === 0 || k === 6 || k === 8 || k === 14)) drum(w, k === 0 ? .42 : .24, k === 0 ? 62 : 88);
    if (h > .60 && (k === 0)) { var f = FL[(st >> 4) % 4], p = w; f.forEach(function (q) { flute(deg(q[0]) - 12 + K, p, A.beat * q[1] * .96, .085); p += A.beat * q[1]; }); }
    if (h > .82 && k % 4 === 2) drum(w, .12, 170);
    if (boss) { var BD = [1, 0, 0, .5, 0, 0, .8, 0, 1, 0, .5, 0, .8, 0, .5, .4]; if (BD[k]) { drum(w, BD[k] * .62, 50); drum(w + .01, BD[k] * .16, 150); } if (k % 2 === 0) pluck(ROOT[bar] + K - 12 + (k % 4 ? 7 : 0), w, .20, mus, 0, .3); }
  }
  A.play = function (key, beat) { A.key = key || 0; A.beat = beat || .36; if (!ctx) { playing = true; return; } if (!playing || !T) { playing = true; step = 0; nextT = ctx.currentTime + .1; } if (!T) T = setInterval(sched, 90); };
  A.stop = function () { playing = false; if (T) { clearInterval(T); T = null; } };
  A.heat = function (h) { heat += (h - heat) * .06; };
  A.boss = function (b) { boss = b; };
  A.hush = function (b) { hush = b; };
  A.setHeat = function (h) { heat = h; };
  A.wind = function (v) { if (!A.ready) return; windG.gain.setTargetAtTime(v * .55, ctx.currentTime, .15); windF.frequency.setTargetAtTime(260 + v * 900, ctx.currentTime, .15); };
  A.mute = function (m) { A.on = !m; if (out) out.gain.setTargetAtTime(m ? 0 : 2.4, ctx.currentTime, .05); };
  A.sleep = function (z) { if (!ctx) return; if (z) { if (ctx.suspend) ctx.suspend(); } else if (ctx.resume) ctx.resume(); };
  /* —— 音效 —— */
  var gd = 0;
  A.fx = function (k, a) {
    if (!A.ready || !A.on) return; var w = ctx.currentTime + .005, i, K = A.key;
    if (k === 'gold') pluck(deg(8 + a) + K, w, .80, sfx, (a % 2 ? .3 : -.3), .7);
    else if (k === 'combo') { pluck(deg(5 + a) + K, w, .34, sfx, 0, .6); pluck(deg(7 + a) + K, w + .07, .28, sfx, 0, .6); }
    else if (k === 'ring') { for (i = 0; i < 7; i++) pluck(deg(5 + i * 1) + K, w + i * .035, .30, sfx, -.4 + i * .13, .7); drum(w, .5, 58, sfx); whoosh(w, .7, .5, 300, 1500); }
    else if (k === 'splash') { drum(w, .95, 44, sfx); drum(w + .05, .5, 70, sfx); whoosh(w, 1.3, 1.1, 180, 2200); for (i = 0; i < 12; i++) pluck(deg(3 + i) + K, w + .08 + i * .038, .30, sfx, -.5 + i * .09, .8); }
    else if (k === 'join') { flute(deg(10) - 12 + K, w, .22, .16); flute(deg(12) - 12 + K, w + .2, .7, .18); for (i = 0; i < 4; i++) pluck(deg(10 + i) + K, w + .1 + i * .08, .24, sfx, 0, .7); }
    else if (k === 'hit') { drum(w, 1, 50, sfx); pluck(-6 + K, w, .5, sfx, 0, .5); pluck(-5 + K, w + .02, .4, sfx, 0, .5); whoosh(w, .4, .7, 900, 150); }
    else if (k === 'ink') { whoosh(w, .9, .9, 700, 120); pluck(1 + K, w, .35, sfx, 0, .6); drum(w, .5, 46, sfx); }
    else if (k === 'break') pluck(2 + K, w, .45, sfx, 0, .4);
    else if (k === 'roar') { roar(w, 2.1, .75, 74); drum(w, .9, 40, sfx); whoosh(w, 1.8, 1.0, 140, 520); }
    else if (k === 'roar2') { roar(w, 2.6, .85, 110); roar(w + .1, 2.4, .5, 165); drum(w, 1, 44, sfx); for (i = 0; i < 14; i++) pluck(deg(i) + K, w + .15 + i * .05, .34, sfx, -.5 + i / 14, .9); }
    else if (k === 'thunder') { whoosh(w, .16, 1.5, 3600, 600); whoosh(w + .04, 2.4, 1.5, 210, 60); drum(w + .02, .8, 38, sfx); drum(w + .22, .4, 46, sfx); }
    else if (k === 'boom') { drum(w, 1, 33, sfx); drum(w + .015, .8, 54, sfx); whoosh(w, 1.5, 1.5, 1100, 70); }
    else if (k === 'still') whoosh(w, .22, 1.3, 260, 3600);
    else if (k === 'spit') { roar(w, .55, .5, 96); whoosh(w, .7, .8, 900, 200); }
    else if (k === 'scale') { for (i = 0; i < 4; i++) pluck(deg(7 + a * 2 + i) + K, w + i * .045, .55, sfx, 0, .8); drum(w, .7, 60, sfx); }
    else if (k === 'roll') whoosh(w, .38, 1.0, 500, 1900);
    else if (k === 'dodge') { pluck(deg(12) + K, w, .6, sfx, -.3, .9); pluck(deg(14) + K, w + .06, .6, sfx, .3, .9); whoosh(w, .8, .5, 1600, 300); }
    else if (k === 'kill') { pluck(deg(9 + a % 4) + K, w, .55, sfx, .2, .7); drum(w, .45, 96, sfx); whoosh(w, .25, .6, 1200, 400); }
    else if (k === 'caw') { [0, .16].forEach(function (d) { var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(640, w + d); o.frequency.exponentialRampToValueAtTime(330, w + d + .13); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 2.2; g.gain.setValueAtTime(0, w + d); g.gain.linearRampToValueAtTime(.16, w + d + .02); g.gain.linearRampToValueAtTime(0, w + d + .14); o.connect(f); f.connect(g); g.connect(sfx); var wt = ctx.createGain(); wt.gain.value = .6; g.connect(wt); wt.connect(rev); o.start(w + d); o.stop(w + d + .16); }); }
    else if (k === 'pick') { for (i = 0; i < 6; i++) pluck(deg(6 + i) + K, w + i * .05, .45, sfx, 0, .7); drum(w, .5, 70, sfx); }
    /* 落笔、化鲤、踏弦、连星、孔明灯 */
    else if (k === 'dot') { pluck(deg(5 + Math.min(9, a)) + K, w, .62, sfx, 0, .8); drum(w, .4, 92, sfx); }
    else if (k === 'brush') whoosh(w, .34, .26, rnd(1500, 2100), rnd(700, 1000));
    else if (k === 'dash') { whoosh(w, 1.5, 1.2, 240, 2600); drum(w, .7, 52, sfx); for (i = 0; i < 10; i++) pluck(deg(3 + i) + K, w + i * .05, .26, sfx, -.4 + i * .09, .8); }
    else if (k === 'leap') { whoosh(w, .55, .5 + .6 * a, 420, 2400); pluck(deg(7) + K, w, .36, sfx, 0, .6); pluck(deg(7 + Math.round(3 * a)) + K, w + .08, .40, sfx, 0, .7); }
    else if (k === 'plunge') { whoosh(w, .50, .55 + .75 * a, 1900, 260); whoosh(w + .06, .8, .35 * a, 700, 160); drum(w, .30 + .5 * a, 62, sfx); for (i = 0; i < 4; i++) pluck(deg(9 + (i * 2) % 5) + K, w + .10 + i * .055, .13 + .10 * a, sfx, -.4 + i * .26, .9); }
    else if (k === 'gliss') { for (i = 0; i < 7; i++) pluck(deg(i) + 12 + K, w + i * .055, .40, sfx, -.45 + i * .15, .8); }
    else if (k === 'note') { var nd = Math.round(a); pluck(deg(nd) + 12 + K, w, .92, sfx, (nd - 3) * .14, .8); pluck(deg(nd) + K, w, .34, sfx, (nd - 3) * .14, .6); flute(deg(nd) + K, w, .50, .055); }
    else if (k === 'slide') { var lo = Math.floor(a), fr = a - lo; pluck(deg(lo) * (1 - fr) + deg(lo + 1) * fr + 12 + K, w, .30, sfx, (a - 3) * .14, .7); }
    else if (k === 'tick') { var b8 = a % 8, br = [0, -3, 5, 0, 2, -3, 0, 5, 7, 0][(a >> 3) % 10]; if (b8 === 0 || b8 === 4) { drum(w, b8 ? .34 : .52, b8 ? 74 : 58, sfx); pluck(br + K - 12 + (b8 ? 7 : 0), w, .46, sfx, 0, .4); } else if (b8 % 2 === 0) { pluck(br + K + (b8 === 2 ? 7 : 4), w, .20, sfx, -.3, .5); drum(w, .13, 150, sfx); } else pluck(br + K + 12, w, .11, sfx, .3, .5); if (b8 === 0) pad(br + K, w, 2.1, .045); }
    else if (k === 'star') { pluck(deg(8 + a) + 12 + K, w, .55, sfx, (a % 2 ? .3 : -.3), 1); pluck(deg(10 + a) + 12 + K, w + .05, .26, sfx, 0, 1); }
    else if (k === 'stars') { for (i = 0; i < 18; i++) pluck(deg(16 - i) + 12 + K, w + i * .055, .30, sfx, -.5 + i / 18, 1); flute(deg(9) + K, w, 1.4, .07); }
    else if (k === 'lamp') { pluck(deg(7) + K, w, .5, sfx, 0, .8); pluck(deg(9) + K, w + .07, .5, sfx, .2, .8); pluck(deg(12) + K, w + .14, .42, sfx, -.2, .9); whoosh(w, .5, .35, 300, 1100); }
    else if (k === 'tap') pluck(deg(6) + K, w, .55, sfx, 0, .4);
    else if (k === 'stamp') { drum(w, .9, 64, sfx); drum(w + .01, .4, 180, sfx); }
    else if (k === 'lift') whoosh(w, .9, .6, 260, 1200);
    else if (k === 'full') { pluck(deg(10) + K, w, .3, sfx, 0, .7); pluck(deg(12) + K, w + .09, .3, sfx, 0, .7); }
    else if (k === 'win') { for (i = 0; i < 16; i++) pluck(deg(i) + K, w + i * .05, .32, sfx, -.5 + i / 16, .8); drum(w, .8, 48, sfx); drum(w + .8, .9, 48, sfx); }
  };
  A._note = note; A._setctx = function (c) { ctx = c; };
})();
