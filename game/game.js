// Hook 'Em. Five places to fish: Stillwater Pond and Driftwood Beach are path-traced views with live water;
// Timber Lake and Heron Mangroves (world.js) can be driven and paddled around. This file runs the rod, lures, fish and sound.
import * as T from './three.module.min.js';
import{makeWorlds}from'./world.js';
import{makeRocks}from'./rocks.js';

import{makeHaptics,feel}from'./haptics.js';
const $=s=>document.querySelector(s), {PI,sin,cos,min,max,abs,exp,hypot,atan2,random}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)), lerp=(a,b,t)=>a+(b-a)*t, rad=d=>d*PI/180, rnd=(a,b)=>a+(b-a)*random();
const damp=(a,b,k,dt)=>lerp(a,b,1-exp(-k*dt)), smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('qc.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('qc.'+k,JSON.stringify(v))}catch{}}};

/* ------------------------------------------------ the place */
let EY=2.15;const LON=62, LA0=-42, LA1=38;
const SB=[-180,-95,-72,-58,-47,-38,-28,-16,-4,8,17,24,33,44,55,68,95,180], SD=[26,24,27,24,33,58,92,118,150,205,330,300,150,92,62,46,30,26];
const shore=b=>{let i=1;while(SB[i]<b)i++;const d=lerp(SD[i-1],SD[i],(b-SB[i-1])/(SB[i]-SB[i-1]));return d*(1+.022*(2.2*sin(b*.55)+1.4*sin(b*1.31+1)+.7*sin(b*2.9+2)))};
const wrap=a=>((a+540)%360+360)%360-180;
const at=(b,r)=>new T.Vector3(r*sin(rad(b)),0,-r*cos(rad(b))), bearing=p=>atan2(p.x,-p.z)*180/PI;
const POND=[[-24,15.5,2.6],[-31,20,2.6],[27,17,2.2],[33,20.5,2.6],[3,31,3],[-12,25,1.6],[14,23,1],[16,24.4,1],[-7,38,1.2],[-41,17,2],[44,37,2],[-34,16,1.4],[31,20,1.5],[38,24,2.6],[20,12,2],[-8,13,2],[8,17,2],[-17,33,2]].map(([b,r,q])=>[r*sin(rad(b)),-r*cos(rad(b)),q]);
const SP={bass:{name:'Largemouth bass',med:1.86,sd:.62,max:11.9,lo:1,hi:9,k:1600},smallmouth:{name:'Smallmouth bass',med:1.8,sd:.55,max:7.2,lo:1,hi:5.5,k:1767,grit:1.25},snook:{name:'Snook',med:4.6,sd:.62,max:29,lo:3,hi:20,k:3000,grit:1.5},redfish:{name:'Redfish',med:5.2,sd:.66,max:36,lo:3,hi:24,k:2460,grit:1.7},rainbow:{name:'Rainbow trout',med:1.5,sd:.62,max:14,lo:.7,hi:7,k:2750,grit:1.35},brown:{name:'Brown trout',med:1.7,sd:.66,max:18,lo:.7,hi:9,k:2700,grit:1.4},cutthroat:{name:'Cutthroat trout',med:1.3,sd:.55,max:9,lo:.6,hi:5,k:2750,grit:1.15},striper:{name:'Striped bass',med:8,sd:.62,max:49,lo:3,hi:32,k:2350,grit:1.7}};
const PLACES={
 pond:{name:'Stillwater Pond',line:'Largemouth, from the old dock',kind:'pano',EY:2.15,lim:62,fish:{bass:1},lures:['frog','spinner','crank','worm'],n:10,max:46,near:4.6,land:6},
 lake:{name:'Timber Lake',line:'Largemouth and smallmouth, by bass boat',kind:'world',EY:2.06,fish:{bass:.55,smallmouth:.45},lures:['spinner','crank','worm','frog'],n:84,max:46,near:4.2,land:5.4,deep:[.040,.062,.058]},
 mang:{name:'Heron Mangroves',line:'Snook and redfish, by kayak',kind:'world',EY:1.0,fish:{snook:.52,redfish:.48},lures:['plug','shrimp','spoon'],n:66,max:30,near:2.9,land:4,deep:[.062,.080,.050],sun:{day:[-118,47],dawn:[33,17],dusk:[6,13]}},
 surf:{name:'Driftwood Beach',line:'Striped bass and redfish, in the surf',kind:'world',EY:1.9,fish:{striper:.65,redfish:.35},lures:['spoon','bucktail','plug'],n:44,max:60,near:3.4,land:4.6,sun:{dawn:[-14,9],dusk:[10,9],day:[-112,42]}}};
PLACES.river={name:'Grizzly Fork',line:'Trout, from the rocky shore',kind:'world',walk:1,EY:1.9,fish:{rainbow:.5,brown:.3,cutthroat:.2},lures:['spoon','crank','worm'],n:31,max:30,near:3.4,land:4.6,sun:{dawn:[110,10],dusk:[-40,10],day:[-98,42]}};PLACES.surf.walk=1;
const PL=()=>PLACES[G.place];
const MOODS={
 dawn:{fill:1.7,sun:[33,11],sunC:0xffb27a,sunI:1.9,envI:1.15,deep:[.050,.062,.052],mist:[.93,.85,.77],mistA:.6,glint:[1,.74,.46],glintA:.16,wind:.55,drop:[1,.93,.86],icon:'dawn'},
 day:{fill:.7,sun:[-118,24],sunC:0xfff0d8,sunI:3.2,envI:1.0,deep:[.045,.068,.050],mist:[.8,.86,.92],mistA:.0,glint:[1,.96,.88],glintA:.25,wind:1,drop:[1,1,1],icon:'day'},
 dusk:{fill:1.5,sun:[6,5],sunC:0xff9a62,sunI:1.3,envI:1.1,deep:[.046,.044,.052],mist:[.86,.66,.64],mistA:.24,glint:[1,.62,.36],glintA:.22,wind:.4,drop:[1,.86,.84],icon:'dusk'}};

/* ------------------------------------------------ renderer */
const cv=$('#c'), R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping; R.autoClear=false;
const scene=new T.Scene(), cam=new T.PerspectiveCamera(56,1,.05,900); cam.position.set(0,EY,0); cam.rotation.order='YXZ'; scene.add(cam);
const sun=new T.DirectionalLight(0xffffff,2); scene.add(sun,sun.target);const fill=new T.DirectionalLight(0xfff2e2,0);fill.position.set(-.5,.7,1.4);fill.target.position.set(0,0,-1);cam.add(fill,fill.target);
const pmrem=new T.PMREMGenerator(R), loader=new T.TextureLoader();
const tex=(u,fn)=>new Promise((ok,no)=>loader.load(u,t=>{fn&&fn(t);ok(t)},undefined,no));
const NR=12, rip=Array.from({length:NR},()=>new T.Vector4(0,0,99,0)); let ri=0;
const ripple=(x,z,a)=>{rip[ri].set(x,z,0,a);ri=(ri+1)%NR};
const U={tA:{value:null},tB:{value:null},tM:{value:null},tN:{value:null},mixAB:{value:0},iP:{value:new T.Matrix4()},iV:{value:new T.Matrix4()},time:{value:0},rip:{value:rip},blur:{value:0},
 deep:{value:new T.Vector3},mist:{value:new T.Vector4},glint:{value:new T.Vector4},sunD:{value:new T.Vector3(0,1,0)},wind:{value:1},nf:{value:new T.Vector2(.05,900)},asp:{value:1},dim:{value:0},sea:{value:0}};
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,toneMapped:false,vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
fragmentShader:`precision highp float;
uniform sampler2D tA,tB,tM,tN;uniform float mixAB,time,blur,wind,asp,dim,sea;uniform mat4 iP,iV;uniform vec4 rip[${NR}];uniform vec3 deep,sunD;uniform vec4 mist,glint;uniform vec2 nf;varying vec2 v;
const float D=57.29578;
vec2 uvOf(vec3 d){return vec2((atan(d.x,-d.z)*D+${LON}.)/${2*LON}.,(asin(clamp(d.y,-1.,1.))*D-(${LA0}.))/${LA1-LA0}.);}
vec3 pano(vec2 u,float b){u=clamp(u,.0015,.9985);vec3 a=texture2D(tA,u,b).rgb;if(mixAB>0.)a=mix(a,texture2D(tB,u,b).rgb,mixAB);return a*a;}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec4 q=iP*vec4(v,1.,1.);vec3 d=normalize((iV*vec4(q.xyz/q.w,0.)).xyz);
 vec2 u=uvOf(d);vec4 mk=texture2D(tM,clamp(u,.001,.999));float dist=exp2(mk.g*11.);
 // reeds and brush breathe a little in the breeze
 float sway=(1.-mk.r)*smoothstep(8.,14.,dist)*(1.-smoothstep(45.,90.,dist))*smoothstep(-6.5,0.,d.y*D);
 vec2 us=u+vec2(sin(time*1.1+u.x*90.)+.5*sin(time*1.9+u.x*210.),0.)*.00042*sway*wind;
 vec3 land=pano(us,blur),col=land;float wm=mk.r;
 if(sea>.5){wm=0.;if(mk.r>.5)dist=9999.;else dist=dist*1.07+.12;}else if(d.y<-.0004){
  float t=-2.15/d.y;vec2 P=d.xz*t;float far=min(t,400.);
  float gust=smoothstep(.35,.8,vn(P*vec2(.02,.045)+vec2(time*.05,time*.03)))*wind;
  vec2 s=(texture2D(tN,P*.045+time*vec2(.006,.010)).xy+texture2D(tN,P.yx*.13+time*vec2(-.012,.008)).xy*.8+texture2D(tN,P*.41+time*vec2(.02,-.017)).xy*.55)/2.35-.5;
  s+=vec2(sin(P.x*.55+P.y*.9+time*.8),cos(P.y*.7-P.x*.35+time*.66))*.045;
  float amp=mix(.022,.075,gust)*mix(1.,.35,smoothstep(20.,160.,far));s*=amp*2.;
  float foam=0.;
  for(int i=0;i<${NR};i++){vec4 r=rip[i];if(r.w<=0.||r.z>7.)continue;vec2 e=P-r.xy;float L=length(e)+1e-4,x=L*(1.+(vn(P*1.1+r.xy)-.5)*.16)-r.z*.85,w=exp(-x*x*(4.6/(1.+r.z*.7)))*exp(-r.z*.62)*r.w/(1.+L*.22);s+=e/L*cos(x*(15.-r.z*1.4)+vn(P*2.3)*1.2)*w*.17*mix(.4,1.,smoothstep(4.,15.,far));
   foam+=smoothstep(.16+.34*r.w,.0,L)*exp(-r.z*3.2)*r.w*smoothstep(.42,.62,texture2D(tN,P*1.3+r.z*.12).x*.6+texture2D(tN,P*3.1-r.z*.1).y*.4);}
  s*=mk.b; // ripples fade right against the dock so it never smears
  vec3 N=normalize(vec3(-s.x,1.,-s.y)),r=reflect(d,N);vec3 m=vec3(r.x,-max(r.y,.0008),r.z);
  vec2 mu=uvOf(m);float ub=blur+gust*1.2;
  vec3 rf=(pano(mu,ub)*2.+pano(mu+vec2(0.,(.0045+amp*.09)*mk.b),ub)+pano(mu-vec2(0.,(.0045+amp*.09)*mk.b),ub))*.25;
  float ct=clamp(dot(-d,N),0.,1.),F=.2+.8*pow(1.-ct,3.2);
  vec3 body=deep*deep*7.+deep*.12*(1.-F)*(.7+.6*vn(P*.35));
  float sp=pow(max(dot(r,sunD),0.),900.)*glint.w*6.+pow(max(dot(r,sunD),0.),60.)*glint.w*.05;
  vec3 w=mix(body,rf,F)+glint.rgb*sp*smoothstep(.12,.5,dot(rf,vec3(.33)));
  w=mix(w,vec3(.72,.76,.76)*(.35+dot(rf,vec3(.33))),clamp(foam,0.,.8));
  col=mix(land,w,wm);dist=mix(dist,t,step(.5,wm));
 }else wm=0.;
 // drifting mist lies on the water
 float la=d.y*D,lo=atan(d.x,-d.z)*D;
 float ms=mist.w*(1.-exp(-min(dist,900.)/70.))*exp(-max(la-.3,0.)*.62)*exp(min(la+.3,0.)*.34)*(.45+.95*vn(vec2(lo*.11+time*.035,la*.55-time*.02))*vn(vec2(lo*.27-time*.05,la*.9+time*.03))*1.7);
 col=mix(col,mist.rgb*mist.rgb,clamp(ms,0.,.93));
 col*=1.-.17*dot(v,v)*.5;col*=1.-dim;
 gl_FragColor=vec4(sqrt(max(col,0.))+(h1(gl_FragCoord.xy+fract(time)*61.)-.5)*.016,1.);
 float z=dist*dot(d,-iV[2].xyz);gl_FragDepth=wm>.5?1.:clamp((nf.y+nf.x-2.*nf.x*nf.y/max(z,nf.x))/(nf.y-nf.x)*.5+.5,0.,1.);
}`}));
bg.material.depthTest=true; bg.material.depthFunc=T.AlwaysDepth; bg.frustumCulled=false; bg.renderOrder=-10; scene.add(bg);

/* ------------------------------------------------ materials that sink into the lake */
const UW={deep:U.deep,time:U.time},LV={value:0};
function wet(m,bend){m.transparent=true;m.onBeforeCompile=s=>{s.uniforms.uDeep=UW.deep;s.uniforms.uLv=LV;if(bend)Object.assign(s.uniforms,bend);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;'+(bend?'uniform float uPh,uAmp,uCurl;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(bend?'float k_=-transformed.x;transformed.z+=(uAmp*sin(uPh+k_*4.6)*pow(k_,1.5)+uCurl*k_*k_);':'')).replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform vec3 uDeep;uniform float uLv;').replace('#include <dithering_fragment>','#include <dithering_fragment>\nfloat wy=vWP.y-uLv;if(wy<0.){vec3 e=normalize(cameraPosition-vWP);float k=exp(wy*(1.6+.9/max(e.y,.2)));gl_FragColor.rgb=mix(uDeep*1.5,gl_FragColor.rgb*.8,k*.7);gl_FragColor.a*=k*(1.-pow(1.-max(e.y,0.),4.))*.92;}')};return m}
const std=(c,r=.5,m=0,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});
const mesh=(g,m,p,par)=>{const o=new T.Mesh(g,m);p&&o.position.set(...p);par&&par.add(o);return o};

