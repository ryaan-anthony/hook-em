// One bird rig, three birds. Bodies are lofted, wings hinge at shoulder and wrist, necks are curves, legs bend at the joint.
import * as T from './three.module.min.js';
import{SHADE}from'./mangrove.js';
const {PI,sin,cos,min,max,abs,hypot,atan2,exp,sqrt,random}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
// smooth curve through rows of [t, ...values]
export const curve=(S,t)=>{let i=0;while(i<S.length-2&&S[i+1][0]<t)i++;const a=S[max(0,i-1)],b=S[i],c=S[i+1],d=S[min(S.length-1,i+2)],h=c[0]-b[0]||1,u=clamp((t-b[0])/h),u2=u*u,u3=u2*u;return b.slice(1).map((_,k)=>{k++;const sl=(c[k]-b[k])/h,m=(p,q)=>p*q<=0?0:2*p*q/(p+q),s0=(b[k]-a[k])/(b[0]-a[0]||1),s1=(d[k]-c[k])/(d[0]-c[0]||1),m0=i?m(s0,sl)*h:sl*h,m1=i<S.length-2?m(sl,s1)*h:sl*h;return(2*u3-3*u2+1)*b[k]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*c[k]+(u3-u2)*m1})};
/* Shapes, in metres. Forward is -z, up is +y. Loft rows: z, half width, height above, depth below, centre line. */
const SHAPE={
 gull:{wrist:.30,root:[.035,.022],
  body:[[-.318,.002,.002,.002,.008],[-.305,.004,.006,.005,.013],[-.285,.0055,.009,.008,.0155],[-.270,.007,.0105,.009,.016],[-.262,.015,.017,.015,.017],[-.246,.026,.026,.025,.019],[-.224,.032,.031,.033,.018],[-.198,.034,.031,.038,.015],[-.165,.040,.036,.046,.010],[-.12,.052,.046,.058,.004],[-.06,.062,.054,.066,0],[0,.062,.054,.064,0],[.06,.054,.047,.052,.002],[.12,.038,.033,.035,.007],[.17,.022,.018,.018,.011],[.22,.006,.004,.004,.013]],
  tail:[.12,.30,.028,.085,.014,.012],
  wing:[[.03,-.075,.085],[.10,-.100,.068],[.20,-.128,.052],[.30,-.142,.046],[.38,-.122,.050],[.48,-.072,.070],[.58,-.006,.098],[.65,.058,.122],[.69,.104,.134],[.705,.130,.139]]},
 // bald eagle, or (kind 1) a red-tailed hawk: broad planks of wings ending in fingers
 raptor:{wrist:.48,root:[.07,.045],
  body:[[-.425,.002,.003,.003,-.014],[-.415,.007,.012,.010,-.003],[-.395,.011,.020,.014,.006],[-.375,.013,.024,.017,.010],[-.362,.022,.028,.024,.011],[-.335,.036,.038,.036,.012],[-.30,.042,.042,.044,.008],[-.26,.046,.045,.055,.002],[-.21,.062,.056,.072,-.002],[-.14,.085,.070,.090,-.004],[-.05,.098,.078,.100,-.004],[.05,.092,.072,.092,0],[.14,.070,.055,.068,.004],[.22,.045,.036,.042,.008],[.30,.018,.014,.016,.012],[.35,.005,.004,.004,.014]],
  tail:[.19,.50,.055,.165,.012,0],
  wing:[[.06,-.16,.16],[.16,-.205,.178],[.32,-.255,.188],[.48,-.280,.182],[.62,-.262,.168],[.78,-.205,.158],[.92,-.155,.155],[1.02,-.105,.152],[1.08,-.065,.148]]},
 duck:{wrist:.165,root:[.05,.028],
  body:[[-.179,.0008,.0008,.0008,.002],[-.1775,.014,.013,.014,.002],[-.170,.034,.030,.034,.004],[-.145,.062,.050,.054,.003],[-.10,.083,.062,.068,0],[-.03,.093,.066,.074,0],[.04,.089,.062,.069,0],[.10,.070,.051,.052,.006],[.15,.046,.035,.036,.016],[.19,.024,.018,.019,.026],[.215,.005,.004,.004,.030]],
  tail:[.155,.262,.022,.034,.026,.20],
  wing:[[.045,-.05,.075],[.10,-.080,.066],[.165,-.098,.060],[.23,-.082,.058],[.30,-.042,.064],[.37,.014,.080],[.415,.060,.092],[.43,.088,.096]],
  fold:[[-.118,.004,.010,.010,.018],[-.10,.018,.030,.030,.018],[-.05,.026,.040,.041,.018],[.02,.026,.039,.039,.020],[.09,.020,.027,.027,.026],[.15,.012,.015,.015,.033],[.20,.006,.006,.006,.038],[.222,.001,.001,.001,.040]],foldX:.070,
  neck:[[0,.042,.044],[.25,.031,.034],[.55,.0235,.0265],[.8,.0245,.028],[1,.027,.030]],
  head:[[-.122,.002,.0015,.0015,-.010],[-.118,.0125,.0025,.0025,-.010],[-.104,.0150,.0042,.0040,-.0095],[-.080,.0128,.0072,.0062,-.0075],[-.062,.0120,.0110,.0090,-.0055],[-.054,.0165,.0185,.0165,-.003],[-.036,.0245,.0290,.0250,0],[-.010,.0285,.0325,.0295,.001],[.012,.0255,.0290,.0280,0],[.030,.0130,.0150,.0150,-.003],[.037,.002,.002,.002,-.004]],
  leg:[.006,.0045],foot:'web'},
 heron:{wrist:.40,root:[.05,.045],
  body:[[-.226,.001,.001,.001,.012],[-.224,.012,.012,.012,.012],[-.205,.038,.036,.042,.008],[-.16,.066,.062,.076,.002],[-.09,.084,.079,.094,0],[0,.086,.078,.090,0],[.09,.070,.062,.068,.004],[.16,.045,.040,.042,.010],[.215,.022,.020,.020,.014],[.25,.005,.004,.004,.016]],
  tail:[.17,.36,.030,.060,.016,-.02],
  wing:[[.045,-.10,.175],[.15,-.135,.180],[.28,-.172,.172],[.40,-.190,.165],[.52,-.170,.168],[.66,-.105,.182],[.80,-.010,.196],[.90,.085,.200],[.945,.150,.202]],
  fold:[[-.19,.005,.012,.012,.012],[-.16,.024,.044,.046,.012],[-.08,.036,.060,.066,.008],[.03,.036,.058,.062,.006],[.13,.026,.042,.044,.006],[.21,.014,.024,.024,.004],[.27,.007,.010,.010,-.002],[.30,.001,.001,.001,-.006]],foldX:.062,
  neck:[[0,.040,.050],[.12,.029,.036],[.35,.0190,.0235],[.7,.0155,.0190],[.92,.0165,.0205],[1,.0180,.0220]],
  head:[[-.208,.0006,.0008,.0008,-.006],[-.17,.0030,.0036,.0034,-.0055],[-.11,.0055,.0070,.0062,-.004],[-.066,.0078,.0110,.0096,-.0025],[-.052,.0120,.0150,.0140,-.001],[-.028,.0185,.0205,.0195,.001],[0,.0205,.0220,.0215,.001],[.022,.0165,.0180,.0190,-.001],[.044,.007,.009,.009,-.001],[.052,.001,.001,.001,0]],
  plume:1,leg:[.0085,.0068],foot:'toes'}};
