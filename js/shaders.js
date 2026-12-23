/* All the GLSL. The look: ink on wet paper, lit by lightning. */
(function (root) {
  'use strict';
  const N = (root.NLP = root.NLP || {});
  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(std140) uniform F { mat4 VP; vec4 eye, rgt, upv, fwd, ply, sun, lit, shd, deep, fog, sky, sunc, glow, L0, L0c, L1, L1c, misc; };
uniform sampler2D uN, uW;
#define T eye.w
#define CHARGE rgt.w
#define STORM upv.w
#define CUT fwd.w
float sat(float x){ return clamp(x,0.,1.); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
/* the four shapes you can fly: 0 ring, 1 fork, 2 lance, 3 eight */
float glyph(vec2 p,float k){
  if(k<.5) return abs(length(p)-.60);
  if(k<1.5) return min(seg(p,vec2(-.52,.56),vec2(.52,.56)),min(seg(p,vec2(.52,.56),vec2(-.52,-.56)),seg(p,vec2(-.52,-.56),vec2(.52,-.56))));
  if(k<2.5) return min(seg(p,vec2(0.,-.74),vec2(0.,.72)),min(seg(p,vec2(0.,.74),vec2(-.42,.26)),seg(p,vec2(0.,.74),vec2(.42,.26))));
  return min(abs(length(p-vec2(0.,.37))-.33),abs(length(p+vec2(0.,.35))-.38));
}
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float bayer(vec2 f){ ivec2 q=ivec2(f)&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[q.y*4+q.x])+.5)/16.; }
/* the sea of clouds: height, slope x, slope z, how thick it is here */
vec4 sea(vec2 p){
  vec4 a=TX(uN,p/92.+vec2(T*.0030,T*.0011)), b=TX(uN,p/37.-vec2(T*.0050,-T*.0031)+(a.a-.5)*.035);
  float d=(a.r*.66+b.r*.34-.48)*2.08; vec2 g=(a.gb*.66/92.+b.gb*.34/37.)*2.08;
  float r=length(p), e=smoothstep(48.,72.,r);
  return vec4(d*2.5-2.25+e*(1.6+a.r*5.),g*2.5+e*a.gb*5./92.,d+e*.3);
}
vec3 flashes(vec3 p, vec3 n){
  vec3 a=L0.xyz-p, b=L1.xyz-p; float da=dot(a,a), db=dot(b,b);
  vec3 f=L0c.rgb*L0.w*(.35+.65*sat(dot(n,a)/sqrt(da+.01)))/(1.+da*.011)+L1c.rgb*L1.w*(.35+.65*sat(dot(n,b)/sqrt(db+.01)))/(1.+db*.05); return f/(1.+.22*max(f.r,max(f.g,f.b)));
}
/* the sky leans on you: everything but the ground at your feet goes dark as the bolt gathers */
float gloom(vec3 p){ return 1.-CHARGE*.5*smoothstep(4.,24.,length(p.xz-ply.xz)); }
vec3 haze(vec3 c, vec3 p){ float d=length(p-eye.xyz); return mix(c,fog.rgb*(1.-CHARGE*.35),1.-exp(-pow(d/fog.w,3.))); }
`;
  const VS = HEAD.replace('uniform sampler2D uN, uW;', '#define TX(s,u) textureLod(s,u,0.)\nuniform sampler2D uN, uW;');
  const FS = HEAD.replace('uniform sampler2D uN, uW;', '#define TX(s,u) texture(s,u,.9)\nuniform sampler2D uN, uW;\nout vec4 o;');
  const RAW = '#version 300 es\nprecision highp float; precision highp sampler2D;\n';
  const FULL = RAW + 'out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); uv=p*.5+.5; gl_Position=vec4(p,.99999,1.); }';

  N.GLSL = {
    sky: [VS + `uniform vec2 uTan; out vec3 vD; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vD=fwd.xyz+rgt.xyz*p.x*uTan.x+upv.xyz*p.y*uTan.y; gl_Position=vec4(p,.99999,1.); }`,
      FS + `in vec3 vD; uniform float uVort;
// whole numbers of turns and hand-made slopes, so the sky closes without a seam behind you
vec4 wrap(vec2 u,vec2 g){ return textureGrad(uN,u,vec2(g.x,0.),vec2(0.,g.y)); }
float ridge(float a,float k,float s,float g){ float n=wrap(vec2(a*k,s),vec2(g*k,0.)).a; float m=wrap(vec2(a*k*4.,s+.31),vec2(g*k*4.,0.)).r; return max(0.,n-.36)*2.1+(m-.4)*.22; }
float turn(vec2 p){ vec2 q=p/max(length(p),.001); return (length(dFdx(q))+length(dFdy(q)))*.12; }
void main(){
  vec3 d=normalize(vD); float y=d.y, az=atan(d.x,-d.z)*.15915494, ga=turn(d.xz), gy=fwidth(y);
  vec3 c=mix(fog.rgb,sky.rgb,smoothstep(-.02,.62,y));
  float s=max(0.,dot(d,sun.xyz)); c+=sunc.rgb*(smoothstep(.99845,.99865,s)*1.35+pow(s,240.)*.5+pow(s,18.)*.22);
  float w=wrap(vec2(az*2.,y*1.7)+T*.0009,vec2(ga*2.,gy*1.7)).a; c+=lit.rgb*smoothstep(.55,.85,w)*.13*smoothstep(0.,.25,y);
  for(int i=0;i<4;i++){ float k=float(i), h=ridge(az,1.+k,.13+k*.21,ga)*(.235-.03*k)*(1.-.12*k)+.012-.008*k, e=.0018;
    float m=smoothstep(e,-e,y-h), g=wrap(vec2(az*(9.+k*5.),y*7.+k),vec2(ga*(9.+k*5.),gy*7.)).r;
    vec3 ink=mix(shd.rgb*.34,fog.rgb,.80-.2*k); ink*=.86+.3*g; float f=sat((h-y)/(h+.02)); ink=mix(ink,fog.rgb,smoothstep(.1,.95,f)); c=mix(c,ink,m); }
  if(uVort>.01&&y>.015){ vec2 p=eye.xz+d.xz*(70./y)*.72-ply.xz; float r=length(p)+.001, a=atan(p.y,p.x), l=log(r+6.), j=18./(r*.32+9.); vec2 gv=vec2(turn(p)*2.+fwidth(j),fwidth(l));
    float t=a*.15915494*2.+j-T*.035; float n=wrap(vec2(t,l*.42-T*.006),gv*vec2(1.,.42)).r*.65+wrap(vec2(t*2.+.3,l*1.1-T*.012),gv*vec2(2.,1.1)).a*.35;
    vec3 v=mix(shd.rgb*.10,shd.rgb*.75+lit.rgb*.12,smoothstep(.25,.85,n)); v+=glow.rgb*exp(-r*r*.0011)*(.5+1.7*n*n); v+=glow.rgb*pow(sat(wrap(vec2(t*3.,r*.011+T*.21),vec2(gv.x*3.,fwidth(r)*.011)).a*1.7-.78),3.)*2.2*exp(-r*.013);
    c=mix(c,v,uVort*smoothstep(.0,.16,y)); }
  o=vec4(c*(1.-STORM*.3),1.);
}`],

    sea: [VS + `layout(location=0) in vec2 aPos; uniform vec2 uC; uniform float uSpan; out vec3 vP;
