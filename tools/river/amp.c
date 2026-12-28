// finer relief on the surveyed ground: gullies and ribs that run down the real slopes, broken by joints
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
#define M 6144
#define CL 3.f
static float *B,*O; static int n; 
static unsigned hs(int x,int y,unsigned s){unsigned h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static inline float r1(int x,int y,unsigned s){return (hs(x,y,s)&0xffffff)/16777216.f;}
static float vn(float x,float y,unsigned s){int i=floorf(x),j=floorf(y);float f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);float a=r1(i,j,s),b=r1(i+1,j,s),c=r1(i,j+1,s),d=r1(i+1,j+1,s);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g;}
static float SS(float a,float b,float x){float t=fminf(1,fmaxf(0,(x-a)/(b-a)));return t*t*(3-2*t);}
static float cub(float a,float b,float c,float d,float t){return b+.5f*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));}
static float base(float x,float y){int i=x,j=y;if(i<1)i=1;if(j<1)j=1;if(i>n-3)i=n-3;if(j>n-3)j=n-3;float f=x-i,g=y-j,r[4];for(int k=0;k<4;k++){const float*p=B+(j-1+k)*n+i-1;r[k]=cub(p[0],p[1],p[2],p[3],f);}return cub(r[0],r[1],r[2],r[3],g);}
// stripes along the slope, stitched together cell by cell: value and slope of the relief
static void gul(float x,float y,float dx,float dy,unsigned s,float*o){int I=floorf(x),J=floorf(y);float w=0,v=0,vx=0,vy=0;for(int a=-1;a<3;a++)for(int b=-1;b<3;b++){float px=x-(I+a)-.5f*(r1(I+a,J+b,s)-.5f)-.0f,py=y-(J+b)-.5f*(r1(I+a,J+b,s+1)-.5f),d=px*px+py*py,q=expf(-d*2.2f),m=(px*dx+py*dy)*6.2832f+6.2832f*0*r1(I+a,J+b,s+2);w+=q;v+=cosf(m)*q;vx-=sinf(m)*q*dx;vy-=sinf(m)*q*dy;}o[0]=v/w;o[1]=vx/w;o[2]=vy/w;}
static float ridge(float x,float y,int o,unsigned s){float a=.5,r=0,w=1;for(int i=0;i<o;i++){float n=1-fabsf(2*vn(x,y,s+i)-1);n*=n;n*=w;w=fminf(1,fmaxf(0,n*1.9f));r+=a*n;a*=.55f;float X=x*1.93f+y*.51f+7.1f,Y=y*1.93f-x*.51f+3.7f;x=X;y=Y;}return r;}
// faces: the lowest (or highest) of a handful of tilted planes, one to a cell
static float facet(float x,float y,unsigned s,int up){int I=floorf(x),J=floorf(y);float m=-9;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){int i=I+a,j=J+b;float dx=x-i-.1f-.8f*r1(i,j,s),dy=y-j-.1f-.8f*r1(i,j,s+1),q=(r1(i,j,s+2)-.5f)*.55f+dx*(r1(i,j,s+3)-.5f)*1.5f+dy*(r1(i,j,s+4)-.5f)*1.5f-(dx*dx+dy*dy)*.85f;if(q>m)m=q;}return up?m:-m;}
int main(int c,char**v){n=atoi(v[1]);float cell=atof(v[2]);B=malloc(4l*n*n);O=malloc(4l*M*M);FILE*f=fopen("teton/base.f32","rb");if(fread(B,4,(long)n*n,f)!=(long)n*n)return 1;fclose(f);
 #pragma omp parallel for schedule(dynamic,16)
 for(int j=0;j<M;j++)for(int i=0;i<M;i++){float X=(i-M/2)*CL,Y=(j-M/2)*CL,u=X/cell+n/2.f,w=Y/cell+n/2.f,h=base(u,w),e=1.2f;float gx=(base(u+e,w)-base(u-e,w))/(2*e*cell),gy=(base(u,w+e)-base(u,w-e))/(2*e*cell),sl=hypotf(gx,gy);
  float rk=SS(.42f,.85f,sl+.25f*(vn(X*.012f,Y*.012f,3)-.5f)),k=rk*(.55f+.45f*fminf(1.6f,sl)),A=0; float L=130,amp=.8f; float wx=X+14*(vn(X*.02f,Y*.02f,5)-.5f)*2,wy=Y+14*(vn(X*.02f+7,Y*.02f,6)-.5f)*2; float sx=gx,sy=gy;
  if(k>.01f)for(int o=0;o<6;o++){float g[3];float l=hypotf(sx,sy)+1e-4f,q=fminf(1.f,l*1.4f);float tx=-sy/l*q,ty=sx/l*q; // stripes run down the slope
    gul(wx/L,wy/L,tx,ty,31+o*7,g);float a=L*.080f*k*amp;float val=o<2?g[0]:(1-2*sqrtf(.5f-.5f*g[0]+1e-3f))*.8f;A+=val*a*.5f*(.7f+.6f*vn(X*.008f+o,Y*.008f,11));sx+=g[1]*a*3.1f/L*.8f;sy+=g[2]*a*3.1f/L*.8f;L*=.54f;amp*=.95f;}
  // joints: near-vertical walls broken into steps and blocks along two sets of cracks
  {float n1=vn(X*.017f,Y*.017f,41),st=23.f,z=h+A+75*(n1-.5f)+30*(vn(X*.05f,Y*.05f,42)-.5f)+.34f*X-.22f*Y,t=z/st,fr=t-floorf(t);float cl=SS(.9f,1.7f,sl)*rk;A+=(SS(.18f,.62f,fr)-fr)*st*.34f*cl*SS(.35f,.65f,vn(X*.006f,Y*.006f,46));float t2=(z*1.0f+9*vn(X*.09f,Y*.09f,44))/7.3f,f2=t2-floorf(t2);A+=(SS(.2f,.6f,f2)-f2)*7.3f*.28f*cl;}
  {float l=hypotf(gx,gy)+1e-4f,ux=gx/l,uy=gy/l; // blocks: flat faces that meet at cracks and edges, at five sizes, drawn out down the fall line
    float bs[5]={95,44,20,9.5,5.2},am[5]={.30f,.30f,.27f,.24f,.20f},wsl=fminf(1.35f,.25f+.62f*sl);for(int o=0;o<5;o++)A+=rk*wsl*bs[o]*am[o]*facet(X/bs[o]+.35f*(vn(X*2.1f/bs[o],Y*2.1f/bs[o],90+o)-.5f),Y/bs[o]+.35f*(vn(X*2.1f/bs[o]+5,Y*2.1f/bs[o],95+o)-.5f),101+o*9,o&1);}
  A+=(1-rk)*1.6f*(vn(X*.05f,Y*.05f,53)-.5f);
  O[(long)j*M+i]=h+A;}
 f=fopen("teton/amp.f32","wb");fwrite(O,4,(long)M*M,f);fclose(f);return 0;}
