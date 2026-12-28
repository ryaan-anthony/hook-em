"""Mangrove bark: smooth grey-brown with fine vertical fissures, rows of raised pores and pale lichen. Tiles in both directions."""
import numpy as np,cv2
N=512; r=np.random.default_rng(6); fy=np.fft.fftfreq(N)[:,None]*N; fx=np.fft.rfftfreq(N)[None]*N
def noise(ax,ay,p=1.6,lo=1.5):
    k=np.sqrt((fx/ax)**2+(fy/ay)**2); a=np.where(k>0,1/np.maximum(k,lo)**p,0); z=np.fft.irfft2(np.fft.rfft2(r.normal(size=(N,N)))*a); return (z-z.mean())/z.std()
fis=noise(3.2,.55,1.35); fis=np.minimum(fis,.55); blot=noise(1,.8,2.2); fine=noise(1.6,.9,.75); h=fis*.55+fine*.22+blot*.15
pore=np.zeros((N,N)); Y,X=np.mgrid[0:N,0:N].astype(float)
for i in range(330):
    x,y=r.uniform(0,N,2); w,t=r.uniform(3.5,9),r.uniform(1.8,3.4); dx=(X-x+N/2)%N-N/2; dy=(Y-y+N/2)%N-N/2; q=(dx/w)**2+(dy/t)**2; pore+=r.uniform(.6,1.2)*(np.exp(-q*.8)-1.5*np.exp(-q*7))
h+=pore*1.25; li=1/(1+np.exp(-(noise(1,1,1.9)+.35*fine-1.05)*7)); h+=li*.5
v=np.clip(.5+.17*fis+.09*fine+.13*blot+.22*pore,0,1.2)[...,None]; c=np.array((.075,.058,.047))*(1-v)+np.array((.36,.315,.275))*v; c=c*(1-li[...,None]*.6)+np.array((.42,.42,.38))*(.75+.18*fine[...,None])*li[...,None]*.6
gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2; gy=(np.roll(h,-1,0)-np.roll(h,1,0))/2; n=np.stack([-gx*1.7,gy*1.7,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); O='/root/work/game/'
cv2.imwrite(O+'mbark.jpg',np.rint(np.sqrt(np.clip(c,0,1))[...,::-1]*255).astype(np.uint8),[1,88]); cv2.imwrite(O+'mbark-n.jpg',np.rint((n*.5+.5)[...,::-1]*255).astype(np.uint8),[1,90])