void main(){ vec2 g=abs(aPos), p=uC+sign(aPos)*(g*24.+g*g*g*uSpan); vec4 s=sea(p); float w=textureLod(uW,p*misc.y+.5,0.).r; vP=vec3(p.x,s.x-min(w,1.4)*.75,p.y); gl_Position=VP*vec4(vP,1.); }`,
      FS + `in vec3 vP;
void main(){
  vec2 p=vP.xz, u=p*misc.y+.5; vec4 s=sea(p), w=texture(uW,u); vec3 v=normalize(eye.xyz-vP); float far=length(p-ply.xz);
  float gr=texture(uN,p/9.+vec2(T*.006,0.)).a, fi=texture(uN,p/21.-T*.004).a, pf=texture(uN,p/15.+T*.003).r;
  float thick=s.w+(gr-.5)*.10+(fi-.5)*.12-min(w.r,1.5)*.46;                          // your wake eats into it
  float body=smoothstep(.22,.40,thick), top=smoothstep(.34,.84,thick);
  vec3 n=normalize(vec3(-s.y*1.25,1.,-s.z*1.25)); float l=dot(n,sun.xyz)*.5+.5;
  float t=top*.46+(l-.60)*1.25+(fi-.5)*.10+(pf-.7)*.16+.20, q=mix(sat(t),smoothstep(.18,.34,t)*.36+smoothstep(.50,.68,t)*.64,.38);
  vec3 c=mix(shd.rgb,lit.rgb,q);
  vec3 ab=mix(deep.rgb,shd.rgb*.42,smoothstep(.02,.30,thick+(fi-.5)*.25));               // and under it, a long way down
  if(sun.w+lit.w+shd.w>.01){ vec2 q=p-v.xz/max(v.y,.25)*15.;                                  // what's down there: a river of stars in the fourth realm, molten gold in the fifth
    if(sun.w>.01){ vec3 st=vec3(0.); for(int i=0;i<2;i++){ vec2 g=q*(i==0?.55:1.15)+float(i)*7.3, k=floor(g), f=fract(g)-.5; float h=hash(k+3.1), d=length(f-(vec2(fract(h*17.),fract(h*91.))*.7-.35)); st+=step(.76,h)*(smoothstep(.09,.0,d)*1.7+smoothstep(.4,.0,d)*.12)*(.6+.4*sin(T*(1.+h*3.)+h*40.))*mix(vec3(.72,.85,1.),vec3(1.,.72,1.),fract(h*7.)); }
      float rv=texture(uN,q/64.+vec2(.1,T*.0014)).a; ab+=sun.w*(st+vec3(.115,.045,.27)*smoothstep(.46,.9,rv)+vec3(.02,.05,.13)*smoothstep(.55,.95,texture(uN,q/31.).r)); }
    if(lit.w>.01){ float a=texture(uN,q/30.+T*.0035).a, b=texture(uN,q/10.-T*.005).r, e=smoothstep(.05,.0,abs(a-.56+(b-.5)*.16)); ab+=lit.w*(vec3(1.05,.30,.035)*e+vec3(.26,.075,.01)*smoothstep(.42,.9,a)); }
    if(shd.w>.01){ float a=texture(uN,q/26.-T*.003).a, b=texture(uN,q/8.+T*.004).r, e=smoothstep(.06,.0,abs(a-.55+(b-.5)*.22)); ab+=shd.w*(vec3(.05,.95,.60)*e*(.6+.4*sin(T*1.3+q.x*.2))+vec3(.01,.16,.15)*smoothstep(.4,.9,a)); } }  // and roots of light under the spirit world
  float lip=smoothstep(.24,.36,thick)*(1.-smoothstep(.36,.52,thick)); c=mix(c,lit.rgb*1.08,lip*.34); c+=lit.w*lip*vec3(.95,.44,.09)*.42; c+=shd.w*lip*vec3(.10,.80,.55)*.34;
  c=mix(ab,c,body);
  float m=texture(uN,(p+v.xz/max(v.y,.2)*2.2)/54.+vec2(T*.011,T*.004)).a; m=smoothstep(.54,.86,m); c=mix(c,lit.rgb*.94,m*.36*(1.-sat(w.r)));   // mist blowing over the top
  float ink=smoothstep(.30,.56,w.g+(gr-.5)*.8*step(.03,w.g)); c=mix(c,vec3(.010,.011,.017),ink*.86);
  if(CUT>.5){ float ln=smoothstep(.030,.0,abs(thick-.31))+smoothstep(.018,.0,abs(thick-.60))*.55; o=vec4(vec3(ln*smoothstep(44.,10.,far)),1.); return; }  // the struck frame: only the drawing is left
  c*=gloom(vP); c+=glow.rgb*w.b*(.30+.70*body); c+=flashes(vP,n)*(.05+c*1.1);
  o=vec4(haze(c,vP),1.);
}`],

    solid: [VS + `in vec3 aPos,aNor; in float aMat,aFx; in vec2 aUV; in vec4 i0,i1,i2,aCol,aAcc; uniform float uSway,uHull,uLean,uDuck,uSink;