/* ------------------------------------------------ lures */
const LURES={
 frog:{name:'Frog',k:'top',top:1,sink:0,run:0,fast:.75},
 spinner:{name:'Spinnerbait',k:'steady',sink:.42,run:-.3,fast:1},
 crank:{name:'Crankbait',k:'crank',sink:-.35,run:-.7,fast:1},
 worm:{name:'Worm',k:'slow',sink:.6,run:-1.5,fast:.55},
 plug:{name:'Topwater plug',k:'top',top:1,sink:0,run:0,fast:.85},
 spoon:{name:'Spoon',k:'steady',sink:.6,run:-.4,fast:1.1},
 shrimp:{name:'Shrimp',k:'slow',sink:.4,run:-.8,fast:.5},
 bucktail:{name:'Bucktail jig',k:'crank',sink:.7,run:-1.1,fast:.9}};
function hook(par,x,y,s=1,rot=0){const g=new T.Group(),m=wet(std(0x8a8f94,.25,1));for(const a of[0,2.09,4.19]){const c=new T.CatmullRomCurve3([[0,0,0],[0,-.012,0],[.004,-.018,0],[.009,-.016,0],[.0105,-.009,0]].map(p=>new T.Vector3(...p))),h=mesh(new T.TubeGeometry(c,10,.0007,5),m,0,g);h.rotation.y=a}g.position.set(x,y,0);g.scale.setScalar(s);g.rotation.z=rot;par.add(g);return g}
function canvasTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function buildLure(k){const g=new T.Group(),eye=(x,y,z,r,c=0xd8a020)=>{for(const s of[1,-1]){mesh(new T.SphereGeometry(r,14,10),wet(std(c,.12)),[x,y,z*s],g);mesh(new T.SphereGeometry(r*.62,12,8),wet(std(0x050505,.08)),[x+r*.22,y+r*.1,(z+r*.55)*s],g)}};
 if(k==='frog'){const t=canvasTex(256,128,(c,w,h)=>{const a=c.createLinearGradient(0,0,0,h);a.addColorStop(0,'#3d5a1c');a.addColorStop(.42,'#6d8a2a');a.addColorStop(.6,'#c9bd62');a.addColorStop(1,'#efe6b4');c.fillStyle=a;c.fillRect(0,0,w,h);for(let i=0;i<60;i++){c.fillStyle=`rgba(24,34,8,${rnd(.35,.8)})`;c.beginPath();c.ellipse(rnd(0,w),rnd(0,h*.5),rnd(2,8),rnd(2,5),rnd(0,3),0,7);c.fill()}});
  const b=mesh(new T.SphereGeometry(.02,32,20),wet(new T.MeshStandardMaterial({map:t,roughness:.32})),[-.024,.004,0],g);b.scale.set(1.45,.78,.98);eye(-.006,.016,.0105,.0042);
  for(const s of[1,-1])for(let i=0;i<16;i++){const c=new T.QuadraticBezierCurve3(new T.Vector3(-.048,.001,s*.008),new T.Vector3(-.066,.002+rnd(-.006,.006),s*rnd(.012,.024)),new T.Vector3(-.092+rnd(-.012,.012),-.006+rnd(-.008,.006),s*rnd(.012,.04)));mesh(new T.TubeGeometry(c,6,.0007,4),wet(std(i%3?0x5d7a24:0xd8cc7c,.5)),0,g)}}
 if(k==='crank'){const t=canvasTex(256,128,(c,w,h)=>{const a=c.createLinearGradient(0,0,0,h);a.addColorStop(0,'#2c3a1e');a.addColorStop(.3,'#6f8038');a.addColorStop(.48,'#c8b75a');a.addColorStop(.75,'#ece3c4');a.addColorStop(1,'#e06a32');c.fillStyle=a;c.fillRect(0,0,w,h);c.fillStyle='rgba(20,26,14,.75)';for(const o of[0,.5])for(let i=0;i<5;i++)c.fillRect(w*(o+.07+i*.075),0,6,h*.58);for(let i=0;i<900;i++){c.fillStyle=`rgba(255,255,230,${rnd(0,.16)})`;c.fillRect(rnd(0,w),rnd(0,h),2,1)}});
  const b=mesh(new T.SphereGeometry(.02,36,22),wet(new T.MeshPhysicalMaterial({map:t,roughness:.22,metalness:.25,clearcoat:1,clearcoatRoughness:.08})),[-.032,0,0],g);b.scale.set(1.6,.92,.62);eye(-.012,.005,.0078,.0042,0xe8d060);
  const l=mesh(new T.SphereGeometry(.013,20,8,0,7,0,1.2),wet(std(0xdfe8ea,.05,0,{opacity:.55})),[.004,-.017,0],g);l.scale.set(1.3,.18,.8);l.rotation.z=-.7;hook(g,-.026,-.018,.95);hook(g,-.064,-.004,.95,-.5)}
 if(k==='spinner'){const w=wet(std(0xb9bec2,.2,1)),c=new T.CatmullRomCurve3([[-.028,-.012,0],[-.004,-.008,0],[.004,0,0],[-.006,.012,0],[-.05,.026,0]].map(p=>new T.Vector3(...p)));mesh(new T.TubeGeometry(c,24,.0008,6),w,0,g);const h=mesh(new T.SphereGeometry(.0062,20,14),wet(std(0xe9e7dc,.25)),[-.03,-.013,0],g);h.scale.set(1.5,1,.85);eye(-.027,-.0115,.0046,.0019);
  for(let i=0;i<46;i++){const a=rnd(0,6.28),r=rnd(.003,.013),q=new T.QuadraticBezierCurve3(new T.Vector3(-.038,-.013,0),new T.Vector3(-.055,-.013+sin(a)*r,cos(a)*r),new T.Vector3(-.082+rnd(-.01,.01),-.016+sin(a)*r*1.1,cos(a)*r*1.1));mesh(new T.TubeGeometry(q,6,.0006,4),wet(std(i%4?0xf1efe2:0x9fb84a,.4)),0,g)}
  g.userData.spin=[];for(const[x,s,c]of[[-.052,1,0xe6c069],[-.03,.72,0xdfe3e6]]){const b=mesh(new T.SphereGeometry(.0105*s,20,12),wet(std(c,.12,1)),[x-.01*s,.0245-(.0+(x+.052)*.35),0],new T.Group());b.scale.set(1.5,.18,.8);const o=b.parent;g.add(o);b.position.x=0;o.position.set(x-.012*s,.026-(x+.052)*.35,0);b.position.y=.003;g.userData.spin.push(o)}}
 if(k==='worm'){const P=[];for(let i=0;i<=14;i++){const t=i/14;P.push(new T.Vector3(-t*.125,.004*sin(t*5)+(t>.7?(t-.7)*.05:0),.007*sin(t*7)*t+(t>.75?(t-.75)*.07:0)))}const c=new T.CatmullRomCurve3(P),ge=new T.TubeGeometry(c,60,.0042,12),p=ge.attributes.position,fr=60;for(let i=0;i<=fr;i++){const t=i/fr,o=c.getPointAt(t),k=(t<.06?.45+t*9:1)*(1-.12*(sin(t*170)*.5+.5))*(t>.72?lerp(1,.35,(t-.72)/.28):1)*(abs(t-.27)<.05?1.13:1);for(let j=0;j<=12;j++){const q=i*13+j;p.setXYZ(q,o.x+(p.getX(q)-o.x)*k,o.y+(p.getY(q)-o.y)*k*(t>.8?1.5:1),o.z+(p.getZ(q)-o.z)*k)}}ge.computeVertexNormals();mesh(ge,wet(new T.MeshPhysicalMaterial({color:0x2a1730,roughness:.3,clearcoat:.8,clearcoatRoughness:.2,emissive:0x0c1410})),0,g);const s=mesh(new T.ConeGeometry(.0042,.013,14),wet(std(0x3a3d40,.35,.8)),[.004,.0005,0],g);s.rotation.z=-PI/2}

 if(k==='plug'){const t=canvasTex(256,128,(c,w,h)=>{const a=c.createLinearGradient(0,0,0,h);a.addColorStop(0,'#1d3a44');a.addColorStop(.34,'#5f8f96');a.addColorStop(.5,'#dfe7e6');a.addColorStop(1,'#f6f4ea');c.fillStyle=a;c.fillRect(0,0,w,h);for(let y=0;y<h*.62;y+=9)for(let x=(y/9%2)*7;x<w;x+=14){c.strokeStyle='rgba(20,40,50,.28)';c.beginPath();c.arc(x,y,7,.3,2.8);c.stroke()}c.fillStyle='rgba(190,40,30,.8)';for(const x of[.02,.52])c.fillRect(w*x,h*.55,w*.045,h*.3)});const b=mesh(new T.CapsuleGeometry(.0088,.072,10,28),wet(new T.MeshPhysicalMaterial({map:t,roughness:.18,metalness:.3,clearcoat:1,clearcoatRoughness:.06})),[-.046,0,0],g);b.rotation.z=PI/2;b.rotation.y=PI/2;b.rotation.order='ZYX';b.rotation.set(0,PI/2,PI/2);eye(-.012,.003,.0068,.0034,0xe6d37a);hook(g,-.028,-.008,1);hook(g,-.082,-.004,1,-.5)}
 if(k==='spoon'){const ge=new T.SphereGeometry(.015,36,20),p=ge.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)*2.15,z=p.getZ(i)*(.78-.22*x/.032),y=p.getY(i)*.10+.0052*Math.cos(x*48)-.10*z*z*20;p.setXYZ(i,x-.034,y,z)}ge.computeVertexNormals();const t=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#d9b45c';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=6)for(let x=(y/6%2)*4;x<w;x+=8){c.fillStyle=`rgba(${random()<.5?'255,240,190':'120,84,30'},.35)`;c.fillRect(x,y,4,3)}});mesh(ge,wet(new T.MeshStandardMaterial({map:t,roughness:.16,metalness:1})),0,g);hook(g,-.07,-.002,1.05,-1.2)}
 if(k==='shrimp'){const m=wet(new T.MeshPhysicalMaterial({color:0xb99a78,roughness:.25,clearcoat:.9,clearcoatRoughness:.15,transparent:true,opacity:.92,emissive:0x20140c}));for(let i=0;i<9;i++){const t=i/8,b=mesh(new T.SphereGeometry(.0085*(1-.62*t),18,12),m,[-.018-t*.062,.0015+.012*sin(t*2.6)-.012*t*t,0],g);b.scale.set(1.15,.98,.82);b.rotation.z=-.7*t}const tl=mesh(new T.SphereGeometry(.009,14,8),m,[-.088,-.006,0],g);tl.scale.set(1,.12,1.15);const rs=mesh(new T.ConeGeometry(.0026,.022,8),m,[.0,.006,0],g);rs.rotation.z=-PI/2+.15;for(const z of[1,-1]){mesh(new T.SphereGeometry(.0021,10,8),wet(std(0x080808,.1)),[-.008,.0052,.0062*z],g);for(let i=0;i<5;i++){const c=new T.QuadraticBezierCurve3(new T.Vector3(-.018-i*.006,-.005,.003*z),new T.Vector3(-.016-i*.006,-.014,.006*z),new T.Vector3(-.024-i*.007,-.021,.004*z));mesh(new T.TubeGeometry(c,6,.0006,4),m,0,g)}const a=new T.CatmullRomCurve3([[-.004,.002,.003*z],[.018,.012,.014*z],[-.02,.02,.034*z],[-.07,.012,.04*z]].map(p=>new T.Vector3(...p)));mesh(new T.TubeGeometry(a,20,.0004,4),m,0,g)}mesh(new T.SphereGeometry(.0052,16,12),wet(std(0xd8d4c4,.3)),[.004,-.003,0],g)}
 if(k==='bucktail'){mesh(new T.SphereGeometry(.0088,24,16),wet(std(0xf2f0e6,.2)),[-.004,0,0],g).scale.set(1.2,1,.92);eye(.001,.0022,.0068,.0024,0xe05a2a);for(let i=0;i<90;i++){const a=rnd(0,6.28),q=rnd(.002,.011),L=rnd(.045,.075),c=new T.QuadraticBezierCurve3(new T.Vector3(-.012,sin(a)*.004,cos(a)*.004),new T.Vector3(-.034,sin(a)*q,cos(a)*q),new T.Vector3(-.012-L,sin(a)*q*1.3-.002,cos(a)*q*1.3));mesh(new T.TubeGeometry(c,6,.0004,3),wet(std(i%7?0xf4f1e4:0xc8402e,.55)),0,g)}hook(g,-.05,-.003,1,-.9)}
 return g}
const lures={};for(const k in LURES)lures[k]=buildLure(k);

/* ------------------------------------------------ rod and reel (lives in camera space) */
const rig=new T.Group();cam.add(rig);
const RS=30,RR=9,rodG=new T.BufferGeometry(),rodP=new Float32Array((RS+1)*RR*3),rodN=new Float32Array((RS+1)*RR*3);{const ix=[];for(let i=0;i<RS;i++)for(let j=0;j<RR;j++){const a=i*RR+j,b=i*RR+(j+1)%RR;ix.push(a,b,a+RR,b,b+RR,a+RR)}rodG.setIndex(ix);
 const col=new Float32Array((RS+1)*RR*3);for(let i=0;i<=RS;i++){const t=i/RS,w=[.27,.4,.52,.63,.73,.82,.9,.96].some(g=>abs(g-t)<.018);for(let j=0;j<RR;j++)col.set(w?[.42,.3,.1]:[.035,.04,.045],(i*RR+j)*3)}
 rodG.setAttribute('position',new T.BufferAttribute(rodP,3));rodG.setAttribute('normal',new T.BufferAttribute(rodN,3));rodG.setAttribute('color',new T.BufferAttribute(col,3))}
