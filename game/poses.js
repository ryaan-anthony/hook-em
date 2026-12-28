// How each bird holds itself: gliding, flapping, floating, standing, landing
const{sin,cos,PI,max,min,abs,sqrt,hypot,atan2}=Math,V=(o,f,y)=>o.set(-f,y);
const L4=(o,kf,ky,ff,fy)=>o.set(-kf,ky,-ff,fy);
export const lp=(a,b,t)=>a+(b-a)*t;
// necks as four points (forward, up)
export const NECK={duckSwim:[.122,.026,.178,.078,.112,.126,.140,.184],duckFly:[.130,.018,.180,.028,.225,.034,.268,.040],duckDip:[.130,.020,.190,.050,.250,.030,.245,-.060],duckLand:[.125,.030,.180,.060,.170,.110,.205,.140],
 heronFly:[.175,.018,.415,-.075,.060,.105,.262,.098],heronS:[.150,.090,.330,.120,.060,.330,.150,.440],heronUp:[.150,.090,.260,.200,.110,.430,.160,.640],heronCoil:[.160,.070,.420,.080,.020,.250,.235,.300],heronJab:[.170,.060,.300,.130,.430,.040,.520,-.170]};
export const neck=(b,n)=>{for(let i=0;i<4;i++)V(b.u.N.value[i],n[i*2],n[i*2+1])};
export const mixN=(a,b,t)=>a.map((x,i)=>lp(x,b[i],t));
// two-bone leg: hip and foot given, the joint bends backwards
export const leg=(b,k,hf,hy,ff,fy,l1,l2)=>{const dx=ff-hf,dy=fy-hy,d=min(hypot(dx,dy)||1e-4,(l1+l2)*.999),a=(l1*l1-l2*l2+d*d)/(2*d),h=sqrt(max(0,l1*l1-a*a)),ux=dx/(hypot(dx,dy)||1),uy=dy/(hypot(dx,dy)||1);const kx=hf+ux*a+uy*h,ky=hy+uy*a-ux*h;L4(b.u.L.value[k],kx,ky,hf+ux*d,hy+uy*d)};
// ph: beat, A: how hard it beats, set: how the still wing is held
const HOLD={gull:{d:.17,o:-.30,sw:.24,tw:.02,lag:1.0,oa:1.05,ta:.42},duck:{d:.10,o:-.10,sw:.12,tw:.03,lag:.8,oa:.8,ta:.40},heron:{d:.12,o:-.24,sw:.10,tw:.02,lag:.95,oa:.85,ta:.34},raptor:{d:.07,o:-.03,sw:.05,tw:.02,lag:.9,oa:.72,ta:.34}};
export const wings=(b,cup=0,set=0)=>{const H=HOLD[b.sp],s=sin(b.ph),c=cos(b.ph),A=b.A,g=1-min(1,A*1.6),up=max(0,-sin(b.ph-H.lag));
 b.u.wa.value.set(H.d*(.55+.45*g)+A*s*1.0+cup*.30+set,H.o*g+A*H.oa*(sin(b.ph-H.lag)*.75-.22)-A*up*.35-cup*.55,-(H.tw+cup*.5)-A*H.ta*cos(b.ph-.25)*1.0,H.sw*g+A*.22*(1-c)*.5+A*.20*up)};
export const POSE={
 glide(b){b.A=0;b.ph=0;wings(b);if(b.sp!=='gull')POSE.fly_(b)},down(b){b.A=.62;b.ph=0;wings(b);POSE.fly_(b)},low(b){b.A=.62;b.ph=-1.4;wings(b);POSE.fly_(b)},up(b){b.A=.62;b.ph=PI;wings(b);POSE.fly_(b)},high(b){b.A=.62;b.ph=1.45;wings(b);POSE.fly_(b)},
 fly_(b){if(b.sp==='duck'){neck(b,NECK.duckFly);b.u.hip.value.set(.04,-.045);for(const k of[0,1]){L4(b.u.L.value[k],-.08,-.050,-.12,-.045)}b.u.fp.value.set(-2.8,-2.8)}if(b.sp==='heron'){neck(b,NECK.heronFly);b.u.hip.value.set(.12,-.045);for(const k of[0,1])L4(b.u.L.value[k],-.34,-.055,-.60,-.035);b.u.fp.value.set(-2.9,-2.9)}},
 swim(b){b.u.fold.value=1;b.u.hip.value.set(.02,-.05);for(const k of[0,1])L4(b.u.L.value[k],.03,-.08,-.01,-.11);neck(b,NECK.duckSwim)},dip(b){POSE.swim(b);b.u.fold.value=1;b.u.pit.value=-.12;b.u.hp.value=-1.5;neck(b,NECK.duckDip)},
 stand(b){b.u.fold.value=1;b.u.pit.value=.62;neck(b,NECK.heronS);b.u.hp.value=-.12;b.u.hip.value.set(-.0,-.06);leg(b,0,0,-.06,.03,-.50,.23,.25);leg(b,1,0,-.06,-.02,-.50,.23,.25);b.u.fp.value.set(0,0)},
 tall(b){POSE.stand(b);neck(b,NECK.heronUp)},coil(b){POSE.stand(b);b.u.pit.value=.35;neck(b,NECK.heronCoil);b.u.hp.value=-.35},jab(b){POSE.stand(b);b.u.pit.value=.12;neck(b,NECK.heronJab);b.u.hp.value=-1.0},
 land(b){b.A=.35;b.ph=.6;wings(b,1);b.u.pit.value=.55;if(b.sp==='duck'){neck(b,NECK.duckLand);b.u.hp.value=-.1;b.u.hip.value.set(-.01,-.06);for(const k of[0,1])L4(b.u.L.value[k],.055,-.10,.10,-.135);b.u.fp.value.set(.8,.8)}else{neck(b,NECK.heronS);b.u.hip.value.set(0,-.06);leg(b,0,0,-.06,.16,-.45,.23,.25);leg(b,1,0,-.06,.10,-.46,.23,.25)}}};
