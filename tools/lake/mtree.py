"""Grows red mangroves: branches by space colonisation, arching prop roots that fork before the water, leaves in rosettes at the twig tips.
Local frame: +x along the bank, +z up, -y toward open water. numpy only, so the game export and the Blender sprites share one set of trees."""
import numpy as np, math
from scipy.spatial import cKDTree
def nrm(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def crown(r,H,W,reach,low):
    """lumpy crown: overlapping lobes, leaning out over the water"""
    L=[]
    for i in range(9):
        t=i/8; z=low+(H-low)*(.12+.80*r.random()**.85); w=W*(1.02-.55*max(0,(z-low)/(H-low)-.45)); a=r.uniform(0,6.283); L.append((w*.62*math.cos(a),-reach*(.55-.35*(z-low)/(H-low))+w*.52*math.sin(a),z,r.uniform(.62,.98)*W*.55,r.uniform(.42,.66)*W*.5))
    L.append((r.normal(0,.2),-.1,H-.75,W*.5,.75)); return L
def surface(r,L,n):
    P=[];N=[]
    while len(P)<n:
        c=L[r.integers(len(L))]; d=nrm(r.normal(0,1,3)); p=np.array(c[:3])+d*np.array([c[3],c[3],c[4]])
        if any(((p[0]-q[0])/q[3])**2+((p[1]-q[1])/q[3])**2+((p[2]-q[2])/q[4])**2<.80 for q in L if q is not c): continue
        P.append(p); N.append(nrm(d/np.array([c[3],c[3],c[4]])))
    return np.array(P),np.array(N)
def grow(r,stems,A,D=.13,di=1.6,dk=.24,it=130):
    P=[np.array(stems,float)]; par=[-1]; dirs=[np.array([0,-.1,1.])]; A=A.copy()   # one crotch, three or four leaders
    for q in range(r.integers(3,5)):
        a=q*2.1+r.uniform(-.5,.5); d=nrm(np.array([.75*math.cos(a),.6*math.sin(a)-.25,1.])); j=0
        for k in range(r.integers(4,8)): d=nrm(d+r.normal(0,.12,3)+[0,0,.06]); P.append(P[j]+d*D); par.append(j); dirs.append(d); j=len(P)-1
    for k in range(it):
        if not len(A): break
        t=cKDTree(np.array(P)); d,i=t.query(A); near=d<max(di,d.min()+.01); G={}
        for a,j,o in zip(A,i,near):
            if o: G.setdefault(j,np.zeros(3)); G[j]+=nrm(a-P[j])
        n0=len(P)
        for j,g in G.items():
            g=nrm(nrm(g)+dirs[j]*.55+np.array([0,0,.12])+r.normal(0,.16,3)); q=P[j]+g*D
            if len(P)>n0 and min(np.linalg.norm(q-x) for x in P[n0:])<.02: continue
            P.append(q); par.append(j); dirs.append(g)
        if len(P)==n0: break
        d,_=cKDTree(np.array(P[n0:])).query(A); A=A[d>dk]
    return np.array(P),np.array(par),np.array(dirs)
def chains(P,par,tip=.0042,e=2.35,cap=.085):
    n=len(P); ch=[[] for _ in range(n)]
    for i,p in enumerate(par):
        if p>=0: ch[p].append(i)
    R=np.zeros(n)
    for i in range(n-1,-1,-1): R[i]=tip if not ch[i] else sum(R[c]**e for c in ch[i])**(1/e)
    R=np.minimum(R,cap); out=[]; st=[(i,None) for i in range(n) if par[i]<0]
    while st:
        i,p=st.pop(); c=[p] if p is not None else []; c.append(i)
        while ch[i]:
            k=sorted(ch[i],key=lambda j:-R[j]); st+= [(j,i) for j in k[1:]]; i=k[0]; c.append(i)
        rr=R[c].copy()
        if p is not None: rr[0]=min(rr[0],rr[1]*1.35)
        out.append((P[c],rr))
    return out,[i for i in range(n) if not ch[i]],R
def smooth(P,k=2):
    for _ in range(k): P=P.copy(); P[1:-1]=P[1:-1]*.5+(P[:-2]+P[2:])*.25
    return P
def prop(r,o,az,R,h,rad,out,depth=0):
    """one prop root: leaves the trunk nearly level, bows over, drops steeply; most fork once or twice on the way down"""
    n=20; s=np.linspace(0,1,n); k=r.uniform(1.9,2.7); lift=r.uniform(.0,.16)*(depth==0); x=R*(1-(1-s)**r.uniform(1.25,1.7)); z=h-(h+.6)*s**k+lift*np.sin(s*math.pi*.9); a=az+np.cumsum(r.normal(0,.035,n))
    P=np.stack([o[0]+x*np.cos(a),o[1]+x*np.sin(a),z],-1)+np.cumsum(r.normal(0,.007,(n,3)),0)*s[:,None]; P=smooth(P,1); rr=rad*(1.18-.42*s)*(1+.10*np.sin(s*r.uniform(8,17)+r.uniform(0,6))); out.append((P,rr))
    if depth<2 and r.random()<(.72,.35)[depth]:
        for q in range(1+(r.random()<.35)):
            j=r.integers(6,13); hh=P[j][2]
            if hh>.25: prop(r,P[j],az+r.choice([-1,1])*r.uniform(.45,1.3),R*r.uniform(.28,.6),hh,rr[j]*r.uniform(.62,.82),out,depth+1)
def tree(seed,H=4.6,W=2.5,reach=1.5,low=1.35,nroot=15):
    r=np.random.default_rng(seed); L=crown(r,H,W,reach,low); A,AN=surface(r,L,520); hb=r.uniform(.95,1.35)
    b0=np.array([r.normal(0,.08),.25,hb]); stems=[b0]*3; P,par,dirs=grow(r,b0,np.concatenate([A,surface(r,L,60)[0]*[.6,.6,1]])); ch,tips,R=chains(P,par); ch=[(smooth(p,2),q) for p,q in ch]
    roots=[]
    for i in range(nroot): 
        a=6.283*(i+r.uniform(-.4,.4))/nroot; s=stems[r.integers(3)]; f=1+.35*max(0,-math.sin(a)); prop(r,(s[0],s[1]),a,r.uniform(.55,1.75)*f,hb*r.uniform(.62,1.12),r.uniform(.024,.043),roots)
    for q in range(4):   # steep props gathered under the crotch
        a=r.uniform(0,6.283); d=r.uniform(.12,.34); t=np.linspace(0,1,12); roots.append((np.stack([b0[0]+d*math.cos(a)*(1-t)**1.3+r.normal(0,.008,12),b0[1]+d*math.sin(a)*(1-t)**1.3+r.normal(0,.008,12),-.6+(hb+.68)*t],-1),np.linspace(.030,.050,12)*r.uniform(.8,1.1)))
    # and more from the lower limbs, out over the water
    lo=[p[k] for p,q in ch for k in range(1,len(p)) if q[k]>.016 and 1.0<p[k][2]<2.3]
    for q in r.permutation(len(lo))[:6]: b=lo[q]; a=math.atan2(b[1]-.25,b[0])+r.uniform(-.6,.6); prop(r,(b[0],b[1]),a,r.uniform(.25,.8),b[2],r.uniform(.018,.028),roots,1)
    # roots let down from the branches, some still hanging short of the water
    c=[p for p,q in ch if q.max()>.012]; q=np.concatenate(c); q=q[(q[:,2]>1.2)&(q[:,2]<2.7)&(q[:,1]<.4)]
    for i in r.permutation(len(q))[:6]:
        b=q[i]; end=-.6 if r.random()<.6 else r.uniform(.12,.8); n=14; t=np.linspace(0,1,n); w=np.cumsum(r.normal(0,.012,(n,2)),0); roots.append((np.stack([b[0]+w[:,0],b[1]-.05*t+w[:,1],b[2]+(end-b[2])*t],-1),np.linspace(.013,.011,n)*(1+.0*t)))
    # leaves sit on the outside of the crown and at the twig tips
    T=P[tips]; TD=dirs[tips]; S=np.concatenate([A,T]); d=np.concatenate([nrm(AN+[0,0,.45]+r.normal(0,.25,A.shape)),nrm(TD+[0,0,.3])]); j=cKDTree(P).query(A)[1]; d[:len(A)]=nrm(d[:len(A)]*.75+nrm(A-P[j])*.4)
    keep=[]; used=np.zeros((0,3))
    for i in r.permutation(len(S)):
        if S[i][2]<.85: continue
        if len(used) and np.min(np.linalg.norm(used-S[i],axis=1))<.17: continue
        used=np.vstack([used,S[i]]); keep.append(i)
    return dict(ch=ch,roots=roots,sp=S[keep],sd=d[keep],L=L,H=H,W=W,r=r)
def vis(p,n,L,nb,dens=.42,k=40,seed=1,start=.12):
    """how much sky each point sees through its own crown and its neighbours'"""
    r=np.random.default_rng(seed); i=np.arange(k)+.5; ph=np.arccos(1-i/k*.98); th=math.pi*(1+5**.5)*i; D=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],-1); E=[(np.array(c[:3])+o,np.array([c[3],c[3],c[4]])) for c in L for o in nb]
    out=np.zeros(len(p)); ws=np.zeros(len(p))
    for d in D:
        w=np.ones(len(p))*(d[2]+.25) if n is None else np.clip(n@d*.8+.2,0,1)*(d[2]+.25); tau=np.zeros(len(p)); o=p+d*start
        for c,s in E:
            q=(o-c)/s; e=d/s; a=e@e; b=q@e; cc=(q*q).sum(1)-1; h=b*b-a*cc; m=h>0; sq=np.sqrt(np.where(m,h,0)); t0=np.maximum((-b-sq)/a,0); t1=np.maximum((-b+sq)/a,0); tau+=np.where(m,t1-t0,0)
        out+=w*np.exp(-tau*dens); ws+=w
    return out/np.maximum(ws,1e-6)
