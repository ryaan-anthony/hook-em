// Line and lure against rock. The lure clacks down on a boulder and lies there, slides off when you pull, ticks along the bottom,
// climbs over or slips round what's in its way, and now and then wedges. The line bends over and round the same stones.
import * as T from './three.module.min.js';
const{sin,cos,min,max,abs,hypot,sqrt,random,PI}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+random()*(b-a);
export function makeRocks({WD,S,H,G,lu,splash,ripple,tip,untip,twang}){const n=new T.Vector3,_v=new T.Vector3,N=44,Dx=new Float32Array(N),Dy=new Float32Array(N),Dz=new Float32Array(N),on=new Uint8Array(N),K={via:null,rub:0,n:0};
 const W=()=>WD.cur?.B?WD.cur:null;
 // the stone under a point (scene coordinates), if there is one: how high it stands there, and which way it faces
 const solid=(x,z)=>{const w=W();if(!w)return null;const X=x+WD.pos.x,s=w.so(X,z+WD.pos.z);let h=-99,b=null;for(const k of w.near(X,s)){const y=w.dome(k,X,s);if(y>h){h=y;b=k}}if(!b)return null;return{h,b,X,s}};
 const norm=q=>{const w=W(),e=.05,d=(a,c)=>max(w.dome(q.b,a,c),q.b.g-.1);n.set(-(d(q.X+e,q.s)-d(q.X-e,q.s))/(2*e),1,(d(q.X,q.s+e)-d(q.X,q.s-e))/(2*e));const l=hypot(n.x,n.z);if(l>4){n.x*=4/l;n.z*=4/l}return n.normalize()};
 // how far out from inside the stone, at this height, to its face
 const face=(w,b,X,s,ux,us,y)=>{for(let d=.02;d<b.ext*2;d+=.04)if(w.dome(b,X+ux*d,s+us*d)<y)return d;return b.ext};
 const ground=(x,z)=>{const w=W();return w?w.land(x+WD.pos.x,w.so(x+WD.pos.x,z+WD.pos.z)):-99},level=(x,z)=>WD.height(x,z,G.t);
 const tick=(g,r)=>S.play('stone',{g,r:r*rnd(.9,1.12),at:lu.p});
 // how hard different lures are to wedge
 const GRIP={spoon:.10,crank:.05,worm:.11,spinner:.05,bucktail:.09,shrimp:.09,frog:.01,plug:.02};
 K.reset=()=>{lu.dry=0;lu.snag=0;lu.touch=0;lu.knock=0;lu.last=-9};
 // in the air: does the cast come down on stone?
 K.fly=(k,dt)=>{if(!W()||k<.25)return false;const q=solid(lu.p.x,lu.p.z),g=ground(lu.p.x,lu.p.z),wl=level(lu.p.x,lu.p.z);const h=max(q?q.h:-99,g>wl+.02?g:-99);if(lu.p.y>h+.01)return false;
  lu.v.set((lu.to.x-lu.from.x)/lu.dur,(-lu.from.y+lu.arc*4*(1-2*k)*.62)/lu.dur,(lu.to.z-lu.from.z)/lu.dur);if(q&&q.h>=g)norm(q);else n.set(0,1,0);const vn=lu.v.dot(n);if(vn<0)lu.v.addScaledVector(n,-vn*1.24);lu.v.multiplyScalar(.36);lu.p.y=h+.02;lu.dry=1;lu.dt=0;tick(.62,2.0);H.hit('bump');return true};
 // lying or sliding on dry rock, on its way back to the water
 K.dry=(dt,sp,tipW)=>{lu.dt+=dt;const st=3;for(let i=0;i<st;i++){const h_=dt/st;lu.v.y-=9.8*h_;if(sp>0||G.tw>.5){_v.copy(tipW).sub(lu.p).normalize();const cur=lu.v.dot(_v),want=sp*.9+(G.tw>.5?1.6:0);if(cur<want)lu.v.addScaledVector(_v,min(want-cur,(26+lu.dt*6)*h_));if(lu.stuck>.35){lu.v.y+=1.9;lu.stuck=0}}
   lu.p.addScaledVector(lu.v,h_);const q=solid(lu.p.x,lu.p.z),g=ground(lu.p.x,lu.p.z),wl=level(lu.p.x,lu.p.z),r=q&&q.h>g,h=max(r?q.h:-99,g);
   if(lu.p.y<h+.012){if(r)norm(q);else n.set(0,1,0);lu.p.y=lerp(lu.p.y,h+.012,.6);const vn=lu.v.dot(n);if(vn<0){lu.v.addScaledVector(n,-vn*(vn<-1.1?1.3:1));if(vn<-.9)tick(clamp(-vn*.10,.08,.4),2.2)}lu.v.multiplyScalar(Math.exp(-h_*(sp>0?2.2:5)));const m=lu.v.length();if((lu.sc=(lu.sc||0)-h_*(.4+m))<0&&m>.35){lu.sc=rnd(.16,.4);tick(.07+.04*m,2.5);H.hit('step',.02)}}
   if(lu.p.y<wl+.01&&wl-max(h,g)>.05){lu.dry=0;lu.p.y=0;lu.v.multiplyScalar(.3);lu.v.y=0;splash(lu.p,.3,30);S.play('plop',{g:.6,r:1.1,at:lu.p});H.hit('plop',.2);return}}
  const m=hypot(lu.v.x,lu.v.y,lu.v.z);lu.stuck=sp>0&&m<.35?(lu.stuck||0)+dt:0;lu.rel=lu.p.y};
 // in the water: slide round, climb over, tick, wedge
 K.wet=(dt,L,k)=>{const w=W(),q=solid(lu.p.x,lu.p.z),wl=level(lu.p.x,lu.p.z);lu.knock=max(0,lu.knock-dt);let hit=0;
  if(q){const h=q.h-wl;if(lu.p.y<h-.015){const b=q.b,X=q.X,s=q.s,dx=X-b.x,ds=s-b.s,d=hypot(dx,ds)||1e-3,side=face(w,b,X,s,dx/d,ds/d,lu.p.y+wl)+.015,up=h-lu.p.y;hit=1;
     if(h<-.02&&up<side*1.5+.03)lu.p.y=min(-.01,lerp(lu.p.y,h+.02,1-Math.exp(-14*dt)));
     else{const e=side/d;lu.p.x+=dx*e;lu.p.z-=ds*e+(w.yw(X+dx*e)-w.yw(X));
      // held against the face: the current and the pull work it round one side
      if(G.reel||lu.tow){const c=w.flow(lu.p.x+WD.pos.x,lu.p.z+WD.pos.z),tx=-ds/d,ts=dx/d,g=c.x*tx-c.z*ts>=0?1:-1;lu.p.x+=tx*g*.55*dt;lu.p.z-=ts*g*.55*dt}}}}
  const deep=wl-ground(lu.p.x,lu.p.z);let bot=0;if(lu.p.y<-max(.06,deep-.07)){lu.p.y=-max(.06,deep-.07);bot=1}
  const mv=hypot(lu.v.x,lu.v.z)+(lu.tow?.5:0);
  if(hit&&lu.touch<=0){tick(.10+.10*clamp(mv),1.55);H.hit('bump');twang(.9);lu.knock=1.4;lu.worked+=.6;if(G.reel&&G.t-lu.last>7&&random()<(GRIP[G.lure]||.06)*1.1)K.catch()}
  else if((hit||bot)&&mv>.4&&(lu.bt=(lu.bt||0)-dt)<0){lu.bt=rnd(.28,.75);tick(.05,1.8);H.hit('step',.02);twang(.25);if(G.reel&&G.t-lu.last>9&&random()<(GRIP[G.lure]||.06)*.22)K.catch()}
  lu.touch=hit?.4:max(0,(lu.touch||0)-dt)};
 K.catch=()=>{lu.snag=1e-3;lu.hold=rnd(2.2,4);lu.last=G.t;lu.v.set(0,0,0);H.hit('set');S.play('set',{g:.18,r:.75})};
 // wedged: nothing comes in until it lets go
 K.held=(dt,tipW)=>{lu.speed=max(0,lu.speed-dt*5);lu.still=0;lu.v.set(0,0,0);if(G.reel)lu.snag+=dt*(1+1.6*abs(G.steer||0));if(lu.snag>.5)tip('snag','Snagged. Tap to wiggle it loose');if(G.tw>.95&&!lu.wig){lu.wig=1;tick(.10,1.5);if(random()<.5)lu.snag=99}if(G.tw<.6)lu.wig=0;
  if(lu.snag>lu.hold){lu.snag=0;lu.last=G.t;untip('snag');_v.set(tipW.x-lu.p.x,0,tipW.z-lu.p.z).normalize();lu.v.copy(_v).multiplyScalar(1.7);lu.v.y=.7;lu.p.y=min(-.01,lu.p.y+.12);lu.knock=1.6;lu.worked+=.8;twang(-3);H.hit('twitch');S.play('set',{g:.22,r:1.15})}};
 // bend the line where it meets rock. P: flat xyz array, from o, N points, last one at the lure; both ends stay put
 K.drape=(P,o,lv,wet,dt,taut)=>{K.via=null;K.rub=0;const w=W();if(!w)return;const f=lu.on?w.flow(lu.p.x+WD.pos.x,lu.p.z+WD.pos.z):null;
  // the part that lies on the water bellies out downstream
  if(wet&&f)for(let i=0;i<N;i++){const t=(i+1)/N,j=o+i*3,k=clamp(1-(P[j+1]-lv)/.6)*t*(1-t)*4*(1-taut)*.55;P[j]+=f.x*k;P[j+2]+=f.z*k}
  const tx=new Float32Array(N),ty=new Float32Array(N),tz=new Float32Array(N);on.fill(0);let any=0;
  for(let it=0;it<3;it++){let c=0;for(let i=1;i<N-1;i++){const j=o+i*3,x=P[j]+tx[i],y=P[j+1]+ty[i],z=P[j+2]+tz[i],q=solid(x,z);if(!q||q.h<lv-.05||y>q.h+.012)continue;const b=q.b,dx=q.X-b.x,ds=q.s-b.s,d=hypot(dx,ds)||1e-3,sd=face(w,b,q.X,q.s,dx/d,ds/d,y)+.012,up=q.h+.014-y;if(up<sd*1.25)ty[i]+=up;else{tx[i]+=dx/d*sd;tz[i]-=ds/d*sd}on[i]=1;c++;any=1}
   if(!c)break;let a=-1;for(let i=0;i<=N;i++)if(i===N||on[i]||i===N-1){const e=min(i,N-1);if(e-a>1)for(let m=a+1;m<e;m++){const t=(m-a)/(e-a),A=a<0?0:1;tx[m]=lerp(A&&on[a]?tx[a]:0,on[e]?tx[e]:0,t);ty[m]=lerp(A&&on[a]?ty[a]:0,on[e]?ty[e]:0,t);tz[m]=lerp(A&&on[a]?tz[a]:0,on[e]?tz[e]:0,t)}a=e;if(i>=N-1)break}}
  const k=1-Math.exp(-18*(dt||.016));for(let i=0;i<N-1;i++){Dx[i]=lerp(Dx[i],tx[i],k);Dy[i]=lerp(Dy[i],ty[i],k);Dz[i]=lerp(Dz[i],tz[i],k);const j=o+i*3;P[j]+=Dx[i];P[j+1]+=Dy[i];P[j+2]+=Dz[i];if(on[i]){K.rub++;(K.via=K.via||new T.Vector3).set(P[j],P[j+1],P[j+2])}}
  if(!any)K.via=null};
 return K}
