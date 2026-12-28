// shallow-water flow over the real bed: HLL fluxes, wet/dry fronts, hydrostatic reconstruction, a little friction and eddy viscosity
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
#define NX 1100
#define NS 200
#define ID(j,i) ((j)*NX+(i))
static float z[NX*NS],h[NX*NS],hu[NX*NS],hv[NX*NS],nh[NX*NS],nu[NX*NS],nv[NX*NS]; static double sh[NX*NS],su[NX*NS],sv[NX*NS],se[NX*NS],sk[NX*NS];
static inline float SS(float a,float b,float x){float t=fminf(1,fmaxf(0,(x-a)/(b-a)));return t*t*(3-2*t);}
static const float D=.2f,g=9.81f;
static inline void hll(float hl,float ul,float vl,float hr,float ur,float vr,float*F){ if(hl<1e-4f&&hr<1e-4f){F[0]=F[1]=F[2]=0;return;} float cl=sqrtf(g*hl),cr=sqrtf(g*hr),us=.5f*(ul+ur)+cl-cr,cs=.5f*(cl+cr)+.25f*(ul-ur),sl=hl<1e-4f?ur-2*cr:fminf(ul-cl,us-cs),sr=hr<1e-4f?ul+2*cl:fmaxf(ur+cr,us+cs); float a0=hl*ul,a1=a0*ul+.5f*g*hl*hl,b0=hr*ur,b1=b0*ur+.5f*g*hr*hr; if(sl>=0){F[0]=a0;F[1]=a1;}else if(sr<=0){F[0]=b0;F[1]=b1;}else{float k=1/(sr-sl);F[0]=(sr*a0-sl*b0+sl*sr*(hr-hl))*k;F[1]=(sr*a1-sl*b1+sl*sr*(b0-a0))*k;} F[2]=F[0]>0?F[0]*vl:F[0]*vr; }
int main(int c,char**v){ float Q=atof(v[1]),T=atof(v[2]); FILE*f=fopen("bed.f32","rb"); if(fread(z,4,NX*NS,f)!=NX*NS)return 1; fclose(f);
 for(int j=0;j<NS;j++)for(int i=0;i<NX;i++){
   float x=-130+(i+.5f)*D,e=2.35f*(1-SS(-75,-26,x))+1.6f*(1-SS(-128,-78,x))-.44f*SS(-26,30,x)-.95f*SS(16,52,x)-.8f*SS(54,86,x); h[ID(j,i)]=fmaxf(0,e-z[ID(j,i)]); hu[ID(j,i)]=h[ID(j,i)]*1.f;}
 double t=0,ta=0; int n=0; while(t<T){ float sm=1e-3f;
  #pragma omp parallel for reduction(max:sm)
  for(int k=0;k<NX*NS;k++) if(h[k]>1e-3f){float u=fabsf(hu[k]/h[k]),w=fabsf(hv[k]/h[k]),s=fmaxf(u,w)+sqrtf(g*h[k]); if(s>sm)sm=s;}
  float dt=.42f*D/sm; if(dt>.03f)dt=.03f;
  // inflow: steady discharge spread over the upstream section; outflow: free
  float A=0; for(int j=0;j<NS;j++)A+=powf(h[ID(j,2)],1.667f)*D; for(int j=0;j<NS;j++)for(int i=0;i<2;i++){float hh=h[ID(j,2)],q=A>0?Q*powf(hh,1.667f)/A:0; h[ID(j,i)]=hh; hu[ID(j,i)]=q; hv[ID(j,i)]=0; h[ID(j,NX-1-i)]=h[ID(j,NX-3)]; hu[ID(j,NX-1-i)]=fmaxf(0,hu[ID(j,NX-3)]); hv[ID(j,NX-1-i)]=hv[ID(j,NX-3)];}
  // raise the head at the top until the discharge gets through
  {float qn=0; for(int j=0;j<NS;j++)qn+=hu[ID(j,6)]*D; float add=(Q-qn)/(20*8)*dt*.9f; for(int j=0;j<NS;j++)for(int i=2;i<40;i++)if(h[ID(j,i)]>.02f)h[ID(j,i)]+=add*.13f/ .2f*.2f;}
  #pragma omp parallel for schedule(static)
  for(int j=1;j<NS-1;j++)for(int i=1;i<NX-1;i++){int k=ID(j,i); float H=h[k],U=H>1e-3f?hu[k]/H:0,W=H>1e-3f?hv[k]/H:0,dh=0,du=0,dv=0,F[3];
   const int nb[4]={k-1,k+1,k-NX,k+NX}; for(int d=0;d<4;d++){int m=nb[d]; float zm=fmaxf(z[k],z[m]),a=fmaxf(0,H+z[k]-zm),b=fmaxf(0,h[m]+z[m]-zm),hm=h[m],um=hm>1e-3f?hu[m]/hm:0,wm=hm>1e-3f?hv[m]/hm:0,p=.5f*g*(H*H-a*a);
     if(d==0){hll(b,um,wm,a,U,W,F);dh+=F[0];du+=F[1]+p;dv+=F[2];}else if(d==1){hll(a,U,W,b,um,wm,F);dh-=F[0];du-=F[1]+p;dv-=F[2];}else if(d==2){hll(b,wm,um,a,W,U,F);dh+=F[0];dv+=F[1]+p;du+=F[2];}else{hll(a,W,U,b,wm,um,F);dh-=F[0];dv-=F[1]+p;du-=F[2];}
     if(H>.03f&&hm>.03f){float nu_=.018f*sqrtf(U*U+W*W+.01f)*fminf(H,.8f)*2.2f; du+=nu_*(um-U)*fminf(H,hm)/D; dv+=nu_*(wm-W)*fminf(H,hm)/D;} }
   float r=dt/D,H2=H+r*dh,A2=hu[k]+r*du,B2=hv[k]+r*dv; if(H2<1e-3f){H2=fmaxf(H2,0);A2=B2=0;}else{float u=A2/H2,w=B2/H2,sp=sqrtf(u*u+w*w),n2=.036f*.036f,fr=1+dt*g*n2*sp/powf(fmaxf(H2,.03f),1.3333f); if(sp>6){A2*=6/sp;B2*=6/sp;} A2/=fr;B2/=fr;} nh[k]=H2;nu[k]=A2;nv[k]=B2;}
  for(int i=0;i<NX;i++){nh[ID(0,i)]=nh[ID(1,i)];nu[ID(0,i)]=nu[ID(1,i)];nv[ID(0,i)]=0;nh[ID(NS-1,i)]=nh[ID(NS-2,i)];nu[ID(NS-1,i)]=nu[ID(NS-2,i)];nv[ID(NS-1,i)]=0;} for(int j=0;j<NS;j++){nh[ID(j,0)]=h[ID(j,0)];nu[ID(j,0)]=hu[ID(j,0)];nv[ID(j,0)]=0;nh[ID(j,NX-1)]=h[ID(j,NX-1)];nu[ID(j,NX-1)]=hu[ID(j,NX-1)];nv[ID(j,NX-1)]=0;}
  memcpy(h,nh,sizeof h);memcpy(hu,nu,sizeof hu);memcpy(hv,nv,sizeof hv); t+=dt; n++;
  if(t>T*.7){ta+=dt;
   #pragma omp parallel for
   for(int k=0;k<NX*NS;k++){float H=h[k]; sh[k]+=H*dt; if(H>.01f){float u=hu[k]/H,w=hv[k]/H; su[k]+=u*dt; sv[k]+=w*dt; sk[k]+=(u*u+w*w)*dt;} se[k]+=(H+z[k])*dt;}}
  if(n%4000==0){float q=0,q2=0; for(int j=0;j<NS;j++){q+=hu[ID(j,300)]*D;q2+=hu[ID(j,900)]*D;} fprintf(stderr,"t %.1f dt %.4f max %.2f Q(-70) %.2f Q(50) %.2f\n",t,dt,sm,q,q2);} }
 f=fopen("flow.f32","wb"); static float o[NX*NS]; for(int a=0;a<5;a++){double*p=a==0?sh:a==1?su:a==2?sv:a==3?se:sk; for(int k=0;k<NX*NS;k++)o[k]=p[k]/ta; if(a==4)for(int k=0;k<NX*NS;k++){float u=su[k]/ta,w=sv[k]/ta;o[k]=fmaxf(0,o[k]-u*u-w*w);} fwrite(o,4,NX*NS,f);} fclose(f); return 0;}