def tube(P,R,k,lump=None):
    n=len(P); T=np.gradient(P,axis=0); T=nrm(T); u=np.cross(T[0],[.3,.9,.2]); u=nrm(u); V=[];N=[];U=[];F=[]; s=0; rep=max(1,round(2*math.pi*R.max()/.16))
    for i in range(n):
        u=nrm(u-T[i]*(u@T[i])); v=np.cross(T[i],u); s+=0 if i==0 else np.linalg.norm(P[i]-P[i-1])
        for j in range(k+1):
            a=2*math.pi*(j%k)/k; d=u*math.cos(a)+v*math.sin(a); q=R[i]; 
            if lump is not None: q+=lump(P[i],j%k,i)
            V.append(P[i]+d*q); N.append(d); U.append((j/k*rep,s/.32))
        if i:
            for j in range(k): a=(i-1)*(k+1)+j; F+=[(a,a+k+1,a+1),(a+1,a+k+1,a+k+2)]
    return np.array(V),np.array(N),np.array(U),np.array(F)
def resample(P,R,step):
    s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); n=max(2,int(s[-1]/step)+1); t=np.linspace(0,s[-1],n); return np.stack([np.interp(t,s,P[:,i]) for i in range(3)],-1),np.interp(t,s,R)
def woodmesh(t,lod):
    r=np.random.default_rng(5); O=[]
    for P,R in t['roots']:
        if lod==0:
            hi=P[:,2]>.34; i=int(np.argmin(hi)) if not hi.all() else len(P)
            P,R=resample(P,R,.10 if P[-1][2]<.3 else .13); fat=r.random()<.72; lv=r.uniform(.20,.38)
            def lump(p,j,i,H=r.random((64,16)),fat=fat,lv=lv,rr=R):
                z=p[2]; g=np.clip((lv-z)/.13,0,1)*np.clip((z+.6)/.2,0,1); return g*(.006+(.034 if fat else .010)*H[i%64][j]**1.7)
            O.append((*tube(P,R,6 if R.max()>.02 else 5,lump),1))
        else: P,R=resample(P,R,.3); O.append((*tube(P,R*1.05+.004,4),1))
    for P,R in t['ch']:
        if R.max()<(.0052 if lod==0 else .017): continue
        P,R=resample(P,R,.17 if lod==0 else .36); O.append((*tube(P,R,7 if R.max()>.03 else 5 if R.max()>.012 else 3 if lod==0 else 4),0))
    V=[];N=[];U=[];F=[];K=[];o=0
    for v,n,u,f,k in O: V.append(v);N.append(n);U.append(u);F.append(f+o);K.append(np.full(len(v),k));o+=len(v)
    V,N,U,F,K=map(np.concatenate,(V,N,U,F,K))
    # true normals from the lumpy surface
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); m=np.zeros_like(V); [np.add.at(m,F[:,i],fn) for i in range(3)]; m=nrm(m); s=np.sign((m*N).sum(1)); s[s==0]=1; m*=s[:,None]; return V,nrm(m*.8+N*.2),U,F,K
def leaf(L,Wd,fold,curl):
    """one leathery elliptic leaf along +z, folded a little along the midrib"""
    V=[(0,0,0)];U=[(.5,0)]
    for t,w in ((.27,.86),(.68,.88)):
        for q in (-1,0,1): V.append((q*w*Wd/2,-curl*L*t*t+abs(q)*w*Wd/2*fold,t*L)); U.append((.5+q*.5*w,t))
    V.append((0,-curl*L,L)); U.append((.5,1)); F=[(0,2,1),(0,3,2),(1,2,5),(1,5,4),(2,3,6),(2,6,5),(4,5,7),(5,6,7)]
    return np.array(V),np.array(U),np.array(F)
