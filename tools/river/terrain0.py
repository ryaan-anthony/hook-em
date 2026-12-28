# Grizzly Fork: the lie of the land. x runs downstream, s runs across from the near waterline (0) to the far bank.
import numpy as np
from scipy.ndimage import gaussian_filter,zoom
rng=np.random.default_rng(23)
X0,X1,S0,S1,D=-130.,90.,-8.,32.,.2
nx=int((X1-X0)/D); ns=int((S1-S0)/D); xs=X0+(np.arange(nx)+.5)*D; ss=S0+(np.arange(ns)+.5)*D; X,S=np.meshgrid(xs,ss)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def yw(x): x=np.asarray(x,float); return np.where(x<-34,.0052*(x+34)**2/(1+.0035*np.abs(x+34)),0)-np.where(x>34,.0062*(x-34)**2,0)+1.6*np.sin(x*.045+.6)+.55*np.sin(x*.13+2)
def fn(shape,sc,seed,o=4):
    r=np.random.default_rng(seed); out=np.zeros(shape); a=1
    for i in range(o): g=gaussian_filter(r.standard_normal(shape),sc/D/2**i,mode='wrap'); out+=a*g/g.std(); a*=.5
    return out/out.std()
def wid(x): return 18.5+2.2*np.sin(x*.052+1.1)+1.3*np.sin(x*.121+.4)-2.6*np.exp(-((x+44)/13)**2)-2.2*np.exp(-((x-36)/12)**2)+3*np.exp(-((x-2)/20)**2)
# long profile: riffle above, pool in front of you, riffle below
def zc(x): return 2.35*(1-sm(-75,-26,x))+1.6*(1-sm(-128,-78,x))-.42*sm(12,30,x)-.95*sm(28,52,x)-.8*sm(54,86,x)
def depth(x): return .50+1.15*np.exp(-(np.abs(x+4)/21)**3.2)+.55*np.exp(-((x+92)/10)**2)+.45*np.exp(-((x-66)/9)**2)
def bed(X,S):
    W=wid(X); q=np.clip(S/W,-1,3); th=.60+.08*np.sin(X*.05); a=np.where(q<th,q/th,(1-q)/(1-th)); a=np.clip(a,0,1); prof=np.where(q<th,a**1.05*(1-.18*np.sin(a*np.pi)),a**.62); z=zc(X)-depth(X)*prof
    near=np.clip(-S,0,None); far=np.clip(S-W,0,None)
    z=np.where(S<0,zc(X)+.085*near+.012*near**1.6*0+.50*sm(5.2,7.6,near)+.018*np.clip(near-7.6,0,None),z); z=np.where(S>W,zc(X)+.95*sm(0,1.5,far)+.26*np.clip(far-1.0,0,None),z); return z
