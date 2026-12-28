// Bottlenose dolphins passing outside the breakers. Every part of the body follows the same curve through the water, nose first,
// so a breath looks like a wheel turning: forehead, blow, long back, fin, tail stock, gone.
import * as T from './three.module.min.js';
import{curve,clamp,lerp,sm}from'./birds.js';
const {PI,sin,cos,min,max,abs,hypot,exp,sqrt,random}=Math,rnd=(a,b)=>a+random()*(b-a);
// nose to tail: half width, above, below, centre line (for a length of 1)
const ST=[[0,.0008,.0008,.0008,-.0165],[.003,.0085,.006,.0075,-.0165],[.012,.0140,.0095,.0115,-.0165],[.030,.0175,.0120,.0145,-.0165],[.043,.0215,.0160,.0185,-.0155],[.050,.0275,.0270,.0235,-.0145],[.060,.0350,.0375,.0290,-.0125],[.078,.0450,.0470,.0370,-.0095],[.105,.0550,.0560,.0480,-.0060],[.15,.0670,.0640,.0620,-.0020],[.22,.0800,.0750,.0770,0],[.31,.0890,.0830,.0880,0],[.41,.0890,.0830,.0890,0],[.51,.0800,.0780,.0820,0],[.61,.0640,.0670,.0690,0],[.70,.0460,.0530,.0540,0],[.78,.0300,.0400,.0400,0],[.85,.0180,.0295,.0290,0],[.91,.0110,.0205,.0195,0],[.955,.0080,.0120,.0115,0],[.975,.0050,.0050,.0050,0],[.985,.0008,.0008,.0008,0]];
function geo(){const p=[],n=[],pt=[],ix=[],N=78,M=28,put=(x,y,z,a,b,c,nn)=>{p.push(x,y,z);n.push(...nn);pt.push(a,b,c)};
 for(let i=0;i<=N;i++){const q=i/N,z=(q<.24?q/.24*.10:.10+(q-.24)/.76*.90)*.985,[w,u,d,y0]=curve(ST,z),a0=curve(ST,max(0,z-.004)),a1=curve(ST,min(.985,z+.004));for(let j=0;j<=M;j++){const a=j/M*2*PI,c=cos(a),s=sin(a),h=s>0?u:d,sl=(abs(c)*(a1[0]-a0[0])+abs(s)*(s>0?a1[1]-a0[1]:a1[2]-a0[2])+s*(a1[3]-a0[3]))/.008,v=new T.Vector3(c/max(w,.002),s/max(h,.002),0).normalize();v.z=-sl;v.normalize();put(c*w,y0+h*s,z,0,q,j/M,v.toArray())}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;ix.push(a,a+1,b,b,a+1,b+1)}
 // fins as thin foils: base to tip, front edge to back
 const foil=(id,nu,nv,f)=>{for(const side of[1,-1]){const b0=p.length/3;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv;const[x,y,z,nn]=f(u,v,side);put(x,y,z,id,u,v,nn)}for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=b0+i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,a+1,b,b+1)}}},th=v=>sqrt(max(0,v))*(1-v)*2.6;
 // back fin: tall, swept, hooked at the tip
 foil(1,12,10,(u,v,s)=>{const le=.445+.118*u**.82+.030*u*u*u,te=.590-.052*sin(u*PI*.62)+.052*u*u*u,ch=max(te-le,0)*sqrt(max(0,1-u**7)),z=le+ch*v,h=curve(ST,z)[1]*.90+.092*u*(1-.10*v*u);return[s*.0085*th(v)*(1-.72*u),h-.016*(1-u),z,[s,.12,-.25+.5*v]]});
 // side fins, swept back and held down
 for(const q of[1,-1])foil(2,10,8,(u,v,s)=>{const le=.215+.098*u**1.12,te=.292+.052*u+.0*u,ch=max(te-le,.0)*sqrt(max(0,1-u**5)),L=.140*u;return[q*(.058+L*.74),-.044-L*.66+s*.0065*th(v)*(1-.7*u),le+ch*v,[.66*q*s,.75*s,0]]});
 // flukes
 for(const q of[1,-1])foil(3,12,8,(u,v,s)=>{const le=.905+.088*u**1.25,te=.985+.022*sin(min(1,u*1.25)*PI)*1-.0*u+.020*u*u-.018*exp(-u*9),ch=max(te-le,0)*sqrt(max(0,1-u**6));return[q*(.004+.125*u),s*.0068*th(v)*(1-.78*u),le+ch*v,[0,s,0]]});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('part',new T.Float32BufferAttribute(pt,3));g.setIndex(ix);return g}