const rod=new T.Mesh(rodG,new T.MeshPhysicalMaterial({vertexColors:true,roughness:.3,clearcoat:1,clearcoatRoughness:.12}));rod.frustumCulled=false;rig.add(rod);
const GT=[.27,.4,.52,.63,.73,.82,.9,.96,1],guides=GT.map((t,i)=>{const r=.0085*(1-.72*t)+.0012,g=new T.Group();mesh(new T.TorusGeometry(r,r*.17,8,20),std(0x30343a,.2,.9),[0,r*1.55,0],g);const f=mesh(new T.CylinderGeometry(r*.12,r*.12,r*1.1,6),std(0x8d949a,.25,1),[0,r*.4,0],g);f.rotation.z=.3;rig.add(g);return g});
const butt=new T.Group();rig.add(butt);let spool,crank;{ // along +z is toward the tip here; built pointing to -z
 const cork=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#b98f5e';c.fillRect(0,0,w,h);for(let i=0;i<1500;i++){c.fillStyle=random()<.5?`rgba(80,48,22,${rnd(.08,.4)})`:`rgba(226,188,138,${rnd(.05,.3)})`;c.fillRect(rnd(0,w),rnd(0,h),rnd(1,7),rnd(1,3))}for(let x=0;x<w;x+=42){c.fillStyle='rgba(70,42,20,.35)';c.fillRect(x,0,1,h)}});cork.wrapS=cork.wrapT=T.RepeatWrapping;
 const lathe=(pts,m)=>{const o=mesh(new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),28),m,0,butt);o.rotation.x=-PI/2;return o};
 lathe([[0,-.3],[.013,-.298],[.0155,-.285],[.014,-.2],[.0125,-.1],[.013,-.085],[0,-.085]],new T.MeshStandardMaterial({map:cork,roughness:.85}));
 lathe([[0,-.09],[.0128,-.09],[.0132,-.02],[.0125,.05],[.0105,.06],[0,.06]],std(0x15171a,.38,.1));
 lathe([[0,.055],[.0135,.056],[.014,.075],[.0115,.13],[.0085,.155],[0,.156]],new T.MeshStandardMaterial({map:cork,roughness:.85}));
 lathe([[.0086,.155],[.0092,.158],[.0092,.165],[.0075,.168]],std(0xb0843c,.25,1));
 const reel=new T.Group();reel.position.set(0,.026,.012);reel.scale.setScalar(1.05);butt.add(reel);const black=new T.MeshPhysicalMaterial({color:0x17191d,roughness:.34,metalness:.55,clearcoat:.6,clearcoatRoughness:.25}),silver=std(0xb8bcc2,.22,1),gold=std(0xb58a45,.25,1);
 const side=x=>{const s=mesh(new T.SphereGeometry(.0205,28,18),black,[x,0,0],reel);s.scale.set(.42,.88,1.18);const r=mesh(new T.TorusGeometry(.0165,.0011,8,40),gold,[x+Math.sign(x)*.0045,0,0],reel);r.rotation.y=PI/2;r.scale.set(1.18,.88,1)};side(.0175);side(-.0175);
 const hood=mesh(new T.CylinderGeometry(.0195,.0195,.034,28,1,false,PI*.86,PI*.62),black,[0,0,0],reel);hood.rotation.z=PI/2;hood.material=black.clone();hood.material.side=T.DoubleSide;
 mesh(new T.BoxGeometry(.028,.009,.046),black,[0,-.0165,0],reel);const bar=mesh(new T.CylinderGeometry(.0026,.0026,.034,12),silver,[0,-.004,-.0205],reel);bar.rotation.z=PI/2;
 const lt=canvasTex(128,64,(c,w,h)=>{c.fillStyle='#c9cfae';c.fillRect(0,0,w,h);for(let i=0;i<h;i+=2){c.fillStyle=`rgba(70,80,40,${rnd(.15,.5)})`;c.fillRect(0,i,w,1)}});lt.rotation=PI/2;
 spool=mesh(new T.CylinderGeometry(.0132,.0132,.027,26),new T.MeshStandardMaterial({map:lt,roughness:.35}),[0,.001,0],reel);spool.rotation.z=PI/2;
 crank=new T.Group();crank.position.set(.0285,0,-.003);reel.add(crank);const star=mesh(new T.CylinderGeometry(.0125,.0125,.002,5),gold,[0,0,0],crank);star.rotation.z=PI/2;mesh(new T.CylinderGeometry(.005,.005,.01,18),silver,[.004,0,0],crank).rotation.z=PI/2;
 const arm=mesh(new T.CapsuleGeometry(.0042,.074,6,14),silver,[.0085,0,0],crank);arm.scale.x=.32;for(const s of[1,-1]){const k=mesh(new T.CapsuleGeometry(.0074,.011,8,18),std(0x222428,.6),[.0215,s*.0375,0],crank);k.rotation.z=PI/2}}
const lowReel=butt.children[butt.children.length-1],spinReel=new T.Group();spinReel.position.set(0,-.012,.02);spinReel.visible=false;butt.add(spinReel);let bail,spinH;{const blk=new T.MeshPhysicalMaterial({color:0x1b1e22,roughness:.32,metalness:.6,clearcoat:.6,clearcoatRoughness:.2}),sil=std(0xc3c8cd,.2,1),gold=std(0xb98d45,.25,1);mesh(new T.BoxGeometry(.014,.06,.03),blk,[0,-.03,0],spinReel);mesh(new T.BoxGeometry(.016,.008,.07),blk,[0,-.001,0],spinReel);const bd=mesh(new T.SphereGeometry(.03,24,16),blk,[0,-.075,.018],spinReel);bd.scale.set(.72,.95,1.1);bail=new T.Group();bail.position.set(0,-.072,-.03);spinReel.add(bail);const rt=mesh(new T.CylinderGeometry(.031,.026,.03,30),blk,[0,0,.012],bail);rt.rotation.x=PI/2;for(const z of[1,-1])mesh(new T.BoxGeometry(.012,.01,.056),blk,[.035*z,0,-.012],bail);const wi=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>{const a=i/12*PI;return new T.Vector3(.036*cos(a),.037*sin(a),-.040)}));mesh(new T.TubeGeometry(wi,30,.0014,8),sil,0,bail);const lc=canvasTex(64,64,(c,w,h)=>{c.fillStyle='#d6d2a6';c.fillRect(0,0,w,h);for(let i=0;i<h;i+=2){c.fillStyle=`rgba(90,86,40,${rnd(.15,.45)})`;c.fillRect(0,i,w,1)}});const sp=mesh(new T.CylinderGeometry(.0265,.0265,.034,30),new T.MeshStandardMaterial({map:lc,roughness:.4}),[0,-.072,-.052],spinReel);sp.rotation.x=PI/2;for(const[z,q]of[[-.071,.0295],[-.034,.0305]]){const l=mesh(new T.CylinderGeometry(q,q,.004,30),gold,[0,-.072,z],spinReel);l.rotation.x=PI/2}const kn=mesh(new T.CylinderGeometry(.015,.017,.014,20),sil,[0,-.072,-.08],spinReel);kn.rotation.x=PI/2;spinH=new T.Group();spinH.position.set(-.028,-.075,.018);spinReel.add(spinH);mesh(new T.CapsuleGeometry(.0042,.058,6,12),sil,[-.006,.03,0],spinH);const kb=mesh(new T.CapsuleGeometry(.0095,.018,8,16),std(0x222428,.55),[-.026,.062,0],spinH);kb.rotation.z=PI/2}
let RODL=1.95;
const spring=(k,c)=>({x:0,v:0,k,c,step(t,dt){this.v+=((t-this.x)*this.k-this.v*this.c)*dt;this.x+=this.v*dt}});
const rp=spring(120,15),ry=spring(90,15),bendX=spring(170,14),bendY=spring(170,14),tipL=new T.Vector3(),_a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3(),_d=new T.Vector3(),q=new T.Quaternion();
const base=new T.Vector3(.105,-.265,-.5);
function poseRod(){ // rp: raise (rad), ry: swing, bend: tip displacement in camera space
 const e=.27+rp.x,L=RODL,D=_a.set(sin(-.075+ry.x)*cos(e),sin(e),-cos(-.075+ry.x)*cos(e)).normalize(),X=_b.set(0,1,0).cross(D).normalize().negate(),Y=_c.crossVectors(D,X).negate();if(Y.y<0)Y.negate();
 const pt=(t,o)=>{const k=t**2.5;return o.copy(D).multiplyScalar(L*t-(bendX.x**2+bendY.x**2)*.32*k).addScaledVector(X,bendX.x*k).addScaledVector(Y,max(-.66,bendY.x)*k).add(base)};
 const p=new T.Vector3,p2=new T.Vector3,t3=new T.Vector3,nx=new T.Vector3,ny=new T.Vector3;
 for(let i=0;i<=RS;i++){const t=i/RS;pt(t,p);pt(min(1,t+.02),p2);if(i===RS)pt(.98,t3),t3.subVectors(p,t3);else t3.subVectors(p2,p);t3.normalize();nx.crossVectors(t3,Y).normalize();ny.crossVectors(nx,t3);const r=lerp(.0062,.00085,t**.8);for(let j=0;j<RR;j++){const a=j/RR*2*PI,c=cos(a),s=sin(a),o=(i*RR+j)*3;rodN[o]=nx.x*c+ny.x*s;rodN[o+1]=nx.y*c+ny.y*s;rodN[o+2]=nx.z*c+ny.z*s;rodP[o]=p.x+rodN[o]*r;rodP[o+1]=p.y+rodN[o+1]*r;rodP[o+2]=p.z+rodN[o+2]*r}
 }rodG.attributes.position.needsUpdate=rodG.attributes.normal.needsUpdate=true;
 const m=new T.Matrix4;guides.forEach((g,i)=>{const t=GT[i];pt(t,p);pt(t-.02,p2);t3.subVectors(p,p2).normalize();nx.crossVectors(t3,Y).normalize();ny.crossVectors(nx,t3);if(spinReel.visible){nx.negate();ny.negate()}g.position.copy(p);m.makeBasis(nx,ny,t3.negate());g.quaternion.setFromRotationMatrix(m)});
 nx.crossVectors(D,Y).normalize();ny.crossVectors(nx,D);m.makeBasis(nx,ny,p.copy(D).negate());butt.quaternion.setFromRotationMatrix(m);butt.position.copy(base).addScaledVector(D,-.02);
 pt(1,tipL)}
const LN=44,lineG=new T.BufferGeometry();lineG.setAttribute('position',new T.BufferAttribute(new Float32Array((LN+GT.length)*3),3));
const line=new T.Line(lineG,new T.LineBasicMaterial({color:0xe9efe2,transparent:true,opacity:.62,toneMapped:false}));line.frustumCulled=false;scene.add(line);

/* ------------------------------------------------ bass */
const BU={uPh:{value:0},uAmp:{value:.05},uCurl:{value:0}};let bass;
const FISH={};let fishBase;
function loadFish(k){return FISH[k]??=(async()=>{const[b,n,map,own]=await Promise.all([fishBase??=fetch('bass.json').then(r=>r.json()),FISH.n??=tex('bass_normal.jpg'),tex(k+'_color.jpg',t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4}),k==='bass'?null:fetch(k+'.json').then(r=>r.json())]);
 const g=new T.BufferGeometry(),p=new Float32Array((own||b).p);for(let i=0;i<p.length;i+=3)p[i]-=1;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.t,2));g.setIndex(b.i);if(own)g.computeVertexNormals();g.setAttribute('normal',own?g.attributes.normal:new T.Float32BufferAttribute(b.n,3));
 if(!bass){bass=new T.Mesh(g,wet(new T.MeshPhysicalMaterial({map,normalMap:n,normalScale:new T.Vector2(.75,.75),roughness:.36,metalness:.04,clearcoat:.55,clearcoatRoughness:.22,side:T.DoubleSide}),BU));bass.frustumCulled=false;bass.visible=false;scene.add(bass)}
 return{g,map}})().catch(e=>{delete FISH[k];throw e})}
const setFish=k=>FISH[k]?.then(f=>{bass.geometry=f.g;bass.material.map=f.map;bass.material.roughness=k==='bass'||k==='smallmouth'?.36:.27;bass.material.metalness=k==='striper'||k==='snook'?.22:.05});
const grip=new T.Group();{const m=std(0xc4c8cc,.2,1),k=std(0x1b1d20,.5,.2);mesh(new T.CylinderGeometry(.0115,.0115,.15,24),m,[0,.125,0],grip);mesh(new T.CylinderGeometry(.0165,.0165,.12,24),k,[0,.25,0],grip);mesh(new T.CylinderGeometry(.0135,.0135,.018,24),std(0xb58a45,.25,1),[0,.06,0],grip);for(const s of[1,-1]){const c=new T.CatmullRomCurve3([[0,.055,0],[s*.017,.035,0],[s*.017,.01,0],[s*.003,-.008,0]].map(p=>new T.Vector3(...p)));mesh(new T.TubeGeometry(c,16,.0028,8),m,0,grip)}grip.visible=false;scene.add(grip)}

/* ------------------------------------------------ spray */
const NP=700,pp=new Float32Array(NP*3),pa=new Float32Array(NP*2),PV=Array.from({length:NP},()=>({l:0,v:new T.Vector3}));let pi=0;
const spG=new T.BufferGeometry();spG.setAttribute('position',new T.BufferAttribute(pp,3));spG.setAttribute('a',new T.BufferAttribute(pa,2));
const spray=new T.Points(spG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:1},c:{value:new T.Vector3(1,1,1)}},vertexShader:`attribute vec2 a;varying float o;uniform float k;void main(){vec4 p=modelViewMatrix*vec4(position,1.);o=a.y;gl_PointSize=max(1.6,a.x*k/-p.z);gl_Position=projectionMatrix*p;}`,fragmentShader:`varying float o;uniform vec3 c;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;if(r>1.)discard;float e=smoothstep(1.,.2,r);float s=.92;gl_FragColor=vec4(c*s,o*e);}`}));spray.frustumCulled=false;scene.add(spray);
function splash(p,a,n=60){WD.cur?.smack?.(p.x+WD.pos.x,WD.cur.so(p.x+WD.pos.x,p.z+WD.pos.z),min(14,a*13),9);ripple(p.x,p.z,clamp(a,0,1.6));const far=1+min(1.1,hypot(p.x,p.z)/20)*min(1,a*1.4);if(a>.5)puff(p,a);for(let i=0;i<n*a*1.7;i++){const o=PV[pi],b=rnd(0,2*PI),s=rnd(.1,1)*a*far,up=rnd(.6,3.1)*Math.sqrt(a)*Math.sqrt(far)*(1.15-.5*s/(a*far));o.v.set(cos(b)*s*1.3,up,sin(b)*s*1.3);o.l=1;o.f=0;pp.set([p.x+cos(b)*.06*a,LV.value+.01,p.z+sin(b)*.06*a],pi*3);pa[pi*2]=rnd(.006,.022)*(random()<.12?2.1:1)*(.62+a*.3)*far**.55;pi=(pi+1)%NP}}
function puff(p,a,h=0){const far=1+min(1.1,hypot(p.x,p.z)/20);for(let i=0;i<16*a;i++){const o=PV[pi],b=rnd(0,2*PI),s=rnd(.1,.9)*a*far;o.v.set(cos(b)*s,rnd(.8,2.2)*a*Math.sqrt(far),sin(b)*s);o.l=.8;o.f=rnd(.12,.3);pp.set([p.x+cos(b)*.12,(h||LV.value)+.03,p.z+sin(b)*.12],pi*3);pa[pi*2]=rnd(.09,.24)*a*far;pi=(pi+1)%NP}}
function drip(p,s=.008){const o=PV[pi];o.v.set(rnd(-.05,.05),0,rnd(-.05,.05));o.l=1;o.f=0;pp.set([p.x,p.y,p.z],pi*3);pa[pi*2]=s;pi=(pi+1)%NP}

