"""Sea foam, tiling. R: how long each spot keeps its foam (round holes open and join, then streaks and flecks are all that is left).
G: fine bubbles. B: billows of fresh whitewater. No cracks or straight edges anywhere: everything is stirred by swirling flow."""
import numpy as np,cv2
N=1024; yy,xx=np.mgrid[0:N,0:N].astype(np.float32); FX=np.fft.rfftfreq(N)*N; FY=np.fft.fftfreq(N)[:,None]*N; K=np.hypot(FX,FY)
def gn(seed,lo,hi,p): # smooth periodic noise between two wavelengths, unit variance
    r=np.random.default_rng(seed); k=np.maximum(K,1e-6); a=np.where((K>=lo)&(K<=hi),k**-p,0); z=np.fft.irfft2(np.fft.rfft2(r.normal(size=(N,N)))*a); return ((z-z.mean())/z.std()).astype(np.float32)
def wrap(im,x,y): return cv2.remap(im,np.mod(x,N).astype(np.float32),np.mod(y,N).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def stir(im,seed,amp,steps=26,lo=2,hi=9,p=1.9):
    s=gn(seed,lo,hi,p); u=(np.roll(s,-1,0)-np.roll(s,1,0)); v=-(np.roll(s,-1,1)-np.roll(s,1,1)); m=np.hypot(u,v).std()*1.6; u,v=u/m*amp/steps,v/m*amp/steps; X,Y=xx.copy(),yy.copy()
    for i in range(steps): a,b=wrap(u,X,Y),wrap(v,X,Y); X-=a; Y-=b
    return wrap(im,X,Y)
def flat(x): r=np.empty(N*N,np.float32); r[np.argsort(x.ravel(),kind='stable')]=np.linspace(0,1,N*N,dtype=np.float32); return r.reshape(N,N)
def holes(seed,classes):
    r=np.random.default_rng(seed); h=np.zeros((N,N),np.float32)
    for rad,n in classes:
        for _ in range(n):
            cx,cy=r.uniform(0,N,2); R=rad*r.uniform(.6,1.35); q=int(R*1.5)+2; ix=np.arange(int(cx)-q,int(cx)+q+1); iy=np.arange(int(cy)-q,int(cy)+q+1); X,Y=np.meshgrid(ix-cx,iy-cy); a=r.uniform(0,3.14); e=r.uniform(1,1.5); U=(X*np.cos(a)+Y*np.sin(a))*e**.5; V=(-X*np.sin(a)+Y*np.cos(a))/e**.5
            d=np.hypot(U,V)/R; f=np.clip(1.25-d,0,1.25)/1.25*r.uniform(.75,1.); I=np.ix_(iy%N,ix%N); h[I]=np.maximum(h[I],f)+np.minimum(h[I],f)*.18
    return h
H=holes(3,((74,26),(44,70),(26,190),(14,620),(8,1500))); H=stir(H,11,46); H=stir(H,12,9,10,8,26,1.4)
low=stir(gn(21,2,34,1.35),22,80); low=stir(low,23,14,10,8,24,1.4)          # marbled patches
fine=stir(gn(31,24,300,.8),32,12,8,8,24,1.4)
T=flat(-1.5*flat(H)+.95*flat(low)+.62*flat(fine)); T=cv2.GaussianBlur(np.pad(T,8,'wrap'),(0,0),1.1)[8:-8,8:-8]; T=flat(T)
b1=holes(41,((9,1500),(6,5200),(3.6,15000))); G=1-flat(b1)*.75-.25*flat(gn(42,60,400,.6)); G=(G-G.min())/(G.max()-G.min())
# billows: heaped, rounded clumps at several sizes with soft creases between, barely stirred
def puffs(seed,classes):
    r=np.random.default_rng(seed); h=np.zeros((N,N),np.float32)
    for rad,n in classes:
        for _ in range(n):
            cx,cy=r.uniform(0,N,2); R=rad*r.uniform(.6,1.3); q=int(R)+2; ix=np.arange(int(cx)-q,int(cx)+q+1); iy=np.arange(int(cy)-q,int(cy)+q+1); X,Y=np.meshgrid(ix-cx,iy-cy); f=np.sqrt(np.clip(1-(X*X+Y*Y)/R**2,0,1))*rad**.8*r.uniform(.6,1.); I=np.ix_(iy%N,ix%N); h[I]=np.maximum(h[I]*.55+f,h[I])
    return h
B=puffs(51,((95,40),(58,120),(34,420),(19,1500),(10,4200))); B=B/B.std()+.7*gn(54,2,24,1.3); B=stir(B,53,12,8,4,20); B=cv2.GaussianBlur(np.pad(B,8,'wrap'),(0,0),1.6)[8:-8,8:-8]; B=flat(B)*.84+.16*G
cv2.imwrite('/root/work/game/foam.jpg',np.rint(np.dstack([B,G,T])*255).astype(np.uint8),[1,92,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,0x111111])
ss=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1)); sea=np.array([110,118,40],np.float32); P=[]
for c in(.9,.65,.42,.22,.10): m=ss(1-c-.02,1-c+.16,T)[...,None]*(.35+.6*c**.4); P.append((sea*(1-m)+245*m*(.86+.14*G[...,None]))[:512,:512])
P.append(np.repeat(B[:512,:512,None]*255,3,2)); cv2.imwrite('/root/work/pv.jpg',np.vstack([np.hstack(P[:3]),np.hstack(P[3:])]),[1,90])
