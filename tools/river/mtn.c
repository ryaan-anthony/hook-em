// The range around the valley: ridged peaks worn by water, snow above, spires of forest below. Rendered once as a ring you can stand inside.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
#define N 2048
static float H[N*N],T0[N*N]; static const float CELL=9.f; // 18 km across
static unsigned hs(int x,int y,unsigned s){unsigned h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float r1(int x,int y,unsigned s){return (hs(x,y,s)&0xffffff)/16777216.f;}
static float vn(float x,float y,unsigned s){int i=floorf(x),j=floorf(y);float f=x-i,g=y-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10);float a=r1(i,j,s),b=r1(i+1,j,s),c=r1(i,j+1,s),d=r1(i+1,j+1,s);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g;}
static float SS(float a,float b,float x){float t=fminf(1,fmaxf(0,(x-a)/(b-a)));return t*t*(3-2*t);}
static float ridge(float x,float y,int o,unsigned s){float a=.5,r=0,w=1;for(int i=0;i<o;i++){float n=1-fabsf(2*vn(x,y,s+i)-1);n*=n;n*=w;w=fminf(1,fmaxf(0,n*1.9f));r+=a*n;a*=.5f;float X=x*1.99f+y*.31f+7.1f,Y=y*1.99f-x*.31f+3.7f;x=X;y=Y;}return r;}
static float at(const float*G,float x,float y){x=x/CELL+N/2;y=y/CELL+N/2;if(x<1||y<1||x>N-3||y>N-3)return -50;int i=x,j=y;float f=x-i,g=y-j;const float*p=G+j*N+i;return (p[0]*(1-f)+p[1]*f)*(1-g)+(p[N]*(1-f)+p[N+1]*f)*g;}
static float cub(float a,float b,float c,float d,float t){return b+.5f*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));}
static float atc(const float*G,float x,float y){x=x/CELL+N/2;y=y/CELL+N/2;if(x<2||y<2||x>N-4||y>N-4)return -50;int i=x,j=y;float f=x-i,g=y-j,r[4];for(int k=0;k<4;k++){const float*p=G+(j-1+k)*N+i-1;r[k]=cub(p[0],p[1],p[2],p[3],f);}return cub(r[0],r[1],r[2],r[3],g);}
// valley axis in metres: x east (downstream), y north (across, away from you)
static float axis(float x){ // where the river runs
 float a=0; if(x<-34){float d=x+34;a=.0052f*d*d/(1+.0035f*fabsf(d));} if(x>34){float d=x-34;a=-.0062f*d*d/(1+.004f*d);} return a+12;}