export function birdGeo(k){const S=SHAPE[k],p=[],nn=[],pt=[],ix=[],put=(x,y,z,a,b,c,d,n=[0,1,0])=>(p.push(x,y,z),nn.push(...n),pt.push(a,b,c,d),p.length/3-1);
 const loft=(R,N,M,id,sd=0,ox=0,flat=1)=>{const b0=p.length/3,z0=R[0][0],z1=R[R.length-1][0];for(let i=0;i<=N;i++){const q=i/N,z=lerp(z0,z1,q),[w,hu,hd,yc]=curve(R,z),e=.01,[w2,hu2,hd2,y2]=curve(R,min(z1,z+e)),[w0,hu0,hd0,y0]=curve(R,max(z0,z-e)),dz=min(z1,z+e)-max(z0,z-e)||1;for(let j=0;j<=M;j++){const a=j/M*2*PI,c=cos(a),s=sin(a),h=s>0?hu:hd,x=c*w,y=yc+h*s,sl=((abs(c)*(w2-w0)+abs(s)*((s>0?hu2:hd2)-(s>0?hu0:hd0)))+(y2-y0)*s)/dz,n=new T.Vector3(c/max(w,.002),s/max(h,.002),0).normalize();n.z=-sl;n.normalize();put(ox+x,y,z,id,q,j/M,sd,[n.x,n.y,n.z])}}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=b0+i*(M+1)+j,b=a+M+1;ix.push(a,a+1,b,b,a+1,b+1)}};
 loft(S.body,k==='gull'||k==='raptor'?46:34,20,0);
 // tail: a shallow fan of feathers
 {const[z0,z1,w0,w1,y0,up]=S.tail,b0=p.length/3,n=8,m=10;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const u=i/n,v=j/m*2-1,w=lerp(w0,w1,u**.8);put(v*w,y0+up*(z1-z0)*u*u-.10*w*v*v,lerp(z0,z1,u)-(k==='duck'?.05*v*v*u:.018*v*v*u),7,u,v,0)}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=b0+i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,b,b+1,a+1)}}
 // wings: u runs along the span, v from leading to trailing edge
 {const W=S.wing,x0=W[0][0],x1=W[W.length-1][0],n=30,m=9;for(const sd of[1,-1]){const b0=p.length/3;for(let i=0;i<=n;i++){const u=i/n,x=lerp(x0,x1,1-(1-u)**1.15),[a,b]=curve(W,x),c=b-a;for(let j=0;j<=m;j++){const v=(j/m)**1.25,cam=.085*c*4*v*(1-v)*(1-.55*u)-.05*c*v*v,th=.10*c*(1-u)**.7*sqrt(v+.001)*(1-v)*.55,dy=(.085*4*(1-2*v)*(1-.55*u)-.10*v);put(x,S.root[1]+cam+th,a+c*v,1,u,v,sd,new T.Vector3(0,1,-dy).normalize().toArray())}}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=b0+i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,b,b+1,a+1)}}}
 if(S.fold)for(const sd of[1,-1])loft(S.fold,22,12,5,sd,sd*S.foldX);
 if(S.neck){const b0=p.length/3,n=24,m=14;for(let i=0;i<=n;i++){const u=i/n,[a,b]=curve(S.neck,u);for(let j=0;j<=m;j++){const t=j/m*2*PI;put(cos(t)*a,sin(t)*b,0,2,u,j/m,0,[cos(t),sin(t),0])}}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=b0+i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,a+1,b,b+1)}}
 if(S.head)loft(S.head,40,16,3);
 if(S.plume){const b0=p.length/3;for(let i=0;i<=8;i++)for(const s of[-1,0,1]){const u=i/8;put(s*.0055*(1-u)**.6,.010-.032*u*u-.003*abs(s),.026+.125*u,8,u,s,0)}for(let i=0;i<8;i++)for(let j=0;j<2;j++){const a=b0+i*3+j,b=a+3;ix.push(a,b,a+1,b,b+1,a+1)}}
 if(S.leg)for(const sd of[1,-1]){const b0=p.length/3,n=16,m=7;for(let i=0;i<=n;i++){const u=i/n*2,r=(u<1?lerp(S.leg[0]*1.5,S.leg[0],u**.5):S.leg[1])*(1+.55*exp(-(((u-1)/.09)**2)));for(let j=0;j<=m;j++){const t=j/m*2*PI;put(cos(t)*r,sin(t)*r,0,4,u,0,sd,[cos(t),sin(t),0])}}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=b0+i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,a+1,b,b+1)}
  if(S.foot==='web'){const c=[[0,.002,.008],[-.030,0,-.040],[-.012,.002,-.050],[.008,.002,-.052],[.026,0,-.042]].map(q=>put(q[0],q[1],q[2],6,0,0,sd));for(let i=1;i<4;i++)ix.push(c[0],c[i],c[i+1])}
  else for(const[a,l]of[[-.42,.085],[0,.095],[.42,.085],[PI,.055]]){const d=[sin(a),-cos(a)],q=[-d[1],d[0]],w=.0045,A=put(q[0]*w,.004,q[1]*w,6,0,0,sd),B=put(-q[0]*w,.004,-q[1]*w,6,0,0,sd),C=put(d[0]*l,.001,d[1]*l,6,1,0,sd),D=put(0,.010,0,6,0,0,sd);ix.push(A,C,D,D,C,B)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('part',new T.Float32BufferAttribute(pt,4));g.setIndex(ix);return g}
