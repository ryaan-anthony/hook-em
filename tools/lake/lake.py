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
if len(sys.argv)>1 and sys.argv[1]=='probe': put(T['oak_large'][0]); shoot('probe',512,512,20,z0=.0); sys.exit()
# --- whole trees
L=[('oak_large',0,20),('oak_large',2,20),('ash_large',0,19),('ash_medium',1,15),('oak_medium',1,14),('pine_large',0,21.5),('pine_large',1,21.5),('aspen_large',0,17)]
for i,(k,v,wm) in enumerate(L): clear(); put(T[k][v],r=1.3*i); ('pine' in k) or [put(T[k][(v+q)%len(T[k])],x=rng.normal(0,.5),y=1.0*q,r=2.1*q+i,s=.82-.12*q) for q in (1,2)]; ('pine' in k) and put(T[k][v],x=.3,y=.4,r=2+i,s=.86); shoot(f'tree{i}',1024,1024,wm)
# --- shoreline banks: earth, rock, brush, grass, exposed roots
for b in range(3):
    clear(); w_=32.; h=ground_strip(w_,b*1.7+.5)
    R=lambda *a:rng.uniform(*a)
    for i in range([26,34,14][b]):
        x=R(-16,16); y=R(-.6,.9); s=R(.14,[.42,.62,.3][b]); rr=tuple(R(0,6,3)); ss=(s*R(.8,1.4),s,s*R(.5,.9)); m=RK[rng.integers(6)]; wrap(lambda x:inst(m,(x,y,h(x,y)[0]+.03),rr,ss),x,w_)
    for i in range([70,40,120][b]*5):
        x=R(-16,16); y=R(.1,5) if i%3 else R(.0,1.2); s=R(.7,1.5); r=R(0,6); m=GT[rng.integers(5)]; z=h(x,y); wrap(lambda x:inst(m,(x,y,h(x,y)[0]-.05),(0,0,r),s),x,w_) if h(x,y)[1]>.05 else None
    for i in range([26,20,24][b]):
        x=R(-16,16); y=R(1.0,5.5); s=R(.55,1.2); r=R(0,6); kk=['bush_1','bush_2','bush_1','bush_3'][rng.integers(4)]; m=T[kk][rng.integers(len(T[kk]))]; wrap(lambda x:inst(m,(x,y,h(x,y)[0]-.1),(0,0,r),s),x,w_)
    if b!=2:
        for i in range(5): x=R(-13,13); branchy((x,R(.6,1.6),R(.35,.6)),(x+R(-2.6,2.6),R(-2.6,-1.2),R(-.3,.15)),.09,.03,1,int(rng.integers(1e9)))
    shoot(f'bank{b}',4096,512,w_,z0=-.12)
# --- cover standing in the water
for i in range(2):
    clear(); 
    for k in range(9+3*i): x,y=rng.normal(0,.42),rng.normal(0,.3); inst(RD[rng.integers(6)],(x,y,-.25),(rng.normal(0,.05),rng.normal(0,.05),rng.uniform(0,6)),rng.uniform(.75,1.05)); (rng.random()<.6) and inst(CAT,(x+rng.normal(0,.2),y,-.25),(rng.normal(0,.07),rng.normal(0,.07),0),rng.uniform(.9,1.08))
    shoot(f'reed{i}',512,512,3.0,z0=-.05)
for i in range(4): clear(); branchy((0,0,-.6),(rng.normal(0,.5),0,rng.uniform(5.5,8)),.24,.05,0 if i%2 else 1,70+i); shoot(f'snag{i}',256,512,4.5,z0=-.05)
clear(); branchy((-3.6,1.5,.9),(3.2,-.6,-.25),.26,.07,0,5); shoot('lay',1024,512,8,z0=-.1)
clear()
def house():
    TIN=M('tin'); TIN=TIN.end(TIN.pbr(TIN.mix(TIN.noise(1.2,6),(.14,.16,.15),(.24,.26,.25)),.5,None,.5)); WALL=wood('wall',(.2,.17,.14),(.07,.055,.045),(9,9,1.),False); DARK=M('dark'); DARK=DARK.end(DARK.pbr((.012,.014,.016),.12,None,.7))
    W_,Dp,Hh=4.6,5.,2.5; z0=.75
    for i in range(18): box((-W_/2+.13+i*.26,0,z0+Hh/2),(.25,.05,Hh),WALL,0,.003)
    for s_ in(-1,1): box((s_*W_/2,Dp/2,z0+Hh/2),(.08,Dp,Hh),WALL)
    mesh('gb',[(-W_/2,.02,z0+Hh),(W_/2,.02,z0+Hh),(0,.02,z0+Hh+1.35)],[(0,1,2)],mat=WALL,smooth=False); mesh('rf',[(-W_/2-.45,-.6,z0+Hh-.2),(0,-.6,z0+Hh+1.4),(W_/2+.45,-.6,z0+Hh-.2),(-W_/2-.45,Dp,z0+Hh-.2),(0,Dp,z0+Hh+1.4),(W_/2+.45,Dp,z0+Hh-.2)],[(0,1,4,3),(1,2,5,4)],mat=TIN,smooth=False)
    for a,w,h,z in((-1.35,.9,.95,1.45),(1.35,.9,.95,1.45),(0,.95,1.95,1.0)): box((a,-.04,z0+z),(w,.04,h),DARK); [box((a+s_*(w/2+.05),-.05,z0+z),(.09,.07,h),DECK) for s_ in(-1,1)]; box((a,-.05,z0+z+h/2+.05),(w+.18,.07,.09),DECK)
    for i in range(64): box((-4.8+i*.15,-1.1,z0-.06),(.142,2.0,.04),DECK,0,.004)
    for x in(-4.6,-2.6,-.6,1.4,3.4,4.7): pile(x,-1.95,z0+.02,.07); pile(x,-.3,z0+.02,.07)
house(); shoot('house',1024,512,10.4,z0=-.05)
# --- far shore, a tiling strip of whole forest
clear(); w_=300.; pool=['oak_medium']*4+['oak_large']*4+['ash_medium']*4+['ash_large']*4+['aspen_large']+['pine_medium']*3+['pine_large']*4
hh=lambda x,y:.4+.10*y+7*(math.sin(x/w_*6.283*2+1)*.5+.5)*min(1,y/60)
for i in range(1500):
    x=rng.uniform(-150,150); y=1.5+88*rng.random()**1.3; k=pool[rng.integers(len(pool))]; m=T[k][rng.integers(len(T[k]))]; s=rng.uniform(.6,1.1)*(.7 if y<5 else 1); r=rng.uniform(0,6.28); wrap(lambda x:inst(m,(x,y,hh(x,y)-.3),(0,0,r),s),x,w_)
for i in range(420): x=rng.uniform(-150,150); y=rng.uniform(.3,3); s=rng.uniform(.8,1.6); m=T['bush_1'][rng.integers(2)]; wrap(lambda x:inst(m,(x,y,.2),(0,0,1.),s),x,w_)
X=[(-155,.0,-.2),(155,.0,-.2),(155,110,12),(-155,110,12)]; mesh('fg',X,[(0,1,2,3)],mat=GROUND,smooth=False)
shoot('far',4096,512,w_,z0=0)
print('LAKEDONE')
