// Driftwood Beach. The surf is a wave model that knows the sea bed: swells slow, stand up and steepen as it shallows, throw a lip
// over the sandbar, tumble in as whitewater, race up the sand and drain back. Foam and wet sand have a memory of their own.
import * as T from './three.module.min.js';
import{wildlife}from'./wildlife.js';
const {PI,sin,cos,min,max,abs,exp,sqrt,floor,hypot,atan2,random}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},rad=d=>d*PI/180,rnd=(a,b)=>a+random()*(b-a);
const FQ=1/8.8,KK=.33,S0=2.5,NT=48,HA=.3,HB=1.75;
// x runs along the beach, s is metres seaward of the mean waterline. The same model in GLSL (picture) and JS (feet, lure and fish).
const SEA=`
float h1(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.3)*.3+vn(p*4.3+3.1)*.15;}
const float FQ=${FQ.toFixed(8)},KK=${KK},S0=${S0};
float yw(float x){return 3.4*sin(x*.021)+1.5*sin(x*.052+1.);}
float bed(float s){return .055*s+.22*exp(-(s-11.)*(s-11.)/25.)-.52*exp(-(s-25.)*(s-25.)/36.);}
float nx(float x,float t){return .52*vn(vec2(x*.011+40.,t*.009+5.))+.10*vn(vec2(x*.047+90.,t*.02+30.));}
float jit(float n){return (h1(vec2(n+300.,3.))-.5)*.24;}
// Where a wave of a given size first finds itself too tall for the depth. It breaks there, once, and is whitewater from then on.
uniform float son[${NT}];
float onset(float H){float k=clamp((H-${HA})/${HB-HA},0.,.9999)*${NT-1}.;int i=int(k);return mix(son[i],son[i+1],k-float(i));}
float big(float n){float S=.5+.5*sin(n*.82+1.3*sin(n*.31));return mix(.54,1.13,smoothstep(.46,.56,S))+.12*S+.10*(h1(vec2(n+300.,9.))-.5);}
struct Wv{float sc,H,q,g,b,p;};
Wv wv(float n,float x,float t){Wv w;float a=(n+.5+jit(n)-t*FQ-nx(x,t))/KK;w.sc=a>0.?a*a-S0:-S0-1.;float H0=big(n)*(.90+.13*vn(vec2(x*.040+n*3.7+200.,n*1.3+60.))+.07*vn(vec2(x*.13+n*2.3+120.,n*1.7+30.))),sh=mix(.42,1.,1.-smoothstep(27.,90.,w.sc)),D=max(bed(w.sc),0.),q=H0*sh/(D*1.04+.05),so=onset(H0);so+=so*(.115*sin(x*.058+n*2.4)+.05*sin(x*.151+n*4.1));float PL=.9+.095*so;w.p=so-w.sc;
 w.g=smoothstep(-.25*PL,PL,w.p);w.b=smoothstep(PL*.93,PL*1.42,w.p);float st=max(smoothstep(.45,1.,q),smoothstep(-1.5,.3,w.p));w.q=st;float Hu=H0*sh*(1.+.13*smoothstep(.6,1.,st)),Hb=min(Hu*.66,D*.78+.05)*mix(1.,.74,smoothstep(2.,17.,w.p));w.H=mix(min(Hu,mix(Hu,D*1.15+.06,w.g)),Hb,w.b)*smoothstep(-S0,.5,w.sc);return w;}
// how the water stands around a crest: long back, front that shortens as it steepens
vec2 prof(Wv w,float xi){float st=w.q,fr=1.+max(w.sc,0.)*.016,Lf=mix(5.2*fr,mix(1.25,.62,w.b),st),Lb=mix(6.6*fr,mix(3.1,3.6,w.b),st);float k=clamp(xi<0.?xi/Lf:xi/Lb,-30.,30.),j=clamp(xi/(xi<0.?max(Lf,2.6):Lb)*.42,-30.,30.);float c=2./(exp(k)+exp(-k)),d=2./(exp(j)+exp(-j));return vec2(c*c,c*c*1.18-.24*d*d);}
`;
const h1=(x,y)=>{const fr=v=>v-floor(v);let a=fr(x*.1031),b=fr(y*.1031);const d=a*(b+33.33)+b*(a+33.33)+a*(a+33.33);return fr((a+b+2*d)*(a+d))},vn=(x,y)=>{const i=floor(x),j=floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return lerp(lerp(h1(i,j),h1(i+1,j),f),lerp(h1(i,j+1),h1(i+1,j+1),f),g)};
const yw=x=>3.4*sin(x*.021)+1.5*sin(x*.052+1),bed=s=>.055*s+.22*exp(-((s-11)**2)/25)-.52*exp(-((s-25)**2)/36),nx=(x,t)=>.52*vn(x*.011+40,t*.009+5)+.10*vn(x*.047+90,t*.02+30),jit=n=>(h1(n+300,3)-.5)*.24;
const big=n=>{const S=.5+.5*sin(n*.82+1.3*sin(n*.31));return lerp(.54,1.13,sm(.46,.56,S))+.12*S+.10*(h1(n+300,9)-.5)};
// breaking point for every size of wave, found once by walking in from deep water
export const SON=Float32Array.from({length:NT},(_,i)=>{const H=HA+(HB-HA)*i/(NT-1);for(let s=60;s>.3;s-=.02)if(H*lerp(.42,1,1-sm(27,90,s))/(max(bed(s),0)*1.04+.05)>=.985)return s;return .3});
const onset=H=>{const k=clamp((H-HA)/(HB-HA),0,.9999)*(NT-1),i=k|0;return lerp(SON[i],SON[i+1],k-i)};
export const wv=(n,x,t)=>{const a=(n+.5+jit(n)-t*FQ-nx(x,t))/KK,sc=a>0?a*a-S0:-S0-1,H0=big(n)*(.90+.13*vn(x*.040+n*3.7+200,n*1.3+60)+.07*vn(x*.13+n*2.3+120,n*1.7+30)),sh=lerp(.42,1,1-sm(27,90,sc)),D=max(bed(sc),0),q=H0*sh/(D*1.04+.05),s1=onset(H0),so=s1+s1*(.115*sin(x*.058+n*2.4)+.05*sin(x*.151+n*4.1)),PL=.9+.095*so,p=so-sc,g=sm(-.25*PL,PL,p),b=sm(PL*.93,PL*1.42,p),st=max(sm(.45,1,q),sm(-1.5,.3,p)),Hu=H0*sh*(1+.13*sm(.6,1,st)),Hb=min(Hu*.66,D*.78+.05)*lerp(1,.74,sm(2,17,p));return{sc,q:st,g,b,p,so,PL,H0,H:lerp(min(Hu,lerp(Hu,D*1.15+.06,g)),Hb,b)*sm(-S0,.5,sc)}};
const prof=(w,xi)=>{const st=w.q,fr=1+max(w.sc,0)*.016,L=xi<0?lerp(5.2*fr,lerp(1.25,.62,w.b),st):lerp(6.6*fr,lerp(3.1,3.6,w.b),st),k=clamp(xi/L,-30,30),j=clamp(xi/(xi<0?max(L,2.6):L)*.42,-30,30),c=2/(exp(k)+exp(-k)),d=2/(exp(j)+exp(-j));return c*c*1.18-.24*d*d};
const ETA=`
// height, whitewater being made here, drift (m/s, + is seaward)
vec3 sea(float x,float s,float t){float s0=max(s+S0,0.),ph=t*FQ+nx(x,t)+KK*sqrt(s0),n=floor(ph-.5),y=0.,inj=0.,u=0.,D=max(bed(s),.12);for(int i=-1;i<2;i++){Wv w=wv(n+float(i),x,t);if(w.sc<-S0)continue;float xi=s-w.sc,h=w.H*prof(w,xi).y;y+=h;float L=.45+w.H;inj+=w.b*mix(1.,.62,smoothstep(3.,18.,w.p))*smoothstep(-L*1.5,-L*.4,xi)*(1.-smoothstep(.1,1.7,xi))+w.g*(1.-w.b)*smoothstep(-L*2.,-L*1.,xi)*(1.-smoothstep(-L*.5,.0,xi))*.9*smoothstep(.6,1.,w.g);}
 u=-y*sqrt(9.8/(D+.25))*.75-inj*1.5;return vec3(y,min(inj,1.),u);}
// where the thin edge of the wash is right now
float wash(float x,float t){float ph=t*FQ+nx(x,t)+KK*sqrt(S0),n=floor(ph-.5),r=.15;for(int i=-1;i<2;i++){float k=n+float(i),T=(ph-(k+.5+jit(k)))/FQ;if(T<0.||T>8.6)continue;float R=(.4+3.3*big(k))*(.70+.42*vn(vec2(x*.16+k*5.+100.,k+50.))+.22*vn(vec2(x*.62+k*3.+100.,k+80.)));float e=T<2.5?1.-(1.-T/2.5)*(1.-T/2.5):1.-pow((T-2.5)/5.9,1.55);r=max(r,R*max(e,0.));}return -r-.10*vn(vec2(x*2.3+50.,floor(ph)*7.+20.));}
float film(float x,float s,float t){float e=wash(x,t);return s<e?0.:(.006+.085*pow(clamp((s-e)*.28,0.,1.),.8))*(1.-smoothstep(2.6,4.6,s));}
float land(float x,float s){float d=-s,z=d<0.?-bed(s):d*.072;z=d>6.5?.468+(d-6.5)*.022:z;float k=smoothstep(14.,27.,d+3.*(fb(vec2(x*.045+70.,3.))-.5));z+=k*(1.5+2.6*fb(vec2(x*.055+60.,s*.055+90.)))+smoothstep(26.,60.,d)*1.2;return z+step(.6,d)*min((d-.6)*.2,1.)*.05*(fb(vec2(x*.42+60.,s*.42+90.))-.5);}
`;
const eta=(x,s,t)=>{const ph=t*FQ+nx(x,t)+KK*sqrt(max(s+S0,0)),n=floor(ph-.5);let y=0;for(let i=-1;i<2;i++){const w=wv(n+i,x,t);if(w.sc>=-S0)y+=w.H*prof(w,s-w.sc)}return y};
const washE=(x,t)=>{const ph=t*FQ+nx(x,t)+KK*sqrt(S0),n=floor(ph-.5);let r=.15;for(let i=-1;i<2;i++){const k=n+i,T_=(ph-(k+.5+jit(k)))/FQ;if(T_<0||T_>8.6)continue;const R=(.4+3.3*big(k))*(.70+.42*vn(x*.16+k*5+100,k+50)+.22*vn(x*.62+k*3+100,k+80)),e=T_<2.5?1-(1-T_/2.5)**2:1-((T_-2.5)/5.9)**1.55;r=max(r,R*max(e,0))}return-r};
const fbn=(x,y)=>vn(x,y)*.55+vn(x*2.1+7.3,y*2.1+7.3)*.3+vn(x*4.3+3.1,y*4.3+3.1)*.15;
const land=(x,s)=>{const d=-s;let z=d<0?-bed(s):d*.072;if(d>6.5)z=.468+(d-6.5)*.022;const k=sm(14,27,d+3*(fbn(x*.045+70,3)-.5));z+=k*(1.5+2.6*fbn(x*.055+60,s*.055+90))+sm(26,60,d)*1.2;return z+(d>.6?min((d-.6)*.2,1)*.05*(fbn(x*.42+60,s*.42+90)-.5):0)};
export const model={yw,bed,eta,wash:washE,land};
/* What the sea sounds like from where you stand, right now. Every number comes from the same waves you see: each one heaves, lands with a soft
   rush, trails off in fizz, then slides up the sand and draws back. Returns loudness for [left,right] of each layer, and how open the roar is. */