static float BL[N*N];
static float fine(float x,float y,float k){float a=ridge(x*.0125f+y*.004f,y*.0125f-x*.004f,5,91)-.42f,b=ridge(x*.045f,y*.045f,4,77)-.42f,c=vn(x*.21f,y*.21f,55)-.5f;return k*(20.f*a+4.5f*b+1.4f*c);}
static float rk(float slope){return SS(.35f,.95f,slope);}
int main(int c,char**v){ int W=atoi(v[1]),Ht=atoi(v[2]),SSA=atoi(v[3]); float e0=atof(v[4]),e1=atof(v[5]);
 #pragma omp parallel for schedule(dynamic,16)
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=(i-N/2)*CELL,y=(j-N/2)*CELL; float wx=x+420*(vn(x*.0007f,y*.0007f,5)-.5f)*2,wy=y+420*(vn(x*.0007f+9,y*.0007f,6)-.5f)*2; float ax=fminf(fabsf(y-axis(x))*(x<-60?.86f:.93f),1e5f); if(x>200)ax*=.9f;
  float up=SS(120,2600,ax),far=SS(1500,5200,hypotf(x,y)); float m=ridge(wx*.00030f,wy*.00030f,9,11); float h=up*(330+1750*m*(.55f+.45f*far))+SS(25,420,ax)*95*(.5f+vn(x*.004f,y*.004f,3)); 
  // the big one, at the head of the valley
  {float dx=(x+3650),dy=(y-1900),d=hypotf(dx,dy*1.15f); h+=1080*expf(-powf(d/1150,1.5f))*(.62f+.75f*ridge(wx*.0008f,wy*.0008f,6,41));} {float dx=(x+1500),dy=(y-4300),d=hypotf(dx,dy); h+=620*expf(-powf(d/1300,1.6f))*(.6f+.7f*ridge(wx*.0009f,wy*.0009f,6,43));}
  h-= (x>0? .012f*x : .0f); H[j*N+i]=h;}
 // stream-power wearing with sediment sliding: a few hundred thousand drops
 int ND=1400000; unsigned long sd=88172645463325252UL; 
 for(int d=0;d<ND;d++){ sd^=sd<<13;sd^=sd>>7;sd^=sd<<17; float px=8+(sd%1000003)/1000003.f*(N-18); sd^=sd<<13;sd^=sd>>7;sd^=sd<<17; float py=8+(sd%1000003)/1000003.f*(N-18),vx=0,vy=0,w=1,s=0,sp=1;
  for(int k=0;k<70;k++){int i=px,j=py;if(i<2||j<2||i>N-4||j>N-4)break;float f=px-i,g=py-j;float*p=H+j*N+i;float gx=(p[1]-p[0])*(1-g)+(p[N+1]-p[N])*g,gy=(p[N]-p[0])*(1-f)+(p[N+1]-p[1])*f,h0=(p[0]*(1-f)+p[1]*f)*(1-g)+(p[N]*(1-f)+p[N+1]*f)*g; vx=vx*.12f-gx;vy=vy*.12f-gy;float l=hypotf(vx,vy);if(l<1e-4f)break;vx/=l;vy/=l;float nxp=px+vx,nyp=py+vy;int i2=nxp,j2=nyp;if(i2<2||j2<2||i2>N-4||j2>N-4)break;float f2=nxp-i2,g2=nyp-j2;float*q=H+j2*N+i2;float h1=(q[0]*(1-f2)+q[1]*f2)*(1-g2)+(q[N]*(1-f2)+q[N+1]*f2)*g2,dh=h1-h0;float cap=fmaxf(-dh,.05f)*sp*w*2.2f; 
   if(s>cap||dh>0){float de=dh>0?fminf(dh,s):(s-cap)*.12f;s-=de;p[0]+=de*(1-f)*(1-g);p[1]+=de*f*(1-g);p[N]+=de*(1-f)*g;p[N+1]+=de*f*g;}else{float er=fminf((cap-s)*.16f,-dh*.7f);s+=er;p[0]-=er*(1-f)*(1-g);p[1]-=er*f*(1-g);p[N]-=er*(1-f)*g;p[N+1]-=er*f*g;}
   sp=sqrtf(fmaxf(.1f,sp*sp-dh*.35f));if(sp>7)sp=7;w*=.985f;px=nxp;py=nyp;}}
 {memcpy(BL,H,sizeof H);for(int it=0;it<14;it++){memcpy(T0,BL,sizeof H);
 #pragma omp parallel for
 for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++)BL[j*N+i]=.2f*(T0[j*N+i]+T0[j*N+i-1]+T0[j*N+i+1]+T0[(j-1)*N+i]+T0[(j+1)*N+i]);}}
 // three suns: bearing (clockwise from north=across), height
 float sun[3][2]={{atof(v[6]),atof(v[7])},{atof(v[8]),atof(v[9])},{atof(v[10]),atof(v[11])}},SD[3][3]; for(int k=0;k<3;k++){float a=sun[k][0]*M_PI/180,e=sun[k][1]*M_PI/180;SD[k][0]=sinf(a)*cosf(e);SD[k][1]=cosf(a)*cosf(e);SD[k][2]=sinf(e);}
 // shade and sky-visibility maps
 static float sh[3][N*N],ao[N*N];
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=(i-N/2)*CELL,y=(j-N/2)*CELL,z=H[j*N+i]+4;for(int k=0;k<3;k++){float mn=1;float t=CELL*1.2f;while(t<6500){float X=x+SD[k][0]*t,Y=y+SD[k][1]*t,Z=z+SD[k][2]*t;if(Z>3300)break;float d=Z-at(H,X,Y);float q=d/(t*.022f)+.5f;if(q<mn)mn=q;if(mn<=0){mn=0;break;}t+=fmaxf(CELL*.9f,fminf(d*.55f,160));}sh[k][j*N+i]=mn<0?0:mn;}
  float o=0;for(int a=0;a<12;a++){float A=a*M_PI/6,mx=0;for(int s=1;s<9;s++){float t=CELL*powf(1.75f,s)*.8f;float q=(at(H,x+cosf(A)*t,y+sinf(A)*t)-z)/t;if(q>mx)mx=q;}o+=1-sinf(atanf(mx));}ao[j*N+i]=o/12;}
 unsigned char*C=calloc(W*Ht,4),*L=calloc(W*Ht,4); float eye=1.8f;
 #pragma omp parallel for schedule(dynamic,8)
 for(int px=0;px<W;px++)for(int py=0;py<Ht;py++){ float A=0,cr=0,cg=0,cb=0,l0=0,l1=0,l2=0,ds=0; for(int s=0;s<SSA;s++){ unsigned q=hs(px,py,900+s); float jx=((s*2654435769u>>8)&0xffff)/65536.f,jy=(s+.5f)/SSA; (void)q; float az=((px+jx)/W*2-1)*M_PI,el=(e1+(e0-e1)*(py+jy)/Ht)*M_PI/180; float dx=sinf(az),dy=cosf(az),tn=tanf(el); 
   float t=430,pt=70,hz=0; int under=1.8f+tn*t<at(H,dx*t,dy*t)+3; int hit=0; float X,Y,Z; while(t<9000){X=dx*t;Y=dy*t;Z=eye+tn*t;float h=at(H,X,Y); float top=34; if(Z<h+top){ // near the ground: forest spires count as height
       float slope=0; {float a=at(H,X+9,Y)-at(H,X-9,Y),b=at(H,X,Y+9)-at(H,X,Y-9);slope=hypotf(a,b)/18;} float hh=h+fine(X,Y,rk(slope))*SS(200,900,t);
       float fo=SS(980,700,h+190*(vn(X*.0021f,Y*.0021f,8)-.5f)*2)*SS(1.15f,.72f,slope+.5f*(vn(X*.006f,Y*.006f,17)-.5f)); float best=hh,wh=0; if(fo>.02f){float g=6.2f+t*.0004f;int ci=floorf(X/g),cj=floorf(Y/g);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){int I=ci+a,J=cj+b;if(r1(I,J,1)>fo*1.05f)continue;float tx=(I+.5f+.7f*(r1(I,J,2)-.5f))*g,ty=(J+.5f+.7f*(r1(I,J,3)-.5f))*g,H_=(11+13*r1(I,J,4))*(.55f+.45f*fo),R=H_*.155f+.35f,dd=hypotf(X-tx,Y-ty);if(dd<R){float z2=h+H_*(1-dd/R)+fminf(3.f,H_*.22f)*(vn(X*2.6f,Y*2.6f,61)+.6f*vn(X*6.1f,Y*6.1f,62)-.85f);if(z2>best){best=z2;wh=1+r1(I,J,5);}}}}
       if(Z<best){hit=1;hz=wh;break;} }
     float d=Z-h; pt=t; t+=fmaxf(d>38?(d-34)*.45f:0,1.1f+t*.0011f); }
   if(!hit)continue; if(under)hz=1.25f; A+=1; float h=at(H,X,Y); float s0;{float a=at(H,X+9,Y)-at(H,X-9,Y),b=at(H,X,Y+9)-at(H,X,Y-9);s0=hypotf(a,b)/18;} float kk=rk(s0)*1.15f,e=1.6f+t*.0009f; float a=(atc(H,X+e,Y)+fine(X+e,Y,kk))-(atc(H,X-e,Y)+fine(X-e,Y,kk)),b=(atc(H,X,Y+e)+fine(X,Y+e,kk))-(atc(H,X,Y-e)+fine(X,Y-e,kk)); float conc=at(BL,X,Y)-h; float nx=-a/(2*e),ny=-b/(2*e),nz=1; float k=1/sqrtf(nx*nx+ny*ny+1);nx*=k;ny*=k;nz*=k; float slope=sqrtf(1-nz*nz)/nz;
   float r,g,bl,rf=0,n1=vn(X*.05f,Y*.05f+Z*.03f,21),n2=vn(X*.011f,Y*.011f,22),ban=.5f+.5f*sinf((Z*.045f+X*.004f+3*n2)*6.283f*.5f); // rock with faint beds
   {float n3=vn(X*.13f+Z*.05f,Y*.13f,29);r=.105f+.085f*n1+.045f*ban+.05f*n3;g=.098f+.078f*n1+.040f*ban+.047f*n3;bl=.094f+.074f*n1+.032f*ban+.045f*n3;} float sc=SS(.95f,.45f,slope)*SS(650,900,h); r+=(.24f-r)*sc*.6f;g+=(.225f-g)*sc*.6f;bl+=(.21f-bl)*sc*.6f; float md=SS(.75f,.35f,slope)*SS(1250,900,h)*SS(.35f,.6f,n2+.25f*n1); r+=(.155f-r)*md;g+=(.185f-g)*md;bl+=(.075f-bl)*md;
   float line=h+230*(n2-.5f)*2+190*(ny*.8f-nx*.1f)+70*(n1-.5f)+15.f*fminf(conc,22); float sn=SS(900,1150,line)*SS(2.35f,1.25f,s0*.45f+slope*.55f+.6f*(n1-.5f)-fmaxf(0,conc)*.07f); float gl=SS(4.f,11.f,conc)*SS(760,960,h+120*(n2-.5f))*SS(2.4f,1.2f,s0)*SS(.25f,.5f,n1+.35f*ny); sn=fmaxf(sn,gl); r+=(.88f-r)*sn;g+=(.90f-g)*sn;bl+=(.94f-bl)*sn;
   if(hz>0){float u=hz-1; float asp=SS(.93f,.97f,u)*SS(620,420,h); r=.030f+.030f*u;g=.056f+.040f*u;bl=.032f+.016f*u; r+=(.20f-r)*asp;g+=(.19f-g)*asp;bl+=(.05f-bl)*asp;
     float vx=-dx,vy=-dy; nx=nx*.25f+vx*.55f+ (u-.5f)*.5f*vy;ny=ny*.25f+vy*.55f-(u-.5f)*.5f*vx;nz=.62f;k=1/sqrtf(nx*nx+ny*ny+nz*nz);nx*=k;ny*=k;nz*=k; rf=fminf(1,fmaxf(0,(Z-h)/16)); }
   float O=at(ao,X,Y); float am=O*(.55f+.45f*nz); if(hz>0)am*=.35f+.75f*rf; float D[3]; for(int s2=0;s2<3;s2++){float dl=nx*SD[s2][0]+ny*SD[s2][1]+nz*SD[s2][2]; if(hz>0)dl=dl*.6f+.22f; {float q=(X*0+at(sh[s2],X,Y));D[s2]=fmaxf(0,dl)*q;} if(hz>0)D[s2]*=.35f+.75f*rf; if(sn>.1f)D[s2]*=1;}
   // colour carries its own sky light; the three suns ride separately
   cr+=r*am;cg+=g*am;cb+=bl*am; float q3=1/fmaxf(am,.05f); l0+=D[0]*q3;l1+=D[1]*q3;l2+=D[2]*q3; ds+=t; (void)pt;}
  float n=A>0?1/A:0; unsigned char*o=C+(py*W+px)*4,*l=L+(py*W+px)*4; o[0]=255*sqrtf(fminf(1,cr*n));o[1]=255*sqrtf(fminf(1,cg*n));o[2]=255*sqrtf(fminf(1,cb*n));o[3]=255*A/SSA; l[0]=255*sqrtf(fminf(1,l0*n/3));l[1]=255*sqrtf(fminf(1,l1*n/3));l[2]=255*sqrtf(fminf(1,l2*n/3)); l[3]=A>0?255*sqrtf(fminf(1,ds*n/9000)):255; }
 FILE*f=fopen("mtn_c.raw","wb");fwrite(C,4,W*Ht,f);fclose(f);f=fopen("mtn_l.raw","wb");fwrite(L,4,W*Ht,f);fclose(f);f=fopen("mtn_h.f32","wb");fwrite(H,4,N*N,f);fclose(f);return 0;}