out vec3 vP,vN; out vec2 vU; out float vY; out vec4 vC; out vec3 vA; flat out float vM,vK,vS; flat out vec4 vI;
void main(){
  vec3 p=aPos,n=aNor; float ph=i1.w, low=max(0.,1.-p.y/1.15);
  if(aMat>13.5&&aMat<14.5) p=mix(vec3(0.,p.y,.3),p,smoothstep(0.,.6,i2.x));                    // the talisman unrolls when a ghost is marked
  p+=aFx*vec3(sin(T*5.1+ph+p.z*3.2+p.y*2.)*.13,sin(T*6.7+ph+p.z*2.7+p.x*2.1)*.09,cos(T*4.3+ph+p.y*3.1+p.x*2.)*.07); // cloth and hair, never quite still
  float a=T*3.4+ph+p.y*2.8, tl=max(0.,-p.z-.15); p.x+=(sin(a)*.11*low*low+sin(T*6.2+ph+p.z*2.3)*.17*tl)*uSway; p.z+=(cos(a*.83)*.07-i1.y*1.25)*low*low*uSway;
  vY=aPos.y; float c=cos(i1.z),s=sin(i1.z); p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c); n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);
  c=cos(i1.y);s=sin(i1.y); p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c); n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);
  c=cos(i1.x);s=sin(i1.x); p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c); n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c);
  p*=i0.w; p.z-=p.y*uLean;                                                                       // seen from above, everyone leans back a little so you can see their faces
  vP=p+i0.xyz; vN=n;
  vP.y-=uSink*19.; if(uDuck>0.){ vec2 a=eye.xz,b=ply.xz-a,c=aUV-a; float k=clamp(dot(c,b)/max(dot(b,b),.01),-.3,1.1); vP.y-=uDuck*22.*smoothstep(8.5,5.,length(c-b*k)); }
  vU=aUV; vM=aMat; vI=i2; vS=ph; vC=vec4(aCol.rgb*aCol.rgb,aCol.a); vA=aAcc.rgb*aAcc.rgb; vK=aAcc.a*255.; gl_Position=VP*vec4(vP,1.);
  if(uHull>0.) gl_Position=VP*vec4(vP+n*uHull*gl_Position.w,1.);                                 // a line as wide as a brush hair, near or far
}`,
      FS + `in vec3 vP,vN; in vec2 vU; in float vY; in vec4 vC; in vec3 vA; flat in float vM,vK,vS; flat in vec4 vI; uniform float uHull,uCut,uGrow;
float oval(vec2 p,vec2 c,vec2 r,float a){ p-=c; float s=sin(a),k=cos(a); p=vec2(p.x*k-p.y*s,p.x*s+p.y*k); return length(p/r)-1.; }
float ln(float d,float w){ float f=fwidth(d)*.75+1e-4; return smoothstep(w+f,w-f,abs(d)); }
float fl(float d){ float f=fwidth(d)*.75+1e-4; return smoothstep(f,-f,d); }
/* a face, painted on: x and y run about -1 to 1 across it. k: 0 sword, 1 shade, 2 bell, 3 bloom, 4 storm */
vec3 paint(vec3 b,vec2 p,int k,vec3 iris,inout vec3 em){
  float sd=sign(p.x); vec2 q=vec2(abs(p.x),p.y), e=q-vec2(k==3?.40:.39,k==3?-.06:-.03); vec3 ink=vec3(.022,.016,.026), lip=k==3?vec3(.72,.12,.13):vec3(.50,.16,.13);
  b=mix(b,vec3(.95,.30,.24),(k==3?.42:k==2?.34:.16)*smoothstep(.36,.0,length((q-vec2(.58,-.34))*vec2(1.,1.35))));
  if(k==2){ float a=e.y+.02-.085*(1.-e.x*e.x/.040); b=mix(b,ink,ln(a,.030)*step(abs(e.x),.21)); b=mix(b,ink,ln(e.y-.30+.9*e.x*e.x-.05*e.x,.048*(1.-abs(e.x)*2.4))*step(abs(e.x),.27)); b=mix(b,vec3(.62,.10,.05),fl(length((p-vec2(0.,.42))*vec2(1.,.75))-.060)); }
  else {
    float w=k==3?.200:.215, h=k==3?.185:k==4?.135:.112, sl=k==4?.30:k==3?.06:.20; e.y-=e.x*sl; float t=e.x/w, u=1.-t*t, top=h*pow(max(u,0.),k==3?.55:.70), bot=-h*(k==3?.86:.62)*pow(max(u,0.),.8), in_=max(e.y-top,bot-e.y);
    float o=fl(in_)*step(abs(t),1.); vec3 w3=mix(vec3(.93,.93,.95),vec3(.62,.62,.74),smoothstep(top-.075,top,e.y)); vec2 g=(e-vec2(-.012,k==3?.012:.018))/vec2(k==3?.118:.098,k==3?.165:.125); float r=length(g);
    vec3 ir=mix(iris*.42,iris*1.55,smoothstep(.55,-.85,g.y)); ir=mix(ir,ink,fl(r-.42)); ir=mix(ir,iris*.18,smoothstep(.74,.98,r)); w3=mix(w3,ir,fl(r-1.)); w3=mix(w3,vec3(1.),fl(length(e-vec2(-.045*sd-.012,.058))-(k==3?.036:.027))); b=mix(b,w3,o); if(k==1) em+=iris*fl(r-1.)*o*1.1;
    float lash=e.y-top-.006; b=mix(b,ink,ln(lash,.022+.020*smoothstep(-.6,1.,t))*step(abs(t),1.04)); b=mix(b,ink,fl(oval(e,vec2(w*1.02,.012),vec2(.066,.020),-.62-(k==3?.25:.0)))); b=mix(b,mix(b,ink,.55),ln(e.y-bot,.010)*step(abs(t),.86)); b=mix(b,mix(b,vec3(.42,.16,.13),.5),ln(e.y-top-.062,.008)*step(abs(t),.8));
    float br=q.y-(k==3?.36:.275)-(q.x-.38)*(k==4?.46:k==3?.05:.26)+.55*(q.x-.42)*(q.x-.42); b=mix(b,k==1?vec3(.42,.38,.56):ink,ln(br,(k==3?.020:.036)*smoothstep(.70,.40,q.x))*step(.15,q.x)*step(q.x,.70)); }
  b=mix(b,b*vec3(.74,.46,.40),smoothstep(.055,.0,length((p-vec2(.035,-.33))*vec2(.8,1.3))));
  float m=k==4?p.y+.60-p.x*.18-.16*p.x*p.x:k==2?p.y+.60-.55*p.x*p.x:p.y+.585-(k==3?.75:.18)*p.x*p.x, mw=k==4?.24:k==2?.23:k==3?.12:.13; b=mix(b,lip*.42,ln(m,.018*(1.-.5*abs(p.x)/mw))*step(abs(p.x),mw)); if(k!=2) b=mix(b,lip,.55*smoothstep(.055,.0,abs(m+.048))*smoothstep(mw*.8,.0,abs(p.x)));
  if(k==4){ b=mix(b,vec3(.94),fl(max(abs(m+.026)-.018-.10*(.05-(p.x-.05)*(p.x-.05)),abs(p.x-.05)-.16))); b=mix(b,vec3(.95,.72,.16),ln(abs(p.y+.24)-.0+(p.x-.62)*.0,.026)*step(.46,p.x)*step(p.x,.80)); }
  if(k==1) b=mix(b,iris*1.2,fl(oval(p,vec2(0.,.42),vec2(.105),0.))*(1.-fl(oval(p,vec2(.045,.445),vec2(.095),0.))));
  if(k==3) b=mix(b,vec3(.80,.08,.12),max(fl(length(p-vec2(0.,.50))-.045),max(fl(length(p-vec2(-.075,.42))-.030),fl(length(p-vec2(.075,.42))-.030))));
  if(k==0) b=mix(b,vec3(.72,.05,.05),fl(oval(p,vec2(0.,.45),vec2(.030,.115),0.))); return b; }