/* ------------------------------------------------ sound: built from real recordings (see snd/CREDITS.txt) */
const VOL=2.2,S={on:store.get('sound',true),b:{},last:{}};
const SETS={plop:3,chug:3,hit:3,big:3,thrash:2,swirl:2,drip:3,creak:2,stroke:3,gull:3,quack:3,croak:2,flap:2,bear:2,stone:4},ONE=['cast','set','snap','thumb','birds','songbird','crows','crickets','frogs','lap','insects','deep','roar','hiss','wash','gulls','brook'],LOOPS=['reel','drag','motor'];
S.files=[...Object.entries(SETS).flatMap(([k,n])=>Array.from({length:n},(_,i)=>k+(i+1)+'.mp3')),...ONE.map(k=>k+'.mp3'),...LOOPS.map(k=>k+'.wav')];
S.raw=Promise.all(S.files.map(f=>fetch('snd/'+f).then(r=>r.ok?r.arrayBuffer():null).then(a=>[f.split('.')[0],a]).catch(()=>[f,null])));
S.start=()=>{if(S.c)return S.c.resume();const C=S.c=new(window.AudioContext||webkitAudioContext)();S.out=C.createGain();S.out.gain.value=S.on?VOL:0;const lim=C.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=5;lim.attack.value=.003;lim.release.value=.18;S.out.connect(lim).connect(C.destination);
 // the far bank answers back: one soft, dull echo
 S.echo=C.createDelay(1);S.echo.delayTime.value=.42;const ef=C.createBiquadFilter(),eg=C.createGain();ef.type='lowpass';ef.frequency.value=900;eg.gain.value=.16;S.echo.connect(ef).connect(eg).connect(S.out);
 S.raw.then(l=>Promise.all(l.map(([k,a])=>a&&C.decodeAudioData(a).then(b=>S.b[k]=b,()=>{})))).then(()=>{S.reel=loop('reel');S.drag=loop('drag');const mo=loop('motor');S.motor=(v,q)=>mo.set(v,q,.25);S.beds={lap:bed('lap'),birds:bed('birds'),crickets:bed('crickets'),frogs:bed('frogs'),insects:bed('insects')};S.sea=sea();S.next=C.currentTime+6});
 function loop(k){const s=C.createBufferSource(),g=C.createGain(),f=C.createBiquadFilter();s.buffer=S.b[k];s.loop=true;f.type='lowpass';f.frequency.value=9000;g.gain.value=0;s.connect(f).connect(g).connect(S.out);s.start();return{set(v,r=1,a=.05){const t=C.currentTime;g.gain.setTargetAtTime(v,t,a);s.playbackRate.setTargetAtTime(r,t,.07)}}}
 // the ocean: four seamless textures, each with its own left and right, moved every frame by the waves on screen
 function sea(){const V={};for(const k in SEA){const b=S.b[k];if(!b)continue;const sr=b.sampleRate,pad=sr*.25|0,s=C.createBufferSource(),f=C.createBiquadFilter(),sp=C.createChannelSplitter(2),mg=C.createChannelMerger(2),g=[C.createGain(),C.createGain()];
   // find the seam: the last moments repeat the first, so line them up exactly even if the decoder shifted them
   const d=b.getChannelData(0),L=SEA[k]*sr|0,win=2048,a=pad;let best=0,sh=0;for(let o=-1600;o<=1600;o+=1){if(a+L+o+win>d.length)break;let c=0;for(let i=0;i<win;i+=4)c+=d[a+i]*d[a+L+o+i];if(c>best){best=c;sh=o}}s.buffer=b;s.loop=true;s.loopStart=a/sr;s.loopEnd=(a+L+sh)/sr;f.type='lowpass';f.frequency.value=k==='roar'?900:18000;f.Q.value=.3;for(const o of g)o.gain.value=0;s.connect(f).connect(sp);sp.connect(g[0],0);sp.connect(g[1],1);g[0].connect(mg,0,0);g[1].connect(mg,0,1);mg.connect(S.out);s.start(0,a/sr+random()*(SEA[k]-1));V[k]={g,f}}
  return{set(h,m){const t=C.currentTime;for(const k in V)for(let c=0;c<2;c++)V[k].g[c].gain.setTargetAtTime(h?(MIX[k][0]+MIX[k][1]*(h[k]?.[c]??0))*m:0,t,h?.05:.5);if(h&&V.roar)V.roar.f.frequency.setTargetAtTime(620+3200*h.open,t,.12)}}}
 // long beds overlap themselves so there is never a seam
 function bed(k){const g=C.createGain(),b=S.b[k],X=1.2;g.gain.value=0;g.connect(S.out);if(!b)return g;let t=C.currentTime+.05,o=rnd(0,b.duration*.6);const go_=()=>{const s=C.createBufferSource(),e=C.createGain(),d=b.duration-o;s.buffer=b;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+X);e.gain.setValueAtTime(1,t+d-X);e.gain.linearRampToValueAtTime(0,t+d);s.connect(e).connect(g);s.start(t,o);t+=d-X;o=0;setTimeout(go_,max(50,(t-C.currentTime-1)*1000))};go_();return g}};
// one-shots: never the same take twice running; farther away is quieter, duller and off to the side
S.play=(k,{g=1,r=1,at:p=null,when=0,echo=0}={})=>{if(!S.c)return;let n=k;if(SETS[k]){let i;do i=1+(random()*SETS[k]|0);while(SETS[k]>1&&i===S.last[k]);S.last[k]=i;n=k+i}const b=S.b[n];if(!b)return;const C=S.c,s=C.createBufferSource(),v=C.createGain(),t=C.currentTime+when;s.buffer=b;s.playbackRate.value=r*rnd(.94,1.06);let o=s;
 if(p){const d=hypot(p.x,p.z),f=C.createBiquadFilter(),a=C.createStereoPanner();f.type='lowpass';f.frequency.value=17000/(1+d/11);a.pan.value=clamp(sin(rad(bearing(p)-G.yaw))*1.5,-.85,.85);g*=1/(1+d/17);o=o.connect(f).connect(a)}v.gain.value=g;o.connect(v).connect(S.out);if(echo)v.connect(S.echo);s.start(t);return{stop(){try{v.gain.setTargetAtTime(0,C.currentTime,.03);s.stop(C.currentTime+.2)}catch{}}}};
// a manatee's breath: a soft blow through wet nostrils, then a quick draw in. Shaped from noise.
S.breath=(p,k=1)=>{if(!S.c)return;const C=S.c,t=C.currentTime,L=C.sampleRate*1.5|0,b=S.nb||=(()=>{const b=C.createBuffer(1,L,C.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<L;i++){const w=random()*2-1;l=l*.6+w*.4;d[i]=l*(1+.5*sin(i*.021+3*sin(i*.0007)))}return b})(),d=hypot(p.x,p.z),a=C.createStereoPanner();a.pan.value=clamp(sin(rad(bearing(p)-G.yaw))*1.2,-.8,.8);a.connect(S.out);for(const[o,l,f0_,f1,g]of[[0,.55,1500,650,.34],[.72,.34,900,1900,.15]]){const s=C.createBufferSource(),f=C.createBiquadFilter(),v=C.createGain();s.buffer=b;s.playbackRate.value=k<.8?1.35:1;f.type='bandpass';f.Q.value=.7;f.frequency.setValueAtTime(f0_*(k<.8?1.4:1),t+o);f.frequency.exponentialRampToValueAtTime(f1*(k<.8?1.4:1),t+o+l);v.gain.setValueAtTime(0,t+o);v.gain.linearRampToValueAtTime(g*k/(1+d/9),t+o+.05);v.gain.exponentialRampToValueAtTime(.0008,t+o+l);s.connect(f).connect(v).connect(a);s.start(t+o,rnd(0,.5),l+.05)}};
// a dolphin's breath: one hard puff and a sip of air, over in half a second
S.blow=(p,k=1)=>{if(!S.c)return;const C=S.c,t=C.currentTime,L=C.sampleRate|0,b=S.bb||=(()=>{const b=C.createBuffer(1,L,C.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<L;i++){l=l*.35+(random()*2-1)*.65;d[i]=l}return b})(),d=hypot(p.x,p.z),a=C.createStereoPanner(),lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=9000/(1+d/16);a.pan.value=clamp(sin(rad(bearing(p)-G.yaw))*1.3,-.8,.8);lp.connect(a);a.connect(S.out);for(const[o,l,f0_,f1,g]of[[0,.30,2300,850,.30],[.30,.20,1100,2100,.10]]){const s=C.createBufferSource(),f=C.createBiquadFilter(),v=C.createGain();s.buffer=b;s.playbackRate.value=k<.8?1.25:1;f.type='bandpass';f.Q.value=.6;f.frequency.setValueAtTime(f0_,t+o);f.frequency.exponentialRampToValueAtTime(f1,t+o+l);v.gain.setValueAtTime(0,t+o);v.gain.linearRampToValueAtTime(g*k/(1+d/22),t+o+.018);v.gain.exponentialRampToValueAtTime(.0006,t+o+l);s.connect(f).connect(v).connect(lp);s.start(t+o,rnd(0,.4),l+.05)}};
// a footstep in sand: soft grains giving way, drier sand squeaks a little higher
S.stone=k=>S.play('stone',{g:.10+.08*k,r:rnd(.85,1.12)});
S.step=(wet=0)=>{if(!S.c)return;const C=S.c,t=C.currentTime,L=C.sampleRate*.5|0,b=S.sb||=(()=>{const b=C.createBuffer(1,L,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=(random()*2-1)*(.35+.65*(random()<.12?1:.2));return b})(),s=C.createBufferSource(),f=C.createBiquadFilter(),v=C.createGain();s.buffer=b;s.playbackRate.value=rnd(.8,1.05);f.type='bandpass';f.Q.value=.6;f.frequency.value=lerp(1500,620,wet)*rnd(.9,1.1);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.035,t+.035);v.gain.linearRampToValueAtTime(.014,t+.10);v.gain.linearRampToValueAtTime(.026,t+.16);v.gain.exponentialRampToValueAtTime(.0005,t+.30);s.connect(f).connect(v).connect(S.out);s.start(t,rnd(0,.15),.33)};
const SEA={deep:11.3,roar:13.7,hiss:12.1,wash:10.9,brook:12.7},MIX={deep:[.035,.50],roar:[.085,.62],hiss:[.012,.30],wash:[.006,.24],brook:[0,.46]}; // seconds in each loop; [always there, how much a wave adds]
const BEDS={pond:{dawn:[.30,.20,.02,.05,0,0],day:[.30,.17,0,0,0,0],dusk:[.30,0,.075,.15,0,0]},lake:{dawn:[.34,.12,.01,.02,0,0],day:[.34,.09,0,0,0,0],dusk:[.34,0,.05,.05,0,0]},river:{dawn:[0,0,0,0,0,0],day:[0,0,0,0,0,0],dusk:[0,0,.012,0,0,0]},mang:{dawn:[.20,.13,0,.03,0,.05],day:[.20,.10,0,0,0,.075],dusk:[.20,0,.05,.10,0,.05]},surf:{dawn:[0,.02,0,0,.62,0],day:[0,0,0,0,.66,0],dusk:[0,0,.012,0,.60,0]}};
S.life=()=>{if(!S.beds)return;const m=G.mood,t=S.c.currentTime,L=[...BEDS[G.place][m]];S.sea.set(PL().walk?WD.cur?.hear:null,G.state==='title'?.7:1);['lap','birds','crickets','frogs','waves','insects'].forEach((k,i)=>S.beds[k]?.gain.setTargetAtTime(G.state==='title'?L[i]*.6:L[i]*(k==='birds'||k==='frogs'?.75+.25*sin(G.t*.11+i):1),t,1.2));if(PL().kind!=='world'||G.state==='title')S.motor(0,.8);
 if(t>S.next){S.next=t+rnd(14,34);const k=random(),p=at(G.yaw+rnd(-60,60),rnd(20,60));if(PL().walk)return;if(k<.35){if(G.place==='pond')S.play('creak',{g:.10,r:.9})}else if(m!=='dusk')S.play(k<.75?'songbird':'crows',{g:(k<.75?.30:.45)*(G.place==='pond'?1:.7),at:p})}};
const H=makeHaptics(store);

/* ------------------------------------------------ game */
const G={state:'title',place:'pond',mv:{x:0,y:0},stow:0,mood:store.get('mood','day'),lure:store.get('lure','frog'),t:0,st:0,yaw:0,pitch:-7,fov:56,pull:0,down:false,reel:false,tw:0,steer:0,casts:0,dry:0,wind:0,blur:0,shake:0};
if(!MOODS[G.mood])G.mood='day';if(!PLACES.pond.lures.includes(G.lure))G.lure='frog';
const lu={p:new T.Vector3,v:new T.Vector3,on:false,speed:0,still:0,to:new T.Vector3,from:new T.Vector3,ang:0},F={p:new T.Vector3,y:0,vy:0,head:0};
let school=[],book=store.get('book',{n:0,top:[]});
const spots=()=>G.place==='pond'?POND:WD.spots(),org=()=>PL().kind==='world'?WD.pos:{x:0,z:0};
const homeAt=()=>{const l=spots(),c=l[random()*l.length|0],o=org();return new T.Vector3(c[0]-o.x+rnd(-c[2],c[2]),0,c[1]-o.z+rnd(-c[2],c[2]))};
function newBass(big){let q=random(),sp='bass';for(const[k,v]of Object.entries(PL().fish)){sp=k;if((q-=v)<0)break}const M=SP[sp],w=clamp(M.med*exp(M.sd*((random()+random()+random()+random()-2)*1.75))*(big?1.7:1),M.med*.32,M.max);return{w,sp,home:homeAt(),p:null,want:0,shy:0,pick:rnd(.65,1.3),on:random()<.34,sw:rnd(20,90),rise:rnd(3,20)}}
const stock=()=>{while(school.length<PL().n){const f=newBass(random()<.12);f.p=f.home.clone();school.push(f)}};
const inches=(w,k='bass')=>Math.cbrt(w*SP[k].k), meters=(w,k)=>inches(w,k)*.0254;
const go=s=>{G.state=s;G.st=0;document.body.dataset.s=s;ui()};
const portrait=()=>innerHeight>innerWidth, f0=()=>PL().kind==='world'?(portrait()?60:50):portrait()?56:41;
const hf=f=>2*Math.atan(Math.tan(rad(f/2))*cam.aspect)*180/PI;

const tips=store.get('tips',{});let tipT=0;
function tip(k,s){if(tips[k]>1)return;const e=$('#tip');if(G.peek)return e.classList.remove('on');if(e.dataset.k!==k){e.textContent=s;e.dataset.k=k}e.classList.add('on')}
function untip(k,done){const e=$('#tip');if(!k||e.dataset.k===k){e.classList.remove('on');if(done&&k){tips[k]=(tips[k]||0)+1;store.set('tips',tips)}e.dataset.k=''}}