const VS=`attribute vec4 part;uniform vec3 off,pos;uniform float flip,hd,pit,rol,fold,nb,hp,hy,scl;uniform vec4 wa,L[2];uniform vec2 N[4],hip,fp,tl;varying vec3 vP,vN,vW;varying vec4 vQ;
 vec2 rt(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
 void main(){vec3 p=position,n=normal;float id=part.x;vP=p;vQ=part;bool ft=true;
 if(id<.5){float h=smoothstep(HZ+.02,HZ-.04,p.z)*step(.5,HEADED);if(h>0.){vec3 q=p-vec3(0.,.01,HZ);q.xz=rt(q.xz,hy*h);q.yz=rt(q.yz,hp*h);p=q+vec3(0.,.01,HZ);n.xz=rt(n.xz,hy*h);n.yz=rt(n.yz,hp*h);}}
 else if(id<1.5){vec2 rr=vec2(ROOTX,ROOTY);float u=part.y,o=smoothstep(WRIST-.05,WRIST+.05,p.x);
  vec2 q=rt(vec2(p.y-rr.y,p.z+.06),wa.z*(.25+.75*u));p.y=rr.y+q.x;p.z=q.y-.06;n.yz=rt(n.yz,wa.z*(.25+.75*u));
  if(p.x>WRIST-.05){vec3 h=p-vec3(WRIST-.05,rr.y,-.05);h.xz=rt(h.xz,wa.w*o);h.xy=rt(h.xy,wa.y*o);p=h+vec3(WRIST-.05,rr.y,-.05);n.xy=rt(n.xy,wa.y*o);}
  p.y-=.10*u*u*u*TIPB*wa.y;p.y+=TIPU*pow(u,5.)*(1.-.35*part.z); p.xy=rr+rt(p.xy-rr,wa.x);n.xy=rt(n.xy,wa.x);float k=1.-smoothstep(.0,1.,fold);p=mix(vec3(rr.x,rr.y,.02),p,k);p.x*=part.w;n.x*=part.w;}
 else if(id<2.5||id>2.5&&id<3.5||id>7.5){float u=id<2.5?part.y:1.,m=1.-u;vec2 a=N[0],b=N[1],c=N[2],d=N[3],P=a*m*m*m+3.*b*m*m*u+3.*c*m*u*u+d*u*u*u,t=normalize(3.*(b-a)*m*m+6.*(c-b)*m*u+3.*(d-c)*u*u+vec2(1e-5,0.));
  if(id<2.5){vec2 e=vec2(t.y,-t.x);p=vec3(p.x+nb*u*u,P.y+e.y*p.y,P.x+e.x*p.y);n=vec3(n.x,e.y*n.y,e.x*n.y);}
  else{p.yz=rt(p.yz,hp);n.yz=rt(n.yz,hp);p.xz=rt(p.xz,hy);n.xz=rt(n.xz,hy);p+=vec3(nb,P.y,P.x);}ft=false;}
 else if(id<4.5||id>5.5&&id<6.5){vec4 l=part.w>0.?L[0]:L[1];float hx=LEGX*part.w;vec2 K=l.xy,F=l.zw;if(id<4.5){float u=part.y;vec2 A=u<1.?hip:K,B=u<1.?K:F,d=normalize(B-A+vec2(1e-5)),e=vec2(-d.y,d.x),P=mix(A,B,u<1.?u:u-1.);p=vec3(hx+p.x,P.y+e.y*p.y,P.x+e.x*p.y);n=vec3(n.x,e.y*n.y,e.x*n.y);}else{float a=part.w>0.?fp.x:fp.y;p.yz=rt(p.yz,a);n.yz=rt(n.yz,a);p+=vec3(hx,F.y,F.x);}ft=false;}
 else if(id<5.5){float k=smoothstep(0.,1.,fold);p=mix(vec3(.02*part.w,.02,0.),p,k);}
 else if(id<7.5){p.x*=1.+tl.x*part.y;p.yz=vec2(TAILY,TAILZ)+rt(p.yz-vec2(TAILY,TAILZ),-tl.y);n.yz=rt(n.yz,-tl.y);}
 if(ft){p.yz=rt(p.yz,pit);n.yz=rt(n.yz,pit);}
 p*=scl;p.xy=rt(p.xy,-rol);n.xy=rt(n.xy,-rol);p.xz=rt(p.xz,hd);n.xz=rt(n.xz,hd);
 vec3 W=p+pos-off;vW=W;W.y*=flip;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`;