def sprig(seed,n=3,size=1.,seedling=False,pod=False):
    """a twig with rosettes of opposite leaves. Returns verts, uv, faces, kind (0 leaf 1 twig 2 pod), per-leaf tint 0-1"""
    r=np.random.default_rng(seed); V=[];U=[];F=[];K=[];C=[];o=[0]
    def add(v,u,f,k,c): V.append(v);U.append(u);F.append(f+o[0]);K.append(np.full(len(v),k));C.append(np.full(len(v),c));o[0]+=len(v)
    def rosette(b,d,m,sc):
        d=nrm(d); a=nrm(np.cross(d,[.21,.9,.37])); c=np.cross(d,a); ph=r.uniform(0,6)
        for i in range(m):
            lv=i//2; th=ph+(i%2)*math.pi+lv*math.pi/2+r.normal(0,.16); el=[.08,.42,.80,1.15][min(3,lv)]+r.normal(0,.10); L=sc*[.115,.112,.095,.06][min(3,lv)]*r.uniform(.85,1.12)
            z=nrm((a*math.cos(th)+c*math.sin(th))*math.cos(el)+d*math.sin(el)); y=nrm(d-z*(d@z)+r.normal(0,.10,3)); y=nrm(y-z*(y@z)); x=np.cross(y,z); v,u,f=leaf(L,L*r.uniform(.42,.52),r.uniform(.18,.42),r.uniform(.02,.22)); add(b-d*(.014*lv*-1+.02)+v@np.stack([x,y,z]),u,f,0,r.random())
    def twig(p,q,r0,r1):
        P=np.linspace(p,q,3); P[1]+=r.normal(0,.008,3); v,nn,u,f=tube(P,np.linspace(r0,r1,3),3); add(v,u*0+.5,f,1,.5)
    if seedling:
        h=.52*size; twig(np.array([0,0,-.35]),np.array([.02,0,h]),.0075,.005); rosette(np.array([.02,0,h]),np.array([0,0,1.]),6,1.0)
    else:
        q=np.array([0,0,.0]); twig(np.array([0,0,-.22]),q+[0,0,.10],.0045,.003); rosette(q+[0,0,.12],np.array([0,0,1.]),7,size)
        for i in range(n-1):
            a=6.283*i/(n-1)+r.uniform(-.4,.4); d=nrm(np.array([math.cos(a),math.sin(a),r.uniform(.45,1.)])); b=np.array([0,0,-.10+r.uniform(0,.08)]); e=b+d*r.uniform(.13,.19)*size; twig(b,e,.0035,.0025); rosette(e,d+[0,0,.35],6,size*r.uniform(.85,1.))
        if pod:
            for i in range(2):
                a=r.uniform(0,6.283); b=np.array([.03*math.cos(a),.03*math.sin(a),.03]); P=b+np.array([[.03*math.cos(a)*t,.03*math.sin(a)*t,-.235*t] for t in (0,.12,.5,.86,1)]); v,nn,u,f=tube(P,np.array([.005,.0075,.0085,.007,.001]),5); u=np.stack([u[:,0]*0+.5,np.repeat([0,.12,.5,.86,1],6)],-1); add(v,u,f,2,.5)
    return tuple(map(np.concatenate,(V,U,F,K,C)))
TREES=[dict(seed=3,H=4.7,W=2.6,reach=1.5),dict(seed=8,H=4.1,W=2.4,reach=1.7,low=1.2,nroot=17),dict(seed=14,H=5.3,W=2.7,reach=1.2,low=1.5),dict(seed=21,H=3.6,W=2.3,reach=1.6,low=1.1,nroot=16),dict(seed=33,H=4.9,W=2.5,reach=2.3,low=1.55,nroot=17)]
if __name__=='__main__':
    import time
    for k in TREES:
        t0=time.time(); t=tree(**k); a=woodmesh(t,0); b=woodmesh(t,1); print(k['seed'],'sprigs',len(t['sp']),'near',len(a[0]),len(a[3]),'far',len(b[0]),len(b[3]),'%.1fs'%(time.time()-t0))
    s=sprig(1); print('sprig',len(s[0]),len(s[2]))