/* input: one finger does everything. A swipe looks around, with a little glide; a pull straight down on the lower half loads the rod. The two never mix. */
const ptr={id:null,x:0,y:0,x0:0,y0:0,t:0,yaw:0,moved:0,mode:null,vt:0};G.look=G.gl=G.lv=G.glT=G.turn=0;
const lookBy=(dx,dy)=>{const k=clamp(76/innerWidth,.10,.20)*(G.fov/f0()),n=performance.now(),dt=max(.004,(n-ptr.vt)/1000),a=-dx*k;ptr.vt=n;G.turn+=a;if(ptr.up||abs(ptr.y-ptr.y0)>26){ptr.up=1;G.look=clamp(G.look+dy*k*.8,-34,50)}G.lv=lerp(G.lv,clamp(a/dt,-105,105),clamp(dt*22))};
cv.addEventListener('pointerdown',e=>{if(G.state==='title')return;S.start();ptr.id=e.pointerId;ptr.x=ptr.x0=e.clientX;ptr.y=ptr.y0=e.clientY;ptr.t=performance.now();ptr.yaw=G.yaw;ptr.moved=0;ptr.mode=null;ptr.up=0;G.lv=G.turn=0;ptr.high=e.clientY<innerHeight*.45;G.peek=null;$('#wild').classList.remove('on');try{cv.setPointerCapture(e.pointerId)}catch{}G.down=G.state!=='idle';closeTray();
 if(G.state==='lure'||G.state==='fight')G.reel=true;if(G.state==='strike')setHook()});
addEventListener('pointermove',e=>{if(e.pointerId!==ptr.id)return;const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y;ptr.x=e.clientX;ptr.y=e.clientY;ptr.moved=max(ptr.moved,hypot(ptr.x-ptr.x0,ptr.y-ptr.y0));
 const X=ptr.x-ptr.x0,Y=ptr.y-ptr.y0;
 if(!ptr.mode&&ptr.moved>10){if(G.state==='idle'){ptr.mode=!ptr.high&&Y>1.15*abs(X)?'cast':'look';ptr.vt=performance.now()-16;if(ptr.mode==='cast'){G.down=true;G.lv=G.turn=0}}
  // waiting on a bite: swipe the upper half to look about; the lower half still steers
  else if(G.state==='lure'&&ptr.high&&abs(X)>18){ptr.mode='look';ptr.vt=performance.now()-16;G.reel=G.down=false;G.steer=0}}
 if(ptr.mode==='look'&&(G.state==='idle'||G.state==='lure'))return lookBy(dx,dy);
 if(G.state==='idle'&&ptr.mode==='cast'){const k=hf(G.fov)/innerWidth;G.yaw-=dx*k*1.15*(1-.45*G.pull);G.pull=clamp((Y-14)/min(260,innerHeight*.3))}
 if(ptr.mode!=='look'&&(G.state==='lure'||G.state==='fight'))G.steer=clamp((ptr.x-ptr.x0)/110,-1,1);
 if(G.state==='catch')G.spinV=dx*.9});
const up=e=>{if(e.pointerId!==ptr.id)return;ptr.id=null;if(ptr.mode!=='look'||performance.now()-ptr.vt>70)G.lv=0;G.lv=Math.sign(G.lv)*max(0,abs(G.lv)-35);G.glT=1.6;G.down=false;G.reel=false;G.steer=0;const quick=performance.now()-ptr.t<190&&ptr.moved<14;
 if(G.state==='idle'){if(ptr.mode==='cast'&&G.pull>.12&&e.type!=='pointercancel')cast();else G.pull=0}
 else if(G.state==='lure'&&quick&&ptr.mode!=='look')twitch();ptr.mode=null};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});

const lim=()=>PL().lim||999,waterTo=b=>G.place==='pond'?shore(b):WD.water(b);
function target(){const b=PL().lim?clamp(G.yaw,-LON+4,LON-4):G.yaw,r=min(lerp(5,PL().max,G.pull**1.15),max(2.6,waterTo(b)-(PL().kind==='world'?.2:1.4)));return at(b,r)}
// the world slides past; everything near you slides with it
function shift(dx,dz){for(const f of school){f.p.x-=dx;f.p.z-=dz;f.home.x-=dx;f.home.z-=dz;if(f.ring){f.ring.p.x-=dx;f.ring.p.z-=dz}}for(const o of[lu.p,lu.to,F.p]){o.x-=dx;o.z-=dz}for(const q of rip){q.x-=dx;q.y-=dz}for(let i=0;i<NP;i++){pp[i*3]-=dx;pp[i*3+2]-=dz}}
function cast(){untip("move",0);const p=target();lu.from.copy(tipW);lu.to.copy(p);lu.to.x+=rnd(-.3,.3);lu.to.z+=rnd(-.3,.3);RK.reset();lu.dur=.62+hypot(p.x,p.z)*.024;lu.arc=1.6+hypot(p.x,p.z)*.13;lu.on=true;G.casts++;G.pow=G.pull;G.pull=0;rp.v=-13;untip('cast',1);G.castS=S.play('cast',{g:.55,r:clamp(1.75/(lu.dur+.1),.8,1.7)});H.hit('cast',G.pow);go('flight')}
function twitch(){H.hit('twitch');G.tw=1;bendY.v-=2.2;rp.v+=1.3;const L=LURES[G.lure],d=_d.set(-lu.p.x,0,-lu.p.z).normalize();lu.v.addScaledVector(d,LURES[G.lure].k==='slow'?.7:1.5);if(LURES[G.lure].k==='slow')lu.v.y+=.9;if(L.top){splash(lu.p,.24,34);S.play('chug',{g:.85,at:lu.p})}else if(lu.p.y>-.4)ripple(lu.p.x,lu.p.z,.16);untip('reel',1)}
function strikeAt(f){G.fish=f;F.p.copy(lu.p);F.w=f.w;F.m=meters(f.w,f.sp);setFish(f.sp);F.stam=1;F.big=clamp((f.w-SP[f.sp].lo)/(SP[f.sp].hi-SP[f.sp].lo));F.head=atan2(lu.p.x,lu.p.z);F.jump=0;bass.scale.setScalar(F.m);
 if(lu.p.y>-.15){splash(lu.p,.75+F.big*.7,95);S.play(F.big>.4?'big':'hit',{g:1.35,at:lu.p,echo:1});F.y=-.12;F.vy=1.7+F.big*.5;F.pitch=1;H.hit('strike',F.big)}else{ripple(lu.p.x,lu.p.z,.35);S.play('swirl',{g:.7,at:lu.p});S.play('set',{g:.16,r:.7});H.hit('strike',F.big*.5);F.y=lu.p.y;F.vy=0;F.pitch=0}
 bendY.v-=2.;G.auto=G.reel?.42:0;F.hook=1;tip('hook','Fish on! Tap');go('strike')}
function setHook(){if(G.state!=='strike'||G.st<.05)return;F.hook=G.auto&&G.st>=G.auto?.45:1-.55*smooth(.35,1.05,G.st);untip('hook',1);rp.v+=7;bendY.v-=5;S.play('set',{g:.6});H.hit('set');F.phase='run';F.pt=rnd(.9,1.6);F.dir=random()<.5?-1:1;F.over=0;F.slack=0;F.surge=0;F.ten=.5;lu.on=true;G.dry=0;G.reel=G.down;go('fight')}
function lose(msg){splash(F.p,.4,30);G.fish.shy=40;G.fish.want=0;bass.visible=false;lu.on=false;if(msg==='It broke off')S.play('snap',{g:.6});else S.play('swirl',{g:.7,at:F.p});note(msg);untip();H.hit(msg==='It broke off'?'snap':'lost');go('idle')}
function land(){const f=G.fish;school=school.filter(x=>x!==f);stock();untip();H.hit('land',F.big);S.play('thrash',{g:.75,at:F.p});splash(F.p,.9,90);F.from=F.p.clone();F.from.y=F.y;G.spin=.5;G.spinV=0;const w=f.w,best=max(0,...book.top.filter(x=>(x.sp||'bass')===f.sp).map(x=>x.w));G.rec={w,sp:f.sp,place:G.place,len:inches(w,f.sp),lure:G.lure,mood:G.mood,t:Date.now(),best:w>best};G.shot=false;go('land')}
function release(){if(G.state!=='catch')return;go('free')}
let noteT=0;function note(s){const e=$('#note');e.textContent=s;e.classList.add('on');clearTimeout(noteT);noteT=setTimeout(()=>e.classList.remove('on'),2200)}

const tipW=new T.Vector3(0,3,-2),trk=(p,k)=>PL().lim?bearing(p)*k:bearing(p);
function hunt(dt){const L=LURES[G.lure],m=G.mood,s=lu.speed,still=lu.still;
 const act=LURES[G.lure].k==='top'?(.34*s+(still>.4&&still<4&&lu.worked>0?.8:0)+1.0*G.tw):LURES[G.lure].k==='steady'?.6*s+.1*G.tw:LURES[G.lure].k==='crank'?.62*s+(still>.2&&still<1.3&&lu.worked>.5?.5:0):(.62*(1-s)+.9*G.tw)*(lu.p.y<-.4?1:.3);
 const act2=act+(lu.knock>0?.45:0); // a lure that has just glanced off a rock looks alive
 const tod=m==='day'?(L.top?.7:1.05):(L.top?1.3:.95);let lead=null;
 for(const f of school){const d=hypot(f.p.x-lu.p.x,f.p.z-lu.p.z),R=4+(f.want>.2?2:0);if(f.shy<=0&&d<R)f.want+=act2*tod*.21*(f.on?1:.1)*f.pick*(1.15-d/R)*dt;else f.want=max(0,f.want-dt*.12);
  if(f.want>.32&&f.shy<=0){if(!lead||f.want>lead.want)lead=f}else f.p.lerp(f.home,1-exp(-.4*dt))}
 if(lead){const f=lead,d=hypot(lu.p.x-f.p.x,lu.p.z-f.p.z),v=f.want>.9?4.2:.9+s*1.1;if(d>.22){f.p.x+=(lu.p.x-f.p.x)/d*min(d,v*dt);f.p.z+=(lu.p.z-f.p.z)/d*min(d,v*dt)}if((f.rt=(f.rt||0)-dt)<0){f.rt=f.want>.9?.16:.9;if(lu.p.y>-.7)ripple(f.p.x,f.p.z,f.want>.9?.22:.08+.06*f.want)}
  // something about it wasn't right: a follower can lose interest at any moment
  if(f.want>.55&&!f.sure){f.sure=random()<.72-.26*clamp((f.w-SP[f.sp].lo)/(SP[f.sp].hi-SP[f.sp].lo))?1:2}
  if(f.want>.7&&d<1.6&&!f.felt){f.felt=1;H.hit('follow')}if(f.want<.4)f.felt=0;
  if(f.sure===2&&f.want>.8){f.sure=0;f.want=0;f.shy=rnd(30,60);ripple(f.p.x,f.p.z,.34);S.play('swirl',{g:.5,at:f.p});return}
  if(f.want>1&&d<.35){if(random()<.2){f.want=.62;f.sure=0;f.p.x+=rnd(-1.2,1.2);f.p.z+=rnd(-1.2,1.2);lu.v.x+=rnd(-.8,.8);bendY.v-=1.3;H.hit('bump');ripple(lu.p.x,lu.p.z,.4);if(lu.p.y>-.15){splash(lu.p,.42,50);S.play('hit',{g:.45,r:1.2,at:lu.p})}else S.play('swirl',{g:.45,at:lu.p});return}f.sure=0;return strikeAt(f)}}
 // after a long quiet spell a curious one wanders over
 if(!lead&&G.dry>=4&&lu.age>2&&!lu.sent){lu.sent=1;const f=school[random()*school.length|0];if(f.shy<=0){f.on=true;f.sw=60;f.p.copy(lu.p).add(_d.set(rnd(-3,3),0,rnd(-3,3)));f.want=.36;f.pick=max(f.pick,1.1)}}}
// feeding fish give themselves away: rings on the water, now and then a proper swirl
function pond(dt){const quiet=!/strike|fight|land|catch/.test(G.state);for(const f of school){f.shy=max(0,f.shy-dt);if(f.ring&&(f.ring.t-=dt)<0){ripple(f.ring.p.x,f.ring.p.z,1.5);f.ring.t=.55;if(--f.ring.n<1)f.ring=null}if((f.sw-=dt)<0){f.on=!f.on;f.sw=f.on?rnd(45,90):rnd(90,180);if(!f.on&&random()<.5){f.home=homeAt()}}
  if(f.on&&f.shy<=0&&quiet&&(f.rise-=dt)<0){f.rise=rnd(11,30)*({surf:3.5,river:4.2}[G.place]||1);const d=hypot(f.p.x,f.p.z);if(d>60)continue;const k=1-(PL().kind==='world'?.6:1.7)/max(d,2),p=new T.Vector3(f.p.x*k,0,f.p.z*k),big=random()<.2;f.ring={p,n:big?3:2,t:0};if(big){splash(p,.6,60);S.play(G.place==='surf'?'swirl':'hit',{g:G.place==='surf'?.14:.42,r:1.1,at:p})}else S.play(random()<.5?'swirl':'plop',{g:G.place==='surf'?.10:.42,r:.9,at:p})}}}

