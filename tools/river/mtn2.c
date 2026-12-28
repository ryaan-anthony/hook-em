// The range around the valley: the real Tetons (USGS survey, public domain) with finer relief (amp.c), snow, scree, forest. Rendered once as a ring you can stand inside.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
#define N 6144
static float H[N*N],T0[N*N]; static const float CELL=3.f; // 18 km across, real ground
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
static float BL[N*N],B2[N*N];
static float fine(float x,float y,float k){float b=ridge(x*.11f,y*.11f,3,77)-.42f,c=vn(x*.42f,y*.42f,55)-.5f;return k*(1.1f*b+.5f*c);}
static float rk(float slope){return SS(.35f,.95f,slope);}
// broken rock: which block a point is on, and how near the crack it is
static unsigned h3(int x,int y,int z,unsigned s){return hs(x+z*7919,y-z*104729,s);}
static void blk(float x,float y,float z,unsigned s,float*o){int I=floorf(x),J=floorf(y),K=floorf(z);float f1=9,f2=9;unsigned id=0;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){unsigned h=h3(I+a,J+b,K+c,s);float dx=I+a+(h&1023)/1023.f-x,dy=J+b+((h>>10)&1023)/1023.f-y,dz=K+c+((h>>20)&1023)/1023.f-z,d=dx*dx+dy*dy+dz*dz;if(d<f1){f2=f1;f1=d;id=h;}else if(d<f2)f2=d;}id=(id^(id>>15))*2246822519u;id^=id>>13;o[0]=(id&1023)/1023.f-.5f;o[1]=((id>>10)&1023)/1023.f-.5f;o[2]=((id>>20)&1023)/1023.f-.5f;o[3]=sqrtf(f2)-sqrtf(f1);}
int main(int c,char**v){ int W=atoi(v[1]),Ht=atoi(v[2]),SSA=atoi(v[3]); float e0=atof(v[4]),e1=atof(v[5]);
 {FILE*f=fopen("teton/amp.f32","rb");if(fread(H,4,(long)N*N,f)!=(long)N*N)return 1;fclose(f);}
 float PX=atof(v[12]),PY=atof(v[13]),RO=atof(v[14])*M_PI/180,EYE=atof(v[15]),VS=atof(v[16]); {float g=1e9;for(int a=-20;a<21;a++)for(int b=-20;b<21;b++)g=fminf(g,at(H,PX+a*5,PY+b*5));fprintf(stderr,"floor %.0f\n",g);for(long k=0;k<(long)N*N;k++)H[k]=(H[k]-g)*VS;}
 {memcpy(BL,H,sizeof H);for(int it=0;it<40;it++){memcpy(T0,BL,sizeof H);
 #pragma omp parallel for
 for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++)BL[j*N+i]=.2f*(T0[j*N+i]+T0[j*N+i-1]+T0[j*N+i+1]+T0[(j-1)*N+i]+T0[(j+1)*N+i]);if(it==3)memcpy(B2,BL,sizeof H);}}
 float COSN=cosf(0),SINN=sinf(0);
 // three suns: bearing (clockwise from north=across), height
 float sun[3][2]={{atof(v[6]),atof(v[7])},{atof(v[8]),atof(v[9])},{atof(v[10]),atof(v[11])}},SD[3][3]; for(int k=0;k<3;k++){float a=sun[k][0]*M_PI/180+RO,e=sun[k][1]*M_PI/180;SD[k][0]=sinf(a)*cosf(e);SD[k][1]=cosf(a)*cosf(e);SD[k][2]=sinf(e);}
 // shade and sky-visibility maps
 static float sh[3][N*N],ao[N*N];
 int SK=getenv("SK")?atoi(getenv("SK")):1;
 #pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<N;j+=SK)for(int i=0;i<N;i+=SK){float x=(i-N/2)*CELL,y=(j-N/2)*CELL,z=H[j*N+i]+4;for(int k=0;k<3;k++){float mn=1;float t=CELL*2.2f;while(t<6500){float X=x+SD[k][0]*t,Y=y+SD[k][1]*t,Z=z+SD[k][2]*t;if(Z>2300)break;float d=Z-at(H,X,Y);float q=d/(t*.022f)+.5f;if(q<mn)mn=q;if(mn<=0){mn=0;break;}t+=fmaxf(CELL*1.5f,fminf(d*.55f,160));}sh[k][j*N+i]=mn<0?0:mn;}
  float o=0;for(int a=0;a<12;a++){float A=a*M_PI/6,mx=0;for(int s=1;s<9;s++){float t=6.f*powf(1.8f,s)*.8f;float q=(at(H,x+cosf(A)*t,y+sinf(A)*t)-z)/t;if(q>mx)mx=q;}o+=1-sinf(atanf(mx));}ao[j*N+i]=o/12;for(int b=0;b<SK;b++)for(int a=0;a<SK;a++)if(j+b<N&&i+a<N){for(int k=0;k<3;k++)sh[k][(j+b)*N+i+a]=sh[k][j*N+i];ao[(j+b)*N+i+a]=ao[j*N+i];}}
 unsigned char*C=calloc(W*Ht,4),*L=calloc(W*Ht,4); float eye=EYE;
 #pragma omp parallel for schedule(dynamic,8)
 for(int px=0;px<W;px++)for(int py=0;py<Ht;py++){ float A=0,cr=0,cg=0,cb=0,l0=0,l1=0,l2=0,ds=0; for(int s=0;s<SSA;s++){ unsigned q=hs(px,py,900+s); float jx=((s*2654435769u>>8)&0xffff)/65536.f,jy=(s+.5f)/SSA; (void)q; float az=((px+jx)/W*2-1)*M_PI,el=(e1+(e0-e1)*(py+jy)/Ht)*M_PI/180; float dx=sinf(az+RO),dy=cosf(az+RO),tn=tanf(el); 
   float t=230,pt=70,hz=0; int under=eye+tn*t<at(H,PX+dx*t,PY+dy*t)+3; int hit=0; float X,Y,Z; while(t<11000){X=PX+dx*t;Y=PY+dy*t;Z=eye+tn*t;float h=at(H,X,Y); float top=34; if(Z<h+top){ // near the ground: forest spires count as height
       float slope=0; {float a=at(H,X+9,Y)-at(H,X-9,Y),b=at(H,X,Y+9)-at(H,X,Y-9);slope=hypotf(a,b)/18;} float hh=h+fine(X,Y,rk(slope))*SS(200,900,t);
       float fo=SS(860,430,h+260*(vn(X*.0021f,Y*.0021f,8)-.5f)*2)*SS(1.25f,.80f,slope+.6f*(vn(X*.006f,Y*.006f,17)-.5f))*SS(.14f,.34f,vn(X*.011f,Y*.011f,19)+.75f*SS(760,300,h)); fo*=SS(-16,-6,at(BL,X,Y)-h); float best=hh,wh=0; if(fo>.02f){float g=5.2f+t*.0004f;int ci=floorf(X/g),cj=floorf(Y/g);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){int I=ci+a,J=cj+b;if(r1(I,J,1)>fo*1.05f)continue;float tx=(I+.5f+.7f*(r1(I,J,2)-.5f))*g,ty=(J+.5f+.7f*(r1(I,J,3)-.5f))*g,H_=(8+12*r1(I,J,4))*(.55f+.45f*fo),R=H_*.155f+.35f,dd=hypotf(X-tx,Y-ty);if(dd<R){float z2=h+H_*(1-dd/R)+fminf(3.f,H_*.22f)*(vn(X*2.6f,Y*2.6f,61)+.6f*vn(X*6.1f,Y*6.1f,62)-.85f);if(z2>best){best=z2;wh=1+r1(I,J,5);}}}}
       if(Z<best){hit=1;hz=wh;if(wh==0){float lo=pt,hi=t,kk=rk(slope);for(int q=0;q<7;q++){float m=.5f*(lo+hi),A_=PX+dx*m,B_=PY+dy*m;if(eye+tn*m<at(H,A_,B_)+fine(A_,B_,kk)*SS(200,900,m))hi=m;else lo=m;}t=hi;X=PX+dx*t;Y=PY+dy*t;Z=eye+tn*t;}break;} }
     float d=Z-h; pt=t; t+=fmaxf(d>38?(d-34)*.42f:0,1.0f+t*.0008f); }
   if(!hit)continue; if(under)hz=1.25f; A+=1; float h=at(H,X,Y); float s0;{float a=at(H,X+9,Y)-at(H,X-9,Y),b=at(H,X,Y+9)-at(H,X,Y-9);s0=hypotf(a,b)/18;} float kk=rk(s0)*1.15f,e=1.3f+t*.0005f; float a=(atc(H,X+e,Y)+fine(X+e,Y,kk))-(atc(H,X-e,Y)+fine(X-e,Y,kk)),b=(atc(H,X,Y+e)+fine(X,Y+e,kk))-(atc(H,X,Y-e)+fine(X,Y-e,kk)); float conc=at(BL,X,Y)-h; float nx=-a/(2*e),ny=-b/(2*e),nz=1; float k=1/sqrtf(nx*nx+ny*ny+1);nx*=k;ny*=k;nz*=k; float slope=sqrtf(1-nz*nz)/nz;
   float alb=1; if(hz<=0||under){float rkk=SS(.55f,1.05f,s0+.3f*(vn(X*.02f,Y*.02f,35)-.5f)),sz[4]={52,21,8.5f,3.6f};float w1=vn(X*.045f,Y*.045f+Z*.02f,36)-.5f,w2=vn(X*.045f+9,Z*.04f,37)-.5f;for(int o=0;o<4;o++){float vis=SS(.45f,1.6f,sz[o]/(t*.00105f+.3f)*.35f);if(vis<=0||rkk<=0)continue;float q[4],S_=sz[o];blk((X+w1*22)/S_,(Y+w2*22)/S_,(Z+w1*12+.25f*X)/(S_*1.75f),300+o,q);float am=rkk*vis*(o<2?.62f:.85f);nx+=q[0]*am;ny+=q[1]*am;nz=fmaxf(.05f,nz+q[2]*am*.9f);alb*=1+(q[0]+q[1])*.22f*am;float cw=.10f+.05f/S_;alb*=1-.50f*am*SS(cw,0,q[3])*SS(.35f,.6f,vn(X/S_*.6f,Z/S_*.6f,340+o));}float k2=1/sqrtf(nx*nx+ny*ny+nz*nz);nx*=k2;ny*=k2;nz*=k2;}
   float r,g,bl,rf=0,n1=vn(X*.05f,Y*.05f+Z*.03f,21),n2=vn(X*.011f,Y*.011f,22),n3=vn(X*.13f+Z*.05f,Y*.13f,29),n4=vn(X*.0035f+4,Y*.0035f,23),cs=at(B2,X,Y)-h; // grey gneiss and pale granite, stained, darker where water runs
   {float v0=.150f+.075f*n1+.05f*n3+.05f*(n4-.5f),w=SS(.35f,.7f,n4+.3f*(n1-.5f));r=v0*(1.00f+.13f*w);g=v0*(.965f+.02f*w);bl=v0*(.93f-.10f*w); float st=SS(.52f,.80f,vn((X*ny-Y*nx)*.10f/fmaxf(.2f,hypotf(nx,ny)),Z*.010f,33))*SS(1.1f,2.f,slope);float q=1-.42f*st;r*=q;g*=q;bl*=q*1.02f; float dk=1-.55f*SS(.3f,2.4f,cs);r*=dk;g*=dk;bl*=dk; float lk=1+.38f*SS(.3f,2.4f,-cs);r*=lk;g*=lk;bl*=lk;}
   r*=alb;g*=alb;bl*=alb;
   float sc=SS(.98f,.66f,s0)*SS(.30f,.52f,s0)*SS(330,650,h); {float v0=(.165f+.06f*n3+.05f*n1)*(.72f+.56f*r1((int)floorf(X/2.2f),(int)floorf(Y/2.2f),71))*(.8f+.4f*vn(X*.35f,Y*.35f,72));r+=(v0*1.03f-r)*sc*.8f;g+=(v0*.985f-g)*sc*.8f;bl+=(v0*.93f-bl)*sc*.8f;} float md=SS(.80f,.42f,s0)*SS(1300,900,h)*SS(.30f,.62f,n2+.35f*(n1-.5f)+.25f*SS(900,300,h)); r+=(.105f+.03f*n3-r)*md;g+=(.125f+.03f*n3-g)*md;bl+=(.048f-bl)*md;
   float line=h+260*(n2-.5f)*2+230*(ny*COSN-nx*SINN)+60*(n1-.5f)+17.f*fminf(conc,24); float sn=SS(640,1060,line)*SS(1.75f,1.0f,s0*.6f+slope*.4f+.7f*(n1-.5f)-fmaxf(0,conc)*.06f-.10f*cs); float gl=SS(2.2f,6.5f,conc+1.2f*cs)*SS(280,640,h+200*(n2-.5f))*SS(2.1f,1.2f,s0)*SS(.26f,.42f,n1*.7f+n2*.3f); float lg=SS(1.1f,.6f,slope)*SS(1.2f,1.9f,s0)*SS(760,1200,h)*SS(.42f,.56f,n1); sn=fmaxf(sn,fmaxf(gl,lg*.9f)); r+=(.86f-r)*sn;g+=(.885f-g)*sn;bl+=(.93f-bl)*sn;
   if(hz>0){float u=hz-1; float asp=SS(.975f,.99f,u)*SS(460,280,h); r=.030f+.030f*u;g=.056f+.040f*u;bl=.032f+.016f*u; r+=(.115f-r)*asp;g+=(.125f-g)*asp;bl+=(.05f-bl)*asp;
     {float q=.45f+.75f*vn(X*1.9f+Y*1.1f,Z*1.25f,65)+.35f*vn(X*4.1f-Y*3.f,Z*3.1f,66);r*=q;g*=q;bl*=q;} float vx=-dx,vy=-dy; nx=nx*.25f+vx*.55f+ (u-.5f)*.5f*vy;ny=ny*.25f+vy*.55f-(u-.5f)*.5f*vx;nz=.62f;k=1/sqrtf(nx*nx+ny*ny+nz*nz);nx*=k;ny*=k;nz*=k; rf=fminf(1,fmaxf(0,(Z-h)/16)); }
   float O=at(ao,X,Y); float am=O*(.55f+.45f*nz); if(hz>0)am*=.35f+.75f*rf; float D[3]; for(int s2=0;s2<3;s2++){float dl=nx*SD[s2][0]+ny*SD[s2][1]+nz*SD[s2][2]; if(hz>0)dl=dl*.6f+.22f; {float q=(X*0+at(sh[s2],X,Y));D[s2]=fmaxf(0,dl)*q;} if(hz>0)D[s2]*=.35f+.75f*rf; if(sn>.1f)D[s2]*=1;}
   // colour carries its own sky light; the three suns ride separately
   cr+=r*am;cg+=g*am;cb+=bl*am; float q3=1/fmaxf(am,.05f); l0+=D[0]*q3;l1+=D[1]*q3;l2+=D[2]*q3; ds+=t; (void)pt;}
  float n=A>0?1/A:0; unsigned char*o=C+(py*W+px)*4,*l=L+(py*W+px)*4; o[0]=255*sqrtf(fminf(1,cr*n));o[1]=255*sqrtf(fminf(1,cg*n));o[2]=255*sqrtf(fminf(1,cb*n));o[3]=255*A/SSA; l[0]=255*sqrtf(fminf(1,l0*n/3));l[1]=255*sqrtf(fminf(1,l1*n/3));l[2]=255*sqrtf(fminf(1,l2*n/3)); l[3]=A>0?255*sqrtf(fminf(1,ds*n/9000)):255; }
 FILE*f=fopen("mtn_c.raw","wb");fwrite(C,4,W*Ht,f);fclose(f);f=fopen("mtn_l.raw","wb");fwrite(L,4,W*Ht,f);fclose(f);f=fopen("mtn_h.f32","wb");fwrite(H,4,N*N,f);fclose(f);return 0;}