void main(){
  if(vI.w<.999&&bayer(gl_FragCoord.xy)>vI.w) discard;
  if(uCut>.5){ vec3 a=vP-eye.xyz,b=ply.xyz-eye.xyz; float t=dot(a,b)/dot(b,b), d=length(a-b*t); if(t<.985&&bayer(gl_FragCoord.xy)>.16+smoothstep(2.,5.5,d)) discard; }
  int m=int(vM+.5), pt=int(vK+.5);
  if(m==12){ float g=texture(uN,vec2(vU.y*.23+vS*.13,vU.x*.34)).a; if(vU.x<.30&&g<.62-vU.x*1.9) discard; }                    // a ghost has no hem, it just runs out
  if(uHull>0.){ if(CUT>.5){ o=vec4(0.,0.,0.,1.); return; } if(m==3||m==14||m==15) discard; o=vec4(haze(vC.rgb*vec3(.10,.085,.13)+vec3(.004,.004,.008)+glow.rgb*vI.x*.8,vP),1.); return; }
  vec3 n=normalize(vN),v=normalize(eye.xyz-vP); if(dot(n,v)<0.) n=-n; float nv=sat(dot(n,v)), fr=pow(1.-nv,3.), mk=vI.x, ao=vC.a, dm=misc.w;
  vec3 b=vC.rgb,em=vec3(0.),c; float rim=.55, spec=0.; vec3 kl=normalize(rgt.xyz*-.46+vec3(0.,.80,0.)-fwd.xyz*.52), hv=normalize(kl+v), sv=normalize(sun.xyz);
  float hl=dot(n,kl)*.5+.5, back=sat(dot(n,sv)*.6+.4);
  vec3 lg=mix(lit.rgb,vec3(dot(lit.rgb,vec3(.30,.55,.15))),.45), LT=(vec3(.60,.585,.56)+lg*.60)*dm, DK=(vec3(.150,.130,.165)+mix(shd.rgb,vec3(dot(shd.rgb,vec3(.33))),.30)*.80+lg*.17)*dm;                             // the people are lit a little kinder than the world
  float wob=(texture(uN,vU*vec2(.7,.9)+vS*.07).a-.5), t=hl*(.42+.58*ao)+wob*.05, sh=smoothstep(.555,.615,t), hi=smoothstep(.80,.86,t);
  if(m==9||m==10){ // the land takes its light straight from the sky
    float l=mix(dot(n,sv),dot(n,kl),.62)*.5+.5, k=atan(n.x,n.z), a=texture(uN,vec2((vP.x-vP.z)*.10+k*.10,vP.y*.022)).a, r=texture(uN,vec2((vP.x+vP.z)*.27+k*.16,vP.y*.05)).r, w=texture(uN,vP.xz*.12+vP.y*.03).a;
    if(m==9){ float up=smoothstep(.40,.80,n.y); r=mix(r,w,up); float q=l+(a-.5)*.16; sh=smoothstep(.50,.55,q)*.66+smoothstep(.70,.75,q)*.34; b*=mix(1.,mix(.87,1.09,smoothstep(.30,.70,r)),.9); b*=1.-.34*smoothstep(.40,.33,a)*(1.-up); }          // rock: broad flat planes, dry strokes running down them
    else { sh=smoothstep(.50,.56,l+(w-.5)*.12)*.7+smoothstep(.74,.80,l+(w-.5)*.12)*.3; b*=.88+.30*smoothstep(.35,.65,texture(uN,vP.xz*.55+vP.y*.3).a); }
    vec3 lt=(lit.rgb*1.05+vec3(.10,.10,.11)*dm), dk=(shd.rgb*1.25+lit.rgb*.10+vec3(.022,.024,.034)*dm); c=b*mix(dk,lt,sh)*1.55*(.30+.70*ao); c+=(sunc.rgb*.35+lit.rgb*.45)*dm*fr*smoothstep(.45,.85,back)*(.15+.6*b); }
  else {
    if(m==0){ // silk: a border that turns the corner, and whatever is woven in
      float e=min(vU.x,vU.y), al=vU.x<vU.y?vU.y:vU.x; b*=.93+.22*wob+.05*hi;
      if(pt>0&&pt<4){ float w=pt==1?.052:pt==2?.078:.030; b=mix(b,vA,fl(e-w)); vec3 au=mix(vA,vec3(.92,.70,.34),.75); if(pt==2){ float q=fract(al*8.)-.5; b=mix(b,au,max(ln(length(vec2(q*.125,e-.040))-.016,.0040),ln(e-.040-.011*sin(al*50.27),.0036)*step(.18,abs(q)))); } b=mix(b,au,ln(e-w-.012,.0055)); }
      if(pt==4){ vec2 g=vec2(al*5.,e*3.6); float cl=floor(g.x); g.y+=.5*step(.5,fract(cl*.5))+cl*.13; vec2 f=abs(fract(g)-.5); b*=.80+.36*hash(vec2(cl,floor(g.y))+.5); b=mix(b,vA,fl(.478-max(f.x,f.y*1.02))); }
      if(pt==7){ vec2 g=vec2(al*9.,e*9.); g.x+=.5*step(.5,fract(g.y*.5)); vec2 f=fract(g)-vec2(.5,0.); float d=length(f*vec2(1.,.9)); b*=.72+.5*f.y; b=mix(b,vA,ln(d-.52,.055)); }
      if(pt==5){ float q=texture(uN,vec2(vU.y*2.6,vU.x*.10)).a; b*=.45+1.15*q; }
      if(pt==6){ vec2 g=fract(vec2(vU.y*3.1,vU.x*3.1)+vec2(0.,step(1.,mod(vU.y*3.1,2.))*.5))-.5; float a=atan(g.y,g.x), r=length(g); b=mix(b,vA,fl(r-.17*(.62+.38*abs(cos(a*2.5))))*.85); } }
    else if(m==1){ // a paper mask
      vec2 p=vU; float sd=floor(fract(vS*3.17)*3.); vec2 q=vec2(abs(p.x),p.y); b=vec3(.90,.86,.77);
      float ey=oval(q,vec2(.40,.10),vec2(.23,sd>1.5?.135:.095),sd>.5?-.42:.34), br=oval(q,vec2(.42,.43),vec2(.26,.055),sd>.5?-.5:.38), mo=sd>1.5?oval(q,vec2(0.,-.50),vec2(.13,.18),0.):max(oval(q,vec2(0.,-.36),vec2(.44,.27),0.),-oval(q,vec2(0.,-.24),vec2(.52,.26),0.));
      vec3 rd=vec3(.58,.045,.030); b=mix(b,rd,fl(oval(vU,vec2(0.,.58),vec2(.070,.15),0.))); b=mix(b,rd,.75*smoothstep(.5,-.3,oval(q,vec2(.64,-.20),vec2(.17,.13),0.))); b=mix(b,rd,ln(oval(q,vec2(.42,.10),vec2(.33,.22),sd>.5?-.42:.34),.07)*step(.42,q.x)*.9); b=mix(b,rd,fl(oval(q,vec2(0.,-.80),vec2(.10,.07),0.)));
      float ink=max(smoothstep(.1,-.1,ey),max(smoothstep(.12,-.12,br),smoothstep(.12,-.12,mo))); b=mix(b,vec3(.012),ink); if(sd<1.5) b=mix(b,vec3(.86,.82,.70),step(abs(fract(vU.x*7.)-.5),.36)*fl(mo+.42)); b*=1.-.35*smoothstep(.78,1.,length(vU));
      em=mix(vec3(1.5,.16,.05),glow.rgb*3.4,step(.1,mk))*smoothstep(0.,-.7,ey)*(1.+mk*2.); sh=max(sh,.55); }
    else if(m==2){ if(vU.y<50.){ int k=int(floor((vU.x+5.)/10.)); vec2 p=vec2(vU.x-float(k)*10.,vU.y); b=paint(b,p,k,vA,em); } DK=mix(DK,DK*vec3(1.75,1.12,1.05),.8); sh=max(sh,smoothstep(.46,.60,t)*.75); rim=.35; }
    else if(m==3){ b=glow.rgb*.2; em=glow.rgb*(1.6+sin(T*9.+vS)*.35)*uGrow; }
    else if(m==4){ float q=texture(uN,vec2(vU.x*.9+.13,vU.y*.05)).a; float q2=texture(uN,vec2(vU.x*2.6+.4,vU.y*.09)).a; b*=.58+.55*q+.42*q2; float a=dot(n,hv); spec=smoothstep(.88,.96,a+(q2-.5)*.42)*smoothstep(.25,.75,q*.5+q2*.6); em=vA*spec*dm*(.25+.75*ao)*.8; rim=.8; }
    else if(m==5){ float k=reflect(-v,n).y; b=mix(vA,b,smoothstep(.35,.85,ao)); b*=.50+.55*smoothstep(-.35,.25,k)+.75*smoothstep(.42,.60,k); spec=pow(sat(dot(n,hv)),36.); em=(b*1.6+.25)*spec*dm; rim=.9; }
    else if(m==6){ float q=texture(uN,vec2(vU.x*.35,vU.y*1.7)).a; b*=.80+.40*q; if(pt==2){ vec2 g=vU*vec2(5.2,5.2); g.x+=.5*step(.5,fract(g.y*.5)); vec2 f=fract(g)-vec2(.5,0.); b=mix(b,vA,ln(length(f)-.52,.045)*.8); b*=.80+.28*f.y; } spec=smoothstep(.90,.975,dot(n,hv)); em=vec3(.62,.50,.42)*spec*dm*.75; }
    else if(m==7){ b*=.92+.2*wob; if(pt==1) b*=.70+.42*step(.34,fract(vU.x*16.+floor(vU.y*9.)*.5))*step(.22,fract(vU.y*9.)); if(pt==2) b=mix(b,vA,fl(abs(fract(vU.y*9.)-.5)-.16)); if(pt==3) b*=.55+.95*texture(uN,vec2(vU.x*1.9,vU.y*.07)).a; if(pt==4){ float r=length(vU), a=atan(vU.y,vU.x)*.15915; b*=1.-.30*smoothstep(.55,1.,r); b=mix(b,vA,max(ln(fract(r*2.9-a+.5)-.5,.17)*step(r,.70)*step(.05,r),ln(r-.82,.035))); } }
    else if(m==8){ spec=pow(sat(dot(n,hv)),24.); b*=.72+.75*smoothstep(-.3,.75,reflect(-v,n).y); em=vec3(1.)*spec*1.2*dm+glow.rgb*(.09+.85*fr)*uGrow; b=mix(b,vA,pt==1?.55*fl(abs(vU.x-.5)-.05):0.); }
    else if(m==11){ float r=abs(fract(vU.y*8.)-.5); b=vC.rgb; em=mix(vec3(2.7,.72,.16),vec3(1.5,.20,.04),smoothstep(.36,.48,r))*(.78+.22*sin(T*7.+vS))*(1.-.55*fr); }
    else if(m==12){ rim=1.; fr*=smoothstep(.26,.60,texture(uN,vU*vec2(.8,.5)+vec2(vS,vP.y*.2)).a); b*=.8+.8*texture(uN,vec2(vU.y*1.1,vU.x*.16)).a; }
    else if(m==13){ float q=texture(uN,vP.xz*.0+vU*vec2(.9,1.7)).a; b*=.50+.42*smoothstep(.30,.62,q)+.22*texture(uN,vU*vec2(2.1,4.)).a; em=vA*(.16+.05*sin(T*3.)+1.25*fr); }
    else if(m==15){ rim=.8; float k=1.-smoothstep(.0,.72,1.-vU.y); em=vA*k*k*(1.1+.35*sin(T*8.+vS*5.-vU.y*9.)); }                    // the tail burns low and cold
    else if(m==16){ float r=1.-vU.x*1.6, q=texture(uN,vec2(vU.y*1.5,vU.x*.16)).a; b*=.86+.30*q; em=b*vec3(.30,.16,.18)*back*dm; sh=max(sh,.35); }
    else if(m==14){ if(mk<.02) discard; vec2 p=vU; b=vec3(.95,.73,.24); float a=smoothstep(.09,.03,abs(p.x-.5-.20*sin(p.y*17.))*step(.08,p.y)*step(p.y,.92)); b=mix(b,vec3(.55,.03,.02),a); em=b*(.35+CHARGE*1.6)+glow.rgb*CHARGE*.4; }
    vec3 dk=DK*mix(vec3(1.),b/(dot(b,vec3(.33))+.10),.22); c=b*mix(dk*(.45+.55*ao),LT*(1.+.16*hi),sh); c+=(sunc.rgb*.55+lit.rgb*.6)*dm*pow(1.-nv,2.2)*smoothstep(.42,.78,back)*rim*(.20+.8*b)*(.3+.7*ao); }
  float bz=.72+.28*sin(T*47.+vS*9.); c+=em+glow.rgb*mk*bz*(fr*2.4+.10+CHARGE*.35);
  if(m!=9&&m!=10) c*=mix(1.,gloom(vP),.7); else c*=gloom(vP);
  if(CUT>.5){ o=vec4(vec3(pow(1.-nv,1.6)*(m==9||m==10?.55:1.5)+dot(b,vec3(.4))*1.6*(m==9||m==10?0.:1.)+vI.y*2.),1.); return; }
  c+=flashes(vP,n)*(.05+b*.8);
  c=vI.z>2.?mix(c,vec3(.20,.16,.85)*(.55+.25*sin(T*3.+vP.y*3.))+vec3(.62,.50,1.7)*fr*2.3+vec3(.0,.45,.55)*(1.-sat(vP.y*.45)),vI.z-2.):vI.z<0.?mix(c,vec3(.020,.008,.055)+vec3(.42,.18,1.)*fr*2.2,-vI.z):vI.z>1.?mix(c,vec3(1.,.60,.17)*(.42+fr*2.6),vI.z-1.):mix(c,glow.rgb*(.55+fr*2.),vI.z); c=mix(c,vec3(3.4,3.5,3.6),vI.y);
  if(uGrow<1.5){ // feet sink into the cloud where there is cloud, and into the dark where there isn't
    vec4 q=sea(vP.xz); float th=smoothstep(.12,.40,q.w), f=m==9?smoothstep(q.x+1.1,q.x-.25,vP.y)*max(th,.0)+(1.-th)*smoothstep(-.6,-6.5,vP.y):smoothstep(.62,-.42,vP.y)*(.25+.75*th);
    c=mix(c,(mix(deep.rgb*1.1,shd.rgb*.50+lit.rgb*.36,th))*gloom(vP)+glow.rgb*mk*.1,sat(f)*(m==9?.97:.74)*sat(1.-vI.z)); }
  o=vec4(haze(c,vP),1.);
}`],

    part: [VS + `in vec4 i0,i1,i2,i3; out vec2 vU; out vec4 vC; flat out vec4 vK;