function step(dt){G.t+=dt;G.st+=dt;G.tw=max(0,G.tw-dt*1.6);U.time.value=G.t;pond(dt);for(const r of rip)r.z+=dt;const s=G.state,M=MOODS[G.mood],P_=PL(),far_=P_.kind==='world';
 if(far_){G.canMove=s==='idle'&&!G.down||(G.place==='lake'||P_.walk)&&s==='lure';G.lineOut=s==='lure';const[dx,dz]=WD.step(dt,school);if(dx||dz)shift(dx,dz);if(G.peek){const q=G.peek.k==='manatee'?(WD.cur.manatee?.st.on?WD.cur.manatee.st.p:null):WD.cur.life?.where(G.peek.k);G.peek.t-=dt;if(G.peek.t<0||s!=='idle'||G.mv.x||G.mv.y)G.peek=null;else if(q){const D=hypot(q.x-WD.pos.x,q.z-WD.pos.z);G.peek.d=D;G.peek.el=Math.atan2((q.y||0)+(G.peek.k==='dolphin'||G.peek.k==='heron'?.35:G.peek.k==='bear'?.7:0)-EY,D)*57.29578;const a=Math.atan2(q.x-WD.pos.x,-(q.z-WD.pos.z))*57.29578-hf(G.fov)*.2,e=((a-G.yaw+180)%360+360)%360-180;G.yaw+=e*(1-Math.exp(-2.4*dt))}}const ey=WD.eye();if(ey){EY=ey;const w=WD.cur,o=w.first(0,WD.pos);P_.near=o>1?o+2.2:3;P_.land=P_.near+1.2}}else G.canMove=false;const mv_=G.canMove?'1':'0';if(document.body.dataset.mv!==mv_)document.body.dataset.mv=mv_;
 let reelSnd=0,dragSnd=0,tFov=f0(),tYaw=null,tPitch=P_.walk?-7:portrait()?(PL().kind==='world'?-10.5:-7):(PL().kind==='world'?-12:-6),rT=0,yT=0,bx=0,by=-.015,blur=0;
 rp.k=120;
 if(s==='title'){if(P_.lim)tYaw=sin(G.t*.05)*9-4;}
 if(s==='idle'){{const n=G.pull>.1?G.pull*6|0:0;if(n>(G.notch||0))H.hit('load',G.pull);G.notch=n}lu.on=false;rT=G.pull>0?G.pull*1.75:sin(G.t*.9)*.008;yT=G.pull*-.25;if(G.pull>0)by=-.05*G.pull;if(far_&&!(tips.move>1)){if(G.mv.x||G.mv.y){if((G.mvT=(G.mvT||0)+dt)>1.6){untip('move',1);G.mvT=0;tips.move=2;store.set('tips',tips)}}else if(G.st>1&&!G.down)tip('move',G.place==='lake'?'Push the stick to drive':P_.walk?'Push the stick to walk':'Push the stick to paddle')}else if(G.pull>.1||G.mv.x||G.mv.y)untip('cast');else if(G.st>1&&!G.down)tip('cast','Pull back, let go');G.pull=G.down?G.pull:damp(G.pull,0,8,dt);tFov=f0()-G.pull*6}
 if(s==='flight'){const k=clamp(G.st/lu.dur);lu.p.lerpVectors(lu.from,lu.to,k);lu.p.y=lerp(lu.from.y,P_.walk?lvl(lu.to):0,k)+lu.arc*4*k*(1-k)*.62;if(RK.fly(k,dt)){lu.age=lu.sent=lu.worked=lu.still=lu.speed=lu.tow=0;lu.len=hypot(lu.p.x,lu.p.z);G.castS?.stop();S.play('thumb',{g:.12});G.reel=G.down;go('lure');return}lu.ang+=dt*9;rT=-.12;dragSnd=.01;tYaw=trk(lu.to,.9);tFov=lerp(f0(),trackFov(),k);if(k>=1){lu.v.set(0,0,0);lu.p.y=0;lu.age=0;lu.sent=0;lu.worked=0;lu.still=0;lu.speed=0;lu.len=hypot(lu.p.x,lu.p.z);lu.tow=0;splash(lu.p,LURES[G.lure].k==='slow'?.3:.45,46);S.play('plop',{g:LURES[G.lure].k==='slow'?.7:1.05,r:LURES[G.lure].k==='slow'?1.15:.95,at:lu.p});G.castS?.stop();S.play('thumb',{g:.12});H.hit('plop',LURES[G.lure].k==='slow'?.2:.8);G.reel=G.down;go('lure')}}
 if(s==='lure'){const L=LURES[G.lure];lu.age+=dt;if(lu.age>.7)tip('reel',L.top||LURES[G.lure].k==='slow'?'Hold to reel, tap to twitch':'Hold to reel');
  const d=hypot(lu.p.x,lu.p.z),sp=G.reel?1.5*L.fast:0,vi=RK.via&&hypot(RK.via.x-lu.p.x,RK.via.z-lu.p.z)>.35?RK.via:null,e=(vi?_d.set(vi.x-lu.p.x,0,vi.z-lu.p.z):_d.set(G.steer*2.4*cos(rad(G.yaw))-lu.p.x,0,G.steer*2.4*sin(rad(G.yaw))-lu.p.z)).normalize();
  if(lu.dry){RK.dry(dt,sp,vi||tipW);lu.len=hypot(lu.p.x,lu.p.z);lu.speed=0;lu.still=0}else if(lu.snag){RK.held(dt,tipW);if(!lu.snag)lu.len=hypot(lu.p.x,lu.p.z)}else{
  lu.speed=damp(lu.speed,G.reel?1:0,5,dt);lu.still=G.reel||G.tw>.6?0:lu.still+dt;if(G.reel||G.tw>.5)lu.worked+=dt;lu.v.x=damp(lu.v.x,e.x*sp,4,dt);lu.v.z=damp(lu.v.z,e.z*sp,4,dt);
  if(L.top){lu.v.y=0;lu.p.y=.004*sin(G.t*3)}else{const vy=G.reel||lu.tow?clamp((L.run-lu.p.y)*2.2,-.9,.9):-L.sink*(lu.p.y<(LURES[G.lure].k==='slow'?-1.6:-1.2)?0:1);lu.v.y=damp(lu.v.y,vy,4,dt)}
  lu.p.addScaledVector(lu.v,dt);if(WD.cur?.flow){const c=WD.cur.flow(lu.p.x+WD.pos.x,lu.p.z+WD.pos.z),k=G.reel?.55:.82;lu.p.x+=c.x*k*dt;lu.p.z+=c.z*k*dt;RK.wet(dt,L);if(hypot(c.x,c.z)>.5)lu.still=0}{const q=hypot(lu.p.x,lu.p.z);lu.tow=0;if(G.reel||q<lu.len)lu.len=min(lu.len,q);else if(q>lu.len+.004){const k=lu.len/q;lu.p.x*=k;lu.p.z*=k;const pl=(q-lu.len)/max(dt,1e-3);if(pl>.25){lu.tow=1;lu.still=0;lu.worked+=dt;lu.speed=max(lu.speed,clamp(pl/1.5));if((lu.rt=(lu.rt||0)-dt)<0){lu.rt=.3;const k2=entry();ripple(k2.x,k2.z,.07)}}}}lu.p.y=clamp(lu.p.y,-1.7,L.top?.02:0)}
  if(G.reel){reelSnd=lu.snag?max(0,.05-lu.snag*.05):.055;if(lu.snag>.4)dragSnd=.05;if(!lu.dry&&!lu.snag&&(lu.rt=(lu.rt||0)-dt)<0){lu.rt=.2;if(lu.p.y>-.5)ripple(lu.p.x,lu.p.z,L.top?.17:.07);else{const k=entry();ripple(k.x,k.z,.045)}}untipLater('reel',dt)}
  rT=-.13+(G.reel?.0:.03);yT=G.steer*.3;by=-.02-lu.speed*.07-.06*G.tw-(lu.snag?.34*clamp(lu.snag*1.6)*(G.reel?1:.45):lu.dry?.03:0);bx=G.steer*-.05;tYaw=trk(lu.p,.94);tFov=trackFov();tPitch=trackPitch(lu.p);
  if(d<P_.near){lu.on=false;G.dry++;S.play('plop',{g:.35,r:1.2,at:lu.p});S.play('drip',{g:.12,when:.35});splash(lu.p,.2,20);untip();RK.reset();go('idle')}else if(!lu.dry&&!lu.snag)hunt(dt)}
 if(s==='strike'){F.vy-=6.5*dt;if(F.pitch){F.y+=F.vy*dt;if(F.y<-.5)F.y=-.5}lu.p.set(F.p.x,min(-.05,F.y),F.p.z);by=-.17-.06*sin(G.t*22);rT=-.06;tYaw=trk(F.p,.95);tFov=trackFov(F.p)*.68;tPitch=trackPitch(F.p);if(G.auto&&G.st>G.auto)setHook();else if(G.st>1.2)lose('Spat it')}
 if(s==='fight'){fight(dt);if(RK.rub&&G.state==='fight'){F.ten=min(1.2,F.ten+dt*.16);if((F.rb=(F.rb||0)-dt)<0){F.rb=rnd(.3,.6);S.play('thumb',{g:.10,r:.6});H.hit('step',.05)}}}
 if(s==='fight'){const a=clamp(F.ten,0,1.2);rT=(portrait()?.46:.2)-.10*a;const side=G.steer;yT=(portrait()?.17:.1)+side*.5;const rel=rad(wrap(bearing(F.p)-G.yaw));by=-.12-.46*a+sin(G.t*31)*.012*a;bx=(rel*.5-side*.35-.32)*a*.7;tYaw=trk(F.p,.95)+hf(G.fov)*.11;tFov=trackFov(F.p)*(F.jump?.62:.94);tPitch=trackPitch(F.p)+(F.jump?1.5:0);reelSnd=F.reeling?.055:0;dragSnd=F.slip*.11}
 if(s==='land'){const k=smooth(0,1.05,G.st);blur=k*3.2;tFov=f0();tYaw=G.yaw;rT=.5*(1-k)-.9*k;by=-.3*(1-k);poseCatch(k);if(random()<.6)drip(bass.localToWorld(_d.set(-rnd(.1,1),0,0)));if(G.st>1.15){book.n++;const r=G.rec;book.top.push({w:r.w,sp:r.sp,place:r.place,len:r.len,lure:r.lure,mood:r.mood,t:r.t});book.top.sort((a,b)=>b.w-a.w);book.top.length=min(book.top.length,24);store.set('book',book);card();go('catch')}}
 if(s==='catch'){blur=3.2;tYaw=G.yaw;rT=-.9;G.spinV*=exp(-2.2*dt);G.spin+=(G.spinV*.35)*dt;poseCatch(1);if(random()<dt*.9*exp(-G.st*.1))S.play('drip',{g:.10});if(random()<.16*exp(-G.st*.12))drip(bass.localToWorld(_d.set(-1,rnd(-.03,.05),0)),.007);if(random()<dt*.22){G.flap=1;H.hit('flop',F.big)}G.flap=max(0,(G.flap||0)-dt*.9)}
 if(s==='free'){const k=smooth(0,.7,G.st);blur=3.2*(1-k);tYaw=G.yaw;rT=-.9*(1-k);if(G.st<.7)poseCatch(1,k*k*1.5);else if(bass.visible){bass.visible=grip.visible=false;const p=at(G.yaw,P_.walk?P_.near:3.6);splash(p,.8,80);S.play('hit',{g:.75,at:p});H.hit('free')}if(G.st>1.25)go('idle')}
 const lk_=ptr.id!==null&&ptr.mode==='look';if(!lk_&&abs(G.lv)>1){G.turn+=G.lv*dt;G.lv*=exp(-4.6*dt)}else if(!lk_)G.lv=0;
 if(G.turn){const a=G.turn*(1-exp(-7.5*dt));G.turn=abs(G.turn)<.02?0:G.turn-a;if(s==='idle')G.yaw+=a;else if(s==='lure')G.gl=clamp(G.gl+a,-120,120);else G.turn=0}
 if(s!=='idle'&&s!=='lure'||G.pull>.05){G.look=damp(G.look,0,3.5,dt);G.gl=damp(G.gl,0,5,dt)}else if(!lk_){if(s==='lure'){G.glT-=dt;if(G.reel||G.glT<0){G.gl=damp(G.gl,0,1.8,dt);G.look=damp(G.look,0,1.8,dt)}}else{G.gl=0;if(G.mv.x||G.mv.y)G.look=damp(G.look,0,.7,dt)}}
 if(s==='lure'&&tYaw!==null)tYaw+=G.gl;tPitch+=G.look;const quickLook=lk_||abs(G.lv)>4||abs(G.turn)>.5,up_=P_.kind==='world'?40:LA1-G.fov/2-.6;
 const mz=LON-hf(G.fov)/2-1;if(tYaw!==null)G.yaw=damp(G.yaw,G.yaw+(P_.lim?tYaw-G.yaw:wrap(tYaw-G.yaw)),quickLook?16:s==='flight'?3.2:2.6,dt);if(P_.lim)G.yaw=clamp(G.yaw,-mz,mz);if(G.peek?.d){const p=G.peek;tFov=clamp({gull:1.5,dolphin:3,duck:2.1,heron:1.3,manatee:3.5,bear:2.5,eagle:4.6}[p.k]*57.3/p.d*6.5,15,tFov);tPitch=lerp(tPitch,p.el,clamp((f0()-tFov)/14))}G.fov=damp(G.fov,tFov,s==='strike'||F.jump&&s==='fight'?6.5:2.4,dt);G.pitch=damp(G.pitch,clamp(tPitch,LA0+G.fov/2+.6,up_),quickLook?7:3,dt);G.blur=damp(G.blur,blur,6,dt);
 rp.step(rT,dt);ry.step(yT,dt);bendX.step(bx,dt);bendY.step(by,dt);if(reelSnd||dragSnd){crank.rotation.x+=reelSnd?dt*7.3:0;if(reelSnd){spinH.rotation.x-=dt*6.4;bail.rotation.z+=dt*24}spool.rotation.x+=dt*(reelSnd?17:-40)}
 if(S.c){if(S.reel){const load=s==='fight'?F.ten:0;S.reel.set(reelSnd?.27+.10*load:0,s==='fight'?clamp(1.12-.42*load,.7,1.12):.55+.5*(lu.speed||0),reelSnd?.05:.09);S.drag.set(s==='fight'?F.slip*.25:0,.5+.5*(F.slip||0))}S.life()}
 for(let i=0;i<NP;i++){const o=PV[i];if(o.l<=0){pa[i*2+1]=0;continue}o.v.y-=9.8*dt*.72;pp[i*3]+=o.v.x*dt;pp[i*3+1]+=o.v.y*dt;pp[i*3+2]+=o.v.z*dt;o.l-=dt*.75;if(pp[i*3+1]<LV.value-.05&&o.v.y<0){o.l=0}pa[i*2+1]=o.f?o.f*min(1,o.l*1.5):min(.85,o.l*1.4)}
 spG.attributes.position.needsUpdate=spG.attributes.a.needsUpdate=true;
 // slowly swap the time of day
 if(G.fade!=null){G.fade+=dt/1.8;if(G.fade>=1){U.tA.value=U.tB.value;WD.skyDone();U.mixAB.value=0;G.fade=null}else U.mixAB.value=smooth(0,1,G.fade)}
 blendMood(dt);place(dt);if(far_)WD.place(dt);else G.stow=0}
const trackFov=(p=lu.p)=>{const d=hypot(p.x,p.z);return lerp(f0(),f0()*.6,smooth(7,30,d))};
const trackPitch=p=>{const a=-atan2(EY,hypot(p.x,p.z))*180/PI;return clamp(a*.75-3.2,-19,-4)};
let utT=0;const untipLater=(k,dt)=>{if((utT+=dt)>1.8){utT=0;untip(k,1)}};
function entry(){if(lu.p.y>=0)return _d.copy(lu.p);const k=tipW.y/(tipW.y-lu.p.y);return _d.lerpVectors(tipW,lu.p,clamp(k))}

