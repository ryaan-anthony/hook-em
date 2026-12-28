import numpy as np,cv2
N=1024; rng=np.random.default_rng(4); yy,xx=np.mgrid[0:N,0:N].astype(np.float32)/N
def noise(f,seed):
    r=np.random.default_rng(seed); g=r.random((f,f)).astype(np.float32); g=np.pad(g,((2,2),(2,2)),mode='wrap'); m=int(round(N*(f+4)/f)); o=int(round(2*N/f)); b=cv2.resize(g,(m,m),interpolation=cv2.INTER_CUBIC); return b[o:o+N,o:o+N]
def fbm(f,seed,o=5): return sum(noise(f*2**i,seed+i)*.5**i for i in range(o))/sum(.5**i for i in range(o))
def worley(n,seed,wx,wy):
    r=np.random.default_rng(seed); p=r.random((n,n,2)).astype(np.float32); X=(xx+wx)%1*n;Y=(yy+wy)%1*n; I=np.floor(X).astype(int);J=np.floor(Y).astype(int); a=np.full((N,N),9.,np.float32);b=a.copy()
    for dj in(-1,0,1):
        for di in(-1,0,1):
            q=p[(J+dj)%n,(I+di)%n]; d=np.hypot(I+di+q[...,0]-X,J+dj+q[...,1]-Y); b=np.where(d<a,a,np.minimum(b,d)); a=np.minimum(a,d)
    return a,b
wx=(fbm(4,1)-.5)*.16; wy=(fbm(4,20)-.5)*.16; L=0
for n,g,w in((9,1.,.17),(19,.8,.2),(40,.55,.26)):
    a,b=worley(n,n,wx,wy); e=b-a; L=np.maximum(L,g*np.clip(1-e/w,0,1)**.8*(.35+1.1*fbm(5,n+60)))
L=np.clip(L,0,1); a,b=worley(120,5,wx*.3,wy*.3); a2,_=worley(64,6,wx*.3,wy*.3); G=np.clip(1-a*1.1,0,1)*.6+np.clip(1-a2,0,1)*.4
B=np.clip((fbm(6,90,7)-.32)*2.3,0,1)*.75+.25*G; B=np.clip(B+.25*L,0,1)
cv2.imwrite('/root/work/game/foam.jpg',(np.dstack([B,G,L])*255).astype(np.uint8),[1,88])
