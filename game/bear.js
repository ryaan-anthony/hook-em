// A grizzly: one solid body on a skeleton, feet planted by reach rather than by animation clip, and a coat drawn as layers of hair.
import * as T from './three.module.min.js';
import{SHADE}from'./mangrove.js';
const{PI,sin,cos,min,max,abs,hypot,atan2,exp,sqrt,acos,floor,random}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
let D_;export const loadBear=()=>D_??=fetch('bear.json').then(r=>r.json());
export function makeBear(J,{V,SKYF,TONE,parent,river=''}){
 const NB=J.j.length,g=new T.InstancedBufferGeometry(),N=12;g.setAttribute('position',new T.BufferAttribute(new Int16Array(raw(J.p).buffer),3,true));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(raw(J.n).buffer),3,true));g.setAttribute('bi',new T.BufferAttribute(raw(J.i),4,false));g.setAttribute('bw',new T.BufferAttribute(raw(J.w),4,true));g.setAttribute('fur',new T.BufferAttribute(new Int8Array(raw(J.d).buffer),4,true));g.setAttribute('kd',new T.BufferAttribute(raw(J.k),1,true));g.setIndex(new T.BufferAttribute(new Uint16Array(raw(J.f).buffer),1));g.setAttribute('sh',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:N},(_,i)=>i/(N-1))),1));g.instanceCount=N;
 const M=Array.from({length:NB},()=>new T.Matrix4),u={bm:{value:M},base:{value:v3()},hd:{value:0},scl:{value:1},wet:{value:new T.Vector2(-9,0)},coat:{value:0},wl:{value:-99}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...V,...u},toneMapped:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:`attribute vec4 bi,bw,fur;attribute float kd,sh;uniform mat4 bm[${NB}];uniform vec3 off,base;uniform float hd,scl,t;uniform vec2 wet;varying vec3 vP,vN,vW,vF,vR;varying vec2 vS;varying float vK,vD;
   void main(){vec3 p=position*2.;mat4 B=bm[int(bi.x+.5)]*bw.x+bm[int(bi.y+.5)]*bw.y+bm[int(bi.z+.5)]*bw.z+bm[int(bi.w+.5)]*bw.w;vec3 q=(B*vec4(p,1.)).xyz,n=normalize(mat3(B)*normal),d=normalize(mat3(B)*fur.xyz+1e-5);float L=fur.w*.1;float w=smoothstep(wet.x+.08,wet.x-.05,p.y)*wet.y;L*=1.-.72*w;d=normalize(d+vec3(0.,-.35-.8*w,0.));float h=sh;vec3 k=normalize(n*mix(1.,.34,h)+d*mix(.35,1.05,h));q+=k*L*h;q+=vec3(sin(t*1.7+p.x*5.),0.,cos(t*1.3+p.x*4.))*.0035*h*h*step(.02,L);
   vP=p;vR=normal;vS=vec2(h,L);vK=kd;vD=w;float c=cos(hd),s=sin(hd);
   // bear space looks along +x; the world's heading looks along -z
   vec3 a=vec3(q.z,q.y,-q.x)*scl,b=vec3(n.z,n.y,-n.x),e=vec3(d.z,d.y,-d.x);a.xz=vec2(a.x*c-a.z*s,a.x*s+a.z*c);b.xz=vec2(b.x*c-b.z*s,b.x*s+b.z*c);e.xz=vec2(e.x*c-e.z*s,e.x*s+e.z*c);vN=b;vF=e;vW=a+base-off;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`precision highp float;uniform vec3 off,sun,sunC,amb;uniform float hz,eye,coat,wl,t;varying vec3 vP,vN,vW,vF,vR;varying vec2 vS;varying float vK,vD;${SKYF}${TONE}${SHADE}
   float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
   float tri(vec3 p,vec3 m,float s){return vn(p.zy*s)*m.x+vn(p.xz*s+7.)*m.y+vn(p.xy*s+3.)*m.z;}
   void main(){vec3 v=normalize(vW-vec3(0.,eye,0.)),n=normalize(vN);float h=vS.x,L=vS.y;if(vW.y<wl)discard;if(L<.0035&&h>.05)discard;vec3 m=abs(normalize(vR));m=pow(m,vec3(4.));m/=m.x+m.y+m.z;vec3 p=vP;float px=length(vW)*.0011,fi=smoothstep(.006,.0025,px);
    // hair gathers into locks, locks into strands
    float lg=smoothstep(.62,.38,p.y);vec3 pA=p*vec3(.42,1.15,1.15),pB=p*vec3(1.15,.42,1.15);float lock=mix(tri(pA,m,78.),tri(pB,m,78.),lg),str=mix(tri(pA,m,300.),tri(pB,m,300.),lg),big=tri(p,m,7.);float s=mix(mix(.62,lock,.55),lock*.5+str*.5,fi);float al=h<.02?1.:smoothstep(h*.80-.02,h*.80+.16,s*1.06);if(al<.04)discard;
    float back=smoothstep(.55,1.02,p.y+.10*(big-.5)),leg=smoothstep(.62,.30,p.y),face=smoothstep(.95,1.10,p.x),hump=exp(-pow((p.x-.30)/.34,2.))*smoothstep(.72,1.05,p.y),neck=smoothstep(.35,.6,p.x)*(1.-smoothstep(.98,1.1,p.x));
    vec3 root=vec3(.040,.026,.017),mid=mix(vec3(.098,.060,.036),vec3(.138,.090,.054),coat),tip=mix(vec3(.235,.176,.118),vec3(.345,.275,.196),coat);float gr=clamp(back*.55+hump*.55+neck*.30-leg*.9+.35*(big-.5),0.,1.);tip=mix(mid*1.35,tip,gr);mid=mix(mid,mid*.52,leg);tip=mix(tip,mid*1.25,leg*.9);mid=mix(mid,vec3(.150,.102,.064),face*.7);tip=mix(tip,vec3(.255,.185,.120),face*.8);
    float hh=L<.004?.45:h;vec3 c=mix(root,mid,smoothstep(0.,.5,hh));c=mix(c,tip,smoothstep(.45,1.,hh)*(.72+.35*lock));c*=.80+.45*str*fi+.2*(1.-fi);c*=mix(1.,.42,vD);
    // nose, eyes, claws, the dark around the mouth
    if(vK>.75)c=mix(vec3(.10,.082,.062),vec3(.21,.18,.14),smoothstep(.0,.05,fract(p.x*7.)));else if(vK>.25)c=vec3(.012,.010,.010);
    vec3 e=vec3(p.x-1.098,p.y-.890,abs(p.z)-.084);float er=length(e);if(h<.3){c=mix(c,vec3(.018,.012,.009),smoothstep(.030,.019,er));if(er<.0165)c=vec3(.010,.006,.004);}c=mix(c,vec3(.03,.02,.016),smoothstep(.010,.002,abs(p.y-.757+.10*(p.x-1.1)))*step(1.08,p.x)*.8);
    float sh=sunAt(vW+off+sun*.12,.14),nl=dot(n,sun),tl=dot(normalize(vF),sun),hair=sqrt(max(0.,1.-tl*tl)),ao=mix(.42,1.05,smoothstep(0.,.85,hh));if(L<.004)ao=.9;ao*=mix(.55,1.,smoothstep(-.6,.5,n.y))*mix(.72,1.,smoothstep(.0,.45,p.y));
    float df=clamp(nl*.78+.22,0.,1.)*mix(.75,1.,hair);vec3 k=c*(amb*(.62+.40*n.y)*ao*1.2+sunC*df*sh*ao*.55);
    vec3 hv=normalize(sun-v);float th=dot(normalize(vF),hv),sp=pow(sqrt(max(0.,1.-th*th)),mix(22.,60.,vD));k+=sunC*sh*sp*(tip*.10+.012+.07*vD)*smoothstep(-.1,.4,nl)*hh;float rim=pow(1.-abs(dot(n,-v)),2.5);k+=c*(amb*.55+sunC*sh*max(0.,dot(v,sun))*1.4)*rim*hh;
    if(vK>.25||er<.0165){float g=pow(max(dot(n,hv),0.),er<.0165?420.:40.);k+=sunC*sh*g*(er<.0165?.16:.05)+amb*.006;if(er<.0165)k+=amb*.012;}
    k=tone(k);float ds=length(vW);vec3 hc=skyAt(normalize(vec3(vW.x,ds*.03,vW.z)),5.);k=mix(k,hc,1.-exp(-ds*hz));gl_FragColor=vec4(sqrt(max(k,0.)),h<.02?1.:al);}`}));m.frustumCulled=false;m.visible=false;m.renderOrder=-6.4;parent.add(m);
 /* ---- bones */
 const R0=J.j.map(a=>v3(...a)),I={};J.nm.forEach((n,i)=>I[n]=i);const G=Array.from({length:NB},()=>new T.Matrix4),q=new T.Quaternion,q2=new T.Quaternion,E=new T.Euler,m1=new T.Matrix4,m2=new T.Matrix4,a=v3(),b=v3(),c=v3(),one=v3(1,1,1);
 const legs=[['fuR','flR','fpR','chest',1,1],['fuL','flL','fpL','chest',-1,1],['huR','hlR','hpR','hips',1,0],['huL','hlL','hpL','hips',-1,0]].map(([u_,l,p,par,sd,fr])=>{const S=R0[I[u_]],K=R0[I[l]],W=R0[I[p]];return{u:I[u_],l:I[l],p:I[p],par:I[par],sd,fr,S,L1:S.distanceTo(K),L2:K.distanceTo(W),d1:K.clone().sub(S).normalize(),d2:W.clone().sub(K).normalize(),W,foot:W.clone(),fp:0,kn:v3()}});
 // pose: angles for the trunk (roll, turn, pitch), then each foot reached for
 const P={y:0,x:0,hips:[0,0,0],spine:[0,0,0],chest:[0,0,0],neck:[0,0,0],head:[0,0,0],jaw:0,tail:0};
 const fk=(i,par,r,off)=>{E.set(r[0],r[1],r[2],'YZX');q.setFromEuler(E);const o=par<0?a.copy(R0[i]).add(off):a.copy(R0[i]).sub(R0[par]);m1.compose(o,q,one);if(par<0)G[i].copy(m1);else G[i].multiplyMatrices(G[par],m1)};
 const O={m,u,P,I,legs,G,R0,solve(){const f=v3(P.x,P.y,0);fk(I.hips,-1,P.hips,f);fk(I.spine,I.hips,P.spine);fk(I.chest,I.spine,P.chest);fk(I.neck,I.chest,P.neck);fk(I.head,I.neck,P.head);fk(I.jaw,I.head,[0,0,-P.jaw]);fk(I.tail,I.hips,[0,P.tail,0]);
   for(const i of[I.hips,I.spine,I.chest,I.neck,I.head,I.jaw,I.tail])M[i].copy(G[i]).multiply(m2.makeTranslation(-R0[i].x,-R0[i].y,-R0[i].z));
   for(const l of legs){a.copy(l.S).applyMatrix4(M[l.par]);// the shoulder blade slides with the reach
    if(l.fr){a.x+=clamp((l.foot.x-l.W.x)*.16,-.07,.07);a.y+=clamp((l.foot.y-l.W.y)*.10,-.02,.05)}b.copy(l.foot).sub(a);const mx=(l.L1+l.L2)*.995;let d=b.length();if(d>mx){b.multiplyScalar(mx/d);d=mx}d=max(d,abs(l.L1-l.L2)+.02);const ca=clamp((l.L1*l.L1+d*d-l.L2*l.L2)/(2*l.L1*d),-1,1),h=l.L1*sqrt(max(0,1-ca*ca)),e=b.clone().normalize();
    // elbows point back and a little out, knees forward and a little out
    const pole=l.pole?c.copy(l.pole):c.set(l.fr?-1:1,.0,l.sd*(l.fr?.10:.28));pole.addScaledVector(e,-pole.dot(e)).normalize();const kn=l.kn.copy(a).addScaledVector(e,l.L1*ca).addScaledVector(pole,h),end=a.clone().add(b);
    q.setFromUnitVectors(l.d1,kn.clone().sub(a).normalize());M[l.u].compose(a,q,one).multiply(m2.makeTranslation(-l.S.x,-l.S.y,-l.S.z));q2.setFromUnitVectors(l.d2,end.clone().sub(kn).normalize());const K=R0[l.l];M[l.l].compose(kn,q2,one).multiply(m2.makeTranslation(-K.x,-K.y,-K.z));
    E.set(0,l.ty||0,l.fp,'YZX');q.setFromEuler(E);M[l.p].compose(end,q,one).multiply(m2.makeTranslation(-l.W.x,-l.W.y,-l.W.z))}}};
 O.solve();return O}
export{clamp,lerp,sm};