function fight(dt){const d=hypot(F.p.x,F.p.z),ux=-F.p.x/d,uz=-F.p.z/d,pw=(.35+.65*F.big)*(.35+.65*F.stam);F.pt-=dt;
 if(F.pt<=0){if(F.phase==='run'){if(random()<.25&&F.y>-.7){splash(F.p,.45,40);S.play('thrash',{g:.5,at:F.p})}F.phase='rest';F.pt=rnd(1.1,2.6)*(1.5-.5*F.stam)}else{F.phase='run';F.pt=rnd(.8,2.3)*(.45+.55*F.stam);if(random()<.6)F.dir*=-1;if(!F.jump&&F.stam>.22&&random()<.5&&d>7){F.jump=1;F.vy=2.9+rnd(0,.9);F.y=-.05;splash(F.p,.8+F.big*.5,90);S.play('hit',{g:1.1,at:F.p});F.held=0;H.hit('leap')}}}
 const run=F.phase==='run'&&!F.jump;F.reeling=G.reel&&!F.jump;const good=run&&G.steer*F.dir<-.2?1:0;
 // line tension
 const want=F.jump?(G.reel?.5:.2):.2+(run?.5*pw+.12:.08)+(G.reel?(run?.52+.16*F.big:.24):0)-good*.12;F.ten=damp(F.ten,want,3.4,dt);F.slip=run&&!G.reel?clamp(.5+pw):run&&F.ten>.85?.35:0;
 F.over=F.ten>.92?F.over+dt:max(0,F.over-dt*1.2);F.slack=F.ten<.31&&!G.reel&&!F.jump?F.slack+dt:0;if(F.jump&&G.reel)F.held+=dt;
 if(run&&G.reel&&F.over>.25)tip('run','Let it run');else if(!G.reel&&!run&&F.slack>.9)tip('pull','Reel in');else{if(!run)untip('run',F.over===0&&$('#tip').dataset.k==='run');if(G.reel)untip('pull',1)}
 if(F.over>1.25+(1-F.big)*1.1)return lose('It broke off');if(F.slack>2.6&&random()<dt*.4*(1.4-F.hook)||random()<dt*.011*(1.25-F.hook)*(.5+F.ten))return lose('It slipped the hook');
 F.stam=max(0,F.stam-dt*(.028+.062*F.ten*(run?1.15:.8))*(1+good*.8)/((.8+1.6*F.big)*(SP[G.fish.sp].grit||1)));
 const out=run?(PL().kind==='world'&&G.place==='mang'?.6:1)*(G.reel?.5:2.1)*pw:0,inn=F.reeling?(run?.25:1.35-.7*pw):0,lat=run?F.dir*(1.1+1.7*pw):F.dir*.35;
 if(!F.jump){F.p.x+=(ux*(inn-out)+uz*-lat)*dt;F.p.z+=(uz*(inn-out)+ux*lat)*dt;F.y=damp(F.y,(d<9?-.16:-.5)-(run?.25:0)+.1*sin(G.t*2.3)+(F.stam<.15?.14:0),2.2,dt)}
 else{F.p.x+=uz*-F.dir*.8*dt;F.p.z+=ux*F.dir*.8*dt;F.vy-=7.4*dt;F.y+=F.vy*dt;if(random()<.7)drip(_d.set(F.p.x+rnd(-.2,.2),F.y,F.p.z+rnd(-.2,.2)),.012);if(F.y<-.08&&F.vy<0){F.jump=0;splash(F.p,1+F.big*.5,110);S.play('big',{g:1.35,at:F.p,echo:1});H.hit('crash',F.big);if(random()<(F.held>.25?.42:.08)*(1.35-F.hook))return lose('Threw the hook')}}
 if(WD.cur?.flow&&!F.jump){const c=WD.cur.flow(F.p.x+WD.pos.x,F.p.z+WD.pos.z);F.p.x+=c.x*.32*dt;F.p.z+=c.z*.32*dt;WD.cur.round(F.p,WD.pos)}
 const b0=bearing(F.p),b=PL().lim?clamp(b0,-LON+6,LON-6):b0,wt=waterTo(b)-(PL().kind==='world'?.3:2),r0=hypot(F.p.x,F.p.z),r=clamp(r0,PL().kind==='world'?2.2:4,max(2.4,wt));if(b!==b0||r0>wt+.4)F.dir*=-1;const y=F.y;F.p.copy(at(b,r));F.y=y;
 const hx=F.jump?uz*-F.dir:run?ux*-.6+uz*-F.dir:ux*.9+uz*-F.dir*.4,hz=F.jump?ux*F.dir:run?uz*-.6+ux*F.dir:uz*.9+ux*F.dir*.4,h=atan2(-hz,hx);let dh=((h-F.head+PI)%(2*PI)+2*PI)%(2*PI)-PI;F.head+=dh*(1-exp(-5*dt));
 if((F.rt=(F.rt||0)-dt)<0&&!F.jump){F.rt=run?.17:.42;ripple(F.p.x,F.p.z,(run?.2:.1)+.12*F.big*(F.y>-.4?1:.5))}
 lu.p.set(F.p.x,F.y,F.p.z);if(!F.jump&&(F.hz=(F.hz??.9)-dt)<0){F.hz=(run?rnd(.7,1.7):rnd(1.4,3.4))*(1.3-.6*F.stam);if(F.ten>.3&&F.stam>.08)H.hit('shake',.25+.75*F.big*(.4+.6*F.stam))}
 const t=$('#ten');t.style.setProperty('--t',clamp(F.ten/1.05));t.dataset.hot=F.ten>.9?2:F.ten>.72?1:0;
 if(r<PL().land&&!F.jump){if(F.stam<.34)return land();if(F.phase!=='run'&&F.surge<2){F.surge++;F.phase='run';F.pt=1.5;F.stam-=.12;splash(F.p,.6,50);S.play('thrash',{g:.6,at:F.p})}else F.stam=max(0,F.stam-dt*.12)}}

/* the fish, up close */
function poseCatch(k,drop=0){cam.updateMatrixWorld();const p=portrait(),L=meters(G.rec?.w||3,G.rec?.sp||'bass'),occ=(p?.5:.68)*(.8+.2*(F.big||0)),d=L/(occ*2*Math.tan(rad(G.fov/2)))/1.0,h=2*d*Math.tan(rad(G.fov/2)),w=h*cam.aspect;
 const tgt=new T.Vector3(p?0:-w*.1,h*(p?.31:.36)-drop*h,-d);tgt.applyMatrix4(cam.matrixWorld);bass.visible=true;bass.scale.setScalar(L);const s=G.spin+sin(G.t*.55)*.28;
 const qz=new T.Quaternion().setFromEuler(new T.Euler(0,rad(-G.yaw)+s+PI*0,0)),q2=qz.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),PI/2-.04+.03*sin(G.t*1.3)));
 if(k<1&&F.from){bass.position.lerpVectors(F.from,tgt,k);bass.position.y+=sin(k*PI)*.35;q.setFromEuler(new T.Euler(0,F.head,0));bass.quaternion.slerpQuaternions(q,q2,smooth(.1,.8,k))}else{bass.position.copy(tgt);bass.quaternion.copy(q2)}
 BU.uAmp.value=.02+.16*(G.flap||0)+.12*(1-k);BU.uPh.value=-G.t*(5+13*(G.flap||0)+9*(1-k));BU.uCurl.value=.05*sin(G.t*.8);
 grip.visible=k>.55;grip.position.copy(bass.position);grip.position.y-=L*.012;grip.quaternion.copy(qz);grip.scale.setScalar(clamp(L*1.45,.55,1.1));lu.on=false}

/* put everything where it belongs this frame */
const cur={};function moodNow(m){const M={...MOODS[m]},q=PL();if(q.sun?.[m])M.sun=q.sun[m];if(q.deep)M.deep=q.deep;return{...M,sunV:at(M.sun[0],cos(rad(M.sun[1]))).setY(sin(rad(M.sun[1]))),c:new T.Color(M.sunC)}}
let mA=moodNow(G.mood);function blendMood(dt,snap){const k=snap?1:1-exp(-2.4*dt),M=mA,l=(o,a)=>{o.x=lerp(o.x,a[0],k);o.y=lerp(o.y,a[1],k);o.z=lerp(o.z,a[2],k)};l(U.deep.value,M.deep);l(U.mist.value,M.mist);U.mist.value.w=lerp(U.mist.value.w,M.mistA,k);l(U.glint.value,M.glint);U.glint.value.w=lerp(U.glint.value.w,M.glintA,k);U.wind.value=lerp(U.wind.value,M.wind,k);U.sunD.value.lerp(M.sunV,k).normalize();sun.color.lerp(M.c,k);sun.intensity=lerp(sun.intensity,M.sunI,k);fill.intensity=lerp(fill.intensity,/land|catch|free/.test(G.state)?M.fill:M.fill*.35,k);scene.environmentIntensity=lerp(scene.environmentIntensity,M.envI,k);WD.light(G.mood,k);l(spray.material.uniforms.c.value,M.drop)}
const ring=new T.Mesh(new T.RingGeometry(.86,1,64),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));ring.rotation.x=-PI/2;scene.add(ring);
const lvl=p=>PL().walk?WD.height(p.x,p.z,G.t):0;
function place(dt){const s=G.state;cam.position.y=EY;LV.value=PL().walk?lvl(/strike|fight/.test(s)?F.p:lu.p):0;const lv=LV.value;cam.fov=G.fov;cam.rotation.set(rad(G.pitch),-rad(G.yaw),G.place==='mang'?(WD.roll||0)*-.35:PL().walk?WD.roll||0:0);if(G.place==='mang')cam.position.y+=.007*sin(G.t*1.1+.6);cam.updateProjectionMatrix();const k=Math.tan(rad(G.fov/2))/Math.tan(rad(f0()/2)),kp=portrait()?1:1.02;rig.scale.set(k*kp,k*kp,1);
 const wide=clamp(cam.aspect/.5,1,3.4);base.x=(PL().walk?.055:.07)*wide**.75+.012;base.y=portrait()?-.265:-.2;rig.visible=s!=='catch'&&s!=='title'&&!(s==='land'&&G.st>.7)&&G.stow<.97;base.y-=smooth(0,1,G.stow)*.62;poseRod();cam.updateMatrixWorld(true);tipW.copy(tipL).applyMatrix4(rig.matrixWorld);sun.position.copy(U.sunD.value).multiplyScalar(20);
 // lure
 const cl=lures[G.lure];for(const n in lures)lures[n].visible=false;
 if(rig.visible){if(!lu.on){lu.hang=lu.hang||new T.Vector3;_d.copy(tipW);_d.y-=.2;if(lu.hang.distanceTo(_d)>1.5)lu.hang.copy(_d);lu.hang.lerp(_d,1-exp(-9*(dt||.016)));cl.position.copy(lu.hang);cl.rotation.set(0,-rad(G.yaw)+.5,PI/2-.15);cl.scale.setScalar(1.15);cl.visible=true}
  else{const d=hypot(lu.p.x,lu.p.z);cl.visible=s!=='fight'||F.y>-.5;cl.position.copy(lu.p);if(s!=='flight'&&!lu.dry)cl.position.y+=lv;cl.scale.setScalar(clamp(d/8,1.25,3));const a=atan2(lu.p.x,lu.p.z);cl.rotation.set(0,a-PI/2+PI,0);cl.rotation.y=Math.atan2(lu.p.z,-lu.p.x);if(s==='flight')cl.rotation.z=lu.ang;else{const w=lu.speed||0;cl.rotation.x=(LURES[G.lure].k==='crank'?.35*sin(G.t*34)*w:LURES[G.lure].k==='top'?.05*sin(G.t*4):0);cl.rotation.y+=LURES[G.lure].k==='crank'?.2*sin(G.t*34)*w:LURES[G.lure].k==='top'?.5*sin(G.t*9)*G.tw:0;cl.rotation.z=LURES[G.lure].k==='slow'?.5*G.tw-.2*(1-w):LURES[G.lure].k==='crank'?-.15*w:0}cl.userData.spin?.forEach((o,i)=>o.rotation.x+=(dt||0)*(s==='lure'?8+26*(lu.speed||0):6))}}
 // line
 const a=lineG.attributes.position,arr=a.array;let n=0;if(rig.visible){guides.forEach((g,i)=>{_d.set(0,.0085*(1-.72*GT[i])*1.5,0).applyQuaternion(g.quaternion).add(g.position).applyMatrix4(rig.matrixWorld);arr.set([_d.x,_d.y,_d.z],n);n+=3});const e=(lu.on?(s==='flight'||lu.p.y>=0||lu.dry?_d.copy(lu.p):entry()):_d.copy(cl.position)).clone();if(lu.on&&s!=='flight'&&!lu.dry)e.y+=lv;const D=tipW.distanceTo(e),sag=!lu.on?0:s==='flight'?.012*D*G.st:s==='lure'?D*lerp(.017,.004,lu.speed||0):s==='fight'?D*.012*clamp(.6-F.ten):D*.004;
  for(let i=0;i<LN;i++){const t=(i+1)/LN;arr[n++]=lerp(tipW.x,e.x,t);arr[n++]=max(lu.on&&s!=='flight'&&!lu.dry?lv+.002:-9,lerp(tipW.y,e.y,t)-sag*4*t*(1-t)*(1.25-.5*t));arr[n++]=lerp(tipW.z,e.z,t)}if(lu.on)RK.drape(arr,n-LN*3,s==='flight'?-9:lv,s==='lure'&&!lu.dry,dt,s==='lure'?lu.speed||(lu.snag?1:0):s==='fight'?1:.6);else{RK.via=null;RK.rub=0}lineG.setDrawRange(0,n/3);a.needsUpdate=true}line.visible=rig.visible;line.material.opacity=G.mood==='day'?.7:.5;
 // fish in the water
 if(s==='strike'||s==='fight'){bass.visible=true;grip.visible=false;bass.scale.setScalar(F.m*lerp(1,2.1,smooth(5,24,hypot(F.p.x,F.p.z))));bass.position.set(F.p.x,F.y+lv,F.p.z);const air=F.y>-.1||F.jump,p=s==='strike'?(F.pitch?.95-G.st*1.6:0):F.jump?clamp(F.vy*.34,-1,1.1):F.stam<.15?.05:-.05;bass.rotation.set(F.jump?.5*sin(G.t*13):F.stam<.12?.7*sin(G.t*1.1):0,F.head,p,'YZX');BU.uAmp.value=F.jump?.2:.075+.06*(F.slip||0);BU.uPh.value=-G.t*(F.jump?21:F.phase==='run'?15:7);BU.uCurl.value=F.jump?.22*sin(G.t*11):0}
 else if(!/land|catch|free/.test(s)){bass.visible=grip.visible=false}
 // where the cast will land
 const o=s==='idle'&&G.pull>.12?.62:0;ring.material.opacity=damp(ring.material.opacity,o,12,dt||.016);ring.visible=ring.material.opacity>.01;if(s==='idle'&&G.pull>.1){const t=target();ring.position.set(t.x,.02+lvl(t),t.z);const r=.34+hypot(t.x,t.z)*.017;ring.scale.set(r,r,1)}
 U.iP.value.copy(cam.projectionMatrixInverse);U.iV.value.copy(cam.matrixWorld);U.blur.value=G.blur;spray.material.uniforms.k.value=R.domElement.height/(2*Math.tan(rad(G.fov/2)))}