const EARS=[-36,-21,-10,-3,3,10,21,36],CV=2*FQ/KK;
export const hear=(t,x,s,yaw)=>{const E={deep:[0,0],roar:[0,0],hiss:[0,0],wash:[0,0]},add=(k,e,pan)=>{E[k][0]+=e*(1-pan)*.5;E[k][1]+=e*(1+pan)*.5};let op=0,ow=1e-4;const n0=floor(t*FQ),cy=cos(yaw*PI/180),sy=sin(yaw*PI/180);
 for(const o of EARS){const X=x+o,at=(ds)=>{const d=hypot(o,ds),f=max(d,3);return[1/(1+(d/15)**1.3),(o*cy-ds*sy)/f*.8]};
  for(let m=-1;m<4;m++){const w=wv(n0+m,X,t);if(w.sc<-S0||w.p<-7)continue;const c=CV*sqrt(max(w.so+S0,1)),T_=(w.p-w.PL*.95)/c,A=(w.H0/1.15)**1.5,[g,pan]=at(w.sc-s),shore=sm(-1.5,3,w.sc);
   const crash=sm(-.45,.55,T_)*exp(-max(0,T_-.55)/1.75),roll=w.b*.34*lerp(1,.6,sm(2,17,w.p))*shore,r=(A*crash)**2+(A*roll)**2;add('roar',r*g*g,pan);op+=crash*crash*A*g*g;ow+=g*g*.35;
   add('deep',(A*A*sm(-1.5,.25,T_)*exp(-max(0,T_-.25)/1.1)*g)**2,pan*.4);const h=A*(sm(-.1,1.3,T_)*exp(-max(0,T_-1.3)/3.1)*.62+roll*.5)*g;add('hiss',h*h,pan)}
  const ph=t*FQ+nx(X,t)+KK*sqrt(S0),nk=floor(ph-.5);for(let i=-1;i<2;i++){const k=nk+i,T_=(ph-(k+.5+jit(k)))/FQ;if(T_<-.8||T_>8.6)continue;const R=(.4+3.3*big(k))/4.2,[g,pan]=at(-1-s),e=R*g*(sm(-.8,.7,T_)*lerp(1,.34,sm(.7,2.7,T_))*exp(-max(0,T_-2.7)/2.4));add('wash',e*e,pan)}}
 const q=1/EARS.length,out={open:clamp(op/ow)};for(const k in E)out[k]=E[k].map(e=>1-exp(-1.9*sqrt(e*q)));return out};

