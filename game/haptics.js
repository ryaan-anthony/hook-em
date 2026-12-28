// What you feel through the rod. Two layers: one-off events (a strike, a splash) and a running texture
// (reel clicks, a lure's wobble, drag slipping under load). Events always win; the texture picks up after them.
// In the Android app this drives the motor with real strength control; in a browser it falls back to on/off pulses.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// each event is a list of [milliseconds, strength 0-1]; k scales with how big or hard it is
export const EVENTS={
 ui:()=>[[12,.28]],
 load:k=>[[10,.14+.22*k]],                                       // rod loading as you pull back
 cast:k=>[[14,.2],[16,.4],[22,.55+.35*k],[30,.2]],               // whip of the rod
 plop:k=>[[12,.22+.2*k]],
 twitch:()=>[[14,.42],[34,0],[10,.2]],
 follow:()=>[[10,.16],[90,0],[10,.12]],                          // something moved behind the lure
 bump:()=>[[16,.5],[45,0],[12,.32]],                             // it touched the lure and let go
 strike:k=>[[34,.75+.25*k],[24,0],[26,.6+.3*k],[30,0],[20,.45],[26,0],[16,.3]],
 set:()=>[[48,1],[40,.4],[30,.15]],
 shake:k=>[[24,.4+.55*k],[42,0],[22,.32+.5*k],[48,0],[16,.2+.35*k]],
 leap:()=>[[16,.35],[20,.15]],                                   // leaves the water: the line goes light
 crash:k=>[[58,.7+.3*k],[60,.42],[80,.22],[90,.1]],
 snap:()=>[[10,1],[30,0],[14,.35]],
 lost:()=>[[40,.25],[70,.1]],
 land:k=>[[40,.5+.4*k],[40,.2],[36,.45],[50,.12]],
 flop:k=>[[18,.3+.45*k],[40,0],[14,.2+.3*k]],                    // its tail kicks while you hold it
 free:()=>[[30,.45],[60,.25],[90,.1]],
 stroke:k=>[[70,.05+.04*k],[120,.10+.09*k],[90,.05]],             // the paddle's pull
 step:k=>k<.05?[[14,.10]]:[[40,.05+.05*k],[50,.03]],               // a footfall; softer and longer in water
 surge:k=>[[50,.10+.18*k],[90,.16+.30*k],[120,.10+.14*k],[120,.05]],  // a wave leans on your legs
 breath:k=>[[60,.05+.08*k],[90,.04+.05*k],[40,.03]],                // a manatee blows close by
 bank:()=>[[36,.5],[50,.15]]};
const total=s=>s.reduce((a,b)=>a+b[0],0);
/* running texture -> the next slice of pulses. phase carries over so the rhythm never stutters */
export function slice(t,ms,st,rnd=Math.random){const out=[];if(t.rumble){let left=ms;while(left>0){const d=Math.min(left,24);out.push([d,clamp(t.amp*(.8+.4*rnd()))]);left-=d}return out}
 const gap=1000/t.rate;let at=st.phase||0,now=0;while(at<ms){const w=Math.min(t.width||11,gap*.6),a=clamp(t.amp*(t.jitter?1-t.jitter+2*t.jitter*rnd():1)*(t.accent&&(st.n=(st.n||0)+1)%2?1:t.accent?t.accent:1));if(at>now)out.push([at-now,0]);out.push([w,a]);now=at+w;at+=gap*(1+(t.sway||0)*(rnd()-.5))}
 if(now<ms)out.push([ms-now,0]);st.phase=Math.max(0,at-Math.max(ms,now));return out.map(([d,a])=>[Math.max(1,Math.round(d)),a])}
/* motors without strength control: weaker becomes shorter */
export const onOff=s=>{const o=[];let off=0;for(const[d,a]of s){const on=a<.07?0:Math.max(6,Math.round(d*clamp(.35+a*.75)));if(!on){off+=d;continue}if(o.length||off>0){if(o.length)o.push(off);else o.push(0,off)}o.push(Math.min(on,d));off=d-Math.min(on,d)}return o.map(Math.round)};
/* what the angler feels right now */
export function feel(G,F,lu,kind){const s=G.state;
 if(s==='flight'){const k=clamp(G.st/lu.dur);return{rate:38-20*k,amp:.26*(1-k*.75),width:8,sway:.15}}
 if(s==='lure'){const v=lu.speed||0;if(v<.2)return null;const w=G.reel||lu.tow?1:.5;   // every lure talks differently
  const L={steady:[21,.17+.10*v,10,.06],                                               // spinning blade: a fine, even thrum
   crank:[13,.24+.16*v,14,.12],                                                        // crankbait or jig: a wide wobble
   top:[7.5,.13+.08*v,9,.3],slow:[5.5,.12+.06*v,9,.4]}[kind];
  return{rate:L[0],amp:L[1]*w,width:L[2],sway:L[3],accent:kind==='crank'?.55:0}}
 if(s==='fight'){if(F.jump)return null;const t=clamp(F.ten,0,1.15);
  if(t>.92)return{rumble:1,amp:clamp(.45+(t-.92)*1.6+F.over*.22)};                     // about to part: it builds until it goes
  if(F.slip>.05)return{rate:15+24*F.slip,amp:.26+.52*t,width:12,jitter:.12};           // drag giving line
  if(F.reeling)return{rate:8.5-2.5*t,amp:.16+.5*t,width:13,jitter:.1};                 // grinding it in
  if(t>.35)return{rate:5,amp:.10+.22*t,width:16,sway:.7,jitter:.4}}                    // live weight on the line
 return null}
export function makeHaptics(store){const B=globalThis.HookHaptics||null,nav=globalThis.navigator,web=!B&&typeof nav?.vibrate==='function'&&(nav.maxTouchPoints||0)>0;
 const H={ok:B?!!B.available():web,on:store.get('haptics',true),st:{}};let busy=0,next=0,live=false;const now=()=>performance.now();
 const send=s=>{try{if(B)B.play(s.map(([d,a])=>Math.max(1,Math.round(d))+','+Math.round(clamp(a)*255)).join(','));else nav.vibrate(onOff(s))}catch{}};
 H.stop=()=>{live=false;busy=next=0;try{B?B.stop():web&&nav.vibrate(0)}catch{}};
 H.hit=(n,k=0)=>{if(!H.ok||!H.on)return;const s=EVENTS[n](clamp(k)),t=now();if(t<busy&&H.pri>(RANK[n]||1))return;H.pri=RANK[n]||1;busy=t+total(s);next=busy;live=false;send(s)};
 H.run=x=>{if(!H.ok||!H.on)return;const t=now();if(t<next)return;if(!x){if(live)H.stop();return}const ms=190;send(slice(x,ms+30,H.st));H.st.phase=Math.max(0,(H.st.phase||0)+30);live=true;next=t+ms};
 H.toggle=()=>{H.on=!H.on;store.set('haptics',H.on);if(H.on)H.hit('set');else H.stop()};
 return H}
const RANK={ui:1,load:1,plop:2,follow:1,twitch:2,bump:3,shake:3,stroke:1,bank:2,flop:2,leap:4,cast:3,strike:6,set:6,crash:5,land:5,snap:7,lost:4,free:3};
