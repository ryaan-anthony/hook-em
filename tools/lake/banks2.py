exec(open('/root/work/bake/sprites.py').read())
def put(m,x=0,y=0,z=0,r=None,s=1): return inst(m,(x,y,z),(0,0,rng.uniform(0,6.283) if r is None else r),s)
def ground_strip(w,seed,d0=-3,d1=26,rise=.16):
    xs=np.arange(-w/2-3,w/2+3.01,.16); ys=np.concatenate([np.arange(d0,3,.12),np.arange(3,d1,.8)]); X,Y=np.meshgrid(xs,ys,indexing='ij'); per=w; u=X/per*2*np.pi
    e=.55*np.sin(u*3+seed)+.35*np.sin(u*7+seed*2)+.2*np.sin(u*13+seed*3); D=Y-e; Z=np.where(D<0,D*.35,.5*(1-np.exp(-np.clip(D,0,None)/.45))+rise*np.clip(D-.8,0,None))+.05*fbm(np.sin(u)*6+seed,Y*1.7+np.cos(u)*6,4)*np.clip(D+.3,0,1)
    n1,n2=X.shape; I=np.arange(n1*n2).reshape(n1,n2); F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4); mesh('g',np.stack([X,Y,Z],-1).reshape(-1,3),F,mat=GROUND)
    def h(x,y): u=x/per*2*np.pi; d=y-(.55*np.sin(u*3+seed)+.35*np.sin(u*7+seed*2)+.2*np.sin(u*13+seed*3)); return (d*.35 if d<0 else .5*(1-math.exp(-d/.45))+rise*max(0,d-.8)),d
    return h
GROUND=ground()
def wrap(fn,x,w): fn(x); fn(x-w) if x>w/2-3 else None; fn(x+w) if x<-w/2+3 else None   # tile left to right
# --- shoreline banks: earth, rock, brush, grass, exposed roots
for b in range(3):
    clear(); w_=32.; h=ground_strip(w_,b*1.7+.5,d1=4.6,rise=.1)
    R=lambda *a:rng.uniform(*a)
    for i in range([26,34,14][b]):
        x=R(-16,16); y=R(-.6,.9); s=R(.14,[.42,.62,.3][b]); rr=tuple(R(0,6,3)); ss=(s*R(.8,1.4),s,s*R(.5,.9)); m=RK[rng.integers(6)]; wrap(lambda x:inst(m,(x,y,h(x,y)[0]+.03),rr,ss),x,w_)
    for i in range([70,40,120][b]*5):
        x=R(-16,16); y=R(.1,4.3) if i%3 else R(.0,1.2); s=R(.7,1.5); r=R(0,6); m=GT[rng.integers(5)]; z=h(x,y); wrap(lambda x:inst(m,(x,y,h(x,y)[0]-.05),(0,0,r),s),x,w_) if h(x,y)[1]>.05 else None
    for i in range([44,38,40][b]):
        x=R(-16,16); y=R(1.2,4.2); s=R(.55,1.2); r=R(0,6); kk=['bush_1','bush_2','bush_1','bush_3'][rng.integers(4)]; m=T[kk][rng.integers(len(T[kk]))]; wrap(lambda x:inst(m,(x,y,h(x,y)[0]-.1),(0,0,r),s),x,w_)
    if b!=2:
        for i in range(5): x=R(-13,13); branchy((x,R(.6,1.6),R(.35,.6)),(x+R(-2.6,2.6),R(-2.6,-1.2),R(-.3,.15)),.09,.03,1,int(rng.integers(1e9)))
    shoot(f'bankb{b}',4096,512,w_,z0=-.12)

print('BANKDONE')