export async function makeBeach({X,V,SKYF,TONE,Cards,pair,add}){
 const{U,R,S,G,tex,ripple,puff,drip,H}=X,g=new T.Group(),rep=t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.anisotropy=4;R.initTexture(t)},[foam,sand,sandn,bark,barkn,dune]=await Promise.all([tex('foam.jpg',rep),tex('bsand.jpg',rep),tex('bsand-n.jpg',rep),tex('mbark.jpg',rep),tex('mbark-n.jpg',rep),pair('dune')]);
 const half=R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float'),N=512,SX=80,SS=64,mk=()=>new T.WebGLRenderTarget(N,N,{type:half?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.ClampToEdgeWrapping,depthBuffer:false});let A=mk(),B=mk();
 const K={tF:{value:A.texture},foam:{value:foam},sand:{value:sand},sandn:{value:sandn},me:{value:new T.Vector4},time:{value:0},glint:U.glint,mist:U.mist,rip:U.rip,tN:U.tN,deepC:{value:new T.Vector3},shC:{value:new T.Vector3},jx:{value:-31},son:{value:SON},dol:{value:[0,1,2,3].map(()=>new T.Vector4)}},NR=U.rip.value.length,un=o=>({...V,...K,...o});
 /* ---- foam and wetness, remembered from frame to frame: R fresh whitewater, G lace left behind, B how wet the sand is */
 const qs=new T.Scene,qc=new T.OrthographicCamera(-1,1,1,-1,0,1),simM=new T.ShaderMaterial({uniforms:{tP:{value:null},t:{value:0},dt:{value:.016},foam:K.foam,me:K.me,jx:K.jx,son:K.son,dol:K.dol},depthTest:false,depthWrite:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`precision highp float;varying vec2 u;uniform sampler2D tP,foam;uniform float t,dt,jx;uniform vec4 me,dol[4];${SEA}${ETA}
  void main(){float x=u.x*${SX}.,s=u.y*${SS}.-9.;x+=${SX}.*floor((me.x-x)/${SX}.+.5);vec3 w=sea(x,s,t);vec2 cur=vec2(vn(vec2(x*.35+50.,s*.35+t*.25+90.))-vn(vec2(x*.35+80.,s*.35-t*.2+90.)),vn(vec2(x*.4+20.,s*.4+t*.22+40.))-.5)*.75;float bw=smoothstep(3.,-1.,s);vec2 v=vec2(cur.x,cur.y+w.z*(1.-bw)+bw*(wash(x,t-.06)-wash(x,t+.06))/-.12*.8);vec2 b=vec2(x,s)-v*dt;vec4 p=texture2D(tP,vec2(b.x/${SX}.,(b.y+9.)/${SS}.));${half?'float dr=p.a;':'float dr=(p.a-.5)*8.;'}dr=clamp((dr+v.y*dt*.62)*exp(-dt*.11),-3.,3.);
   vec3 f=texture2D(foam,vec2(x,s-dr)*.17).brg;f=vec3(f.x,1.-f.x,f.z*.55+f.x*.45);float e=wash(x,t),cov=step(e,s);float src=w.y*smoothstep(.15,.6,f.b+.45*w.y);src=max(src,smoothstep(.5,.0,abs(s-e-.18))*step(.6,-e)*.55*smoothstep(-.02,.03,(e-wash(x,t+.15))));
   float jd=abs(x-jx-.06*s+2.)-2.6;src=max(src,smoothstep(1.1,.0,jd)*step(s,47.)*(.18+.5*max(w.x,0.))*step(0.,s)*smoothstep(.4,.7,f.b));vec2 md=vec2(x,s)-me.xy;src=max(src,smoothstep(.75,.25,length(md))*me.z*(.25+.75*me.w)*smoothstep(.3,.65,f.r));for(int i=0;i<4;i++)src=max(src,smoothstep(1.,.35,length((vec2(x,s)-dol[i].xy)*vec2(.95,1.9)))*dol[i].z*smoothstep(.35,.62,f.b));
   float a=p.r*exp(-dt/(.75+.75*f.b));a=max(a,min(src,1.)*min(1.,dt*9.)+a*(1.-min(1.,dt*9.)*step(a,src)));float l=p.g*exp(-dt*(s<1.?.40:.19)*(1.35-.75*f.r));l=max(l,min(a*1.05,.92));if(cov<.5){l=0.;a=0.;}float wt=max(p.b*exp(-dt/16.)-dt*.002,cov);gl_FragColor=vec4(a,l,wt,${half?'dr':'dr/8.+.5'});}`});qs.add(new T.Mesh(new T.PlaneGeometry(2,2),simM));
 const sim=(t,dt)=>{simM.uniforms.tP.value=A.texture;simM.uniforms.t.value=t;simM.uniforms.dt.value=dt;R.setRenderTarget(B);R.render(qs,qc);R.setRenderTarget(null);[A,B]=[B,A];K.tF.value=A.texture};
 const FOAMT=`vec4 mem(float x,float s){return texture2D(tF,vec2(x/${SX}.,(s+9.)/${SS}.));}`;
 const SANDF=`uniform sampler2D sand,sandn;vec3 sandAt(vec2 p){vec3 a=texture2D(sand,p/1.6).rgb,b=texture2D(sand,p.yx*vec2(.27,-.27)+.37).rgb;a=mix(a,b,smoothstep(.35,.65,vn(p*.31+60.)));a*=a;return a*(.86+.28*vn(p*.13+80.));}`;
 const HAZE=`float ds=length(vW);vec3 hzc=skyAt(normalize(vec3(vW.x,ds*.018,vW.z)),4.5);`;
 /* ---- the sea */
 const near=[],rows=[];const M0=-1;for(let m=M0;m<13;m++){const F_=m<4?34:m<7?20:9,B_=m<4?24:m<7?14:7;for(let i=0;i<F_;i++)rows.push([m,-1+i/F_]);for(let i=0;i<B_;i++)rows.push([m,i/(B_-1)])}
 const NC=150,NRW=rows.length,vs=new Float32Array(NC*NRW*3),ix=[];rows.forEach(([m,u],i)=>{for(let j=0;j<NC;j++)vs.set([j/(NC-1)*2-1,u,m],(i*NC+j)*3)});for(let i=0;i<NRW-1;i++)if(rows[i][0]===rows[i+1][0])for(let j=0;j<NC-1;j++){const a=i*NC+j,b=a+NC;ix.push(a,a+1,b,b,a+1,b+1)}const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(vs,3));sg.setIndex(ix);
 const seaFrag=`precision highp float;uniform sampler2D tF,tN,foam;uniform float time,eye,hz,blur,jx;uniform vec3 sun,sunC,amb,deepC,shC;uniform vec4 glint,mist,me,rip[${NR}];varying vec3 vW,vN;varying vec4 vA;varying vec4 vB;varying float vL;${SEA}${ETA}${SKYF}${TONE}${FOAMT}${SANDF}
  void main(){float x=vA.x,s=vA.y,t=time,join=1.5;if(s<4.)join+=1.1*(vn(vec2(x*1.1+80.,s*1.1+60.))-.5)+.9*(vn(vec2(x*4.7+80.,s*4.7+60.))-.5)+.5*(vn(vec2(x*17.+80.,s*17.+60.))-.5);
   #ifdef WASH
   if(s>join)discard;float edge=wash(x,t);if(s<edge)discard;
   #else
   if(s<join-.14)discard;float edge=-9.;
   #endif
   vec3 v=normalize(vW-vec3(0.,eye,0.));float far=length(vW.xz),dn=length(vW-vec3(0.,eye,0.));vec2 P=vec2(x,s);float H=vA.z,b=vA.w,g=vB.x,e=vB.y;
   // surface detail: swell-driven chop, capillary ripples, each fading out before it can shimmer
   float u=vB.z;vec4 fm=mem(x,s);float inb=smoothstep(55.,50.,s)*(1.-smoothstep(33.,39.,abs(x-me.x))),dr=${half?'fm.a':'(fm.a-.5)*8.'}*inb;fm.rgb*=inb;vec2 Pn=vec2(x,s-dr),Pf=vec2(x+.30*sin(s*.43+t*.11)+.16*sin(s*1.1-t*.17),s+vW.y*1.25-dr);
   vec2 r1=texture2D(tN,Pn*.23+t*vec2(.012,.028)).xy-.5,r2=texture2D(tN,P.yx*.071+t*vec2(-.015,.011)).xy-.5,r3=texture2D(tN,Pn*.83-t*vec2(.03,.05)).xy-.5,r4=texture2D(tN,P*.021+t*vec2(.004,.012)).xy-.5;float sl=mix(.35,1.,smoothstep(-.5,4.,s));vec2 rp=(r1*.42*exp(-far*.022)+r2*.55*exp(-far*.006)+r3*.26*exp(-far*.06)+r4*.62*smoothstep(8.,60.,far)*exp(-far*.0016))*sl*(1.+.5*clamp(u,-1.,1.)*-1.);
   vec3 gN=normalize(vN);if(!gl_FrontFacing)gN=-gN;gN=normalize(mix(gN,vec3(0.,.5,.86),clamp(vL*1.6,0.,1.)*smoothstep(0.,.25,b)));if(b>.02&&(!gl_FrontFacing||gN.y<.2||dot(gN,v)>-.04))gN=normalize(vec3(gN.x*.5,.35,.8));float under=step(gN.y,-.05);vec3 tx=normalize(vec3(1.,0.,0.)-gN*gN.x),ty=cross(gN,tx);
   for(int i=0;i<${NR};i++){vec4 r=rip[i];if(r.w<=0.||r.z>5.)continue;vec2 e=vW.xz-r.xy;float L=length(e)+1e-4,q=L-r.z*.85,w=exp(-q*q*(4.6/(1.+r.z*.7)))*exp(-r.z*.8)*r.w/(1.+L*.22);rp+=e/L*cos(q*13.)*w*.20;}
   vec3 N=normalize(gN+tx*rp.x+ty*rp.y);if(dot(N,v)>-.02)N=normalize(N-v*(dot(N,v)+.03));
   // reflection
   float ct=clamp(dot(-v,N),0.,1.),F=.02+.98*pow(1.-ct,5.);F=min(F,mix(1.,.52,smoothstep(6.,120.,far)));vec3 rd=reflect(v,N);rd.y=abs(rd.y)*.92+.05+.26*smoothstep(8.,160.,far);rd=normalize(rd);float rb=1.2+blur+2.6*smoothstep(3.,120.,far);vec3 sky=skyAt(rd,rb);sky=mix(sky,skyAt(normalize(vec3(rd.x,rd.y*.4+.02,rd.z)),5.)*vec3(.30,.34,.34),smoothstep(.45,-.2,rd.y+.2*e)*.55*(1.-under)*smoothstep(.3,.8,e)*.6);
   // into the water: light lost with depth, sand below in the shallows, stirred-up sand near the break
   float D=max(bed(s),0.)+max(vW.y-0.,-.1)+.02;
   #ifdef WASH
   D=film(x,s,t)+max(vB.w,0.);
   #endif
   vec3 rf=refract(v,N,.75);float L=D/max(-rf.y,.35);vec3 ab=exp(-(L*.8+D*.7)*mix(vec3(1.5,.62,.60),vec3(.80,.66,.86),smoothstep(11.,0.,s)));vec2 bp=P+vec2(rf.x,-rf.z)*L;vec3 bot=vec3(0.);if(D<2.2){float ca=pow(max(1.-abs(texture2D(tN,bp*.41+t*.02).x+texture2D(tN,bp.yx*.37-t*.017).y-1.)*1.7,0.),2.);bot=sandAt(bp)*.62*(amb*.75+sunC*max(sun.y,.12)*(.62+.5*ca*smoothstep(.04,.25,D)));}
   float turb=clamp(fm.g*.75+fm.r+.35*smoothstep(9.,0.,s),0.,1.);vec3 lit=amb*.62+sunC*(.055+.17*max(sun.y,0.));vec3 vol=mix(mix(deepC,shC,clamp(exp(-max(bed(s),0.)*.75)+.12*vn(P*.045+t*.02),0.,1.)),shC*vec3(1.25,1.02,.74),turb*.55)*lit;
   vec3 body=bot*ab+vol*(1.-ab);
   // sunlight glowing through a thinning crest
   float th=smoothstep(.28,.95,e)*smoothstep(.45,1.,g+smoothstep(.6,1.,vB.w*0.+H*1.2)*.5)*(1.-b);float face=1.-smoothstep(.25,.93,gN.y),up_=smoothstep(.15,.95,e)*smoothstep(.35,.8,H)*(1.-b);float bk=pow(max(dot(v,sun),0.),3.);body+=shC*vec3(.34,1.25,.95)*(amb*.7+sunC*.30)*up_*face*(.55+.75*e*e+1.8*bk);
   body=tone(body*.62);vec3 col=mix(body,sky*.92,F);vec3 h=normalize(sun-v);float sp=pow(max(dot(N,h),0.),mix(520.,140.,smoothstep(5.,90.,far)));col+=glint.rgb*glint.w*9.*sp*smoothstep(-.02,.06,sun.y)*(1.-under);
   // foam. One layer rides the breaking front and tumbles with it; the other is what it leaves behind, lying on the water and drifting with it
   float xi=vB.w,ride=b*smoothstep(-2.6,-1.1,xi)*(1.-smoothstep(.7,2.4,xi));
   #ifdef WASH
   {float ph=t*FQ+nx(x,t)+KK*sqrt(max(s+S0,0.)),n0=floor(ph-.5);for(int i=-1;i<2;i++){Wv o=wv(n0+float(i),x,t);if(o.sc<-S0)continue;float q=s-o.sc,k=o.b*smoothstep(-2.6,-1.1,q)*(1.-smoothstep(.7,2.4,q));if(k>ride){ride=k;xi=q;}}}
   #endif
   vec2 Fr=vec2(x*1.02+3.1,xi*1.05+vW.y*1.5+t*.95),Fs=vec2(Pf.y,-Pf.x)*vec2(1.,.93);vec3 s1=texture2D(foam,Pf*.20).rgb,s2=texture2D(foam,Fs*.61+.27).rgb,s3=texture2D(foam,Pf*1.53+.5).rgb,w1=texture2D(foam,Fr*.19).rgb,w2=texture2D(foam,Fr.yx*.52+.4).rgb,w3=texture2D(foam,Fr*1.45+.2).rgb;
   vec2 gx=dFdx(Pf),gy=dFdy(Pf);float lod=.5*log2(max(dot(gx,gx),dot(gy,gy))*30000.+1e-6),mm=smoothstep(2.2,5.2,lod);
   float T1=smoothstep(.10,.90,s1.r*.50+s2.r*.34+s3.r*.16),fine=mix(s3.g*.6+texture2D(foam,Fs*3.7).g*.4,.5,mm),Bs=s1.b*.6+s2.b*.4,Bw=w1.b*.42+w2.b*.33+w3.b*.25;
   float fr=clamp(fm.r,0.,1.),old=clamp(fm.g,0.,1.),rag=(vn(vec2(x*.9+80.,s*.25+90.))-.5)*1.1+(Bw-.5)*1.3;float wh=ride*smoothstep(-1.5,-.8,xi+rag*.5)*(1.-smoothstep(.3,2.2,xi+rag));
   #ifdef WASH
   wh*=smoothstep(-1.8,.6,s);
   #endif
   // fresh foam closes over; as it ages holes open, join up, and only soft flecks remain
   float cf=fr*1.06,af=smoothstep(1.-cf-.10,1.-cf+.26,T1*.55+Bs*.45+(fine-.5)*.16);af=mix(af,clamp(cf,0.,1.),mm*.8);float co=old*.86,th_=T1-(1.-co),ao=smoothstep(-.06,.42,th_+(fine-.5)*.34*(1.-smoothstep(.1,.5,th_)));ao=mix(ao,co*co*.8,mm)*(.24+.70*old);
   float cw=wh*1.12*clamp(b*2.6-1.45*smoothstep(-1.3,.5,xi),0.,1.),aw=smoothstep(1.-cw-.10,1.-cw+.20,Bw*.6+w2.r*.4);float a=max(max(af*(.55+.42*fr),ao),aw);
   a=max(a,smoothstep(.55,1.,g)*(1.-b)*smoothstep(.90,1.,e)*smoothstep(.35,.75,Bs)*.8);a=max(a,smoothstep(.02,.35,vL)*smoothstep(.75-.65*max(g*g,b),1.15-.5*b,vL*.7+Bw*.5));
   #ifdef WASH
   float ed=s-edge;a=max(a,smoothstep(.0,.035,ed)*(1.-smoothstep(.05,.09+.26*s2.b,ed))*(.35+.6*smoothstep(.2,.7,Bs)));
   #endif
   for(int i=0;i<${NR};i++){vec4 z=rip[i];if(z.w<=0.||z.z>4.)continue;float L2=length(vW.xz-z.xy);a=max(a,(1.-smoothstep(0.,.25+.8*z.w+z.z*.22,L2))*exp(-z.z*1.1)*min(1.,z.w)*smoothstep(.45,.8,T1*.6+fine*.4));}
   // it has body: soft billows, fine bubbles, light soaking through where it is thin
   float e2=.010,rw=clamp(aw*1.2,0.,1.);vec2 gs=vec2(texture2D(foam,Pf*.20+vec2(e2,0.)).b-s1.b,texture2D(foam,Pf*.20+vec2(0.,e2)).b-s1.b),gw=vec2(texture2D(foam,Fr*.19+vec2(e2,0.)).b-w1.b,texture2D(foam,Fr*.19+vec2(0.,e2)).b-w1.b);gw+=vec2(texture2D(foam,Fr*1.45+.2+vec2(e2*2.5,0.)).b-w3.b,texture2D(foam,Fr*1.45+.2+vec2(0.,e2*2.5)).b-w3.b)*.55;vec2 gg=mix(gs*1.4,gw*3.4,rw)*(1.-.6*mm);
   float spent=max(smoothstep(.55,.8,g),smoothstep(0.,.05,b));vec3 gF=normalize(mix(gN,normalize(vec3(gN.x*.5,.35,.8)),spent*(1.-smoothstep(.05,.3,gN.y))));vec3 fN=normalize(gF-tx*gg.x-ty*gg.y+vec3(0.,.18,0.));float wrap=clamp(dot(fN,sun)*.55+.45,0.,1.),bil=mix(Bs,Bw,rw),thick=max(rw,fr);float fw=mix(fine,w3.g*.55+w2.g*.45,rw),cre=mix(1.,mix(.46,1.05,smoothstep(.06,.66,bil)),.35+.65*thick)*(.76+.32*fw);
   vec3 fc=(amb*(.64+.36*fN.y)*.84+sunC*max(wrap,.36)*.235)*cre*mix(vec3(.90,.96,.965),vec3(1.),thick);fc*=1.-.40*under*(1.-spent);fc=tone(fc);
   vec3 lc=mix(mix(col,fc,.72),fc,smoothstep(.15,.8,thick));col=mix(col,lc,clamp(a,0.,1.)*.96);
   ${HAZE}float hk=1.-exp(-dn*hz);col=mix(col,hzc,clamp(hk+smoothstep(500.,1300.,far)*.65,0.,1.));gl_FragColor=vec4(sqrt(max(col,0.))+(h2(gl_FragCoord.xy+fract(t)*61.)-.5)*.012,1.);}`;
 const seaM=new T.ShaderMaterial({uniforms:un({}),side:T.DoubleSide,toneMapped:false,vertexShader:`precision highp float;uniform vec3 off;uniform float time,flip;varying vec3 vW,vN;varying vec4 vA,vB;varying float vL;${SEA}
  float gE,gXi,gT;Wv gW;
  // one point of the surface: column position x, wave index n, place along that wave's profile u (-1 front trough, 0 crest, 1 back)
  vec3 P(float x,float n,float u,float t){float base=t*FQ+nx(x,t),c=n+.5+jit(n);gW=wv(n,x,t);float gf=.5*(1.+jit(n)-jit(n-1.)),gb=.5*(1.+jit(n+1.)-jit(n));float a0=(c-base)/KK,sc0=a0>0.?a0*a0:0.;float af=(c-gf-base)/KK,ab_=(c+gb-base)/KK;float Gf=sc0-(af>0.?af*af:0.),Gb=(ab_>0.?ab_*ab_:0.)-sc0;
   float w=(.16+.42*gW.H),lp=0.,ta=0.,xi;const float LP=.38;if(u<0.){float uf=-u;if(uf<LP){ta=uf/LP;xi=-min(w,Gf*.5)*ta;lp=1.;}else xi=-(min(w,Gf*.5)+pow((uf-LP)/(1.-LP),1.8)*(Gf-min(w,Gf*.5)));}else xi=pow(u,1.9)*Gb;
   if(sc0<=0.)xi=u<0.?0.:pow(u,1.9)*Gb;float s=sc0+xi-S0;vec2 pf=prof(gW,xi);float y=0.;gT=0.;gE=pf.x;gXi=xi;float e=pf.x;float lift=smoothstep(0.,.25,gW.g)*(1.-gW.b);y=gW.H*(pf.y-(u<0.?(e-pow(e,1.7))*lift*(1.-lp*(1.-ta)):0.));
   for(float i=-1.;i<2.;i+=2.){Wv o=wv(n+i,x,t);if(o.sc>-S0)y+=o.H*prof(o,s-o.sc).y;}
   if(lp>.5&&lift>0.){float g=gW.g*(.72+.42*vn(vec2(x*.38+n*9.+90.,n+40.))),H=gW.H,Lp=H*(.30+1.05*g)*sqrt(g),dr=H*.92*g*g;vec2 A=vec2(0.,0.),Tp=vec2(-Lp,-dr),Bq=vec2(-w*(1.-.35*g),y-gW.H*.85+gW.H*.0-0.);float yb=-H*(1.-e)*1.05;Bq=vec2(-w*.8,yb*.55-.12*H*g);vec2 q;if(ta<.5){float k=ta*2.,m=1.-k;q=A*m*m+2.*k*m*vec2(-.58*Lp,.05*H)+k*k*Tp;}else{float k=ta*2.-1.,m=1.-k;q=Tp*m*m+2.*k*m*vec2(-.30*Lp,-.16*H-dr*.10)+k*k*Bq;}float top=gW.H*.94;for(float i=-1.;i<2.;i+=2.){Wv o=wv(n+i,x,t);if(o.sc>-S0)top+=o.H*prof(o,gW.sc-o.sc).y;}vec2 r=vec2(sc0-S0+q.x,top+q.y);s=mix(s,r.x,lift);y=mix(y,r.y,lift);gT=lift*max(0.,1.-abs(ta-.47)*5.);}
   // tumbling whitewater is lumpy and ragged
   float bz=gW.b*smoothstep(-1.7,-.25,xi)*(1.-smoothstep(.3,3.2,xi));if(bz>0.){float l=vn(vec2(x*1.05+n*7.+90.,xi*1.3+t*1.5+50.))*.42+vn(vec2(x*2.6+90.,xi*2.9-t*2.6+90.))*.34+vn(vec2(x*5.2+90.,xi*5.+t*3.9+90.))*.22+vn(vec2(x*12.5+90.,xi*9.-t*5.+90.))*.13*(1.-smoothstep(12.,26.,abs(x-off.x)+abs(s-(-off.z-yw(x)))))-.50;y+=bz*l*gW.H*.56;s-=bz*(vn(vec2(x*.9+n*5.+90.,t*.9+30.))-.4)*gW.H*.9*smoothstep(.4,-.6,xi);}
   if(s<8.)y=max(y,-bed(s)+.012+.075*(1.-smoothstep(2.6,4.6,s)));return vec3(x,y,s);}
  void main(){float t=time,x=off.x+position.x*0.+3.2*sinh(position.x*6.2),n=floor(t*FQ)+position.z,u=position.y;float du=u<0.?.012:.02,dx=max(.12,abs(x-off.x)*.03);vec3 p=P(x,n,u,t);Wv w=gW;vL=gT;float e=gE,xi=gXi;float ud=(u>=.999||(u<0.&&u+du>=0.))?-du:du;vec3 pu=P(x,n,u+ud,t),px=P(x+dx,n,u,t);
   vec3 a=vec3(p.x,p.y,-(p.z+yw(p.x))),b=vec3(pu.x,pu.y,-(pu.z+yw(pu.x))),c=vec3(px.x,px.y,-(px.z+yw(px.x)));vec3 nn=cross(c-a,b-a)*sign(ud);nn*=(dot(nn,nn)>1e-14)?1.:0.;if(dot(nn,nn)<1e-14)nn=vec3(0.,1.,0.);vN=normalize(nn);
   float D=max(bed(p.z),.12);vA=vec4(p.x,p.z,w.H,w.b);vB=vec4(w.g,e,-p.y*sqrt(9.8/(D+.25))*.75,xi);vW=a-vec3(off.x,0.,off.z);vW.y*=flip;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,fragmentShader:seaFrag});
 const seaO=new T.Mesh(sg,seaM);seaO.frustumCulled=false;seaO.renderOrder=-6;g.add(seaO);
 // the last few metres: water running up the sand
 {const NC2=170,NR2=100,v=new Float32Array(NC2*NR2*3),i2=[];for(let i=0;i<NR2;i++)for(let j=0;j<NC2;j++)v.set([j/(NC2-1)*2-1,-8+i/(NR2-1)*11,0],(i*NC2+j)*3);for(let i=0;i<NR2-1;i++)for(let j=0;j<NC2-1;j++){const a=i*NC2+j,b=a+NC2;i2.push(a,a+1,b,b,a+1,b+1)}const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(v,3));b.setIndex(i2);
  const m=new T.Mesh(b,new T.ShaderMaterial({defines:{WASH:1},uniforms:un({}),side:T.DoubleSide,toneMapped:false,vertexShader:`precision highp float;uniform vec3 off;uniform float time;varying vec3 vW,vN;varying vec4 vA,vB;varying float vL;${SEA}${ETA}
   float Y(float x,float s,float t,out float ov){vec3 w=sea(x,s,t);float l=land(x,s)+film(x,s,t);ov=max(w.x-l,0.);return max(w.x+.0,l)+.004;}
   void main(){vL=0.;float t=time,x=off.x+2.4*sinh(position.x*5.6),s=position.y,o,o2;float y=Y(x,s,t,o),yx=Y(x+.15,s,t,o2),ys=Y(x,s+.12,t,o2);vec3 w=sea(x,s,t);vN=normalize(vec3(-(yx-y)/.15,1.,(ys-y)/.12));vA=vec4(x,s,.2,0.);vB=vec4(0.,0.,(wash(x,t+.1)-wash(x,t-.1))/.2*smoothstep(1.5,-1.,s)*.7+w.z*.5,o);vW=vec3(x,y,-(s+yw(x)))-vec3(off.x,0.,off.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,fragmentShader:seaFrag}));m.frustumCulled=false;m.renderOrder=-5.9;g.add(m)}
 /* ---- sand */
 {const NC3=190,R3=[];for(let s=3;s>-9;s-=.22)R3.push(s);for(let s=-9;s>-24;s-=.5)R3.push(s);for(let s=-24;s>-90;s-=1.6)R3.push(s);const v=new Float32Array(NC3*R3.length*3),i3=[];R3.forEach((s,i)=>{for(let j=0;j<NC3;j++)v.set([j/(NC3-1)*2-1,s,0],(i*NC3+j)*3)});for(let i=0;i<R3.length-1;i++)for(let j=0;j<NC3-1;j++){const a=i*NC3+j,b=a+NC3;i3.push(a,b,a+1,b,b+1,a+1)}const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(v,3));b.setIndex(i3);
  const m=new T.Mesh(b,new T.ShaderMaterial({uniforms:un({}),side:T.DoubleSide,toneMapped:false,vertexShader:`precision highp float;uniform vec3 off;varying vec3 vW,vN;varying vec2 vP;${SEA}${ETA}void main(){float x=off.x+2.6*sinh(position.x*5.9),s=position.y,y=land(x,s),e=.2+abs(x-off.x)*.02;vN=normalize(vec3(-(land(x+e,s)-y)/e,1.,(land(x,s+e)-y)/e));vP=vec2(x,s);vW=vec3(x,y,-(s+yw(x)))-vec3(off.x,0.,off.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
   fragmentShader:`precision highp float;uniform sampler2D tF,foam;uniform vec3 sun,sunC,amb;uniform float hz,eye,time,blur;uniform vec4 me;varying vec3 vW,vN;varying vec2 vP;${SEA}${SKYF}${TONE}${FOAMT}${SANDF}void main(){vec3 v=normalize(vW-vec3(0.,eye,0.)),n=normalize(vN);float far=length(vW.xz),s=vP.y;vec4 m=mem(vP.x,clamp(s,-8.9,50.));float inb=smoothstep(39.,33.,abs(vP.x-me.x));float wt=mix(smoothstep(-2.6,-1.6,s+.8*vn(vP*.3+50.)),m.b,inb)*smoothstep(-8.8,-7.5,s);wt=max(wt,smoothstep(-1.6,.2,s));float damp=max(wt,.55*smoothstep(-6.8,-4.6,s+1.5*(fb(vP*.33+70.)-.5)));
    vec3 c=sandAt(vP);vec2 bn=(texture2D(sandn,vP/1.6).xy-.5)*exp(-far*.05)+(texture2D(sandn,vP.yx*.21+.3).xy-.5)*.8*exp(-far*.012);n=normalize(n+vec3(bn.x,0.,-bn.y)*1.5*(1.-smoothstep(.3,.9,wt)));float rp=0.;c*=mix(vec3(1.),vec3(.40,.375,.345),smoothstep(.05,.8,damp));
    float wd=(s+5.6+.5*sin(vP.x*.5)+.7*(vn(vec2(vP.x*.3+60.,4.))-.5))/.10,wf=texture2D(foam,vec2(vP.x*.55,s*1.6)).r;float wr=smoothstep(.62,.80,wf)*exp(-wd*wd)*smoothstep(.45,.6,vn(vec2(vP.x*.8+60.,9.)));c=mix(c,vec3(.050,.036,.020),wr*.7);
    vec3 k=c*(amb*(.62+.38*n.y)*1.05+sunC*max(dot(n,sun),0.)*.62);float gl=smoothstep(.45,.98,wt);float ct=max(dot(-v,vec3(0.,1.,0.)),0.),F=.02+.90*pow(1.-ct,4.2);vec2 rn=(texture2D(sandn,vP*.33).xy-.5)*.10*exp(-far*.04);vec3 r=reflect(v,normalize(vec3(rn.x,1.,rn.y)));r.y=max(r.y,.02);k=mix(k,skyAt(normalize(r),1.6+3.2*(1.-gl)+blur),F*gl*.82);k+=sunC*pow(max(dot(n,normalize(sun-v)),0.),60.)*.10*gl;
    k=tone(k);${HAZE}k=mix(k,hzc,1.-exp(-ds*hz));gl_FragColor=vec4(sqrt(k)+(h2(gl_FragCoord.xy)-.5)*.01,1.);}`}));m.frustumCulled=false;m.renderOrder=-7;g.add(m)}
 /* ---- footprints, until the next wave takes them */
 const FP=[],fc=document.createElement('canvas');fc.width=64;fc.height=128;{const c=fc.getContext('2d'),el=(x,y,a,b,o,col)=>{const q=c.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,col(o));q.addColorStop(.7,col(o*.8));q.addColorStop(1,col(0));c.save();c.translate(x,y);c.scale(a,b);c.fillStyle=q;c.fillRect(-1,-1,2,2);c.restore()};const dk=o=>`rgba(58,30,16,${o})`,lt=o=>`rgba(255,236,205,${o})`;el(33,40,24,34,.20,lt);el(33,42,20,30,.60,dk);el(32,70,15,34,.50,dk);el(32,97,17,22,.60,dk);el(31,96,9,12,.35,dk)}
 const ft=new T.CanvasTexture(fc);ft.colorSpace=T.NoColorSpace;const fg=new T.InstancedBufferGeometry(),pq=new T.PlaneGeometry(1,1).rotateX(-PI/2);fg.index=pq.index;fg.attributes.position=pq.attributes.position;fg.attributes.uv=pq.attributes.uv;const fa=new T.InstancedBufferAttribute(new Float32Array(56*4),4),fb2=new T.InstancedBufferAttribute(new Float32Array(56*2),2);fa.setUsage(T.DynamicDrawUsage);fb2.setUsage(T.DynamicDrawUsage);fg.setAttribute('iP',fa);fg.setAttribute('iQ',fb2);fg.instanceCount=0;
 const fm=new T.Mesh(fg,new T.ShaderMaterial({uniforms:un({map:{value:ft}}),transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:`attribute vec4 iP;attribute vec2 iQ;uniform vec3 off;varying vec2 u;varying float a;varying vec3 vW;void main(){u=uv;a=iQ.y;float c=cos(iP.w),s=sin(iP.w);vec3 p=position*vec3(.125,1.,.29);if(iQ.x<0.)u.x=1.-u.x;p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c);p+=iP.xyz-off;p.y+=.006;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`precision highp float;uniform sampler2D map;varying vec2 u;varying float a;varying vec3 vW;void main(){vec4 c=texture2D(map,u);gl_FragColor=vec4(c.rgb,c.a*a*exp(-length(vW)*.04));}`}));fm.frustumCulled=false;fm.renderOrder=-6.8;g.add(fm);
 /* ---- jetty, pier, driftwood */
 const stoneM=k=>new T.ShaderMaterial({uniforms:un({bk:{value:bark},bn:{value:barkn},sd:{value:sand},sdn:{value:sandn}}),side:T.DoubleSide,toneMapped:false,defines:{KIND:k},vertexShader:`uniform vec3 off;attribute vec3 col;varying vec3 vW,vN,vO,vC;void main(){vO=position;vC=col;vN=normal;vW=position-off;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,fragmentShader:`precision highp float;uniform vec3 sun,sunC,amb;uniform float hz,eye,time;uniform sampler2D bk,bn,sd,sdn;varying vec3 vW,vN,vO,vC;${SEA}${SKYF}${TONE}void main(){vec3 n=normalize(vN),v=normalize(vW-vec3(0.,eye,0.));if(dot(n,v)>0.)n=-n;vec3 c=vC;float y=vO.y,wet=smoothstep(.75,.25,y+.35*(vn(vO.xz*1.3+50.)-.5));
   #if KIND==0
   vec3 m=abs(n);m=pow(m,vec3(4.));m/=m.x+m.y+m.z;vec3 g1=texture2D(sd,vO.zy*.9).rgb*m.x+texture2D(sd,vO.xz*.9).rgb*m.y+texture2D(sd,vO.xy*.9).rgb*m.z,g2=texture2D(sd,vO.zy*.23+.4).rgb*m.x+texture2D(sd,vO.xz*.23+.4).rgb*m.y+texture2D(sd,vO.xy*.23+.4).rgb*m.z;float sp=dot(g1*g1,vec3(.95)),a=vn(vO.xz*1.6+vO.y*1.1+90.)*.6+dot(g2*g2,vec3(.4));c*=mix(.45,1.35,smoothstep(.55,1.35,sp))*(.75+.45*a);vec3 b1=texture2D(sdn,vO.zy*.45).xyz-.5,b2=texture2D(sdn,vO.xz*.45).xyz-.5,b3=texture2D(sdn,vO.xy*.45).xyz-.5;n=normalize(n+(vec3(0.,b1.y,b1.x)*m.x+vec3(b2.x,0.,b2.y)*m.y+vec3(b3.x,b3.y,0.)*m.z)*1.5);c*=mix(1.,.55,smoothstep(.3,-.6,n.y));c=mix(c,vec3(.030,.034,.020)*(.6+a),smoothstep(.55,.05,y+.3*(a-.5))*.85);
   #else
   vec2 u=vC.yz;vec3 t=texture2D(bk,u).rgb,q=texture2D(bn,u).rgb*2.-1.;float l=dot(t*t,vec3(.4));c=mix(vec3(.085,.072,.058),vec3(.37,.335,.29),smoothstep(.015,.24,l))*vC.x;n=normalize(n+vec3(q.x,q.y*.3,q.x*.5)*.45);wet*=.4;
   #endif
   c*=mix(1.,.48,wet);vec3 k=c*(amb*(.55+.45*n.y)*1.05+sunC*max(dot(n,sun),0.)*.62+sunC*vec3(.05,.045,.03)*max(-n.y*.5+.5,0.));k+=skyAt(reflect(v,n),4.5)*(.02+.4*pow(1.-max(dot(n,-v),0.),5.))*wet*.7+sunC*pow(max(dot(n,normalize(sun-v)),0.),50.)*.22*wet;k=tone(k);${HAZE}k=mix(k,hzc,1.-exp(-ds*hz));gl_FragColor=vec4(sqrt(k),1.);}`});
 const jx=s=>K.jx.value+.06*s-2,solid=(P,N_,C,I,k)=>{const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('normal',new T.Float32BufferAttribute(N_,3));b.setAttribute('col',new T.Float32BufferAttribute(C,3));b.setIndex(I);const m=new T.Mesh(b,stoneM(k));m.frustumCulled=false;m.renderOrder=-6.5;g.add(m);return m};
 let sd=7;const rr=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
 {const P=[],Nn=[],C=[],I=[],base=new T.IcosahedronGeometry(1,4),bp=base.attributes.position,key=new Map,uniq=[],idx=[];for(let i=0;i<bp.count;i++){const k=[bp.getX(i),bp.getY(i),bp.getZ(i)].map(v=>v.toFixed(3)).join();if(!key.has(k)){key.set(k,uniq.length);uniq.push([bp.getX(i),bp.getY(i),bp.getZ(i)])}idx.push(key.get(k))}
  for(let r=0;r<250;r++){const s=-11+rr()*60,o=(rr()+rr()+rr()-1.5)*2.5,top=1.25*(1-(abs(o)/3.4)**2),x=jx(s)+o,y=s+yw(x),z=lerp(max(-bed(s),-.8)-.2,max(top,-.1),rr()**.6),sc=.55+rr()*.65,sx=sc*(.8+rr()*.6),sy=sc*(.6+rr()*.35),sz=sc*(.8+rr()*.5),q=new T.Quaternion().setFromEuler(new T.Euler(rr()*6,rr()*6,rr()*6)),b=P.length/3,cut=Array.from({length:15},()=>{const v=new T.Vector3(rr()-.5,rr()-.5,rr()-.5).normalize();return[v,.50+rr()*.30]}),gy=.20+rr()*.13,cc=[gy*(1+.10*(rr()-.3)),gy*.97,gy*(.93+.05*rr())],loc=[];
   for(const u of uniq){const v=new T.Vector3(...u);for(const[n,d]of cut){const k=v.dot(n)-d;if(k>0)v.addScaledVector(n,-k)}v.multiplyScalar(1.12+.07*(vn(u[0]*3+9+r,u[1]*3+u[2]*2+9)-.5));v.x*=sx;v.y*=sy;v.z*=sz;v.applyQuaternion(q);loc.push(v)}const nn=loc.map(()=>new T.Vector3),e1=new T.Vector3,e2=new T.Vector3;for(let i=0;i<idx.length;i+=3){const[a,c,d]=[idx[i],idx[i+1],idx[i+2]];e1.subVectors(loc[c],loc[a]);e2.subVectors(loc[d],loc[a]);e1.cross(e2);nn[a].add(e1);nn[c].add(e1);nn[d].add(e1);I.push(b+a,b+c,b+d)}loc.forEach((v,i)=>{P.push(v.x+x,v.y+z,v.z-y);nn[i].normalize();Nn.push(nn[i].x,nn[i].y,nn[i].z);C.push(...cc)})}solid(P,Nn,C,I,0)}
 {const P=[],Nn=[],C=[],I=[],tube=(pts,rad_,seg,tone_)=>{const b=P.length/3,n=pts.length,U_=new T.Vector3(.2,1,.1);let L=0;const q=2*max(1,Math.round(rad_[0]*8));for(let i=0;i<n;i++){const a=pts[max(0,i-1)],c=pts[min(n-1,i+1)],t=new T.Vector3().subVectors(c,a).normalize(),u=new T.Vector3().crossVectors(t,U_).normalize(),w=new T.Vector3().crossVectors(t,u);if(i)L+=pts[i].distanceTo(pts[i-1]);for(let j=0;j<=seg;j++){const k=j/seg*2*PI,d=u.clone().multiplyScalar(cos(k)).addScaledVector(w,sin(k)),r=rad_[i]*(1+.10*sin(k*3+i*.6)*(seg>8?1:0));P.push(pts[i].x+d.x*r,pts[i].y+d.y*r,pts[i].z+d.z*r);Nn.push(d.x,d.y,d.z);C.push(tone_,j/seg*q,L*1.4)}}for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=b+i*(seg+1)+j,c=a+seg+1;I.push(a,c,a+1,a+1,c,c+1)}};
  const box=(cx,cy,cz,wx,wy,wz,tn)=>{const b0=new T.BoxGeometry(wx,wy,wz),p=b0.attributes.position,n=b0.attributes.normal,b=P.length/3;for(let i=0;i<p.count;i++){P.push(p.getX(i)+cx,p.getY(i)+cy,p.getZ(i)+cz);Nn.push(n.getX(i),n.getY(i),n.getZ(i));const X_=p.getX(i)+cx,Y_=p.getY(i)+cy,Z_=p.getZ(i)+cz;C.push(tn,(abs(n.getY(i))>.5?X_:Y_)*2.2,(abs(n.getX(i))>.5||abs(n.getY(i))>.5?Z_:X_)*1.1)}for(const k of b0.index.array)I.push(b+k)};
  // driftwood: a bleached trunk with broken limbs, half sunk in the sand
  const log=(x0,s0,a,L,r0)=>{const pts=[],rs=[],hx=cos(a),hs=sin(a);for(let i=0;i<=26;i++){const t=i/26,w=.16*L*(sin(t*3.3+x0)*.5+.22*sin(t*8+x0*2)),x=x0+hx*L*(t-.5)-hs*w,s=s0+hs*L*(t-.5)+hx*w;pts.push(new T.Vector3(x,land(x,s)+r0*(.10+.55*t*t)+.10*r0*sin(t*11),-(s+yw(x))));rs.push(r0*(1.12-.62*t)*(i===0?.02:i===1?1.12:i===26?.25:1)*(1+.13*sin(t*17+x0)+.08*sin(t*41)))}tube(pts,rs,16,1);
   const limb=(i,ang,up,l,r1)=>{const p=pts[i],q=[],w=[];let d=new T.Vector3(cos(a+ang),up,-sin(a+ang)).normalize(),c=p.clone();for(let j=0;j<=9;j++){const t=j/9;q.push(c.clone());w.push(r1*(1-.72*t)*(j===9?.35:1)*(1+.12*sin(j*2.3+i)));d.add(new T.Vector3(.16*sin(j*1.7+i),.05-.13*t,.16*cos(j*1.3+i*2))).normalize();c.addScaledVector(d,l/9)}tube(q,w,9,.95)};
   limb(9,.62,.25,L*.30,r0*.42);limb(14,-.75,.42,L*.24,r0*.36);limb(18,.5,.55,L*.26,r0*.30);limb(22,-.55,.30,L*.17,r0*.24);for(let k=0;k<6;k++)limb(1,2.2+k*.42,.9*sin(k*2.1)+.25,L*.10*(1+.5*rr()),r0*.26)};log(5.6,-6.4,.35,3.6,.17);log(-13,-7.2,2.7,2.4,.10);log(33,-8.4,.1,4.4,.2);
  // the pier
  const X0=66;for(let s=-22;s<96;s+=6){const y=-(s+yw(X0));for(const o of[-1.7,1.7]){const q=[-3.2,-1,1.5,4.55].map(h=>new T.Vector3(X0+o*(1.06-.012*h),h,y));tube(q,[.19,.185,.18,.17],9,.62)}box(X0,4.42,y,4.4,.24,.26,.7);const d=s%12===2||s%12===-10?0:0;tube([new T.Vector3(X0-1.8,1.1,y),new T.Vector3(X0+1.75,4.2,y)],[.07,.07],6,.62)}
  const y0=-( -24+yw(X0)),y1=-(94+yw(X0)),ln=y0-y1;for(let i=0;i<ln/.5;i++)box(X0,4.62,y0-i*.5-.23,4.5,.07,.45,.82+.22*rr());for(const o of[-2.15,2.15]){box(X0+o,5.62,(y0+y1)/2,.13,.06,ln,.9);box(X0+o,5.2,(y0+y1)/2,.05,.10,ln,.85);for(let i=0;i<=ln/2;i++)box(X0+o,5.1,y0-i*2,.09,1.05,.09,.85)}solid(P,Nn,C,I,1)}
 /* ---- dune grass */
 const L=[],card=(x,s,k,h,a)=>{const fl=rr()<.5?-1:1,c=k<4?k:k,u=(c%4)*.25,v=(c>>2)*.5;L.push({x,y:land(x,s)-.05,z:-(s+yw(x)),w:h,h,u:fl>0?u:u+.25,v,du:.25*fl,dv:.5,a,s:1})};for(let i=0;i<5200;i++){const x=-95+rr()*230,d=14+rr()**1.35*58,s=-d,k=fbn(x*.12+60,s*.12+60)+min(.28,(d-15)*.03);if(k<.56)continue;const q=rr();if(d>25&&q<.06)card(x,s,4+(rr()*2|0),2.2+rr()*1.5,.9);else if(q<.32||d<18)card(x,s,6+(rr()*2|0),1.0+rr()*.7,.95);else card(x,s,rr()*4|0,1.5+rr()*.9,.95)}
 const cards=[];const cd=new Cards(L,dune[0],dune[1],-6.6);cards.push(cd);g.add(cd.m);
 const COL={dawn:{deep:[.022,.050,.056],sh:[.105,.135,.105]},day:{deep:[.010,.060,.082],sh:[.075,.185,.160]},dusk:{deep:[.026,.044,.058],sh:[.105,.120,.100]}};
 /* ---- walking and wading */
 const P={v:new T.Vector2,st:0,side:1,hop:0,dep:0,wave:0,slosh:0,push:0};let acc=0,simT=null,sprayT=0,crash=0,fpT=0;
 const so=(x,z)=>-z-yw(x),blocked=(x,s)=>s<49&&abs(x-jx(s))<4.4;
 const W={id:'surf',walk:true,g,cards,f:null,spots:[],P,so,land,yw,
  height:(x,z,t)=>{const s=so(x,z);return s<-1?land(x,s):max(eta(x,s,t),land(x,s))},
  light(m,k){const c=COL[m];K.deepC.value.lerp(new T.Vector3(...c.deep),k);K.shC.value.lerp(new T.Vector3(...c.sh),k)},
  step(dt,pos,yaw,mv,free,t){K.time.value=t;const x=pos.x,s=so(x,pos.z),gd=land(x,s),e=s>-1?eta(x,s,t):-9,wl=s>washE(x,t)?max(e,gd+.02):gd,dep=max(0,wl-gd);P.dep=lerp(P.dep,dep,1-exp(-6*dt));
   const on=free?min(1,hypot(mv.x,mv.y)):0,h=rad(yaw),sp=lerp(1.35,.42,sm(.06,.95,P.dep))*on;const fx=-mv.y,sx=mv.x*.85,n=hypot(fx,sx)||1,wx=(sin(h)*fx+cos(h)*sx)/n*sp,wz=(-cos(h)*fx+sin(h)*sx)/n*sp;P.v.x=lerp(P.v.x,wx,1-exp(-(3.4-1.9*sm(.1,.8,P.dep))*dt));P.v.y=lerp(P.v.y,wz,1-exp(-(3.4-1.9*sm(.1,.8,P.dep))*dt));
   // moving water leans on your legs
   const y2=s>-1?eta(x,s+.9,t):0,front=s>-1?clamp((y2-e)*1.6,0,1):0,big=front*sm(.12,.6,P.dep+front*.3);P.push=lerp(P.push,big*.55,1-exp(-3*dt));let nx_=x+P.v.x*dt,nz=pos.z+(P.v.y+P.push)*dt,ns=so(nx_,nz);
   const dn=-land(nx_,ns);if(ns>s&&(dn>.93||ns>30)){nz=-(s+yw(nx_));ns=s}if(ns<-15.5){nz=15.5-yw(nx_);ns=-15.5}nx_=clamp(nx_,-60,57);if(blocked(nx_,ns)){const q=jx(ns);nx_=q+(x>q?4.4:-4.4)}
   const dx=nx_-x,dz=nz-pos.z,go=hypot(P.v.x,P.v.y);pos.x=nx_;pos.z=nz;
   // steps: crunch on dry sand, slap on wet, slosh when wading
   if(go>.12){P.st+=go*dt/lerp(.70,.46,sm(.2,.9,P.dep));if(P.st>1){P.st=0;P.side*=-1;const dp=P.dep;if(dp<.05)S.step?.(clamp((s+7)/5));else S.play('stroke',{g:.05+.10*min(1,dp*1.6),r:dp>.4?.82:1.12});H?.hit('step',min(1,dp));if(dp>.03){const a=h+(P.side>0?.6:-.6);ripple(sin(a)*.35,-cos(a)*.35,.10+.18*min(1,dp*1.5));if(dp<.5&&drip)for(let i=0;i<4;i++)drip(new T.Vector3(sin(a)*.3+rnd(-.1,.1),wl+rnd(.02,.15),-cos(a)*.3+rnd(-.1,.1)),.006)}
     else{const a=atan2(P.v.x,-P.v.y),px=nx_+cos(a)*.11*P.side,pz=nz+sin(a)*.11*P.side,fs=so(px,pz);FP.push([px,land(px,fs),pz,a,P.side,1]);if(FP.length>54)FP.shift()}}}
   if((fpT-=dt)<0&&FP.length){fpT=.2;const we=new Map;for(const f of FP){const k=Math.round(f[0]);if(!we.has(k))we.set(k,washE(f[0],t));if(so(f[0],f[2])>we.get(k))f[5]-=.55}while(FP.length&&FP[0][5]<=0)FP.shift();let i=0;for(const f of FP){if(f[5]<=0)continue;fa.array.set(f.slice(0,4),i*4);fb2.array.set([f[4],f[5]*lerp(.95,.6,clamp((so(f[0],f[2])+6)/4))],i*2);i++}fg.instanceCount=i;fa.needsUpdate=fb2.needsUpdate=true}
   // a wave arriving: it lifts you, breaks against you, tugs at you
   if(big>.35&&!P.wave){P.wave=1;const a=min(1,big*1.2);S.play('stroke',{g:.10+.14*a,r:.75});H?.hit('surge',a);if(puff){const q=new T.Vector3(sin(h)*.5,0,-1*abs(cos(h))*.5-.3);puff(q,.35*a)}}else if(big<.08)P.wave=0;
   const bob=go>.12?.018*abs(sin(P.st*PI))*(1-.5*sm(.2,.8,P.dep)):0;P.hop=lerp(P.hop,max(0,e)*.74*sm(.2,.75,P.dep),1-exp(-4.5*dt));let up=-9;if(s>-1)for(let k=0;k<5;k++)up=max(up,eta(nx_,ns,t+k*.24)-k*.015);const gl_=land(nx_,ns)+1.75+P.hop,tg_=max(gl_,up+.42);if(P.ey==null||abs(P.ey-tg_)>4)P.ey=tg_,P.ev=0;P.ev+=((tg_-P.ey)*22-P.ev*9.4)*dt;P.ey+=P.ev*dt;W.eye=max(P.ey+bob,(s>-1?e:0)+.24);W.roll=.012*P.push*4*sin(h)+.004*sin(t*.8)*sm(.3,.9,P.dep);W.depth=P.dep;W.s=ns;
   K.me.value.set(nx_,ns,sm(.05,.4,P.dep),min(1,go+P.push*2));
   // spray off the falling lip, and the thump of it
   const n0=floor(t*FQ);if((sprayT-=dt)<0){sprayT=.035;for(let k=0;k<5;k++){const X_=nx_+rnd(-1,1)*rnd(6,26),n_=n0+floor(rnd(0,4)),w=wv(n_,X_,t);if(w.sc>2&&w.H>.3&&w.g>.6&&puff&&abs(w.sc-ns)<30){const top=w.b<.4,q=new T.Vector3(X_-nx_,0,-(w.sc-w.H*(top?rnd(.6,1.3):rnd(-.2,.7))+yw(X_))-nz);puff(q,.07+.15*w.H,w.H*(top?rnd(.1,.9):rnd(.6,1.)))}}}
   W.hear=hear(t,nx_,ns,yaw);let near_=0;for(let k=0;k<4;k++){const w=wv(n0+k,nx_,t),d=abs(w.sc-ns);if(w.g>.9&&w.b<.3&&d<9&&crash!==n0+k){crash=n0+k;H?.hit('surge',.22*w.H)}}
   W.life.step(dt,pos,yaw,t);return[dx,dz]},
  // foam needs to run every frame it is on screen; catch up after a pause so the beach is never bare
  pre(t){if(simT===null||t-simT>1.2||t<simT){for(let i=90;i>0;i--)sim(t-i*.13,.13);simT=t}let d=min(.12,t-simT);if(d>.001){sim(t,d);simT=t}},
  water(b,pos){const sx=sin(rad(b)),c=-cos(rad(b));let d=2;if(W.first(b,pos)>=40)return 2.6;for(;d<66;d+=.8){const x=pos.x+sx*d,s=so(x,pos.z+c*d);if(s<.9&&d>W.first(b,pos)||s>=0&&blocked(x,s)&&!blocked(pos.x,-99)&&abs(x-jx(s))<3.4)break}return max(2.6,d-1)},
  first(b,pos){const sx=sin(rad(b)),c=-cos(rad(b));for(let d=0;d<40;d+=.5){const x=pos.x+sx*d;if(so(x,pos.z+c*d)>1.6)return d}return 40}};
 for(let x=-22;x<56;x+=7)for(const[s,r]of[[8.5,2.6],[14,2.8],[31,3.2],[40,4]])W.spots.push([x+rnd(-2,2),-(s+yw(x)),r]);for(let s=10;s<52;s+=7)W.spots.push([jx(s)+5.2,-(s+yw(jx(s))),1.8]);
 W.life=wildlife('surf',X,{V,SKYF,TONE,parent:g,sea:{so,yw,eta},dol:K.dol.value});return W}