let G_;
export function makeDolphin({V,SKYF,TONE,parent}){const u={pos:{value:new T.Vector3},hd:{value:0},rol:{value:0},len:{value:2.5},arc:{value:new T.Vector4(0,2.2,1.2,-1.05)},ph:{value:0},amp:{value:1},wl:{value:0},seed:{value:random()*9}};
 const m=new T.Mesh(G_??=geo(),new T.ShaderMaterial({uniforms:{...V,...u},toneMapped:false,side:T.DoubleSide,vertexShader:`attribute vec3 part;uniform vec3 off,pos;uniform float hd,rol,len,ph,amp;uniform vec4 arc;varying vec3 vP,vN,vW,vQ;
   // arc: how far the nose is past the top of its curve, how long the curve is, how high it rises, how deep it runs between breaths
   void main(){vec3 p=position,n=normal;vP=p;vQ=part;float z=p.z;p*=len;float x=arc.x-p.z,k=x/arc.y,g=exp(-k*k),y=arc.w+arc.z*g,sl=-2.*k/arc.y*arc.z*g;
    float w=smoothstep(.30,1.,z);w*=w;float b=amp*.105*len,q=ph-z*3.4;y+=b*w*sin(q)+amp*.008*len*sin(ph+1.6)*(1.-z);float dw=2.*smoothstep(.30,1.,z)*6.*(z-.3)/.7*(1.-(z-.3)/.7)/.7*step(.3,z);sl-=b/len*(dw*sin(q)-w*3.4*cos(q));
    float fl=smoothstep(.88,.97,z)*step(.5,part.x)*.0;float a=atan(sl)+fl,c=cos(a),s=sin(a);
    float cr=cos(rol),sr=sin(rol);p.xy=vec2(p.x*cr+p.y*sr,-p.x*sr+p.y*cr);n.xy=vec2(n.x*cr+n.y*sr,-n.x*sr+n.y*cr);
    vec3 P=vec3(p.x,y+p.y*c,p.z-.4*len+p.y*s);n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);
    c=cos(hd);s=sin(hd);P.xz=vec2(P.x*c-P.z*s,P.x*s+P.z*c);n.xz=vec2(n.x*c-n.z*s,n.x*s+n.z*c);vN=n;vW=P+pos-off;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`precision highp float;uniform vec3 off,sun,sunC,amb;uniform float hz,eye,t,seed,wl;varying vec3 vP,vN,vW,vQ;${SKYF}${TONE}float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
   void main(){vec3 n=normalize(vN),v=normalize(vW-vec3(0.,eye,0.));if(dot(n,v)>0.)n=-n;float y=vP.y,z=vP.z,wb=.02*vn(vec2(z*9.+seed,1.));vec3 cape=vec3(.050,.057,.067),fl=vec3(.130,.140,.155),be=vec3(.42,.40,.385);
    float back=smoothstep(.010,.042,y+wb-.030*smoothstep(.45,.75,z)-.012*smoothstep(.2,.05,z)),bel=smoothstep(-.028,-.058,y+wb+.020*smoothstep(.55,.85,z));vec3 c=mix(fl,cape,back);c=mix(c,be,bel*step(vQ.x,.5));if(vQ.x>.5)c=cape*.95;
    c*=.90+.18*vn(vec2(z*26.,atan(vP.x,vP.y)*5.)+seed);
    // old scratches from other dolphins
    for(int i=0;i<4;i++){float k=float(i)+seed*3.;vec2 o=vec2(.2+.5*h1(vec2(k,2.)),(h1(vec2(k,1.))-.35)*.09);float a=h1(vec2(k,3.))*1.4-.7;vec2 e=vec2(z,y)-o;e=vec2(e.x*cos(a)-e.y*sin(a),e.x*sin(a)+e.y*cos(a));e.y=abs(e.y+e.x*e.x*4.);c=mix(c,vec3(.19,.20,.21),smoothstep(.0013,.0003,e.y)*smoothstep(.05,.02,abs(e.x))*.35*step(vQ.x,.5));}
    if(vQ.x<.5){float mo=smoothstep(.0022,.0006,abs(y+.0195-.17*max(z-.045,0.)*max(z-.045,0.)*30.*.2))*step(z,.082);c*=1.-.65*mo;vec3 e=vec3(abs(vP.x)-.047,y+.0085,z-.090);float r=length(e);c=mix(c,cape*.7,smoothstep(.017,.008,r)*.6);c=mix(c,vec3(.004),smoothstep(.0050,.0036,r));float bh=length(vec2(vP.x*1.,(z-.098)*1.6));c=mix(c,vec3(.006),smoothstep(.0085,.005,bh)*step(.03,y));}
    // wet skin: sky in it, sun off it, water running down
    float run=vn(vec2(z*70.,y*14.-t*.8)+seed);n=normalize(n+vec3(0.,0.,1.)*(run-.5)*.10);float F=.03+.97*pow(1.-clamp(dot(n,-v),0.,1.),5.);vec3 k=c*(amb*(.60+.42*n.y)+amb*.12*(1.-n.y)+sunC*clamp(dot(n,sun)*.9+.1,0.,1.)*.36);vec3 r=reflect(v,n);r.y=abs(r.y)+.02;k+=skyAt(normalize(r),3.6)*F*(vQ.x>.5?.22:.62);vec3 h=normalize(sun-v);float nh=max(dot(n,h),0.);k+=sunC*(pow(nh,220.)*2.2+pow(nh,40.)*.05)*(.6+.8*run);
    // where the water slides off
    float d=vW.y-wl;float fo=smoothstep(.055+.05*run,.0,d)*(.45+.55*vn(vec2(z*40.,t*3.)));k=mix(k,(amb*.75+sunC*.24)*vec3(.95,.98,1.),clamp(fo,0.,.85));
    k=tone(k);float ds=length(vW);vec3 hc=skyAt(normalize(vec3(vW.x,ds*.018,vW.z)),4.5);k=mix(k,hc,1.-exp(-ds*hz));gl_FragColor=vec4(sqrt(max(k,0.)),1.);}`}));m.frustumCulled=false;m.visible=false;m.renderOrder=-5.5;parent.add(m);return{m,u}}