/* ------------------------------------------------ screens */
const SVG={vib:'<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.500 8.500v7M1.800 10.500v3M19.500 8.500v7M22.200 10.500v3"/>',vibOff:'<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4 4l16 16"/>',pin:'<path d="M12 21s6.500-5.600 6.500-11A6.500 6.500 0 0 0 5.500 10c0 5.400 6.500 11 6.500 11z"/><circle cx="12" cy="10" r="2.400"/>',dawn:'<path d="M3 17h18M6.5 13.5a5.5 5.5 0 0 1 11 0M12 3v3M4.6 6.6l1.7 1.7M19.4 6.6l-1.7 1.7M8 21h8"/>',day:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',dusk:'<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>',on:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',off:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'};
const ico=(e,k)=>e.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[k]}</svg>`;
const lboz=w=>{let o=Math.round(w*16);return`${o/16|0} lb ${o%16} oz`},inch=l=>{const q=Math.round(l*4),f=['','¼','½','¾'][q%4];return`${q/4|0}${f} in`};
function ui(){$('#bVib').hidden=!H.ok;ico($('#bVib'),H.on?'vib':'vibOff');$('#bVib').setAttribute('aria-label',H.on?'Vibration on':'Vibration off');ico($('#bPin'),'pin');ico($('#bMood'),MOODS[G.mood].icon);$('#bMood').setAttribute('aria-label',{dawn:'Dawn. Change time of day',day:'Day. Change time of day',dusk:'Dusk. Change time of day'}[G.mood]);ico($('#bSnd'),S.on?'on':'off');$('#bSnd').setAttribute('aria-label',S.on?'Sound on':'Sound off');$('#bLure').querySelector('img')?.remove();if(thumbs[G.lure]){const i=new Image;i.src=thumbs[G.lure];i.alt=LURES[G.lure].name;$('#bLure').append(i)}document.querySelectorAll('#tray button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===G.lure))}
const thumbs={};function makeThumbs(){const z=new T.Scene,c=new T.PerspectiveCamera(24,1.5,.01,5),l=new T.DirectionalLight(0xffffff,3);z.environment=scene.environment;z.environmentIntensity=1.5;l.position.set(1,2,2);z.add(l);R.setPixelRatio(1);R.setSize(240,160,false);const o=document.createElement('canvas');o.width=240;o.height=160;for(const k in lures){const m=lures[k],par=m.parent;m.visible=true;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.setScalar(1);const b=new T.Box3().setFromObject(m),q=b.getCenter(new T.Vector3),s=b.getSize(new T.Vector3);z.add(m);m.position.sub(q).add(_d.set(0,1,0));c.position.set(.09,1.06,max(s.x/1.5,s.y)*2.9);c.lookAt(0,1,0);R.setClearColor(0,0);R.clear();R.render(z,c);const x=o.getContext('2d');x.clearRect(0,0,240,160);x.drawImage(cv,0,0);thumbs[k]=o.toDataURL();scene.add(m);m.visible=false}
 buildTray();resize()}
function buildTray(){$('#tray').innerHTML=PL().lures.map(k=>`<button data-k="${k}"><img alt="" src="${thumbs[k]}"><span>${LURES[k].name}</span></button>`).join('')}
const closeTray=()=>$('#tray').classList.remove('on'),closeAll=()=>{closeTray();$('#wild').classList.remove('on');$('#book').classList.remove('on')};
$('#bLure').onclick=()=>{S.start();$('#tray').classList.toggle('on')};$('#tray').onclick=e=>{const b=e.target.closest('button');if(!b)return;G.lure=b.dataset.k;store.set('lure.'+G.place,G.lure);S.play('thumb',{g:.2});H.hit('ui');closeTray();ui()};
$('#bSnd').onclick=()=>{S.start();S.on=!S.on;store.set('sound',S.on);S.out.gain.setTargetAtTime(S.on?VOL:0,S.c.currentTime,.05);ui()};
// the web version can call a visitor in to have a look; the phone app leaves it to chance
if(!window.HookHaptics){$('#wild').hidden=false;$('#bWild').onclick=()=>{S.start();closeTray();$('#bWild').setAttribute('aria-expanded',$('#wild').classList.toggle('on'))};$('#wildL').onclick=async e=>{const b=e.target.closest('button');if(!b||G.busy)return;const{k,p}=b.dataset;$('#wild').classList.remove('on');$('#bWild').setAttribute('aria-expanded',false);if(G.place!==p)await enter(p);if(G.place!==p||!WD.cur)return;untip();if(k==='manatee')WD.cur.manatee?.call(true);else WD.cur.life.peek(k);G.peek={k,t:k==='manatee'?26:k==='bear'?60:k==='eagle'?32:22}}}
$('#bVib').onclick=()=>{H.toggle();ui()};
$('#bMood').onclick=async()=>{if(G.fade!=null||G.busy)return;G.busy=1;const k=Object.keys(MOODS),m=k[(k.indexOf(G.mood)+1)%3];$('#bMood').classList.add('wait');try{const[t,e]=await getMood(m,G.place);if(PL().kind==='world')WD.skyNext(t,m);else U.tB.value=t;G.fade=0;G.mood=m;mA=moodNow(m);setTimeout(()=>scene.environment=e,700);store.set('mood',m)}catch{note('Could not load')}$('#bMood').classList.remove('wait');G.busy=0;ui()};
$('#bBook').onclick=()=>{closeTray();const f=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric'});$('#bookIn').innerHTML=book.n?`<p class="sum"><b>${book.n}</b> caught<i></i><b>${lboz(book.top[0].w)}</b> biggest</p><ol>${book.top.map(r=>`<li>${r.pic?`<img alt="" src="${r.pic}">`:`<img alt="" class="l" src="${thumbs[r.lure]||''}">`}<div><b>${lboz(r.w)}</b><span>${SP[r.sp||'bass'].name}, ${inch(r.len)}</span></div><small>${(PLACES[r.place||'pond']||PLACES.pond).name}<br>${f(r.t)}</small></li>`).join('')}</ol>`:'<p class="none">Your catches will show up here.</p>';$('#book').classList.add('on')};
$('#book').onclick=e=>{if(e.target.id==='book'||e.target.closest('.x'))closeAll()};$('#bFree').onclick=release;
function card(){const r=G.rec;$('#cs').textContent=SP[r.sp].name;$('#cw').textContent=lboz(r.w);$('#cl').textContent=inch(r.len);$('#cb').textContent=book.n===1?'First catch':r.best?'New personal best':''}
function snap(){const c=document.createElement('canvas'),w=150,h=200;c.width=w;c.height=h;const W=cv.width,H=cv.height,s=min(W/w,H/h)*.82,cx=W*(portrait()?.5:.4),x0=clamp(cx-w*s/2,0,W-w*s);c.getContext('2d').drawImage(cv,x0,(H-h*s)*.22,w*s,h*s,0,0,w,h);const r=book.top.find(x=>x.t===G.rec.t);if(r)try{r.pic=c.toDataURL('image/jpeg',.8);store.set('book',book)}catch{}}

/* ------------------------------------------------ loading and the loop */
const cache={},envs={};function getMood(m,pl='pond'){const kd=PLACES[pl].kind,u=kd==='world'?'sky':'pano',ky=u+m;return cache[ky]??=Promise.all([tex(`${u}-${m}.jpg`,t=>{if(u==='sky'){t.flipY=false;t.wrapS=T.RepeatWrapping}t.anisotropy=min(8,R.capabilities.getMaxAnisotropy());t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;const mx=R.capabilities.maxTextureSize;if(t.image.width>mx){const c=document.createElement('canvas');c.width=mx;c.height=t.image.height*mx/t.image.width|0;c.getContext('2d').drawImage(t.image,0,0,c.width,c.height);t.image=c}R.initTexture(t)}),envs[m]??=tex(`env-${m}.jpg`,t=>{t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace})]).then(([a,e])=>[a,e.pm??=pmrem.fromEquirectangular(e).texture]).catch(e=>{delete cache[ky];throw e})}
let dpr=min(devicePixelRatio||1,2),fT=0,fN=0;
function resize(){R.setPixelRatio(dpr);R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;U.asp.value=cam.aspect;if(G.state!=='lure')G.fov=f0();cam.updateProjectionMatrix()}addEventListener('resize',resize);
let last=0;function frame(n){requestAnimationFrame(frame);const dt=min(.05,(n-last)/1000||0);last=n;if(document.hidden||window.QC_HOLD)return;G.slow=damp(G.slow??1,G.state==='strike'&&G.st<.4||G.state==='fight'&&F.jump?.5:1,9,dt);step(dt*G.slow);H.run(feel(G,F,lu,LURES[G.lure].k));draw();
 fT+=dt;fN++;if(fT>2.5){const f=fN/fT;if(f<44){if(dpr>1.3)dpr=max(1.3,dpr*.85);else if(WD.q>.7&&PL().kind==='world')WD.q=.65;else if(dpr>1.05)dpr=max(1,dpr*.85);resize()}fT=fN=0}}
function draw(){if(PL().kind==='world')WD.pre();R.clear();R.render(scene,cam);if(G.state==='catch'&&!G.shot&&G.st>.35){G.shot=true;snap()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)H.stop();if(S.c)document.hidden?S.c.suspend():S.c.resume()});
const WD=makeWorlds({U,R,scene,cam,S,G,tex,wet,std,mesh,canvasTex,ripple,store,drip,puff,H,sunAz:m=>PL().sun?.[m]?.[0]});
const RK=makeRocks({WD,S,H,G,lu,splash,ripple,tip,untip:k=>untip(k,1),twang:v=>{bendY.v-=v}});
const masks={},mask=u=>masks[u]??=tex(u,t=>{t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false}),wait=ms=>new Promise(r=>setTimeout(r,ms));
function rigFor(id){const f=PLACES[id].walk&&id==='surf';RODL=f?2.75:id==='mang'?1.8:1.95;spinReel.visible=f;lowReel.visible=!f}
async function enter(id){if(G.busy)return;G.busy=1;S.start();const P=PLACES[id];$('#fade b').textContent=P.name;document.body.classList.add('fade');await wait(420);
 try{const[mo]=await Promise.all([getMood(G.mood,id),P.kind==='pano'?mask('mask.png'):0,P.kind==='world'?WD.load(id):0,...Object.keys(P.fish).map(loadFish)]);
  WD.leave();G.place=id;G.fade=null;U.mixAB.value=0;EY=P.EY;bg.visible=P.kind!=='world';U.sea.value=0;mA=moodNow(G.mood);if(P.kind==='world'){await WD.enter(id);WD.sky(mo[0],G.mood)}else{U.tA.value=U.tB.value=mo[0];U.tM.value=await mask('mask.png');G.yaw=-6}
  scene.environment=mo[1];const sl=store.get('lure.'+id,null);G.lure=P.lures.includes(sl)?sl:P.lures[0];rigFor(id);buildTray();school=[];stock();G.dry=0;G.stow=0;lu.on=false;lu.hang=null;for(const q of rip)q.w=0;for(const o of PV)o.l=0;G.fov=f0();G.pitch=-7;store.set('place',id);blendMood(0,1);WD.light(G.mood,1);document.body.dataset.p=P.kind;resize();document.body.classList.add('play');G.been=1;go('idle');for(let i=0;i<3;i++)step(.016);draw();await wait(120)
 }catch(e){console.error(e);note('Could not load. Try again.');if(!document.body.classList.contains('play'))go('title')}
 document.body.classList.remove('fade');G.busy=0}
// the thumb stick: push where you want to go
{const e=$('#stick'),k=$('#stick i');let id=null;const set=v=>{const b=e.getBoundingClientRect(),r=b.width/2;let x=(v.clientX-b.left-r)/(r*.72),y=(v.clientY-b.top-r)/(r*.72);const l=hypot(x,y);if(l>1){x/=l;y/=l}G.mv={x:abs(x)<.12?0:x,y:abs(y)<.12?0:y};k.style.transform=`translate(${x*r*.52}px,${y*r*.52}px)`};const end=v=>{if(v.pointerId!==id)return;id=null;G.mv={x:0,y:0};k.style.transform=''};e.addEventListener('pointerdown',v=>{S.start();id=v.pointerId;try{e.setPointerCapture(id)}catch{}closeTray();set(v)});e.addEventListener('pointermove',v=>{if(v.pointerId===id)set(v)});e.addEventListener('pointerup',end);e.addEventListener('pointercancel',end)}
{const K={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]},on=new Set,f=()=>{let x=0,y=0;for(const k of on){x+=K[k][0];y+=K[k][1]}G.mv={x,y}};addEventListener('keydown',e=>{if(K[e.key]&&G.state!=='title'){on.add(e.key);f()}});addEventListener('keyup',e=>{if(on.delete(e.key))f()})}
$('#title').onclick=e=>{if(G.been&&!e.target.closest('#places button')&&G.state==='title'){document.body.classList.add('play');go('idle')}};
$('#bPin').onclick=()=>{closeAll();untip();document.body.classList.remove('play');go('title')};
$('#places').innerHTML=Object.entries(PLACES).map(([k,p])=>`<button data-k="${k}"><img alt="" src="thumb-${k}.jpg"><span><b>${p.name}</b>${p.line}</span></button>`).join('');$('#places').onclick=e=>{const b=e.target.closest('button');if(b&&document.body.classList.contains('ready'))enter(b.dataset.k)};
(async()=>{let done=0;const all=[getMood(G.mood),mask('mask.png'),tex('waternormals.jpg',t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}),loadFish('bass')];all.forEach(p=>p.then(()=>$('#bar').style.setProperty('--p',++done/all.length)));
 try{const[[t,e],m,w]=await Promise.all(all);U.tA.value=U.tB.value=t;U.tM.value=m;U.tN.value=w;scene.environment=e}catch(e){$('#go').textContent='Could not load. Close and open again.';console.error(e);return}
 stock();blendMood(0,1);resize();makeThumbs();ui();resize();document.body.classList.add('ready');requestAnimationFrame(frame)})();
// the phone's Back button: close what's open, put the fish back, wind in, then the map. false = nothing left to close
window.QCBack=()=>{if(document.body.classList.contains('fade'))return true;if($('#book').classList.contains('on')||$('#tray').classList.contains('on')){closeAll();return true}const s=G.state;if(s==='title')return false;if(s==='catch')release();else if(s==='lure'){lu.on=false;untip();go('idle')}else if(s==='idle')$('#bPin').onclick();return true};
window.QC={H,S,WD,enter,PLACES,shift,G,F,lu,step,draw,R,cam,cast,strikeAt,setHook,land,release,get school(){return school},getMood,go,U,resize,get bass(){return bass},book};