void main(){
  vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.; float ty=i3.x, z=i0.w; vec3 p=i0.xyz; vU=q; vC=vec4(i2.rgb,i2.w); vK=i3;
  if(ty<1.5){ vec2 s=vec2(dot(i1.xyz,rgt.xyz),dot(i1.xyz,upv.xyz)); float L=length(s); vec2 d=L>.01?s/L:vec2(0.,1.); float k=z*(1.+min(L*(ty<.5?.055:.11),7.)); vec2 e=d*q.y*k+vec2(d.y,-d.x)*q.x*z; p+=rgt.xyz*e.x+upv.xyz*e.y; }
  else if(ty>9.5&&ty<12.5||ty>13.5){ float c=cos(i1.w),s=sin(i1.w); p.xz+=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*z; }
  else { float c=cos(i1.w),s=sin(i1.w); vec2 e=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*z; if(ty>2.5&&ty<3.5||ty>4.5&&ty<5.5) e*=vec2(1.,.35+.65*abs(cos(i1.w*1.7+i3.y*6.))); p+=rgt.xyz*e.x+upv.xyz*e.y; }
  gl_Position=VP*vec4(p,1.); if(ty>5.5&&ty<8.5) gl_Position.z-=.004*gl_Position.w;
}`,
      FS + `in vec2 vU; in vec4 vC; flat in vec4 vK;