const FS=(SKYF,TONE)=>`precision highp float;uniform vec3 off,sun,sunC,amb;uniform float hz,eye,flip,kind,seed,cut,far,t;varying vec3 vP,vN,vW;varying vec4 vQ;${SKYF}${TONE}
 #ifdef SHADED
 ${SHADE}
 #endif
 float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
 // overlapping feathers: rows of soft scallops
 float fea(vec2 p){vec2 i=floor(p),f=fract(p);f.x=fract(p.x+.5*mod(i.y,2.));float d=length(vec2((f.x-.5)*1.1,f.y));return smoothstep(1.05,.45,d)*.7+.3*smoothstep(.0,.35,f.y);}
 float spot(vec2 p){float r=floor(p.y);vec2 f=vec2(fract(p.x+.5*mod(r,2.)+.3*h1(vec2(r,3.))),fract(p.y))-vec2(.5,.45);return smoothstep(.16,.46,length(f*vec2(1.25,1.)));}
 void main(){if(cut>.5&&vW.y<-.003)discard;float id=vQ.x;vec3 v=normalize(vW-vec3(0.,flip*eye,0.)*flip),n=normalize(vN);bool top=dot(n,v)<0.;if(!top)n=-n;float px=length(vW)*.0012,soft=smoothstep(.004,.012,px);vec3 c=vec3(.6);float tr=0.,gl=0.,ir=0.;
 #if SP==0
  // herring gull: white, silver mantle, black wing tips with white mirrors
  c=vec3(.74,.75,.76);if(id<.5){c*=.93+.07*vn(vP.xz*60.);if(vP.z<-.2645){c=vec3(.62,.44,.06);c=mix(c,vec3(.50,.05,.02),smoothstep(.007,.003,length(vP.yz-vec2(.009,-.290))));gl=.3;}else{vec3 e=vec3(abs(vP.x)-.026,vP.y-.029,vP.z+.243);c=mix(c,vec3(.02),smoothstep(.0058,.0042,length(e)));gl=0.;}c=mix(c,vec3(.19,.215,.25),smoothstep(.012,.030,vP.y)*smoothstep(-.135,-.07,vP.z)*smoothstep(.15,.08,vP.z));}
  else if(id<1.5){float u=vQ.y,q=vQ.z,pr=smoothstep(.40,.52,u),rib=.5+.5*sin((u*(pr>.5?62.:88.)+q*3.*pr)*6.2832*.5);rib=mix(rib,.5,soft);float te=q+.03*(rib-.5);
   if(q>.985-.022*rib)discard;vec3 up=vec3(.19,.215,.25)*(.86+.14*rib);up=mix(up,vec3(.80),smoothstep(.86,.90,te)*(1.-smoothstep(.74,.80,u)));float bk=smoothstep(.70,.80,u+.16*(q-.5));up=mix(up,vec3(.018),bk);float mi=smoothstep(.030,.018,length(vec2((u-.945)*1.,(q-.45)*.09)))+.8*smoothstep(.016,.008,abs(u-.985));up=mix(up,vec3(.80),clamp(mi,0.,1.));
   vec3 dn=mix(vec3(.72,.73,.75),vec3(.50,.52,.55),smoothstep(.45,.75,q));dn=mix(dn,vec3(.07),bk*.85);dn=mix(dn,vec3(.80),clamp(mi,0.,1.));c=top?up:dn;tr=(1.-bk*.9)*mix(.25,.75,smoothstep(.25,.7,q));}
  else tr=.4;
 #elif SP==1
  // mallards: the drake in his colours, the hen in hers
  float hen=kind;float f=fea(vec2(vQ.z*(id<1.?30.:22.),vP.z*46.+2.*vn(vP.zy*30.))),m=vn(vP.zx*vec2(40.,60.)+seed);float so=mix(spot(vec2(vQ.z*(id<1.?34.:24.),vP.z*52.+1.5*vn(vP.zy*40.))),.55,soft);vec3 hb=mix(vec3(.042,.025,.015),vec3(.205,.145,.088),so*(.65+.5*m));
  if(id<.5){vec3 d=vec3(.44,.43,.41)*(.95+.05*sin(vP.z*1500.+vn(vP.zy*90.)*6.)*(1.-soft))*(.90+.12*f);d=mix(d,vec3(.17,.145,.12),smoothstep(.026,.046,vP.y));d=mix(d,vec3(.115,.040,.020)*(.8+.4*f),smoothstep(-.085,-.105,vP.z));d=mix(d,vec3(.012,.014,.016),smoothstep(.110,.125,vP.z));c=mix(d,mix(hb,vec3(.30,.225,.14),smoothstep(-.02,-.06,vP.y)*.4),hen);}
  else if(id<1.5){float u=vQ.y,q=vQ.z,rib=.5+.5*sin((u*(u>.42?46.:60.)+q*2.)*3.1416);rib=mix(rib,.5,soft);if(q>.985-.020*rib)discard;vec3 up=mix(vec3(.20,.175,.15),vec3(.10,.088,.078),smoothstep(.35,.6,q))*(.86+.14*rib);up=mix(up,hb,hen*.55);float sp=smoothstep(.08,.12,u)*(1.-smoothstep(.40,.44,u));up=mix(up,vec3(.75),sp*smoothstep(.50,.54,q)*(1.-smoothstep(.60,.62,q)));up=mix(up,vec3(.012,.022,.13),sp*smoothstep(.61,.64,q)*(1.-smoothstep(.86,.89,q)));up=mix(up,vec3(.75),sp*smoothstep(.90,.93,q));c=top?up:mix(vec3(.62,.61,.59),vec3(.30,.29,.28),smoothstep(.5,.9,q)*.8+.2*smoothstep(.6,.9,u));ir=top?sp*smoothstep(.61,.64,q)*(1.-smoothstep(.86,.89,q)):0.;tr=.35*smoothstep(.3,.8,q);}
  else if(id<2.5){vec3 d=vec3(.004,.026,.015);float r=smoothstep(.20,.22,vQ.y+.02*sin(vQ.z*6.28))*(1.-smoothstep(.30,.32,vQ.y));d=mix(vec3(.115,.040,.020),d,step(.25,vQ.y));d=mix(d,vec3(.78),r);ir=step(.31,vQ.y)*(1.-hen);c=mix(d,mix(vec3(.10,.066,.038),vec3(.27,.195,.12),vn(vec2(vQ.z*40.,vQ.y*26.))*.6+.25),hen);}
  else if(id<3.5){bool bill=vP.z<-.0545-.006*smoothstep(.004,.012,vP.y);if(bill){c=mix(vec3(.50,.44,.07),mix(vec3(.42,.19,.05),vec3(.10,.07,.05),smoothstep(-.002,.006,vP.y)*smoothstep(-.11,-.09,vP.z)*.8),hen);c=mix(c,vec3(.03),smoothstep(-.113,-.118,vP.z));gl=.35;}else{ir=1.-hen;c=mix(vec3(.004,.026,.015),mix(vec3(.25,.18,.108)*(.75+.4*vn(vP.zy*160.)),vec3(.075,.05,.032),max(smoothstep(.016,.024,vP.y),smoothstep(.007,.003,abs(vP.y-.006-.12*(vP.z+.03)))*smoothstep(.004,-.004,vP.z))),hen);vec3 e=vec3(abs(vP.x)-.022,vP.y-.0095,vP.z+.030);float r=length(e);c=mix(c,vec3(.006),smoothstep(.0062,.0046,r));if(r<.0055){gl=1.;ir=0.;}}}
  else if(id<4.5||id>5.5&&id<6.5){c=vec3(.52,.17,.02);gl=.2;}
  else if(id<5.5){float q=vP.z;c=mix(vec3(.30,.285,.265),vec3(.15,.125,.105),smoothstep(-.01,.03,vP.y-.01))*(.82+.24*f);c=mix(c,hb*1.05,hen);float s=smoothstep(.02,.03,q)*(1.-smoothstep(.095,.105,q))*smoothstep(.012,.006,abs(vP.y-.010+.1*(q-.06)));c=mix(c,vec3(.72),s*step(.4,max(smoothstep(.034,.026,q),smoothstep(.088,.096,q))));c=mix(c,vec3(.012,.022,.13),s*smoothstep(.03,.036,q)*(1.-smoothstep(.084,.09,q)));ir=s*.7;c=mix(c,vec3(.10,.085,.07),smoothstep(.13,.16,q));}
  else{c=mix(vec3(.66,.65,.63),mix(hb,vec3(.42,.33,.22),.4),hen);if(hen<.5&&abs(vQ.z)<.35)c=vec3(.02);}
#elif SP==3
  float hk=kind,f=fea(vec2(vQ.z*(id<1.?24.:18.),vP.z*24.+1.5*vn(vP.zy*16.))),m=vn(vP.zx*vec2(22.,34.)+seed);vec3 br=mix(vec3(.030,.021,.015),vec3(.085,.060,.040),f*.55+m*.45),bh=mix(vec3(.060,.040,.026),vec3(.150,.105,.068),f*.55+m*.45),wt=vec3(.74,.73,.70)*(.92+.08*f);
  if(id<.5){vec3 d=mix(br,wt,smoothstep(-.232,-.262,vP.z+.02*(m-.5)));vec3 h=mix(bh,vec3(.62,.56,.47)*(.85+.2*f),smoothstep(.0,-.03,vP.y)*(1.-smoothstep(-.02,.02,vP.z)*smoothstep(.12,.08,vP.z)*step(.35,vn(vP.xz*70.))*.7)*smoothstep(-.30,-.24,vP.z));d=mix(d,h,hk);if(vP.z<-.3635){d=mix(vec3(.62,.40,.035),vec3(.10,.10,.11),hk*smoothstep(-.375,-.39,vP.z));gl=.3;}else{vec3 e=vec3(abs(vP.x)-.031,vP.y-.021,vP.z+.338);d=mix(d,vec3(.02),smoothstep(.0075,.0055,length(e)));}c=d;}
  else if(id<1.5){float u=vQ.y,q=vQ.z,rib=.5+.5*sin((u*(u>.5?34.:44.)+q*2.2)*3.1416);rib=mix(rib,.5,soft);
   float tp=smoothstep(.66,1.,u);if(tp>0.){float k=fract(q*5.6+.15),fl_=1.-.55*pow(abs(q-.32),1.3)-.02;if(u>fl_||abs(k-.5)>mix(.52,.27,tp))discard;}else if(q>.988-.022*rib)discard;
   vec3 up=mix(br,vec3(.022,.017,.014),max(smoothstep(.45,.6,q),smoothstep(.52,.70,u)))*(.84+.16*rib),dn=mix(br*.9,vec3(.050,.043,.038),smoothstep(.35,.5,q))*(.9+.1*rib);
   vec3 u2=mix(bh,vec3(.055,.040,.030),max(smoothstep(.45,.6,q)*.7,smoothstep(.55,.75,u)))*(.84+.16*rib),d2=mix(vec3(.58,.51,.42),vec3(.66,.63,.58)*(.86+.14*rib),smoothstep(.35,.5,q));d2=mix(d2,vec3(.075,.052,.036),smoothstep(.16,.05,q)*smoothstep(.44,.36,u)*.9);d2=mix(d2,vec3(.06,.05,.045),max(smoothstep(.90,.95,q)*.8,smoothstep(.80,.92,u)));
   c=mix(top?up:dn,top?u2:d2,hk);tr=mix(.10,.55,hk)*smoothstep(.3,.6,q);}
  else{float bar=smoothstep(.88,.91,vQ.y)*(1.-smoothstep(.95,.97,vQ.y)),rr=.5+.5*sin(vQ.z*19.);if(vQ.y>.985-.02*rr)discard;c=mix(wt,mix(top?vec3(.40,.125,.045):vec3(.52,.27,.16),vec3(.05,.03,.02),bar*.8)*(.88+.12*rr),hk);tr=.45;}
 #else
  // great blue heron, or (kind 1) a great egret
  float eg=kind,f=fea(vec2(vQ.z*(id<1.?26.:20.),vP.z*26.+1.6*vn(vP.zy*18.))),m=vn(vP.zx*vec2(26.,50.)+seed);vec3 bl=mix(vec3(.112,.122,.138),vec3(.205,.218,.238),f*.6+m*.4),wh=vec3(.78,.78,.77)*(.93+.07*f);
  if(id<.5){vec3 d=mix(bl,vec3(.40,.40,.40),smoothstep(-.03,-.07,vP.y)*.4);d=mix(d,vec3(.03,.032,.04),smoothstep(-.17,-.13,vP.z)*smoothstep(-.02,-.07,vP.z)*smoothstep(.045,.060,abs(vP.x))*smoothstep(.0,.03,vP.y));c=mix(d,wh,eg);}
  else if(id<1.5){float u=vQ.y,q=vQ.z,rib=.5+.5*sin((u*(u>.45?38.:46.)+q*2.5)*3.1416);rib=mix(rib,.5,soft);if(q>.985-.030*rib)discard;if(u>.80&&q>.30&&rib<smoothstep(.80,1.05,u)*.55*(1.-soft))discard;vec3 up=mix(bl,vec3(.040,.046,.062),max(smoothstep(.40,.50,q),smoothstep(.45,.58,u)))*(.86+.14*rib);vec3 dn=mix(vec3(.20,.22,.25),vec3(.10,.11,.13),smoothstep(.35,.55,q));c=mix(top?up:dn,wh*(.92+.08*rib),eg);tr=mix(.12,.65,eg)*smoothstep(.2,.6,q);}
  else if(id<2.5){float fr=abs(vQ.z-.75);vec3 d=mix(vec3(.33,.285,.27),vec3(.62,.61,.60),smoothstep(.09,.03,fr));d=mix(d,vec3(.05),smoothstep(.030,.012,abs(fr-.045-.012*sin(vQ.y*40.)))*smoothstep(.40,.58,vn(vec2(vQ.y*34.,step(.75,vQ.z)*7.)))*.75);d=mix(d,vec3(.62),smoothstep(.88,1.,vQ.y));d=mix(bl,d,smoothstep(.02,.16,vQ.y));c=mix(d,wh,eg);}
  else if(id<3.5){if(vP.z<-.0535){c=mix(mix(vec3(.46,.33,.09),vec3(.13,.11,.07),smoothstep(-.002,.003,vP.y+.003)),vec3(.62,.38,.05),eg);c*=1.-.5*smoothstep(.0012,.0,abs(vP.y+.0035));gl=.25;}else{vec3 d=vec3(.72,.71,.70);d=mix(d,vec3(.012),smoothstep(.004,.008,vP.y-.002-.05*(vP.z+.03))*smoothstep(-.046,-.034,vP.z)*(1.-smoothstep(.013,.017,vP.y)*smoothstep(.012,.006,abs(vP.x))));c=mix(d,wh,eg);vec3 e=vec3(abs(vP.x)-.0165,vP.y-.0055,vP.z+.034);float r=length(e);c=mix(c,vec3(.60,.42,.05),smoothstep(.0056,.0046,r));c=mix(c,vec3(.005),smoothstep(.0032,.0024,r));if(r<.005)gl=1.;}}
  else if(id<4.5||id>5.5&&id<6.5){c=mix(vec3(.15,.125,.085),vec3(.015),eg);gl=.12;}
  else if(id<5.5){vec3 d=mix(bl,vec3(.055,.062,.080),smoothstep(.10,.20,vP.z));d=mix(d,vec3(.028,.030,.038),smoothstep(-.135,-.165,vP.z)*.9);d*=.84+.26*f;c=mix(d,wh,eg);}
  else if(id<7.5)c=mix(vec3(.10,.115,.145),wh,eg);else c=mix(vec3(.02),wh,eg);
 #endif
  float sh=1.;
 #ifdef SHADED
  sh=sunAt(vW+off+vec3(0.,.05,0.),.10);
 #endif
  float nl=dot(n,sun),wrap=clamp(nl*.82+.18,0.,1.);vec3 k=c*(amb*(.62+.42*n.y)*1.08+amb*vec3(.9,.95,.9)*.20*(1.-n.y)*.5+sunC*wrap*.36*sh);
  k+=c*sunC*vec3(1.,.93,.82)*tr*max(-nl,0.)*.30*sh;
  float fr=pow(1.-clamp(dot(n,-v),0.,1.),4.);k+=skyAt(normalize(reflect(v,n)),5.5)*(.015+.10*fr+gl*.10);vec3 hv=normalize(sun-v);float nh=max(dot(n,hv),0.);k+=sunC*sh*(gl*pow(nh,60.)*.5+pow(nh,12.)*.012);
  if(ir>0.){float g=clamp(dot(n,-v),0.,1.);vec3 q=mix(vec3(.02,.03,.22),vec3(.006,.17,.055),smoothstep(.35,.85,g));
 #if SP==1
   if(id>.5&&id<1.5||id>4.5)q=vec3(.015,.05,.26);
 #endif
   k+=ir*q*(amb*.35+sunC*.55*pow(max(dot(n,normalize(sun*.8-v)),0.),7.));}
  k=tone(k);float ds=length(vW);vec3 hc=skyAt(normalize(vec3(vW.x,max(vW.y,ds*.018),vW.z)),4.5);k=mix(k,hc,1.-exp(-ds*hz));gl_FragColor=vec4(sqrt(max(k,0.)),1.-smoothstep(far*.8,far,ds));}`;
