/* 一鹤点青山 · 化形：锦鲤、龙门、一笔墨 */
(function () {
  'use strict';
  var S = YH.S, ss = YH.ss, mix = YH.mix, clamp = YH.clamp;
  function lut(t, u) { for (var i = 1; i < t.length; i++) if (u <= t[i][0]) { var a = t[i - 1], b = t[i], k = (u - a[0]) / (b[0] - a[0]); k = k * k * (3 - 2 * k); return a[1] + (b[1] - a[1]) * k; } return t[t.length - 1][1]; }

  /* —— 锦鲤 —— 头朝 -z；顶点：位置 3、法线 3、[横向, 纵向, 种类, 离根多远]
     种类 0 身 1 胸鳍 2 尾 3 背鳍 4 眼 5 须 */
  YH.koiMesh = function () {
    var v = [], ix = [], i, j;
    function P(x, y, z, nx, ny, nz, a, b, k, t) { var l = Math.hypot(nx, ny, nz) || 1; v.push(x, y, z, nx / l, ny / l, nz / l, a, b, k, t); return v.length / 10 - 1; }
    function quads(b0, rows, cols) { for (var r = 0; r < rows - 1; r++) for (var c = 0; c < cols - 1; c++) { var q = b0 + r * cols + c; ix.push(q, q + 1, q + cols + 1, q, q + cols + 1, q + cols); } }
    var RX = [[0, .05], [.03, .21], [.08, .37], [.15, .51], [.25, .63], [.37, .67], [.5, .61], [.65, .45], [.8, .26], [.92, .14], [1, .09]],
      RT = [[0, .04], [.03, .15], [.08, .30], [.15, .46], [.25, .62], [.37, .70], [.5, .66], [.65, .50], [.8, .32], [.92, .22], [1, .20]],
      RB = [[0, .04], [.03, .14], [.08, .26], [.15, .40], [.25, .54], [.37, .58], [.5, .53], [.65, .40], [.8, .26], [.92, .18], [1, .16]], N = 46, M = 26, Z0 = -2.6, Z1 = 2.25;
    for (i = 0; i <= N; i++) { var u = i / N, z = mix(Z0, Z1, u), rx = lut(RX, u), e = .012, dr = (lut(RX, Math.min(1, u + e)) - lut(RX, Math.max(0, u - e))) / (2 * e * (Z1 - Z0)); for (j = 0; j <= M; j++) { var a = j / M * 6.2832, c = Math.cos(a), s = Math.sin(a), ry = s > 0 ? lut(RT, u) : lut(RB, u); P(c * rx, s * ry, z, c / Math.max(rx, .05) * .6, s / Math.max(ry, .05) * .6, -dr * 1.1, j / M, u, 0, u); } }
    quads(0, N + 1, M + 1);
    /* 一片扇形的鳍：root 根线两端，dir 两侧的朝向，len 每条鳍条的长度 */
    function fin(kind, r0, r1, d0, d1, len, droop, nr, nt, side) {
      var b0 = v.length / 10, r, t; for (r = 0; r <= nr; r++) for (t = 0; t <= nt; t++) {
        var q = r / nr, w = t / nt, L = len(q), o = [0, 1, 2].map(function (k) { return mix(r0[k], r1[k], q); }), d = [0, 1, 2].map(function (k) { return mix(d0[k], d1[k], q); }), l = Math.hypot(d[0], d[1], d[2]);
        /* 鳍条先张开再顺着水往后弯 */
        var x = o[0] + d[0] / l * L * w, y = o[1] + d[1] / l * L * w + droop * w * w, z = o[2] + d[2] / l * L * w + .28 * L * w * w; P(x, y, z, side ? 0 : .02, side ? 0 : 1, 0, q, w, kind, w); if (side) { var n = v.length; v[n - 7] = 1; v[n - 6] = .1; } }
      quads(b0, nr + 1, nt + 1);
    }
    [-1, 1].forEach(function (sd) {
      fin(1, [sd * .46, -.12, -1.52], [sd * .50, -.20, -1.02], [sd * 1, .10, -.34], [sd * .52, -.12, .90], function (q) { return 1.15 + 1.05 * Math.sin(.35 + q * 2.1) - .5 * q * q; }, -.34, 12, 7);
      fin(1, [sd * .40, -.34, .10], [sd * .34, -.36, .40], [sd * .9, -.10, .30], [sd * .42, -.18, 1], function (q) { return .72 + .42 * Math.sin(.3 + q * 2.2); }, -.20, 7, 5);
      /* 尾：左右两大片，长长拖在后面 */
      fin(2, [0, .16 * sd * 0 + .10, 2.12], [0, -.05, 2.18], [sd * .98, .22, .74], [sd * .10, .02, 1], function (q) { return 3.05 - 1.55 * ss(.35, 1, q) + .22 * Math.sin(q * 9); }, -.50, 14, 10);
      fin(2, [0, .18, 2.05], [0, .06, 2.18], [sd * .46, .62, .80], [sd * .06, .16, 1], function (q) { return 2.35 - 1.1 * ss(.3, 1, q); }, -.05, 10, 8);
    });
    fin(3, [0, .62, -.85], [0, .42, .95], [0, 1, .10], [0, .55, 1], function (q) { return .66 - .26 * q + .06 * Math.sin(q * 14); }, 0, 14, 4, 1);
    /* 眼、须 */
    [-1, 1].forEach(function (sd) { var b0 = v.length / 10, r, t; for (r = 0; r <= 6; r++) for (t = 0; t <= 10; t++) { var a = r / 6 * 3.1416, b = t / 10 * 6.2832, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; P(sd * .345 + n[0] * .098, .135 + n[1] * .098, -2.16 + n[2] * .098, n[0], n[1], n[2], 0, 0, 4, 0); } quads(b0, 7, 11);
      var b1 = v.length / 10, k; for (k = 0; k <= 6; k++) { var w = k / 6, x = sd * (.15 + .34 * w), y = -.06 - .16 * w * w, z = -2.52 + .30 * w * w, h = .030 * (1 - w * .8); P(x - h, y, z, 0, 1, 0, 0, w, 5, w); P(x + h, y, z, 0, 1, 0, 1, w, 5, w); } quads(b1, 7, 2); });
    return { v: new Float32Array(v), i: new Uint16Array(ix) };
  };
  S.koVS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
uniform mat4 uM; uniform vec4 uK; uniform sampler2D tN; out vec3 vN; out highp vec3 vW; out vec4 vC; out vec4 vF; out highp vec3 vO;
void bend(inout vec3 p,float t,float k){ float b=smoothstep(-1.6,3.8,p.z), w=uK.y*(.05+.62*b*b); p.x+=sin(p.z*.95-uK.x)*w; if(k>1.5&&k<2.5) p.x+=sin(p.z*1.35-uK.x-.7)*.30*t*uK.y; if(k>.5&&k<2.5) p.y+=sin(p.z*1.3-uK.x*.8+abs(p.x)*1.7)*.20*t*(.5+uK.y); if(k>.5&&k<1.5) p.y+=abs(p.x)*sin(uK.x*.5)*.16*t; }
void main(){
  vec3 p=aP; float k=aC.z; if(k>.5&&k<1.5){ p.x*=mix(.62,1.,uK.z); p.z+=abs(p.x)*(1.-uK.z)*.5; } vec3 q=p+vec3(0.,0.,.06); bend(p,aC.w,k); bend(q,aC.w,k); vec3 T=normalize(q-p); vec3 n=aN; n=normalize(n-T*dot(n,T)*.9+vec3(0.,0.,1e-4));
  vO=aP; vec4 w=uM*vec4(p,1.); vN=mat3(uM)*n; vW=w.xyz; vC=aC;
  vec3 e=w.xyz-uE.xyz; float dist=length(e), fa=1.-exp(-pow(dist/uFog.w,2.1)); vF=vec4(mix(uFog.rgb,uPap2.rgb,.25)*fa,1.-fa); gl_Position=uVP*w;
}`;
  S.koFS = `
in vec3 vN; in highp vec3 vW; in vec4 vC; in vec4 vF; in highp vec3 vO; uniform highp vec4 uK; uniform vec4 uW; uniform sampler2D tN; out vec4 o;
void main(){
  if(uW.x<.5){ if(vW.y<-.04) discard; } else if(vW.y>.02) discard;
  vec3 n=normalize(vN), v=normalize(vec3(uE.xyz-vW)); if(dot(n,v)<0.) n=-n; float k=vC.z, l=clamp(dot(n,uL.xyz)*.5+.5,0.,1.), fc=clamp(dot(n,v),0.,1.);
  vec3 wh=vec3(.985,.965,.925), rd=vec3(.86,.15,.09), bk=vec3(.075,.07,.09), c; float g=0.;
  if(k<.5){
    float a=vC.x, u=vC.y, up=sin(a*6.2832); vec4 n1=texture(tN,vec2(vO.x*.16+.31,vO.z*.105+.18)), n2=texture(tN,vec2(vO.x*.5,vO.z*.42)); c=mix(vec3(.93,.88,.80),wh,smoothstep(-.7,.1,up));
    /* 背上的墨斑 */
    float ik=smoothstep(.555,.600,n1.r+(n2.g-.5)*.10+.05*smoothstep(.2,.8,up)-.12*smoothstep(.20,.05,u))*smoothstep(-.25,.25,up)*smoothstep(.17,.24,u); c=mix(c,bk,ik);
    /* 鳞 */
    vec2 q=vec2(u*36.,a*18.); float fw=clamp(fwidth(q.x)*1.2,.03,.7); q.y+=.5*mod(floor(q.x),2.); vec2 f=vec2(fract(q.x),fract(q.y)-.5); float d=length(vec2(f.x*.95,f.y*1.15)), ed=smoothstep(.66-fw,.80,d)*(1.-smoothstep(.80,.96,d))*smoothstep(.20,.30,u)*smoothstep(-.35,.1,up)*(1.-smoothstep(.2,.6,fw));
    c=mix(c,mix(vec3(.36,.33,.34),vec3(.86,.72,.42),ik),ed*.62);
    /* 丹顶 */
    float hd=length(vec2(vO.x*.95,(vO.z+1.72)*.74)); c=mix(c,rd,smoothstep(.435,.385,hd+(n2.r-.5)*.04)*smoothstep(-.05,.10,up)); float gl=smoothstep(.030,.010,abs(u-.225-.035*up*up))*smoothstep(.55,.1,abs(up))*.55; c=mix(c,bk,gl); c=mix(c,vec3(.80,.36,.28),smoothstep(.035,.0,u)*.6);
  } else if(k<3.5){
    float t=vC.y, r=abs(fract(vC.x*(k>1.5&&k<2.5? 11.:9.))-.5)*2., ed=smoothstep(.80,.98,r)*(1.-.35*t); vec4 n2=texture(tN,vec2(vC.x*.35,t*.10+.2)); float fr=t+(n2.r-.5)*.34; if(t>.80&&r<.30+(t-.80)*3.2&&n2.g>.42) discard;
    c=mix(wh,vec3(.90,.91,.93),t*.5); c=mix(c,bk,smoothstep(.42,.12,fr)*(k<1.5? 1.:.92)); c=mix(c,vec3(.30,.29,.33),ed*.70); if(k>1.5&&k<2.5) c=mix(c,rd*1.05,smoothstep(.88,1.,fr)*.65);
  } else if(k<4.5) c=mix(vec3(.02),vec3(.95,.72,.25),smoothstep(.10,.55,1.-fc));
  else c=vec3(.75,.42,.30);
  float sb=pow(clamp(dot(-v,uSD.xyz)*.5+.5,0.,1.),4.), rim=pow(1.-fc,2.4); vec3 lg=mix((uAmb.rgb*1.05+.08)+uKey.rgb*l*l*.66,vec3(.66+.36*l),.40); vec3 hv=normalize(uL.xyz+v); float sp=pow(clamp(dot(n,hv),0.,1.),46.)*step(k,.5);
  c=pow(c,vec3(1.35))*lg+uKey.rgb*(rim*.34*(.4+sb)+sp*.55); c=mix(c,vec3(1.25,1.10,.78),uK.w);
  if(uW.x>.5){ float dp=clamp(-float(vW.y),0.,4.); vec3 wt=mix(uGreen.rgb*.55,uBlue.rgb*.50,.5)*(uAmb.rgb+uKey.rgb*.5); c=mix(c,wt,.30+.13*dp); float a=.92*exp(-dp*.20); o=vec4((c*vF.a+vF.rgb)*a,a); return; }
  o=vec4(c*vF.a+vF.rgb,.8);
}`;

  /* —— 一笔墨 —— 贴着山铺开；uB：已走到哪、总长、墨还剩多少、亮度 */
  S.stVS = `layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; out vec4 vC; out float vX; void main(){ vC=aC; vX=aP.w; gl_Position=uVP*vec4(aP.xyz,1.); gl_Position.z=-gl_Position.w; }`;
  S.stFS = `
in vec4 vC; in float vX; uniform vec4 uB; uniform sampler2D tN; out vec4 o;
void main(){
  highp float u=vC.x; float x=vX, ax=abs(x), dry=vC.y;
  /* 笔毛：顺着笔走的方向拉得很长的丝 */
  float h1=texture(tN,vec2(u*.0050,x*.62+.13)).r, h2=texture(tN,vec2(u*.0110+.4,x*1.55+.7)).g, h3=texture(tN,vec2(u*.0200+.2,x*3.1)).r, lp=texture(tN,vec2(u*.023,.37)).r;
  float br=h1*.46+h2*.34+h3*.20, wob=(texture(tN,vec2(u*.045,x>0.? .21:.73)).g-.5)*.30, eg=smoothstep(1.,.86,ax+wob+.10);
  float d=clamp(dry+(lp-.5)*.36,0.,1.), th=mix(.14,.76,d), al=eg*smoothstep(th-.10,th+.055,br+.16*(1.-ax*ax)); al=max(al,eg*smoothstep(.60,.0,d)*.90); al*=smoothstep(0.,1.4,u);
  float on=smoothstep(uB.x+2.,uB.x-6.,u); vec3 ink=mix(uInk.rgb*.30,uInk.rgb*.85+vec3(.085,.08,.085),smoothstep(.36,.68,br)*(.35+.65*d)); ink*=mix(1.,.72,smoothstep(.55,.92,ax+wob));
  vec3 co=mix(uBlue.rgb*1.05,uGreen.rgb*1.18,smoothstep(.36,.62,h1*.6+h2*.4)); co=mix(co,co*1.35+.06,smoothstep(.56,.70,h3)*.5); co=mix(co,uGold.rgb*1.15,smoothstep(.62,.92,ax+wob)*.9); co=mix(co,uGold.rgb*1.1,smoothstep(.64,.72,h2)*.55);
  float hd=exp(-abs(float(u)-uB.x)*.10)*step(.5,uB.x); vec3 c=mix(ink,co,on)+uGold.rgb*hd*.9; al=max(al,max(hd*eg*.9,on*eg*.86))*vC.z*.97; o=vec4(c*al,al);
}`;

  /* —— 横江铁索：一环扣一环，中间垂下来 —— */
  YH.chainMesh = function () {
    var v = [], ix = [], n = 23, k, i, j, prev = null; function Y(u) { return 1.30 + 3.0 * Math.pow(Math.abs(u), 2.4) - .75 * (1 - u * u); }
    for (k = 0; k < n; k++) { var u = (k + .5) / n * 2 - 1, e = .5 / n, x0 = u * 17.5, y0 = Y(u), dx = 2 * e * 17.5, dy = Y(u + e) - Y(u - e), l = Math.hypot(dx, dy), tx = dx / l, ty = dy / l, b0 = v.length / 10, fl = k % 2, A = 16, B = 7, c = k % 3 ? [.150, .140, .155] : [.26, .15, .11];
      for (i = 0; i <= A; i++) for (j = 0; j <= B; j++) { var a = i / A * 6.2832, b = j / B * 6.2832, ca = Math.cos(a), sa = Math.sin(a), rx = .98, rz = .46, r = .17, px = ca * rx, pq = sa * rz, nx = ca * rz, nq = sa * rx, nl = Math.hypot(nx, nq), cb = Math.cos(b), sb = Math.sin(b); nx /= nl; nq /= nl; px += nx * cb * r; pq += nq * cb * r; var ph = sb * r, N = [nx * cb, nq * cb, sb], X = px * tx - (fl ? pq : ph) * ty, Yy = px * ty + (fl ? pq : ph) * tx, Z = fl ? ph : pq, NX = N[0] * tx - (fl ? N[1] : N[2]) * ty, NY = N[0] * ty + (fl ? N[1] : N[2]) * tx, NZ = fl ? N[2] : N[1]; v.push(x0 + X, y0 + Yy, Z, NX, NY, NZ, c[0], c[1], c[2], 2); }
      for (i = 0; i < A; i++) for (j = 0; j < B; j++) { var q = b0 + i * (B + 1) + j; ix.push(q, q + 1, q + B + 2, q, q + B + 2, q + B + 1); } }
    return { v: v, i: ix };
  };
  /* —— 龙门：两根巨柱、三层横枋、重檐 —— */
  YH.gateMesh = function () {
    var v = [], ix = [], k, s;
    function P(p, n, c, m) { v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m); return v.length / 10 - 1; }
    function quad(a, b, c, d, col, m) { var n = YH.M.norm(YH.M.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])), q = P(a, n, col, m); P(b, n, col, m); P(c, n, col, m); P(d, n, col, m); ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
    function box(x0, y0, z0, x1, y1, z1, col, m) { quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, m); quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, m); quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, m); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, m); quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, m); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, m); }
    function col(x, r0, r1, y0, y1, c, m) { var n = 14, q0 = v.length / 10, a; for (a = 0; a <= n; a++) { var t = a / n * 6.2832, cx = Math.cos(t), cz = Math.sin(t); P([x + cx * r0, y0, cz * r0], [cx, 0, cz], c, m); P([x + cx * r1, y1, cz * r1], [cx, 0, cz], c, m); } for (a = 0; a < n; a++) { var q = q0 + a * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
    var red = [.74, .19, .12], dk = [.30, .09, .07], gold = [.96, .75, .30], stone = [.70, .66, .58], tile = [.13, .40, .52], tile2 = [.20, .56, .52], gr = [.24, .58, .48], bl = [.16, .38, .62];
    [-1, 1].forEach(function (sd) {
      col(sd * 14.5, 2.5, 2.2, -4, 1.6, stone, 2); col(sd * 14.5, 1.35, 1.20, 1.6, 24, red, 2); col(sd * 14.5, 1.62, 1.62, 1.6, 2.5, gold, 2); col(sd * 14.5, 1.46, 1.46, 17.0, 17.6, gold, 2);
      col(sd * 21.5, 1.9, 1.7, -4, 1.2, stone, 2); col(sd * 21.5, 1.0, .9, 1.2, 15.5, red, 2); box(sd * 21.5 - (sd > 0 ? 7 : 0), 11.6, -.55, sd * 21.5 + (sd > 0 ? 0 : 7), 13.2, .55, gr, 2); roof(sd * 18, 8.2, 15.0, 2.0, 2.5, .8);
    });
    box(-14, 17.6, -.75, 14, 19.4, .75, bl, 2); box(-14, 19.4, -.45, 14, 21.6, .45, dk, 2); box(-14, 21.6, -.8, 14, 23.2, .8, gr, 2); box(-14.2, 19.15, -.9, 14.2, 19.5, .9, gold, 2); box(-14.2, 21.5, -.9, 14.2, 21.8, .9, gold, 2);
    /* 枋上的彩画 */
    for (k = -6; k <= 6; k++) { var x = k * 2.05; [-1, 1].forEach(function (f) { quad([x - .62, 17.85, f * .77], [x + .62, 17.85, f * .77], [x + .40, 19.1, f * .77], [x - .40, 19.1, f * .77], k % 2 ? gold : tile2, 2); quad([x - .5, 21.95, f * .83], [x + .5, 21.95, f * .83], [x + .5, 22.95, f * .83], [x - .5, 22.95, f * .83], k % 2 ? tile : gold, 2); }); }
    /* 斗拱 */
    for (k = -9; k <= 9; k++) { var bx = k * 1.55; box(bx - .28, 23.2, -1.25, bx + .28, 23.75, 1.25, k % 2 ? bl : gr, 2); box(bx - .42, 23.75, -1.75, bx + .42, 24.2, 1.75, [.52, .36, .15], 2); }
    roof(0, 33.5, 24.2, 4.6, 4.6, 1.25);
    function roof(cx, wd, y0, ht, dp, lift) {
      var S0 = 16, Q = 6, a, b, f; for (f = -1; f <= 1; f += 2) for (a = 0; a < S0; a++) for (b = 0; b < Q; b++) quad(R(a, b), R(a + 1, b), R(a + 1, b + 1), R(a, b + 1), [mix(tile[0], tile2[0], b / 5), mix(tile[1], tile2[1], b / 5), mix(tile[2], tile2[2], b / 5)], 5);
      function R(a, b) { var u = a / S0 * 2 - 1, q = b / Q, e = Math.pow(Math.abs(u), 3.2) * (1 - q), w = wd * .5 * mix(1, .80, q); return [cx + u * w, y0 + ht * Math.pow(q, 1.55) + lift * e, f * mix(dp * (1 + .10 * e), .10, q)]; }
      box(cx - wd * .41, y0 + ht - .15, -.28, cx + wd * .41, y0 + ht + .50, .28, gold, 2); [-1, 1].forEach(function (sd) { var x = cx + sd * wd * .41; quad([x - .3, y0 + ht, 0], [x + .3, y0 + ht, 0], [x + sd * .9, y0 + ht + 1.7 * lift, 0], [x + sd * .35, y0 + ht + 1.5 * lift, 0], gold, 2); });
      for (a = 0; a <= S0; a++) for (f = -1; f <= 1; f += 2) { var p = R(a, 0); box(p[0] - .12, p[1] - .22, p[2] - .12, p[0] + .12, p[1] + .10, p[2] + .12, gold, 2); }
    }
    return { v: v, i: ix };
  };
})();