void main(){
  float a=vC.w, r=length(vU), ty=vK.x; vec3 c=vC.rgb;
  if(CUT>.5){ if(ty>1.5&&ty<2.5||ty>6.5&&ty<11.5||ty>3.5&&ty<4.5||ty>13.5) discard; if(ty<.5||ty>5.5&&ty<6.5) c=vec3(1.2); }
  if(ty<.5){ float s=smoothstep(1.,.72,length(vU*vec2(1.,1.-.25*vU.y))); o=vec4(c*s,s); if(s<.02) discard; }                  // ink drop
  else if(ty<1.5){ float s=exp(-vU.x*vU.x*7.)*smoothstep(1.,.1,abs(vU.y))*(1.-a); o=vec4(c*s*(1.+2.*exp(-vU.x*vU.x*40.)),0.); }  // spark
  else if(ty<2.5){ float n=texture(uN,vU*.16+vK.y).a, s=smoothstep(1.,.15,r+(n-.5)*1.1)*(1.-a)*smoothstep(0.,.12,a)*vK.z; o=vec4(c*s,s); }  // mist
  else if(ty<3.5){ vec2 p=vU*vec2(1.7,1.); if(abs(p.x)>.9||abs(p.y)>.97) discard; float g=smoothstep(.3,.12,abs(p.x-.42*sin(p.y*8.+vK.y*9.))); vec3 k=mix(c,vec3(.45,.02,.02),g); float e=smoothstep(.55,1.,a); if(texture(uN,vU*.2+vK.y).a<.2+e*.75) discard; o=vec4(k*(1.+e*3.),1.); }
  else if(ty<4.5){ float s=exp(-r*r*5.)*smoothstep(1.,.7,r); o=vec4(c*s*2.+vec3(1.,.95,.8)*exp(-r*r*34.)*2.6,0.); }              // a year, on its way back to you
  else if(ty<5.5){ float k=atan(vU.y,vU.x), e=.62+.3*sin(k*2.+vK.y*20.)+.12*sin(k*5.+vK.y*50.); if(r>e||a>.92) discard; o=vec4(c*(.55+.45*vU.y),1.); }
  else if(ty<6.5){ float k=atan(vU.y,vU.x)*.1592, n=texture(uN,vec2(k*2.,vK.y)).a*.75+texture(uN,vec2(k*7.,vK.y*3.)).r*.42, e=.10+n*.92*smoothstep(0.,.22,a); float h=texture(uN,vU*.22+vK.y).a; if(r>e||h<smoothstep(.28,1.,a)*.95) discard; o=vec4(c,1.); }  // splash
  else if(ty<7.5){ float s=exp(-r*r*3.2)*smoothstep(1.,.6,r)*(1.-a)*(1.-a); o=vec4(c*s,0.); }                                     // glare
  else if(ty<8.5){ float s=smoothstep(.09,0.,abs(r-.86))*(1.-a); o=vec4(c*s,0.); }
  else if(ty<10.5){ float s=smoothstep(1.,.2,r)*vK.z; o=vec4(c*s,s); }                                                          // shadow on the clouds
  else if(ty<11.5){ float w=.05+.22*(1.-a), s=smoothstep(w,0.,abs(r-.94+w))*(1.-a)*step(r,1.); s*=.55+.9*texture(uN,vec2(atan(vU.y,vU.x)*.8,a*.3+vK.y)).a; o=vec4(c*s,s*vK.z); }  // shock ring
  else if(ty>12.5&&ty<13.5){ // the sign a captain wears: yellow paper, red ink; it lights up the moment your line answers it
    vec2 p=vU*vec2(1.,1.); float n=texture(uN,vU*.23+vK.y).a-.5, m=vK.z, e=max(abs(p.x)-.60-n*.05,abs(p.y)-.93-n*.07); if(e>0.) discard;
    float red=smoothstep(.045,.015,abs(max(abs(p.x)/.60,abs(p.y)/.93)-.86)*.75), g=glyph((p+vec2(0.,.04))/.60,vK.w)*.60, ink=smoothstep(.125,.075,g+n*.05); float tag=step(.70,p.y)*step(abs(p.x),.12);
    vec3 b=vec3(.93,.70,.24)*(.92+n*.35); b=mix(b,vec3(.60,.05,.03),max(red*.8,tag)); b=mix(b,vec3(.34,.012,.008),ink); b*=.62+.38*lit.rgb+.25*CHARGE;
    vec3 h=c*(.55+exp(-g*7.)*2.4)+vec3(.10,.08,.04); h=mix(h,vec3(2.6)+c*2.,ink); float fl=smoothstep(.0,1.,m); b=mix(b,h,fl); if(CUT>.5) b=mix(vec3(1.3),vec3(0.),max(ink,red)); o=vec4(b*a,a); }
  else if(ty>14.5){ // a thick skin: one piece of the ring for every hit it still takes
    float k=fract(atan(vU.y,vU.x)*.15915+.25)*vK.w, f=abs(fract(k)-.5), s=smoothstep(.13,.05,abs(r-.82))*smoothstep(.47,.40,f), on=step(floor(k)+.5,vK.z); o=vec4(c*s*mix(.10,1.,on),s*mix(.35,.85,on)); }
  else if(ty>13.5){ // the shape itself, burned into the clouds
    float g=glyph(vU/.92,vK.z)*.92, w=.055+.05*(1.-a), s=smoothstep(w,w*.35,g)+exp(-g*13.)*.55; s*=(1.-a)*(1.-a)*smoothstep(1.,.86,max(abs(vU.x),abs(vU.y))); o=vec4(c*s,0.); }
  else { // a warning on the ground: fills up, then it lands
    float k=vK.z, s=smoothstep(.05,0.,abs(r-.95))+.85*smoothstep(.07,0.,abs(r-k*.95))*step(.02,k)+step(r,k*.95)*(.13+.25*k*k)+step(r,.97)*.07; float seg=step(.35,fract(atan(vU.y,vU.x)*2.546+T*.6)); s+=smoothstep(.03,0.,abs(r-.84))*seg*.6; if(r>1.) discard; o=vec4(c*s,s*.42); }
}`],

    strip: [VS + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aU; layout(location=2) in vec4 aC; out vec3 vU; out vec4 vC; out vec3 vP; void main(){ vU=aU; vC=aC; vP=aP; gl_Position=VP*vec4(aP,1.); }`,
      FS + `in vec3 vU; in vec4 vC; in vec3 vP;
void main(){
  float u=vU.x,v=vU.y; int k=int(vU.z+.5);
  if(CUT>.5){ if(k==2){ o=vec4(vec3(.9),1.); return; } if(k==3) discard; float s=k==0?smoothstep(.30,.18,abs(u)):smoothstep(.95,.7,abs(u)); o=vec4(vec3(1.5*s),s); return; }
  if(k==0){ float s=exp(-u*u*4.5)*(1.-smoothstep(.75,1.,abs(u))),h=exp(-u*u*70.); o=vec4(vC.rgb*(s*.55+h*2.2),s*vC.a); }
  else if(k==1){ // one stroke of a loaded brush
    float n=texture(uN,vec2(v*.021,u*.23+.5)).a,m=texture(uN,vec2(v*.09,u*.8)).a; float s=smoothstep(1.,.45,abs(u)+(n-.5)*.9)*smoothstep(.18,.62,m+.42-abs(u)*.3); o=vec4(vC.rgb*s*(.75+.7*n),s*vC.a); }
  else if(k==2){ float f=smoothstep(-.18,.18,sin(v*3.4+u*1.2-T*2.))*.75+.25*(1.-abs(u)), e=(1.-abs(u))/max(fwidth(u),1e-4); vec3 b=vC.rgb*mix(.16,1.,smoothstep(1.,2.,e)); b=mix(b,b*1.5+.05,smoothstep(.035,.0,abs(abs(u)-.72))*step(6.,e)); o=vec4(haze(b*(mix(shd.rgb*1.7+lit.rgb*.14,lit.rgb*1.25,f)+flashes(vP,vec3(0.,1.,0.))*.6)*mix(1.,gloom(vP),.7)+vC.rgb*vC.a,vP),1.); }
  else if(k==3){ vec2 p=vP.xz; float a=texture(uN,p*.11+T*.05).a,g=smoothstep(.10,.0,abs(fract(p.x*.55+sin(p.y*.9+T)*.06)-.5)-.0)*.5+smoothstep(.10,.0,abs(fract(p.y*.55+sin(p.x*.9-T)*.06)-.5))*.5; o=vec4(vC.rgb*(.22+.55*a*a+g*.5),vC.a); }
  else { float s=1.-smoothstep(.82,1.,abs(u)),d=smoothstep(.10,.2,fract(v)); o=vec4(vC.rgb*s*d,s*d*vC.a); }
}`],

    /* the wake: r = clouds parted, g = spilled ink, b = light left behind */
    fade: [FULL, RAW + `in vec2 uv; uniform sampler2D uA; uniform vec4 uD; uniform vec2 uP; out vec4 o; void main(){ vec2 q=uv+uD.w*vec2(.6,.25)*uP; vec4 c=texture(uA,q), n=texture(uA,q+vec2(uP.x,0.))+texture(uA,q-vec2(uP.x,0.))+texture(uA,q+vec2(0.,uP.y))+texture(uA,q-vec2(0.,uP.y)); c=mix(c,n*.25,vec4(.10,.035,.14,0.)); o=max(vec4(0.),vec4(c.rgb*uD.xyz-vec3(.0006,.0005,.0004),1.)); }`],
    stamp: [RAW + `in vec4 i0,i1; out vec2 q; out vec3 c; uniform float uS; void main(){ q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.; c=i1.xyz; gl_Position=vec4((i0.xy+q*i0.z)*uS*2.,0.,1.); }`,
      RAW + `in vec2 q; in vec3 c; out vec4 o; void main(){ float r=dot(q,q); if(r>1.) discard; float s=(1.-r)*(1.-r); o=vec4(c*s,1.); }`],

    /* light spill, and the final print */
    down: [FULL, RAW + `in vec2 uv; uniform sampler2D uA; uniform vec2 uP; uniform float uK; out vec4 o; vec3 t(float x,float y){ vec3 c=texture(uA,uv+vec2(x,y)*uP).rgb; if(uK>0.){ c=min(c,vec3(24.)); float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-uK)/max(l,.001); c/=1.+l*.12; } return c; }
void main(){ vec3 a=t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.), b=t(-2.,-2.)+t(2.,-2.)+t(-2.,2.)+t(2.,2.), c=t(0.,-2.)+t(0.,2.)+t(-2.,0.)+t(2.,0.); o=vec4(a*.125+b*.03125+c*.0625+t(0.,0.)*.125,1.); }`],
    up: [FULL, RAW + `in vec2 uv; uniform sampler2D uA; uniform vec2 uP; uniform float uK; out vec4 o; void main(){ vec3 c=texture(uA,uv).rgb*4.; c+=(texture(uA,uv+vec2(uP.x,0.)).rgb+texture(uA,uv-vec2(uP.x,0.)).rgb+texture(uA,uv+vec2(0.,uP.y)).rgb+texture(uA,uv-vec2(0.,uP.y)).rgb)*2.; c+=texture(uA,uv+uP).rgb+texture(uA,uv-uP).rgb+texture(uA,uv+vec2(uP.x,-uP.y)).rgb+texture(uA,uv+vec2(-uP.x,uP.y)).rgb; o=vec4(c/16.*uK,1.); }`],
    print: [FULL, RAW + `in vec2 uv; uniform sampler2D uN,uA,uB; uniform vec4 uX,uY,uZ,uC; out vec4 o;
void main(){
  vec2 as=vec2(uZ.x,1.), c=uv-uY.xy; float r=length((uv-.5)*as); vec3 k;
  if(uY.z>.002){ k=vec3(0.); float w=0.; for(int i=0;i<7;i++){ float f=float(i)/6., g=1.-f*.6; vec2 q=uv-c*uY.z*f; k+=vec3(texture(uA,q+c*uX.w).r,texture(uA,q).g,texture(uA,q-c*uX.w).b)*g; w+=g; } k/=w; }
  else k=vec3(texture(uA,uv+c*uX.w).r,texture(uA,uv).g,texture(uA,uv-c*uX.w).b);
  vec3 h=texture(uB,uv).rgb*uZ.w; float hm=max(h.r,max(h.g,h.b)); k=(k+h)/(1.+2.1*smoothstep(.10,1.,hm)+1.3*max(0.,hm-.5)); // where a lot of light has gathered the eye narrows, so late storms stay readable
  float km=max(k.r,max(k.g,k.b)); if(km>1.) k*=(1.+.42*log(km))/km; // too bright keeps its colour instead of turning white
  if(uY.w>0.) k/=1.+uY.w*exp(-dot(c*as,c*as)*80.)*2.2*max(0.,dot(k,vec3(.3,.59,.11))-.30); // and narrower still right where you are
  float g=texture(uN,uv*as*2.3).a*.5+texture(uN,uv*as*vec2(9.,14.)).a*.5; k*=.90+.2*g;
  k*=1.-uX.z*smoothstep(.36,1.02,r); k=mix(k,vec3(dot(k,vec3(.3,.59,.11))),uZ.y);
  k=k*(2.51*k+.03)/(k*(2.43*k+.59)+.14); k=pow(clamp(k,0.,1.),vec3(1./2.2));
  if(uX.x!=0.){ float L=dot(k,vec3(.3,.59,.11))+(g-.5)*.12, q=smoothstep(.44,.66,L); if(uX.x>0.) q=1.-q; k=mix(k,mix(vec3(.025,.027,.036),vec3(.955,.94,.90),q),abs(uX.x)); }
  k=mix(k,vec3(.60,.035,.02),uZ.z*smoothstep(.22,.95,r)); k+=uX.y; k=mix(k,uC.rgb,uC.w);
  float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; o=vec4(k+d/255.,1.);
}`]
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
