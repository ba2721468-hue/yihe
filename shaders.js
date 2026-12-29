/* 一鹤点青山 · 着色器 */
(function () {
  'use strict';
  var S = YH.S = {};
  /* 帧常量各分量的第四位：uPap 夜 | uPap2 雾高 | uInk 雾厚 | uFog 能见度 | uBlue 平行投影 | uGreen 全局上色 | uOchre 进度 | uGold 光束 | uRt 倒影 */
  /* 云雾与远近：逐顶点算好，像素里只做一次乘加 */
  var FOG = `
vec4 fogV(vec3 p,sampler2D tN){
  if(uBlue.w>.5){ float mn=textureLod(tN,p.xz*.0052,0.).r; float mf=smoothstep(uPap2.w+3.+uInk.w*1.4,uPap2.w+3.-uInk.w*1.9,p.y+(mn-.5)*uInk.w*2.)*.72*(.5+.6*mn); return vec4(uFog.rgb*.97*mf,1.-mf); }
  vec3 e=p-uE.xyz; float dist=length(e); vec3 v=e/dist;
  vec2 mv=p.xz*.0052+vec2(uE.w*.0065,uE.w*.0031);
  float mn=textureLod(tN,mv,0.).r*.62+textureLod(tN,mv*3.3-uE.w*.008,0.).g*.38;
  float ms=uInk.w, my=uPap2.w+(mn-.5)*ms*2.2;
  float mf=smoothstep(my+ms*.60,my-ms*.80,p.y)*smoothstep(uFog.w*.07,uFog.w*.44,dist)*(.50+.62*mn);
  float sf=pow(clamp(dot(v,uSD.xyz)*.5+.5,0.,1.),9.);
  vec3 fc=mix(uFog.rgb*.90,uFog.rgb,mn); fc=mix(fc,fc*uSunC.rgb*1.24+.07,sf*.50);
  float fa=1.-exp(-pow(dist/uFog.w,2.1)); vec3 far=mix(uFog.rgb,uPap2.rgb,.25)*.97; far=mix(far,far*uSunC.rgb*1.24+.07,sf*.50);
  return vec4(fc*mf*(1.-fa)+far*fa,(1.-mf)*(1.-fa));
}
`;
  var BLM = `
float blm(float m,vec2 p,sampler2D tN){ if(uGreen.w>.0){ float bn=textureLod(tN,p*.0051+.11,0.).r*.72+textureLod(tN,p*.019,0.).g*.28; m=max(m,smoothstep(bn-.05,bn+.09,uGreen.w)); } return m; }
`;
  /* 云海：视线与云面相交处取一朵云 */
  var SEA = `
vec4 sea(highp vec3 p,mediump sampler2D tT,mediump sampler2D tM){
  highp float ys=uPul.w, dy=uE.y-p.y; highp float q=clamp((uE.y-ys)/max(dy,.01),0.,1.); highp vec2 hit=mix(uE.xz,p.xz,q);
  highp vec2 dr=vec2(uE.w*.0016,uE.w*.0010); vec2 a=texture(tT,(hit*.0105+dr)).rg, b=texture(tT,(hit*.034-dr*2.)+.4).rg;
  float h=a.r*.72+b.r*.28, l=a.g*.66+b.g*.34; highp float ds=distance(uE.xz,hit); float dep=float(ys-p.y)+(h-.48)*8.; float cov=smoothstep(-1.2,3.0,dep+2.*uShd.w)*smoothstep(mix(8.,3.,uShd.w),mix(62.,17.,uShd.w),float(ds)); float sf=pow(clamp(dot(normalize(vec2(hit-uE.xz)),normalize(uSD.xz))*.5+.5,0.,1.),14.);
  vec3 lo=mix(uAmb.rgb*vec3(.98,1.0,1.10),uFog.rgb,.30)*.92, hi=uKey.rgb*vec3(.60,.60,.60)+uAmb.rgb*.52; vec3 c=mix(lo,hi,smoothstep(.30,.80,l)); c+=uSunC.rgb*sf*(.03+.20*l*l); float mk=max(texture(tM,vec2(hit.x+80.5,.5-hit.y)*uMs.xy).r,smoothstep(.2,.9,uGreen.w)); vec3 gy=vec3(dot(c,vec3(.3,.59,.11))); c=mix(mix(gy,uPap.rgb*gy*1.12,.55)*(.72+.30*l),c,.25+.75*smoothstep(.3,.6,mk));
  float fa=1.-exp(-pow(float(ds)/(uFog.w*1.35),2.)); vec3 far=mix(uFog.rgb,uPap2.rgb,.25)*.97; far=mix(far,far*uSunC.rgb*1.24+.07,sf*.5);
  c=min(c,vec3(.93,.92,.90)); return vec4(mix(c,far,fa),cov);
}
`;
  /* —— 山 —— */
  S.terVS = `
layout(location=0) in vec3 aP; layout(location=1) in vec4 iO;
uniform highp sampler2D tH; uniform sampler2D tN;
out highp vec3 vP; out vec4 vF; out vec3 vN1;
` + FOG + `
float hh(ivec2 p,ivec2 z){ return texelFetch(tH,clamp(p,ivec2(0),z),0).r; }
vec4 cw(float f){ float a=f*f,b=a*f; return .5*vec4(-b+2.*a-f,3.*b-5.*a+2.,-3.*b+4.*a+f,b-a); }
void main(){
  vec2 g=iO.xy+aP.xy; ivec2 z=textureSize(tH,0)-1, b=ivec2(floor(g+.001)); vec2 f=max(g-vec2(b),0.); float h;
  if(f.x+f.y<.01) h=hh(b,z);
  else { vec4 wx=cw(f.x),wy=cw(f.y); h=0.; for(int j=0;j<4;j++){ ivec2 r=b+ivec2(0,j-1); h+=wy[j]*dot(wx,vec4(hh(r+ivec2(-1,0),z),hh(r,z),hh(r+ivec2(1,0),z),hh(r+ivec2(2,0),z))); } }
  if(uBlue.w>.5&&h>0.) h*=smoothstep(0.,26.,g.x); vec3 w=vec3(g.x-80.,h-aP.z*iO.z,-g.y); vP=w; vF=fogV(w,tN); vN1=textureLod(tN,w.xz*.0062,0.).rgb; gl_Position=uVP*vec4(w,1.);
}`;
  S.terFS = `
in highp vec3 vP; in vec4 vF; in vec3 vN1;
uniform sampler2D tG,tM,tN,tS,tT,tQ;
out vec4 o;
` + BLM + SEA + `
void main(){
  if(vP.y<-.22&&uBlue.w<.5){ o=vec4(uFog.rgb*.4,1.); return; }
  highp vec2 uv=vec2(vP.x+80.5,.5-vP.z)*uMs.xy; vec4 g=texture(tG,uv), mk=texture(tM,uv);
  bool ort=uBlue.w>.5; vec3 n; n.xz=g.xy*2.-1.; n.y=sqrt(max(.03,1.-dot(n.xz,n.xz)));
  highp vec3 ev=uE.xyz-vP; highp float ds=length(ev); float dist=ort? 62.:float(min(ds,800.)); vec3 v=ort? vec3(-.76,.64,.0):vec3(ev/ds);
  vec4 n2=texture(tN,vP.xz*.045);
  float steep=1.-n.y, ndv=clamp(dot(n,v),.0,1.);
  /* 笔触永远保持差不多的粗细：远近各取一档，互相过渡 */
  float lq=log2(max(dist,4.5)*.0625), q0=floor(lq), qf=smoothstep(.15,.85,lq-q0); highp float f0=.074*exp2(-q0);
  float ld=uSun.w+log2(float(f0)*dist)-log2(max(ndv,.22))*.55-.35;
  highp vec2 ux=vec2(vP.z,-vP.y*1.12), uz=vec2(vP.x,-vP.y*1.12); float ax=abs(n.x),az=abs(n.z), wx=smoothstep(.42,.58,ax/(ax+az+.002)+(n2.g-.5)*.40);
  vec4 st=vec4(0.); float slo=smoothstep(.07,.24,steep), fl=smoothstep(.36,.16,steep), dt=0.; vec4 dq=vec4(0.,0.,.5,0.);
  if(slo>.01){
    if(wx>.02) st+=wx*mix(textureLod(tS,ux*f0,ld),textureLod(tS,ux*f0*.5+.37,ld-1.),qf);
    if(wx<.98) st+=(1.-wx)*mix(textureLod(tS,uz*f0+.21,ld),textureLod(tS,uz*f0*.5+.63,ld-1.),qf);
    st*=slo;
  }
  if(fl>.01){ highp vec2 ut=vec2(vP.x,vP.z*.62); dq=mix(textureLod(tS,ut*f0*1.1,ld),textureLod(tS,ut*f0*.55+.5,ld-1.),qf); dt=fl*dq.a; }
  /* 岩体：一块块棱面，真的会受光；凹缝里积墨 */
  float hu=.5, cv=.80; vec3 n0=n;
  if(slo>.01){ float l0=ld+log2(.031/float(f0))-.15, l1=l0+1.70, nr=smoothstep(22.,9.,dist)*uKey.w; vec3 dn=vec3(0.); hu=0.; cv=0.;
    if(wx>.02){ vec4 a=textureLod(tQ,ux*.031,l0), b=textureLod(tQ,ux*.101+.31,l1); a.w=mix(a.w,clamp(a.w*2.1-.12,0.,1.),nr*.85); b.w=mix(b.w,clamp(b.w*1.7-.10,0.,1.),nr*.7); vec2 q=(a.xy-.5)*2.+(b.xy-.5)*(1.3+.6*nr); float h3=mix(a.z*.70+b.z*.30,a.z*.50+b.z*.50,nr), c3=a.w*(.40+.68*b.w); if(nr>0.){ vec4 e=textureLod(tQ,ux*.317+.71,l1+1.65); q+=(e.xy-.5)*1.5*nr; h3+=(e.z-.5)*.30*nr; c3*=mix(1.,.46+.70*e.w,nr); } dn+=wx*vec3(0.,-q.y,q.x); hu+=wx*h3; cv+=wx*c3; }
    if(wx<.98){ vec4 a=textureLod(tQ,uz*.031+.47,l0), b=textureLod(tQ,uz*.101+.13,l1); a.w=mix(a.w,clamp(a.w*2.1-.12,0.,1.),nr*.85); b.w=mix(b.w,clamp(b.w*1.7-.10,0.,1.),nr*.7); vec2 q=(a.xy-.5)*2.+(b.xy-.5)*(1.3+.6*nr); float h3=mix(a.z*.70+b.z*.30,a.z*.50+b.z*.50,nr), c3=a.w*(.40+.68*b.w); if(nr>0.){ vec4 e=textureLod(tQ,uz*.317+.37,l1+1.65); q+=(e.xy-.5)*1.5*nr; h3+=(e.z-.5)*.30*nr; c3*=mix(1.,.46+.70*e.w,nr); } dn+=(1.-wx)*vec3(q.x,-q.y,0.); hu+=(1.-wx)*h3; cv+=(1.-wx)*c3; }
    hu=mix(.5,hu,slo); cv=mix(.80,cv,slo); n=normalize(n+dn*.90*slo);
  }
  /* 光 */
  float eL=uL.w, shd=smoothstep(g.b*3.-.07,g.b*3.+.10,eL), ao=smoothstep(.05,.85,g.a);
  float ndl=dot(n,uL.xyz), lit=smoothstep(-.10,.86,ndl)*shd*(1.-.14*st.g), gap=smoothstep(.60,.10,cv)*slo;
  float crease=smoothstep(.47,.16,mk.g), ridge=smoothstep(.53,.82,mk.g);
  float t=mk.a*.96+(n2.r-.5)*.15+(vN1.x-.5)*.26+(st.b-.38*slo)*.30;
  /* 墨山：峰顶浓、山脚虚 */
  float tone=.05+.40*smoothstep(.10,1.,t)*(.42+.58*(1.-lit))+.24*(1.-lit)*smoothstep(-.1,.35,t)+.44*crease*smoothstep(.02,.3,t)+st.r*(.30+.26*(1.-lit))+.16*(1.-ao)+.06*st.b*slo+.62*gap+.10*slo*(1.-lit);
  tone=mix(tone,tone*.30,smoothstep(.16,-.10,t)); tone+=dt*.55*(.4+.6*smoothstep(-.05,.4,t));
  vec3 ptint=mix(vec3(1.),(uKey.rgb*.62+uAmb.rgb*.62),.55); vec3 ink=mix(uLp.rgb*ptint*(.93+.10*lit),uInk.rgb,clamp(tone,0.,.94));
  /* 青绿：山脚赭石，山腰石绿，峰头石青 */
  float sand=smoothstep(1.9,.35,float(vP.y)+(n2.r-.5)*2.6+(vN1.y-.5)*1.6); float t0=t-(st.b-.38*slo)*.20; vec3 c=mix(uOchre.rgb*.94,uGreen.rgb*.88+vec3(.08,.055,.01),smoothstep(-.17,.13,t0+fl*.06)); c=mix(c,vec3(.64,.68,.40),.34*smoothstep(.48,.80,vN1.x+(n2.r-.5)*.3)); c=mix(c,uOchre.rgb,sand*.80);
  c=mix(c,uGreen.rgb*.80,smoothstep(.20,.46,t)); vec3 cap=mix(uBlue.rgb*1.20+vec3(.035,.055,.07),uBlue.rgb*.74,smoothstep(.12,.80,st.b)); c=mix(c,cap,smoothstep(.44,.72,t));
  c=mix(c,mix(uGreen.rgb,uBlue.rgb,.5),.35*smoothstep(.55,.75,n2.r)*smoothstep(.0,.25,t));
  /* 平地：赭黄的沙土，长着一片一片的苔草 */
  { float gn=n2.r*.52+vN1.x*.70-.10; vec3 gd=mix(vec3(.800,.640,.385),vec3(.455,.560,.315),smoothstep(.34,.60,gn)); gd=mix(gd,vec3(.285,.470,.360),smoothstep(.56,.78,n2.g*.50+vN1.z*.62)*.62); gd=mix(gd,uOchre.rgb*1.02,sand*.7); gd*=.80+.40*dq.b; gd=mix(gd,gd*vec3(.58,.66,.62),dq.r*.42*fl); c=mix(c,gd*(.90+.20*n2.a),(1.-slo)*.88); }
  /* 矿物色：石青、青绿、石绿、赭石，一块一块压着长 */
  { float h2=hu-.20*smoothstep(.42,.86,t)+.10*smoothstep(.30,.0,t); vec3 te=mix(uBlue.rgb,uGreen.rgb,.55)*vec3(.80,1.,1.02), mn=mix(uBlue.rgb*1.02,te,smoothstep(.27,.41,h2)); mn=mix(mn,uGreen.rgb*1.04,smoothstep(.45,.58,h2)); mn=mix(mn,mix(uGreen.rgb,vec3(.78,.80,.56),.6),smoothstep(.64,.76,h2)*.6); mn=mix(mn,uOchre.rgb*.96,smoothstep(.78,.92,h2)*.85); c=mix(c,mn,slo*smoothstep(.0,.26,t)*.86); }
  c*=1.02-.20*st.b*slo+.16*(vN1.y-.5); c=mix(c,c*.46+uBlue.rgb*.05,crease*.72); c=mix(c,c*1.16+uGold.rgb*.05,ridge*.55*lit);
  vec3 lt=(uAmb.rgb*1.12+.10)*(.74+.26*n.y)*(.62+.38*ao)*1.10+uKey.rgb*lit*.62; lt*=mix(.80,1.,slo); lt=mix(lt,(uAmb.rgb*1.05+.06)*(.70+.30*n.y)*(.60+.40*ao)+uKey.rgb*lit*.88,slo); vec3 pc=c*lt*mix(1.,.30+.92*cv,slo); pc=mix(pc,pc*1.22+uKey.rgb*vec3(.055,.065,.045),slo*smoothstep(.70,.98,ndl)*shd*.7);
  /* 皴线：背光处是墨，受光处是泥金 */
  float ln=st.r*smoothstep(.02,.22,t+.1); pc=mix(pc,uInk.rgb*.62+pc*.24,ln*mix(.50,.26,lit)); pc=mix(pc,uInk.rgb*.55+pc*.16,gap*.72); pc+=uGold.rgb*uKey.rgb*(smoothstep(.35,.9,st.r)*.22+smoothstep(.80,.98,ndl)*smoothstep(.62,.86,cv)*slo*.20)*lit*lit;
  pc=mix(pc,mix(uGreen.rgb,uBlue.rgb,.45)*.34*lt,dt*.62);
  if(!ort){ float bk=pow(1.-ndv,3.)*pow(clamp(dot(-v,uSD.xyz)*.5+.5,0.,1.),5.); bk*=smoothstep(.10,.40,steep)*smoothstep(12.,60.,dist); pc+=uKey.rgb*bk*.26*(.35+.65*ao)*mix(uGold.rgb,uSunC.rgb,.35); ink+=uKey.rgb*bk*.08; }
  { float lm=max(pc.r,max(pc.g,pc.b)); pc/=1.+max(lm-.82,0.)*.80; }
  float shr=smoothstep(.62,.0,float(vP.y)+(n2.a-.5)*.5); vec3 sl=mix(uPap.rgb,uGold.rgb,.18); pc=mix(pc,sl*(uAmb.rgb*.55+uKey.rgb*.42),shr*.90); ink=mix(ink,uLp.rgb*ptint*.96,shr*.90);
  /* 墨与彩交界：水痕与碎金 */
  float m=blm(mk.r,vP.xz,tN), en=(n2.g-.5)*.30+(vN1.y-.5)*.45; if(m>.02&&m<.98){ vec4 n3=textureLod(tN,vP.xz*.155,max(0.,ld-1.)); en+=(n3.g-.5)*.42+(n3.a-.5)*.30+(st.b-.38*slo)*.40; } float e=m+en*(1.-abs(2.*m-1.)), k=smoothstep(.43,.53,e), rim=smoothstep(.35,.45,e)*(1.-smoothstep(.46,.62,e));
  vec3 col=mix(ink,pc,k); col=mix(col,uBlue.rgb*.42+uGreen.rgb*.08,rim*.42); col+=uGold.rgb*rim*k*(.55+.45*sin(uE.w*6.+n2.a*20.))*.66;
  highp float pr=abs(distance(vec2(vP.x,-vP.z),uPul.xy)-uPul.z); col+=uGold.rgb*smoothstep(2.4,0.,float(pr))*step(.1,uPul.z)*.46;
  if(uShd.z>.05){ vec2 sd=vec2(vP.x-uShd.x,-vP.z-uShd.y); float se=length(sd*vec2(1.,2.3))/uShd.z; col*=1.-.42*smoothstep(1.1,.30,se); }
  col=col*vF.a+vF.rgb;
  if(uPul.w>.5&&!ort&&vP.y<uPul.w+6.){ vec4 s=sea(vP,tT,tM); col=mix(col,s.rgb,s.a); }
  if(ort){ float ed=smoothstep(.16,.62,smoothstep(80.,58.,abs(float(vP.x))+(vP.x<0.? 0.:4.))+(n2.r-.5)*.5); col=mix(mix(uFog.rgb,uPap.rgb,.6),col,ed); o=vec4(col,ed); return; }
  o=vec4(col,1.);
}`;
  /* 倒影里的山：逐顶点着色就够 */
  S.trVS = `
layout(location=0) in vec3 aP; layout(location=1) in vec4 iO; uniform highp sampler2D tH; uniform sampler2D tN,tG,tM; out vec3 vC;
` + FOG + BLM + `
void main(){
  vec2 g=iO.xy+aP.xy; ivec2 z=textureSize(tH,0)-1; float h=max(texelFetch(tH,clamp(ivec2(g+.5),ivec2(0),z),0).r,0.); vec3 w=vec3(g.x-80.,h,-g.y);
  vec2 uv=(g+.5)*uMs.xy; vec4 a=textureLod(tG,uv,0.), mk=textureLod(tM,uv,0.); vec3 n; n.xz=a.xy*2.-1.; n.y=sqrt(max(.03,1.-dot(n.xz,n.xz)));
  float shd=smoothstep(a.b*3.-.07,a.b*3.+.10,uL.w), lit=smoothstep(-.1,.8,dot(n,uL.xyz))*shd, cr=smoothstep(.47,.16,mk.g), t=mk.a;
  vec3 ink=mix(uLp.rgb,uInk.rgb,clamp(.08+.42*t*(.4+.6*(1.-lit))+.24*(1.-lit)+.3*cr,0.,.9));
  vec3 c=mix(uOchre.rgb,uGreen.rgb,smoothstep(.0,.2,t)); c=mix(c,uBlue.rgb,smoothstep(.45,.78,t)); c*=(uAmb.rgb*.95+uKey.rgb*lit)*(1.-.4*cr);
  vec4 f=fogV(w,tN); vC=mix(ink,c,smoothstep(.40,.56,blm(mk.r,w.xz,tN)))*f.a+f.rgb; gl_Position=uVP*vec4(w,1.);
}`;
  S.trFS = `in vec3 vC; out vec4 o; void main(){ o=vec4(vC,1.); }`;
  /* —— 水 —— */
  S.waVS = `
layout(location=0) in vec2 aP; uniform vec2 uS; uniform sampler2D tN; out highp vec3 vP; out vec4 vF;
` + FOG + `
void main(){ vec3 w=vec3(aP.x,0.,-mix(uS.x,uS.y,aP.y*aP.y*.55+aP.y*.45)); vP=w; vF=fogV(w,tN); gl_Position=uVP*vec4(w,1.); }`;
  S.waFS = `
in highp vec3 vP; in vec4 vF; uniform sampler2D tM,tN,tT,tR; out vec4 o;
` + BLM + `
void main(){
  highp vec2 uv=vec2(vP.x+80.5,.5-vP.z)*uMs.xy; vec4 mk=texture(tM,uv); float hs=(mk.b-.5)*6., T=float(mod(uE.w,512.)); bool ort=uBlue.w>.5;
  highp vec3 ev=uE.xyz-vP; highp float ds=length(ev); vec3 v=ort? vec3(-.76,.64,0.):vec3(ev/ds); float dist=ort? 90.:float(min(ds,800.));
  highp vec2 q1=vP.xz*.027+vec2(T*.009,T*.014), q2=vP.xz*.094-vec2(T*.024,-T*.018); vec2 w1=texture(tN,q1).rg-.5, w2=texture(tN,q2).ga-.5;
  vec2 rp=(w1*1.5+w2)*smoothstep(320.,24.,dist); vec3 wn=normalize(vec3(rp.x*.13,1.,rp.y*.13));
  float ndv=clamp(v.y,0.,1.), fr=ort? .28:.20+.76*pow(1.-ndv,2.4);
  vec2 su=gl_FragCoord.xy*uMs.zw+rp*vec2(.030,.075)*(.35+.65*smoothstep(8.,70.,dist)); vec3 rf=ort? mix(uFog.rgb,uPap.rgb,.5):texture(tR,clamp(su,.002,.998)).rgb;
  float dep=clamp(-hs/2.6,0.,1.), wl=texture(tT,vP.xz*vec2(.050,.115)+rp*.02).b*smoothstep(150.,30.,dist), sh=smoothstep(-.80,-.04,hs+(w2.x)*.55), lp=smoothstep(.10,.0,abs(fract(hs*1.1+T*.10+w2.y*.5)-.5))*smoothstep(-2.2,-.5,hs)*(1.-sh);
  vec3 a=mix(uLp.rgb*mix(vec3(1.),(uKey.rgb*.62+uAmb.rgb*.62),.55),uInk.rgb,.10+.20*dep); { float gr=dot(rf,vec3(.3,.59,.11)); a=mix(a,mix(vec3(gr),rf,.45)*.98,min(.92,.40+.62*fr)); a*=mix(1.,.90,uSunC.w); } a=mix(a,uInk.rgb,wl*.34); a=mix(a,uLp.rgb*mix(vec3(1.),(uKey.rgb*.62+uAmb.rgb*.62),.55)*.96,sh*.92); a=mix(a,uInk.rgb,lp*.22);
  vec3 b=mix(uGreen.rgb*.80,uBlue.rgb*.80,.22+.64*dep)*(uAmb.rgb*.78+uKey.rgb*.52); b=mix(b,rf*mix(vec3(.84,.95,1.),vec3(1.),.4),fr); b=mix(b,uPap.rgb*uKey.rgb*.9,wl*.30); b=mix(b,mix(uPap.rgb,uGold.rgb,.18)*(uAmb.rgb*.55+uKey.rgb*.42),sh*.92); b=mix(b,uPap.rgb*uKey.rgb*.9,lp*.34);
  if(!ort){ vec3 rd=reflect(-v,normalize(vec3(rp.x*.30,1.,rp.y*.30))); float sd=clamp(dot(rd,uSD.xyz),0.,1.), gl=smoothstep(.55,.78,texture(tN,vP.xz*.31+T*.041).a); b+=uKey.rgb*mix(uSunC.rgb,vec3(1.,.93,.80),.45)*(pow(sd,120.)*.40+pow(sd,30.)*gl*.34); a+=uKey.rgb*uSunC.rgb*(pow(sd,90.)*.22+pow(sd,26.)*gl*.14); }
  float m=blm(mk.r,vP.xz,tN), e=m+(w1.x*1.1+w2.y*.4)*(1.-abs(2.*m-1.)), k=smoothstep(.42,.53,e), rim=smoothstep(.33,.44,e)*(1.-smoothstep(.46,.70,e));
  vec3 col=mix(a,b,k); col+=uGold.rgb*rim*k*.40; highp float pr=abs(distance(vec2(vP.x,-vP.z),uPul.xy)-uPul.z); col+=uGold.rgb*smoothstep(2.4,0.,float(pr))*step(.1,uPul.z)*.46;
  if(uShd.z>.05){ vec2 sd=vec2(vP.x-uShd.x,-vP.z-uShd.y); float se=length(sd*vec2(1.,2.3))/uShd.z; col*=1.-.22*smoothstep(1.1,.30,se); }
  col=col*vF.a+vF.rgb; if(ort){ float ed=smoothstep(80.,58.,abs(float(vP.x))), wv=texture(tT,vP.xz*vec2(.030,.060)+w1.xy*.02).b; col=mix(mix(uFog.rgb,uPap.rgb,.6),mix(uPap.rgb*.90,uBlue.rgb,.16+.42*dep),k); col=mix(col,uBlue.rgb*.72,smoothstep(.30,.70,wv)*.42*k); col=mix(mix(uFog.rgb,uPap.rgb,.6),col,ed*(.30+.70*k)); o=vec4(col,0.); return; }
  o=vec4(col,1.);
}`;
  /* —— 天：只画没被挡住的地方 —— */
  S.skVS = `layout(location=0) in vec2 aP; out highp vec3 vD; void main(){ vec4 a=uIV*vec4(aP,-1.,1.),b=uIV*vec4(aP,1.,1.); vD=b.xyz/b.w-a.xyz/a.w; gl_Position=vec4(aP,1.,1.); }`;
  S.skFS = `
in highp vec3 vD; uniform sampler2D tN,tY,tS,tT,tM,tQ; uniform highp sampler2D tP; out vec4 o;
` + SEA + `
void main(){
  highp vec3 d=normalize(vD); float nt=uPap.w;
  if(uBlue.w>.5){ o=vec4(mix(uFog.rgb,uPap.rgb,.6),0.); return; }
  highp float el=d.y/max(length(d.xz),.001), az=atan(d.x,-d.z);
  vec3 c=mix(uPap2.rgb,uPap.rgb,smoothstep(-.05,.72,float(el))); highp vec2 ds=vec2(az,el)-uSun.xy; float sd=float(length(ds)), r=uSun.z;
  float mo=uSunC.w; c*=mix(.93,1.,nt); c=mix(c,c*uSunC.rgb*1.20+uSunC.rgb*.10,exp(-sd*sd*8.)*mix(.60,.30,nt)*(1.-.9*mo)); c+=uSunC.rgb*exp(-sd*10.)*mix(.15,.16,nt)*(1.-.8*mo);
  if(nt>.02&&uRt.w<.5){ highp vec2 sg=vec2(az,el)*52.; highp vec2 si=floor(sg); highp vec3 h3=fract(vec3(si.xyx)*vec3(.1031,.1030,.0973)); h3+=dot(h3,h3.yzx+33.33); vec4 sr=vec4(fract((h3.xxy+h3.yzz)*h3.zyx),0.); float sv=smoothstep(.055+.10*sr.z*sr.z,.0,float(length(fract(sg)-.5-(sr.xy-.5)*.8)))*step(.62,fract(sr.x*7.3+sr.y*3.1)); c+=vec3(1.,.95,.82)*sv*nt*smoothstep(.10,.45,float(el))*(.6+.4*sin(uE.w*2.+sr.r*40.))*1.3; }
  float disc=smoothstep(r+.0022,r-.0022,sd), cr=texture(tN,vec2(az,el)*.9).r; c=mix(c,mix(mix(mix(uSunC.rgb,vec3(1.,.95,.80),.74)*(1.05+.08*cr),vec3(.80,.125,.075)*(.94+.14*cr),mo),uSunC.rgb*(1.02-.20*smoothstep(.45,.75,texture(tN,ds*2.1+.2).r)),nt),disc*.97);
  /* 云：一层大片、一层丝缕，朝太阳的边缘透亮 */
  highp vec2 cu=vec2(az*.34+uE.w*.0011,.92-el*.62); vec2 s1=texture(tY,cu).rg, s2=texture(tY,cu*vec2(2.3,1.9)+vec2(uE.w*.0009,.3)).rg; float cl=s1.r*.74+s2.g*.30+s2.r*.10, band=smoothstep(.03,.22,float(el))*smoothstep(1.5,.55,float(el));
  float cs=smoothstep(.53,.80,cl)*band, thin=smoothstep(.46,.58,cl)*(1.-smoothstep(.60,.84,cl))*band; vec3 cc=mix(uFog.rgb*.97,uPap2.rgb*.88,.45*smoothstep(.64,.92,cl)); cc=mix(cc,uPap2.rgb*1.35+.04,nt*.75); c=mix(c,cc,cs*.80); c+=uSunC.rgb*(thin*.55+cs*.18)*exp(-sd*2.5)*(1.-disc)*(1.-mo);
  /* 远山四层 */
  float pg=smoothstep(0.,1.,max(uOchre.w*1.35,uGreen.w));
  for(int i=0;i<4;i++){
    float f=float(i); highp float x=az*(.40+.055*f)+f*.31+uE.x*.00030*(f+1.); float hk=texture(tP,vec2(x,(f+.5)*.25)).r*(1.-.16*f)+.012-.010*f; float dd=hk-float(el), in1=smoothstep(0.,.0022,dd);
    if(in1>.0){
      /* 每一层都是画出来的：棱面受光，山头石青、山腰石绿，山脚化进雾里 */
      float hg=clamp(dd/max(float(hk)+.03,.05),0.,1.), bd=1.-smoothstep(.02,.92,hg); vec4 rq=texture(tQ,vec2(x*(8.4-f*1.1)+f*.37,dd*(5.6-f*.6)+x*.7+f*.21),-.5); float rl=(rq.x-.5)*1.25-(rq.y-.5)*.8;
      vec3 ik=mix(uPap.rgb*1.01,uInk.rgb,clamp((.10+.115*f)+(.16+.09*f)*(1.-hg)-rl*(.34+.10*f)+(1.-rq.w)*(.16+.12*f),.0,.92));
      vec3 mc=mix(uBlue.rgb,uGreen.rgb,smoothstep(.30,.62,rq.z*.75+hg*.55)); mc=mix(mc,uOchre.rgb,smoothstep(.50,.95,hg)*.45); mc*=(uAmb.rgb*.95+uKey.rgb*.42)*(.80+rl*.75)*(.45+.66*rq.w); mc=mix(mc,mix(uFog.rgb,uPap.rgb,.5),.40-.115*f);
      vec3 cc2=mix(ik,mc,pg); c=mix(c,cc2,clamp(in1*smoothstep(0.,.62,bd),0.,1.)*mix(.985,.99,pg));
      float ed=smoothstep(.0050,.0004,abs(dd-.0015)); c+=uSunC.rgb*ed*exp(-sd*3.2)*.40*(1.-mo); c=mix(c,uGold.rgb*(.55+.45*uKey.rgb),ed*pg*.60); c=mix(c,uInk.rgb,ed*(1.-pg)*(.22+.13*f)); c=mix(c,mix(uFog.rgb,uPap2.rgb,.3),in1*smoothstep(.45,1.,hg)*.16*(4.-f)*.5);
    }
  }
  vec3 far=mix(uFog.rgb,uPap2.rgb,.25)*.97; vec3 fg=mix(far,far*uSunC.rgb*1.24+.07,exp(-sd*2.)*.55*(1.-nt*.6)); c=mix(c,fg,smoothstep(.060,-.045,float(el)+(cl-.5)*.09)*.95);
  if(uPul.w>.5&&d.y<-.002){ highp vec3 p=uE.xyz+d*min((uE.y-uPul.w+4.)/-d.y,1500.); if(p.y<uPul.w+1.){ vec4 s=sea(p,tT,tM); c=mix(c,s.rgb,s.a*smoothstep(.0,-.02,float(d.y))); } }
  o=vec4(c,1.);
}`;
  /* —— 草木：一张张画好的树，始终正对着人 —— */
  S.flVS = `
layout(location=0) in vec2 aP; layout(location=1) in vec4 iP; layout(location=2) in vec4 iU; layout(location=3) in vec4 iS;
uniform sampler2D tM,tN; uniform vec2 uCut; out vec2 vU; out vec4 vF; out vec4 vL;
` + FOG + BLM + `
void main(){
  /* iS：宽、根的位置、随机、受光；iP.w 高 */
  vec3 b=vec3(iP.xy,-iP.z); if(uBlue.w>.5) b.y*=smoothstep(-80.,-54.,b.x); float m=blm(textureLod(tM,vec2(b.x+80.5,-b.z+.5)*uMs.xy,0.).r,b.xz,tN), bd=step(1.5,iS.w); m=max(m,bd);
  float g=clamp((m-.35)/.65,0.,1.); g=1.+2.4*pow(g-1.,3.)+1.4*pow(g-1.,2.); float w=abs(iS.x), fx=sign(iS.x), D=distance(uE.xyz,b+vec3(0.,1.,0.));
  float s=mix(.80,1.,g); if(uBlue.w>.5) s*=1.9*smoothstep(76.,70.,abs(b.x)); else s*=smoothstep(4.5,11.,D)*smoothstep(uCut.y,uCut.y*.86,D);
  float x=(aP.x-iS.y)*fx*w*s, y=aP.y*iP.w*s; x+=(1.-bd)*(sin(uE.w*1.5+b.x*.7+b.z*.5)*.022+sin(uE.w*3.7+b.x)*.008)*y*step(uCut.x,.5)+(1.-bd)*(sin(uE.w*2.1+b.x*.9+b.z)*.09)*y*step(.5,uCut.x);
  vec3 p=b+uRt.xyz*x+vec3(0.,y,0.); vU=vec2(mix(iU.x,iU.z,aP.x),mix(iU.w,iU.y,aP.y)); vF=fogV(p,tN);
  vL=vec4(smoothstep(.40,.60,m),iS.w>0.? 1.:.52,aP.y,iS.z); gl_Position=uVP*vec4(p,1.);
}`;
  S.flFS = `
in vec2 vU; in vec4 vF; in vec4 vL; uniform sampler2D tA; out vec4 o;
void main(){
  vec4 t=texture(tA,vU,-.6); if(t.a<.10) discard; vec3 c=t.rgb/t.a; float l=dot(c,vec3(.30,.55,.15));
  vec3 ink=mix(uLp.rgb*(uKey.rgb*.5+uAmb.rgb*.55),uInk.rgb,clamp(.98-l*1.05,.04,.95));
  vec3 lt=uAmb.rgb*(.72+.30*vL.z)+uKey.rgb*vL.y*(.52+.40*vL.z); vec3 pc=c*lt*1.02+c*c*uSunC.rgb*vL.z*.10; pc*=.93+.14*vL.w;
  { float lm=max(pc.r,max(pc.g,pc.b)); pc/=1.+max(lm-.78,0.)*.85; } vec3 q=mix(ink,pc,vL.x)*vF.a+vF.rgb; o=vec4(q*t.a,t.a);
}`;
  /* —— 楼阁、小舟 —— */
  S.objVS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 iP; layout(location=4) in vec4 iR;
uniform sampler2D tM,tN; out vec3 vN; out vec4 vC; out float vM; out highp vec3 vW; out vec4 vF;
` + FOG + BLM + `
void main(){
  float m=blm(textureLod(tM,vec2(iP.x+80.5,iP.z+.5)*uMs.xy,0.).r,vec2(iP.x,-iP.z),tN); m=max(m,step(.5,iR.w)); float g=clamp((m-.35)/.65,0.,1.); g=1.+2.4*pow(g-1.,3.)+1.4*pow(g-1.,2.); float s=iP.w*mix(iR.z,1.,g); if(uBlue.w>.5) s*=1.7;
  float c=cos(iR.x),q=sin(iR.x); vec3 p=aP*s; p=vec3(p.x*c+p.z*q,p.y,-p.x*q+p.z*c); vec3 n=vec3(aN.x*c+aN.z*q,aN.y,-aN.x*q+aN.z*c), w=p+vec3(iP.x,uBlue.w>.5? iP.y*smoothstep(-80.,-54.,iP.x):iP.y,-iP.z);
  vN=n; vC=aC; vM=max(smoothstep(.40,.60,m),step(.5,iR.w)); vW=w; vF=fogV(w,tN); if(iR.w>.5){ vF.rgb*=.55; vF.a=mix(vF.a,1.,.45); } gl_Position=uVP*vec4(w,1.);
}`;
  S.objFS = `
in vec3 vN; in vec4 vC; in float vM; in highp vec3 vW; in vec4 vF; uniform sampler2D tN; out vec4 o;
void main(){
  vec3 n=normalize(vN); float ndl=dot(n,uL.xyz), l=ndl*.5+.5, lit=clamp(ndl*.8+.2,0.,1.); float a=vC.a; vec3 em=vec3(0.), c=vC.rgb; if(a>2.5&&a<3.5) em=vec3(1.6,.95,.38)*(.10+.95*uPap.w); if(a>4.5){ highp float rx=vW.x*1.55, ry=vW.y*1.7; float fw=clamp(float(fwidth(rx))*1.6,0.,1.), g1=abs(float(fract(rx))-.5)*2., g2=float(fract(ry)); c*=mix(mix(.42,1.30,smoothstep(.18,.80,g1)),.88,fw); c*=mix(1.,.72,smoothstep(.70,.98,g2)*(1.-fw)); c+=vec3(.10,.13,.12)*smoothstep(.72,.98,g1)*(1.-fw); }
  vec3 v=normalize(vec3(uE.xyz-vW)); float bk=pow(1.-clamp(dot(n,v),0.,1.),2.)*pow(clamp(dot(-v,uSD.xyz)*.5+.5,0.,1.),4.);
  c=c*(uAmb.rgb*(.62+.38*n.y)+uKey.rgb*lit*1.05)+uKey.rgb*bk*c*.7+em; float tone=a>2.5&&a<3.5? .15:.18+.50*(1.-l)*(1.4-dot(vC.rgb,vec3(.333)))+.30*(1.-dot(vC.rgb,vec3(.333)));
  vec3 ink=mix(uLp.rgb*(uKey.rgb*.5+uAmb.rgb*.55),uInk.rgb,clamp(tone,0.,.9)); o=vec4(mix(ink,c,vM)*vF.a+vF.rgb,1.);
}`;
  /* —— 仙鹤 —— */
  S.crVS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aW;
layout(location=4) in vec4 i0; layout(location=5) in vec4 i1; layout(location=6) in vec4 i2; layout(location=7) in vec4 i3; layout(location=8) in vec4 iA; layout(location=9) in vec4 iB;
uniform sampler2D tN; out vec3 vN; out vec4 vC; out highp vec3 vW; out vec4 vF; out vec3 vK;
` + FOG + `
void main(){
  vec3 p=aP; float w=abs(aW), sd=sign(aW), am=iA.y, sp=iA.z, a1=sin(iA.x)*am, a2=sin(iA.x-1.25)*am;
  p.y+=w*(a1*1.25+.16)+w*w*(a2*1.5-.05); p.x*=1.-.10*w*abs(a1)-(.06+.34*(1.-sp))*w*(1.-sp); p.z+=w*w*.75*(1.-sp)+w*a2*.18;
  mat4 M=mat4(i0,i1,i2,i3); vec3 n=normalize(aN+vec3(-sd*(a1+a2*w)*.9*step(.01,w),0.,0.)); vC=vec4(aC,w); vN=mat3(M)*n; vec4 q=M*vec4(p,1.); vW=q.xyz; vF=fogV(q.xyz,tN); vK=vec3(iA.w,iB.xy); gl_Position=uVP*q;
}`;
  S.crFS = `
in vec3 vN; in vec4 vC; in highp vec3 vW; in vec4 vF; in vec3 vK; out vec4 o;
void main(){
  vec3 n=normalize(vN), v=normalize(vec3(uE.xyz-vW)); float fc=dot(n,v); if(fc<0.) n=-n; fc=abs(fc);
  float l=clamp(dot(n,uL.xyz)*.5+.5,0.,1.), sb=pow(clamp(dot(-v,uSD.xyz)*.5+.5,0.,1.),4.), wt=smoothstep(.25,.75,dot(vC.rgb,vec3(.333)));
  vec3 lg=mix((uAmb.rgb*1.05+.06)+uKey.rgb*l*l*.62,vec3(.64+.36*l),.36); float bk=pow(1.-fc,2.2);
  vec3 c=pow(vC.rgb,vec3(1.5))*lg*.98+uKey.rgb*mix(uSunC.rgb,vec3(1.),.35)*(bk*.55*sb+wt*sb*.10*vC.a);
  vec3 g=mix(uPap.rgb,uInk.rgb,clamp(.62-.45*dot(vC.rgb,vec3(.333))+.25*(1.-l),0.,1.)); c=mix(c,g,vK.x);
  c=mix(c,vec3(.045,.04,.06)*(.6+l)+vec3(.5,.05,.03)*step(.7,vC.r)*step(vC.g,.4)+uKey.rgb*bk*.14,vK.z); c=mix(c,vec3(1.25,1.10,.80),vK.y);
  o=vec4(c*vF.a+vF.rgb,.55);
}`;
  /* —— 龙：脊线由脚本先算好 40 节，顶点只做一次插值；画法是一根根刻线 —— */
  S.drVS = `
layout(location=0) in vec4 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
uniform highp vec4 uDF[120]; uniform mat4 uHd; uniform float uJaw,uDP0,uSc; uniform sampler2D tN;
out vec3 vN; out highp vec3 vW; out highp vec2 vH; out vec4 vC; out float vM; out vec4 vF;
` + FOG + `
void main(){
  vec3 w,n,q=aP.yzw,m=aN; float k=aC.w, sd=aC.z, j=step(1.5,sd), t=aC.y; sd-=2.*j;
  if(k>5.5&&k<6.5) q+=vec3(sin(uE.w*2.6-t*4.2+sd*9.)*.50,sin(uE.w*3.1-t*4.6+sd*6.28)*.44+sin(uE.w*5.3-t*7.+sd*12.)*.12,0.)*t*t;
  if(k>7.5&&k<8.5) q+=vec3(sin(uE.w*1.9-t*4.+sd*3.)*.8,sin(uE.w*2.3-t*5.+sd*6.)*1.1,0.)*t*t;
  if(aP.x<0.){
    if(j>.5){ float c=cos(uJaw),s=sin(uJaw); vec3 h=vec3(0.,-.1,-.1); q-=h; q=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c)+h; m=vec3(m.x,m.y*c-m.z*s,m.y*s+m.z*c); }
    w=(uHd*vec4(q,1.)).xyz; n=mat3(uHd)*m; vM=uDP0;
  } else {
    float f=clamp(aP.x,0.,1.)*39.; int i=int(min(f,38.)); float u=f-float(i); vec4 A=mix(uDF[i*3],uDF[i*3+3],u); vec3 r=normalize(mix(uDF[i*3+1].xyz,uDF[i*3+4].xyz,u)), U=normalize(mix(uDF[i*3+2].xyz,uDF[i*3+5].xyz,u)), T=cross(U,r);
    if(k>3.5&&k<4.5||k>8.5){ float s=sin(uE.w*2.4+aP.x*22.); q.z+=s*.16*(-q.y); }
    q*=uSc; w=A.xyz+r*q.x+U*q.y+T*q.z; n=r*m.x+U*m.y+T*m.z; vM=A.w;
  }
  vN=n; vW=w; vH=vec2(aC.x,aP.x); vC=vec4(aC.y,sd,aP.w,k); vF=fogV(w,tN); vF.rgb*=.72; vF.a=mix(vF.a,1.,.28); gl_Position=uVP*vec4(w,1.);
}`;
  S.drFS = `
in vec3 vN; in highp vec3 vW; in highp vec2 vH; in vec4 vC; in float vM; in vec4 vF; uniform float uEyeG,uLive; uniform highp float uDen; uniform sampler2D tN; out vec4 o;
/* 刻线：沿走线排开，疏密随远近换档，粗细随明暗 */
float ln(highp float h,float t){
  highp float g=clamp(fwidth(h),1e-5,.5); highp float lq=-log2(g*uDen), k0=floor(lq); float f=float(lq-k0); highp float s=exp2(k0);
  float c0=abs(float(fract(h*s))-.5)*2., c1=abs(float(fract(h*s*2.))-.5)*2., a0=clamp(float(g*s)*2.2,.02,.9), a1=clamp(float(g*s)*4.4,.02,.9);
  return mix(clamp((c0-1.+t)/a0+.5,0.,1.),clamp((c1-1.+t)/a1+.5,0.,1.),f);
}
void main(){
  vec3 n=normalize(vN), v=normalize(vec3(uE.xyz-vW)); if(dot(n,v)<0.) n=-n; float k=vC.w, ndv=clamp(dot(n,v),0.,1.);
  vec3 L=normalize(v*.52+vec3(0.,.72,0.)-uRt.xyz*.50); float l=clamp(dot(n,L)*.5+.5,0.,1.), nz=texture(tN,vW.xy*.09+vW.z*.05).g;
  float ao=vC.x, li=0., lc=0., gd=0.; vec3 c=vec3(1.,.95,.84), kl=uBlue.rgb*.20+vec3(.01,.02,.03);
  float tone=1.-clamp(l*1.10-.05,0.,1.)*(.30+.70*ao); tone=clamp(tone*1.15-.10,0.,1.);
  if(k<.5){ /* 身：黑鳞白边 */
    float a=vC.x, sa=sin(a*6.2832), belly=smoothstep(-.42,-.66,sa); highp vec2 q=vec2(vH.y*92.,a*14.); highp float rw=floor(q.x); float fw=clamp(float(fwidth(q.x))*1.1,.02,.6); q.y+=.5*mod(rw,2.); vec2 f=vec2(fract(q.x),fract(q.y)-.5); float d=length(vec2(f.x*.95,f.y*1.15)), sc=smoothstep(.76,.92,d), ed=smoothstep(.66-fw,.77,d)*(1.-sc), far=smoothstep(.10,.34,fw);
    float il=smoothstep(.30,.16,abs(fract(f.y*7.)-.5))*smoothstep(.10,.62,d)*(1.-sc)*l*l*(1.-far); li=1.-max(ed*mix(.96,.62,far),il*.62); float bt=1.-clamp(l*1.15,0.,1.)*.8, bb=max(smoothstep(.80,.95,abs(float(fract(vH.y*50.))-.5)*2.),ln(vH.y*39.,bt*.8)); li=mix(li,bb,belly);
    c=mix(uBlue.rgb*1.18+.02,uGreen.rgb*1.12,smoothstep(-.35,.65,sa)*.8+.25*nz)*(.74+.42*f.x); c=mix(c,mix(vec3(.96,.86,.62),uGold.rgb*.95,.3+.4*nz),belly); lc=mix(sc*.62+il*.18,bb*.55,belly); gd=ed*(1.-belly)*.9;
  } else if(k<1.5){ li=max(ln(vH.x,clamp(tone*.92+.03,0.,1.)),smoothstep(.80,.92,tone)); c=mix(uBlue.rgb*1.05,uGreen.rgb*1.16,clamp(smoothstep(-.7,.8,n.y)*.80+.3*nz,0.,1.)); c=mix(c,uGold.rgb*1.02,smoothstep(.72,1.,ao)*.34); lc=li*.80; }
  else if(k<2.5){ li=max(ln(vH.x,clamp(tone*.92,0.,1.))*clamp(tone*1.7-.42,0.,1.),smoothstep(.86,.98,tone)); c=mix(vec3(.82,.55,.28),vec3(1.,.93,.74),smoothstep(0.,6.,float(vH.x))); lc=li*.7; kl=vec3(.36,.19,.09); }
  else if(k<3.5){ li=smoothstep(.62,.12,l)*.38; lc=li*.6; kl=vec3(.40,.26,.16); }
  else if(k<4.5){ li=1.-ln(vH.x,clamp(l*1.30-.40,0.,1.)*(.45+.55*ao)); c=mix(uBlue.rgb*1.05,uGreen.rgb*1.10,smoothstep(-.5,.7,n.y)*.8+.2*nz); lc=ln(vH.x,clamp(tone*.92+.05,0.,1.))*.78; gd=smoothstep(.80,.98,ao)*l*.25; }
  else if(k<5.5){ c=vec3(.80,.16,.11); lc=smoothstep(.75,.2,l)*.6; kl=vec3(.22,.02,.03); }
  else if(k<6.5){ float t=vC.x, t2=clamp(1.05-l*1.05+.55*(1.-clamp(.25+1.1*t,0.,1.)),0.,1.); highp float a=vH.x*3.5+.25*sin(t*9.+vH.x*2.); float g=clamp(float(fwidth(a)),1e-4,.45), cc=abs(float(fract(a))-.5)*2.; float l3=clamp((cc-1.+clamp(.22+t2*.62,0.,.95))/clamp(g*2.2,.02,.9)+.5,0.,1.); li=max(max(l3,smoothstep(.80,.92,abs(float(vH.x)))),smoothstep(.80,.95,t2)); c=mix(vec3(.66,.10,.06),vec3(.96,.40,.10),smoothstep(.0,.5,t)); c=mix(c,uGold.rgb*1.06,smoothstep(.45,1.,t)); lc=li*.74; kl=vec3(.30,.045,.035); }
  else if(k<7.5){ li=.0; }
  else if(k<8.5){ li=smoothstep(.55,.12,l)*.45; c=uGold.rgb*1.05; lc=li*.7; kl=vec3(.36,.16,.06); }
  else { li=1.-smoothstep(.74,.90,l)*.78; c=vec3(.16,.10,.09)+uGold.rgb*smoothstep(.70,.92,l)*.75; }
  float sb=pow(clamp(dot(-v,uSD.xyz)*.5+.5,0.,1.),3.), bk=pow(1.-ndv,3.);
  vec3 pt=mix(vec3(1.),uKey.rgb*.62+uAmb.rgb*.62,.42), pa=vec3(.975,.950,.890)*pt*(.84+.18*l), ik=mix(uInk.rgb*.34,vec3(.055,.045,.055),.5); vec3 ink=mix(pa,ik,clamp(li,0.,1.)); if(k>4.5&&k<5.5) ink=vec3(.46,.07,.055)*(.30+.85*l)*pt;
  vec3 lt=uAmb.rgb*.95+uKey.rgb*smoothstep(.20,.98,l)*.62; if(k>5.5&&k<8.5||k>2.5&&k<3.5) lt=lt*.55+vec3(.50,.49,.46); vec3 cc=mix(c,kl,clamp(lc,0.,1.))*lt; cc=mix(cc,uGold.rgb*(.42+.78*l)*lt,gd); cc+=uKey.rgb*uGold.rgb*bk*(.10+.24*sb)+uGold.rgb*uLive*(.02+.10*gd+.08*bk);
  float e=smoothstep(.36,.62,vM+(nz-.5)*.5*(1.-abs(2.*vM-1.))); vec3 col=mix(ink,cc,e); col+=uGold.rgb*smoothstep(.25,.5,vM)*(1.-smoothstep(.5,.85,vM))*.8;
  if(k>6.5&&k<7.5){ float ir=smoothstep(.62,.80,vC.y*0.+vC.z*0.+max(0.,dot(n,normalize(v+vec3(0.,.05,0.))))), pu=smoothstep(.16,.09,abs(float(vH.x)))*smoothstep(.3,.6,ir); vec3 q=mix(vec3(.96,.52,.10),vec3(1.5,1.15,.35),ir); q=mix(q,vec3(.03,.01,.01),pu); col=mix(vec3(.98,.955,.90)*mix(vec3(1.),pt,.4)*(.80+.22*l),q,uEyeG); }
  o=vec4(col*vF.a+vF.rgb,1.);
}`;
  /* —— 卷云：绕着龙身，也遮住龙身 —— */
  S.clVS = `
layout(location=0) in vec2 aP; layout(location=1) in vec4 iP; layout(location=2) in vec4 iC; uniform vec3 uR,uU; uniform float uTf; uniform sampler2D tN; out vec2 vU; out vec3 vC; out vec2 vQ; out vec4 vF;
` + FOG + `
void main(){
  int k=int(iC.w+.5); vec4 r=k==0? vec4(0.,0.,.5,.45):k==1? vec4(.5,0.,.5,.6):k==2? vec4(0.,.45,.5,.4):vec4(.5,.6,.28125,.4); float asp=k==0? 1.7778:k==1? 1.3333:k==2? 2.:1.125, sg=sign(iC.x);
  vec3 w=iP.xyz+uR*aP.x*asp*iP.w*sg+uU*aP.y*iP.w; vU=r.xy+vec2(aP.x,-aP.y)*r.zw*.5+r.zw*.5; vC=vec3(abs(iC.x),iC.yz); vQ=aP; vF=fogV(iP.xyz,tN); vF.rgb*=.80; vF.a=mix(vF.a,1.,.20); if(uTf>.5) vF=vec4(0.,0.,0.,1.); gl_Position=uVP*vec4(w,1.);
}`;
  S.clFS = `
in vec2 vU; in vec3 vC; in vec2 vQ; in vec4 vF; uniform sampler2D tK; out vec4 o;
void main(){
  vec2 t=texture(tK,vU,-.7).rg; float a=t.g*vC.x; if(a<.01) discard; float l=smoothstep(.10,.92,t.r), up=.5+.5*vQ.y;
  vec3 pt=mix(vec3(1.),uKey.rgb*.62+uAmb.rgb*.62,.42), pa=vec3(.975,.950,.890)*pt*(.80+.18*up), ik=mix(uInk.rgb*.34,vec3(.055,.045,.055),.5);
  vec3 pc=mix(uAmb.rgb*vec3(1.02,1.02,1.05),vec3(1.,.98,.93),.62+.36*up)*(.90+.10*up), kc=mix(uBlue.rgb*.62,uGold.rgb*.85,up*.75);
  if(uBlue.w>.5){ pc=mix(vec3(.70,.83,.86),vec3(1.04,1.02,.97),clamp(.30+.62*up+.30*(l-.6),0.,1.)); kc=mix(uBlue.rgb*.80,uGold.rgb*.80,up*.85); } vec3 c=mix(mix(ik,pa,l),mix(kc,pc,l),vC.y); if(vC.z>.01){ vec3 dk=mix(vec3(1.15,.66,.42)*(.60+.50*up),mix(vec3(.022,.018,.028),vec3(.105,.040,.050),up),smoothstep(.10,.80,t.r)); c=mix(c,dk,vC.z); } c=c*vF.a+vF.rgb; o=vec4(c*a,a);
}`;
  /* —— 瀑布 —— */
  S.wfVS = `
layout(location=0) in vec3 aP; layout(location=1) in vec4 aU; uniform sampler2D tM,tN; out highp vec3 vU; out float vM,vK2; out vec4 vF;
` + FOG + BLM + `
void main(){ vU=aU.xyz; vM=smoothstep(.4,.6,blm(textureLod(tM,vec2(aP.x+80.5,-aP.z+.5)*uMs.xy,0.).r,aP.xz,tN)); vF=fogV(aP,tN); vK2=aU.w*smoothstep(9.,30.,distance(uE.xyz,aP)); gl_Position=uVP*vec4(aP,1.); }`;
  S.wfFS = `
in highp vec3 vU; in float vM,vK2; in vec4 vF; uniform sampler2D tS; out vec4 o;
void main(){
  highp float T=mod(uE.w,200.); float x=abs(vU.x*2.-1.), a=texture(tS,vec2(vU.x*.13+vU.z,vU.y*.026-T*.34)).r, b=texture(tS,vec2(vU.x*.24+vU.z*3.,vU.y*.040-T*.50)).b;
  float st=smoothstep(.62,.12,a), al=vK2*smoothstep(1.02,.30,x+(b-.5)*.85)*(.30+.66*st); if(al<.02) discard;
  vec3 c=mix(uBlue.rgb*.55+vec3(.26,.40,.45),vec3(.97,.985,.98),.42+.58*st)*(uAmb.rgb*.80+uKey.rgb*.42), k=mix(uPap.rgb*1.02,uInk.rgb,.10+.30*(1.-st)); c/=1.+max(max(c.r,max(c.g,c.b))-.86,0.)*.9; o=vec4((mix(k,c,vM)*vF.a+vF.rgb)*al,al);
}`;
  /* —— 精灵：泼彩、金粉、墨圈、墨烟、花瓣 —— */
  S.ptVS = `
layout(location=0) in vec2 aP; layout(location=1) in vec4 iP; layout(location=2) in vec4 iC; layout(location=3) in vec4 iK;
uniform vec3 uR,uU; out vec2 vU; out vec4 vC; out vec3 vQ; flat out int vI;
void main(){
  int k=int(iK.x+.5); float c=cos(iK.y),s=sin(iK.y), sz=iP.w; if(k!=4&&k<8) sz=min(sz,distance(uE.xyz,iP.xyz)*(k==6? .26:.17)); vec2 q=aP*vec2(iK.z,1.); q=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*sz; vec3 w=iP.xyz+uR*q.x+uU*q.y; float fw=fract(iK.w); int r4=fw<.46? 0:fw<.80? 1:fw<.90? 2:3, r3=int(fract(iK.w)*2.999);
  if(k==14&&iK.z>1.5) w=iP.xyz+vec3(aP.x,0.,-aP.y)*iP.w;
  if(k==8){ vec3 sd=normalize(cross(iK.yzw,uE.xyz-iP.xyz)+vec3(0.,.0001,0.)); w=iP.xyz+iK.yzw*aP.y+sd*aP.x*iP.w; }
  vec4 r=vec4(.75,.5,.25,.25); float ad=0.;  /* 柔光 */
  if(k==0) ad=1.; else if(k==1) r=vec4(float(r4)*.25,0.,.25,.25); else if(k==2){ r=vec4(.75,.25,.25,.25); ad=mix(.30,.72,uPap.w); } else if(k==3) r=vec4(.5,.5,.125,.125); else if(k==4) r=vec4(0.,.5,.5,.5); else if(k==5) ad=.8; else if(k==6) r=vec4(float(r3)*.25,.25,.25,.25); else if(k==9){ r=vec4(.5,.75,.25,.25); ad=mix(.0,.8,uPap.w); } else if(k==10) r=vec4(.625,.5,.125,.125); else if(k==11) r=vec4(.5,.625,.125,.125); else if(k==12){ r=vec4(.625,.625,.125,.125); ad=.3; } else if(k==13) r=vec4(.75,.75,.25,.25); else if(k==14) ad=.85; else if(k==15) ad=.12;
  float dk0=1.-smoothstep(.24,.62,dot(uPap.rgb,vec3(.3333))); if(k==14) ad*=mix(.22,1.,dk0); else if(k==2) ad*=mix(.55,1.,dk0); vU=r.xy+(vec2(aP.x,-aP.y)*.5+.5)*r.zw; vC=iC; if(k==14||k==2) vC.rgb*=mix(vec3(.90,.74,.50),vec3(1.),dk0); vI=k; gl_Position=uVP*vec4(w,1.); float z=gl_Position.w; vC.a*=k>7&&k<14? 1.:smoothstep(2.5,k==14? 12.:8.,z); vQ=vec3(aP,ad);
}`;
  S.ptFS = `
in vec2 vU; in vec4 vC; in vec3 vQ; flat in int vI; uniform sampler2D tF; out vec4 o;
void main(){
  vec3 c=vC.rgb; float a;
  if(vI==14){ float r=length(vQ.xy), w=(r-.90)/.030; a=exp(-w*w)*.9+.15*smoothstep(.50,.90,r)*step(r,.90)*(.55+.45*sin(atan(vQ.y,vQ.x)*46.)); }
  else if(vI==15){ vec2 q=vQ.xy*vec2(1.18,1.04); float w=mix(.50,.74,smoothstep(-.86,.42,q.y))*(1.-.62*pow(smoothstep(.40,.98,q.y),2.)), ed=smoothstep(w+.03,w-.03,abs(q.x))*smoothstep(-.90,-.86,q.y)*smoothstep(1.,.95,q.y); float hot=exp(-length((q-vec2(0.,-.52))*vec2(1.5,1.))*1.5), rib=smoothstep(.05,.0,abs(abs(q.x)/w-.52))*.22+smoothstep(.045,.0,abs(q.y+.83))*.6, gl=exp(-dot(vQ.xy,vQ.xy)*3.4)*.50*(1.-ed); c=mix(vec3(.86,.25,.07),vec3(1.5,1.02,.46),clamp(hot*1.7,0.,1.))*(1.-rib)*ed+vec3(1.,.50,.16)*gl; a=max(ed,gl*.55); c/=max(a,.02); }
  else if(vI==8||vI==7) a=smoothstep(1.,.30,abs(vQ.x))*(vI==7? smoothstep(1.,.0,abs(vQ.y)):1.);
  else { vec2 t=texture(tF,vU,-.4).rg; a=t.r; if(vI==1) c=c*(.30+.92*t.g)+smoothstep(.90,1.,t.g)*.55; else if(vI==2) c=mix(c,mix(vec3(1.,.96,.80),vec3(1.35,1.25,1.),uPap.w),smoothstep(.62,1.,t.g)); else if(vI==6) c*=.45+1.1*t.g; else if(vI>=3&&vI!=5&&vI!=9) c*=.30+.80*t.g;
    if(vI==9){ float r=length(vQ.xy), q=fract(uE.w*.9); a=a*.95+smoothstep(.05,.0,abs(r-mix(1.,.80,q)))*(q*.7+.2)+smoothstep(.022,.0,min(abs(vQ.x),abs(vQ.y)))*step(.86,r)*step(r,1.)*.9; } }
  a*=vC.a; if(a<.004) discard; o=vec4(c*a,a*(1.-vQ.z));
}`;
  /* —— 飘带：翼尖拖出的笔锋 —— */
  S.rbVS = `layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; out vec4 vC; out float vX; void main(){ vC=aC; vX=aP.w; gl_Position=uVP*vec4(aP.xyz,1.); }`;
  S.rbFS = `in vec4 vC; in float vX; out vec4 o; void main(){ float a=vC.a*smoothstep(1.,.35,abs(vX)); o=vec4(vC.rgb*a,a*.75); }`;
  /* —— 后期 —— */
  S.fsVS = `layout(location=0) in vec2 aP; out highp vec2 v; void main(){ v=aP*.5+.5; gl_Position=vec4(aP,0.,1.); }`;
  S.brFS = `in highp vec2 v; uniform sampler2D tC; uniform highp sampler2D tD; uniform highp vec4 uK; uniform vec3 uSP; out vec4 o; void main(){ highp vec2 p=v*uK.xy; vec3 s=(texture(tC,p+uK.zw).rgb+texture(tC,p-uK.zw).rgb+texture(tC,p+vec2(uK.z,-uK.w)).rgb+texture(tC,p+vec2(-uK.z,uK.w)).rgb)*.25; float l=max(s.r,max(s.g,s.b)); float sk=step(.999995,texture(tD,p).r); vec2 d=(vec2(v)-uSP.xy)*vec2(uSP.z,1.); o=vec4(s*smoothstep(.90,1.0,l)*(1.-sk*.72),sk*exp(-length(d)*2.6)); }`;
  S.blFS = `in highp vec2 v; uniform sampler2D tC; uniform highp vec2 uDir; out vec4 o; void main(){ vec4 s=texture(tC,v)*.227; s+=(texture(tC,v+uDir*1.38)+texture(tC,v-uDir*1.38))*.316; s+=(texture(tC,v+uDir*3.23)+texture(tC,v-uDir*3.23))*.0703; o=s; }`;
  S.shFS = `in highp vec2 v; uniform sampler2D tC; uniform highp vec2 uSP; out vec4 o; void main(){ highp vec2 d=(uSP-v)*.0625; highp float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); highp vec2 p=v+d*j; float s=0.,w=1.,t=0.; for(int i=0;i<16;i++){ s+=texture(tC,p).a*w; t+=w; w*=.95; p+=d; } o=vec4(texture(tC,v).rgb,s/t); }`;
  /* 成片：抗锯齿 → 勾线 → 泛光 → 收色 */
  S.fnFS = `
in highp vec2 v; uniform sampler2D tC,tB,tN; uniform highp sampler2D tD; uniform highp vec4 uK; uniform highp vec4 uZ; uniform vec4 uFx; uniform highp vec4 uSk[3]; uniform highp float uAsp; uniform vec3 uIm; out vec4 o;
float lum(vec3 c){ return dot(c,vec3(.30,.59,.11)); }
highp float zz(highp vec2 p){ highp float d=texture(tD,p).r; return uBlue.w>.5? uZ.x+d*(uZ.y-uZ.x):uZ.z/(uZ.y+uZ.x-(d*2.-1.)*(uZ.y-uZ.x)); }
void main(){
  highp vec2 vv0=v; for(int i=0;i<3;i++){ highp vec4 q=uSk[i]; if(q.w!=0.){ highp vec2 d0=(v-q.xy)*vec2(uAsp,1.); highp float r0=length(d0)+.0001, k0=(r0-q.z)/(.035+.12*q.z); vv0-=d0/r0*exp(-k0*k0)*q.w/vec2(uAsp,1.); } } vv0=clamp(vv0,.002,.998);
  highp vec2 p=vv0*uK.xy, x=uK.zw; vec4 s0=texture(tC,p); vec3 c=s0.rgb;
  /* 边缘抗锯齿 */
  float a=lum(textureOffset(tC,p,ivec2(-1,-1)).rgb),b=lum(textureOffset(tC,p,ivec2(1,-1)).rgb),d=lum(textureOffset(tC,p,ivec2(-1,1)).rgb),e=lum(textureOffset(tC,p,ivec2(1,1)).rgb),m=lum(c); float mn=min(m,min(min(a,b),min(d,e))),mx=max(m,max(max(a,b),max(d,e)));
  if(mx-mn>max(.035,mx*.09)){ vec2 g=vec2(-((a+b)-(d+e)),(a+d)-(b+e)); float rd=max((a+b+d+e)*.03125,.0078), ri=1./(min(abs(g.x),abs(g.y))+rd); g=clamp(g*ri,-7.,7.); highp vec2 gx=g*x; vec3 A=.5*(texture(tC,p-gx*.1667).rgb+texture(tC,p+gx*.1667).rgb), B=A*.5+.25*(texture(tC,p-gx*.5).rgb+texture(tC,p+gx*.5).rgb); float lB=lum(B); c=lB<mn||lB>mx? A:B; }
  /* 墨线：绕一圈看深浅，数出线该有多浓 */
  highp float z=zz(p); highp vec2 r=x*uFx.w; float th=uBlue.w>.5? 2.6:float(.30+min(z,400.)*.050); vec4 q1=vec4(zz(p+vec2(r.x,0.))-z,zz(p-vec2(r.x,0.))-z,zz(p+vec2(0.,r.y))-z,zz(p-vec2(0.,r.y))-z);
  float hv=max(max(abs(q1.x),abs(q1.y)),max(abs(q1.z),abs(q1.w)));
  if(hv>th&&s0.a>.02){ highp vec2 k=r*.7071; vec4 q2=vec4(zz(p+k)-z,zz(p-k)-z,zz(p+vec2(k.x,-k.y))-z,zz(p+vec2(-k.x,k.y))-z); vec4 T=vec4(th), T2=vec4(th*2.); float nr=(dot(smoothstep(T,T2,q1),vec4(1.))+dot(smoothstep(T,T2,q2),vec4(1.)))*.125, fr=(dot(smoothstep(T,T2,-q1),vec4(1.))+dot(smoothstep(T,T2,-q2),vec4(1.)))*.125;
    float ln=max(smoothstep(.0,.40,nr),smoothstep(.05,.48,fr)*.75), zn=float(min(z,min(z+min(min(q1.x,q1.y),min(q1.z,q1.w)),z))); float fa=uBlue.w>.5? .1:1.-exp(-pow(zn/uFog.w,2.1)); c=mix(c,uInk.rgb*.85,ln*s0.a*.86*(1.-fa*.92)); }
  vec4 bl=texture(tB,vv0); float nt=uPap.w, ort=uBlue.w; c+=bl.rgb*mix(.34,.70,nt)*(1.-ort*.85)*(1.-.45*c); c+=mix(uSunC.rgb,vec3(1.,.90,.72),.5)*bl.a*bl.a*uGold.w*.62*(1.-.55*c);
  c=min(c,vec3(1.8)); c=c*(1.+c*.10)/(1.+c*c*.17); float l=lum(c); c=mix(vec3(l),c,1.08); c=mix(c,smoothstep(0.,1.,c),.26);
  if(ort>.5) c*=.965+.070*texture(tN,vec2(v.x*2.3,v.y*uK.y*41.)).r*(.6+.8*texture(tN,vec2(v.x*37.,v.y*3.)).g);
  highp float dz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); c+=(float(dz)-.5)*.008;
  vec2 vg=(vec2(v)-.5)*vec2(1.05,.92); float vv=dot(vg,vg); c*=1.-smoothstep(.17,.64,vv)*mix(.30,.46,nt)*(1.-ort*.8);
  c=mix(c,vec3(.05,.045,.06),uFx.y*smoothstep(.02,.40,vv)); if(uIm.x>0.){ float gy=smoothstep(.30,.60,c.r-c.b)*smoothstep(.42,.70,c.g), q=smoothstep(.34,.56,lum(c)); q=mix(q,1.-q,uIm.y); c=mix(c,mix(mix(vec3(.085,.012,.018),vec3(.985,.955,.88),q),vec3(1.,.80,.22),gy),uIm.x); } c=mix(c,vec3(1.,.94,.76),uFx.x); if(uIm.z>0.){ highp vec2 vq=vec2(v.x*uAsp,v.y); float nq=texture(tN,vq*.55+.13).r*.55+texture(tN,vq*1.7).g*.30+texture(tN,vq*5.).r*.15; c=mix(c,mix(uPap.rgb,uFog.rgb,.35),smoothstep(0.,.42,uIm.z*1.46-nq*1.04)); } o=vec4(c,1.);
}`;
})();