const mats={};
export function makeBird(sp,{V,SKYF,TONE,parent,cut=0,shaded=false,layer=0}){const S=SHAPE[sp],v2=(a,b)=>new T.Vector2(a,b),u={pos:{value:new T.Vector3},hd:{value:0},pit:{value:0},rol:{value:0},fold:{value:0},nb:{value:0},hp:{value:0},hy:{value:0},scl:{value:1},wa:{value:new T.Vector4},L:{value:[new T.Vector4,new T.Vector4]},N:{value:[v2(0,0),v2(0,0),v2(0,0),v2(0,0)]},hip:{value:v2(0,0)},fp:{value:v2(0,0)},tl:{value:v2(0,0)},kind:{value:0},seed:{value:random()*9},cut:{value:cut},far:{value:150}};
 const defines={SP:{gull:0,duck:1,heron:2,raptor:3}[sp],HZ:sp==='raptor'?'-.25':'-.19',TIPU:sp==='raptor'?'.15':'0.',WRIST:S.wrist.toFixed(3),ROOTX:S.root[0].toFixed(3),ROOTY:S.root[1].toFixed(3),TIPB:'1.',LEGX:(sp==='duck'?.032:.030).toFixed(3),HEADED:sp==='gull'||sp==='raptor'?'1.':'0.',TAILY:S.tail[4].toFixed(3),TAILZ:S.tail[0].toFixed(3)};if(shaded)defines.SHADED=1;
 const m=new T.Mesh(birdGeo.c?.[sp]??((birdGeo.c??={})[sp]=birdGeo(sp)),new T.ShaderMaterial({defines,uniforms:{...V,...u},toneMapped:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:VS,fragmentShader:FS(SKYF,TONE)}));m.frustumCulled=false;m.visible=false;m.renderOrder=-4.6;if(layer)m.layers.enable(layer);parent.add(m);
 return{m,u,sp,p:new T.Vector3,h:0,v:0,vy:0,om:0,bank:0,pit:0,ph:random()*6,A:0,fold:0,t:0,seed:random()*100}}
export{clamp,lerp,sm};