Z=bed(X,S)
# bars and scour, cobbly roughness
Z+=np.where((S>-6)&(S<wid(X)+1),1,.4)*(.085*fn(X.shape,3.2,1)+.045*fn(X.shape,.8,2,3))
Z+=np.where(S<0,-.02,0)
# boulders: (x, s, radius, height above the mean water there, kind)
B=[]
def put(x,s,r,h,k=None,sq=None): B.append(dict(x=float(x),s=float(s),r=float(r),h=float(h),k=int(rng.integers(5)) if k is None else k,a=float(rng.uniform(0,6.283)),q=float(rng.uniform(.8,1.2)) if sq is None else sq))
for x,s,r,h in((-13.5,8.2,1.55,.75),(-10.4,9.6,.85,.32),(-15.8,6.0,.7,.18),(3.2,11.6,1.25,.42),(5.4,12.6,.7,.12),(13.5,6.3,1.05,.40),(15.2,7.2,.55,.10),(-4.5,15.4,1.3,.7),(20.5,13.2,1.5,.62),(23.6,9.8,.95,.28),(-23,12.2,1.7,.85),(-25.5,10.4,1.0,.35),(-27,5.2,1.1,.42),(-31,14,1.2,.5),(-34.5,8.6,1.5,.65),(-38,4.4,.9,.35),(-37,12.2,1.0,.3),(-42,9.5,1.3,.55),(-46.5,6.2,1.2,.5),(-47,13,1.4,.6),(-52,9.4,1.6,.75),(-56,5.0,1.0,.35),(-58,12.4,1.25,.5),(-64,8.5,1.5,.65),(-69,12.8,1.1,.45),(-70,5.1,1.3,.55),(-79,10,1.6,.8),(-86,5.6,1.2,.5),(-97,12,1.7,.8),(-104,7,1.5,.7),(-112,11,1.4,.6),(-121,6,1.6,.7),(29,5.2,1.0,.35),(31.5,12.2,1.3,.5),(35.5,8.2,1.4,.6),(39,4.4,.8,.3),(40.5,13,1.1,.42),(44.5,9,1.5,.7),(49,5.5,1.1,.4),(50.5,12.8,1.2,.5),(58,8.4,1.3,.5),(66,12,1.3,.55),(74,7,1.4,.6),(82,11,1.3,.5)): put(x,s,r,h)
for i in range(150):   # the smaller fry of the riffles, some just under
    x=rng.uniform(-126,86); rif=np.clip(1-depth(x)/1.4,0,1)
    if rng.random()>rif*1.25: continue
    s=rng.uniform(1.2,wid(x)-1); r=rng.uniform(.3,.75)
    if all((b['x']-x)**2+(b['s']-s)**2>(b['r']+r+.25)**2 for b in B): put(x,s,r,rng.uniform(-.16,.22))
nmid=len(B)
for i in range(420):   # both edges: half in, half out
    x=rng.uniform(-128,88); far=rng.random()<.62; W=float(wid(x)); r=rng.uniform(.35,1.25)**1.3 if far else rng.uniform(.22,.62); s=W+rng.normal(.7,.9) if far else rng.normal(-1.2,1.9)
    if not far and abs(x)<9 and r>.45: continue
    if all((b['x']-x)**2+(b['s']-s)**2>(.72*(b['r']+r))**2 for b in B): put(x,s,r,float('nan'))
def bz(x,s): i=np.clip((np.asarray(x)-X0)/D-.5,0,nx-1.001); j=np.clip((np.asarray(s)-S0)/D-.5,0,ns-1.001); a=i.astype(int); b=j.astype(int); f=i-a; g=j-b; return (Z[b,a]*(1-f)+Z[b,a+1]*f)*(1-g)+(Z[b+1,a]*(1-f)+Z[b+1,a+1]*f)*g
for b in B:
    g=float(bz(b['x'],b['s'])); b['top']=float(zc(b['x']))+b['h'] if b['h']==b['h'] else g+b['r']*rng.uniform(.55,.95); b['g']=g
# what the water feels: bed plus boulders
ZB=Z.copy()
for b in B:
    if b['s']>S1+2 or b['s']<S0-2: continue
    R=b['r']*1.02; i0,i1=[int(np.clip((b['x']+q*R-X0)/D,0,nx)) for q in(-1.3,1.3)]; j0,j1=[int(np.clip((b['s']+q*R-S0)/D,0,ns)) for q in(-1.3,1.3)]
    if i1<=i0 or j1<=j0: continue
    d=np.hypot(X[j0:j1,i0:i1]-b['x'],S[j0:j1,i0:i1]-b['s'])/R; h=np.where(d<1,np.sqrt(np.clip(1-d**2.6,0,1)),0); t=b['g']-.1+(b['top']-b['g']+.1)*h; ZB[j0:j1,i0:i1]=np.where(d<1,np.maximum(ZB[j0:j1,i0:i1],t),ZB[j0:j1,i0:i1])
if __name__=='__main__':
    import json; print(nx,ns,'boulders',len(B),nmid); ZB.astype(np.float32).tofile('bed.f32'); np.save('Z.npy',Z.astype(np.float32)); json.dump(B,open('b.json','w')); print('width',wid(np.array([-90,-44,0,36,70])),'z',zc(np.array([-130,-90,-50,-20,0,20,40,60,90])))
