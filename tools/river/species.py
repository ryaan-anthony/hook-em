s=open('/root/work/bake/fish.py').read(); exec(s[:s.index("def side(Ls,seed):")])
import os
def base(Ls,hpk):
    hp=np.clip(Ls/np.maximum(gaussian_filter(Ls,16),.03),.45,1.75); return 1+(hp-1)*hpk
def grad(w,stops):
    col=np.broadcast_to(c(*stops[0][1]),(S//2,S,3)).copy()
    for (a,_),(b_,k) in zip(stops,stops[1:]): col=mix(col,c(*k),ss(a,b_,w))
    return col
def finish(col,Ls,n1,n2,n3,o):
    col=col*(base(Ls,o.get('scale',.42)))[...,None]*(1+.05*n3)[...,None]
    if o.get('sheen'): sh=np.exp(-((v-.42)/.2)**2)*np.clip(.6+.35*fb(90,20,4,o['seed']+30),0,1.3)*(u>.2); col=col*(1+sh[...,None]*np.array(o['sheen']))
    lip=np.zeros((S//2,S),np.uint8); cv2.polylines(lip,[np.array([(62,540),(100,556),(160,584),(220,606),(290,622)])],False,255,14); lp=gaussian_filter(lip/255.,3); col=mix(col,np.clip(Ls[...,None]*1.5,.1,.8)*c(*o.get('lip',(196,186,140)))*1.35,lp*.6)
    fin=np.clip(ss(-.01,-.035,v)+ss(1.01,1.035,v)+ss(.822,.85,u),0,1); ray=np.clip(Ls/np.maximum(gaussian_filter(Ls,9),.02),.5,1.8); low=(v>.9)&(u<.82)
    fc=mix(np.broadcast_to(c(*o['fin']),col.shape),c(*o['finEdge']),ss(.86,.97,u)); fc=np.where(low[...,None],c(*o['finLow']),fc)*(1+(ray-1)*1.1)[...,None]*(1+.07*n2)[...,None]; col=mix(col,fc,fin)
    ex,ey=196,506; e=o['eye']
    for r,cc in((25,c(24,24,14)),(21.5,c(*e[0])),(17,c(*e[1])),(12.,c(8,8,8))): col=mix(col,cc,1-ss(r-1.6,r+1.6,np.hypot(xx-ex,(yy-ey)*1.03)))
    col=mix(col,c(232,232,220),1-ss(2.5,5.5,np.hypot(xx-ex+5,yy-ey+7))); return np.clip(col,0,1)
def N3(s): return fb(60,26,5,s),fb(16,14,4,s+1),fb(7,7,3,s+2)
def smallmouth(Ls,s):
    n1,n2,n3=N3(s); w=v+.014*n1; col=grad(w,[(0,(52,44,20)),(.05,(52,44,20)),(.26,(96,82,38)),(.48,(128,112,58)),(.7,(178,162,108)),(.93,(222,212,184))])
    bars=0
    for i in range(10): x0=.27+.058*i; bars=np.maximum(bars,np.exp(-((u-x0-.012*n1*.6-.01*np.sin(v*5+i))/(.0125*(1+.35*np.sin(i*2.1))))**2))
    col=mix(col,c(42,34,15),np.clip(bars*(1-ss(.62,.82,v))*ss(.03,.12,v)*(.75+.3*n2),0,.85)); col=mix(col,c(40,34,16),ss(.8,2,fb(12,12,4,s+4))*.45*(1-ss(.6,.75,v)))
    h=1-ss(.255,.3,u); ex,ey=196,506
    for a_,l_ in((6,330),(30,300),(52,230)): a=np.radians(a_); dx=(xx-ex)*np.cos(a)+(yy-ey)*np.sin(a); dy=-(xx-ex)*np.sin(a)+(yy-ey)*np.cos(a)+7*n1; col=mix(col,c(40,33,14),np.exp(-(dy/14)**2)*ss(22,60,dx)*(1-ss(l_*.6,l_,dx))*.8*h)
    return finish(col,Ls,n1,n2,n3,dict(seed=s,fin=(92,82,42),finEdge=(52,46,24),finLow=(128,110,64),eye=((120,40,18),(172,66,26))))
def snook(Ls,s):
    n1,n2,n3=N3(s); w=v+.01*n1; col=grad(w,[(0,(74,74,42)),(.04,(74,74,42)),(.2,(126,124,76)),(.36,(178,176,132)),(.55,(212,210,184)),(.8,(236,234,222))])
    y0=np.interp(u,[.24,.36,.6,.83,.9],[.33,.40,.475,.5,.5]); ln=np.exp(-((v-y0)/.0135)**4)*ss(.23,.27,u); col=mix(col,c(14,14,12),np.clip(ln*(.94+.08*n3),0,1))
    out=finish(col,Ls,n1,n2,n3,dict(seed=s,fin=(150,138,62),finEdge=(120,108,48),finLow=(196,170,70),eye=((150,120,40),(196,164,70)),sheen=(.16,.15,.12),scale=.36)); tl=np.exp(-((yy-(top(xx)+bot(xx))/2)/9)**4)*ss(.8,.83,u)*(1-ss(.93,.97,u)); return mix(out,c(16,16,14),tl*.9)
def redfish(Ls,s):
    n1,n2,n3=N3(s); w=v+.014*n1; col=grad(w,[(0,(104,58,30)),(.05,(104,58,30)),(.24,(150,88,48)),(.45,(184,124,78)),(.66,(214,176,138)),(.86,(238,226,212))])
    sp=np.exp(-(((u-.80)/.0165)**2+((v-.29)/.105)**2)**2); hl=np.exp(-(((u-.80)/.024)**2+((v-.29)/.155)**2)**2); col=mix(col,c(228,196,160),hl*.55); col=mix(col,c(14,12,14),np.clip(sp*1.15,0,1))
    return finish(col,Ls,n1,n2,n3,dict(seed=s,fin=(138,80,48),finEdge=(108,66,52),finLow=(196,140,104),eye=((150,100,40),(196,150,70)),sheen=(.16,.12,.09),scale=.5,lip=(216,190,170)))
def striper(Ls,s):
    n1,n2,n3=N3(s); w=v+.01*n1; col=grad(w,[(0,(50,58,50)),(.03,(50,58,50)),(.16,(86,98,86)),(.32,(152,162,150)),(.55,(204,208,198)),(.8,(238,238,232))])
    for i in range(7):
        y0=.115+.094*i+.035*np.sin((u-.25)*2.2)*(1-i/7); br=np.clip(1.1+.9*fb(22,5,3,s+40+i),0,1); st=np.exp(-((v-y0)/(.0125-.0006*i))**4)*ss(.25,.29,u)*(1-ss(.8,.84,u))*(br if i>1 else 1); col=mix(col,c(30,34,32),np.clip(st,0,1)*(.88 if i<6 else .6))
    return finish(col,Ls,n1,n2,n3,dict(seed=s,fin=(96,104,92),finEdge=(58,66,60),finLow=(170,170,156),eye=((150,140,70),(200,190,110)),sheen=(.14,.16,.18),scale=.34))

def spots(col,s,n,rmin,rmax,ink,dens,halo=None,k=.95):
    r=np.random.default_rng(s); m=np.zeros((S//2,S),np.float32); hl=m.copy(); got=[]
    while len(got)<n:
        x=r.uniform(.05,.99)*S; t_=top(x); b_=bot(x); vv=r.uniform(-.12,.98); 
        if r.random()>dens(x/S,vv): n-=.02; continue
        y=t_+vv*(b_-t_); q=r.uniform(rmin,rmax)
        if any((x-a)**2+(y-b)**2<((q+c_)*1.5)**2 for a,b,c_ in got): n-=.02; continue
        got.append((x,y,q)); a=r.uniform(.75,1.25); d=np.hypot((xx-x)*a,(yy-y)/a)+r.normal(0,.6); 
        x0,x1,y0,y1=int(max(0,x-60)),int(min(S,x+60)),int(max(0,y-60)),int(min(S//2,y+60)); e=d[y0:y1,x0:x1]; m[y0:y1,x0:x1]=np.maximum(m[y0:y1,x0:x1],1-ss(q-2.2,q+1.6,e)); hl[y0:y1,x0:x1]=np.maximum(hl[y0:y1,x0:x1],1-ss(q*1.5,q*2.1,e))
    if halo: col=mix(col,c(*halo),hl*.62)
    return mix(col,c(*ink),m*k)
def trout(Ls,s,stops,o):
    n1,n2,n3=N3(s); w=v+.012*n1; col=grad(w,stops)
    if o.get('stripe'):
        y0=np.interp(u,[.1,.3,.6,.85],[.52,.47,.46,.5]); st=np.exp(-((v-y0-.01*n1)/.085)**2)*(.75+.18*n2); col=mix(col,c(*o['stripe']),np.clip(st*o.get('sk',.7),0,1)); ch=np.exp(-(((u-.205)/.055)**2+((v-.56)/.15)**2)); col=mix(col,c(*o['stripe']),ch*.6)
    par=0
    out=finish(col,Ls,n1,n2,n3,dict(seed=s,fin=o['fin'],finEdge=o['finEdge'],finLow=o['finLow'],eye=((150,130,70),(196,176,110)),sheen=o.get('sheen'),scale=.16,lip=o.get('lip',(190,176,140))))
    for q in o['spots']: out=spots(out,s+q[0],*q[1:])
    ex,ey=196,506; e=((150,130,70),(196,176,110)) # eye goes back on top
    for r_,cc in((25,c(24,24,14)),(21.5,c(*e[0])),(17,c(*e[1])),(12.,c(8,8,8))): out=mix(out,cc,1-ss(r_-1.6,r_+1.6,np.hypot(xx-ex,(yy-ey)*1.03)))
    out=mix(out,c(232,232,220),1-ss(2.5,5.5,np.hypot(xx-ex+5,yy-ey+7)))
    if o.get('slash'): sl=np.exp(-((v-.93-.02*np.sin(u*40))/.035)**2)*ss(.07,.11,u)*(1-ss(.22,.27,u)); out=mix(out,c(198,54,26),np.clip(sl,0,1)*.9)
    return out
def rainbow(Ls,s): return trout(Ls,s,[(0,(62,74,46)),(.05,(62,74,46)),(.20,(96,112,74)),(.36,(158,168,140)),(.58,(204,206,196)),(.85,(236,234,228))],dict(stripe=(206,92,104),sk=.72,fin=(112,116,78),finEdge=(92,98,66),finLow=(190,150,128),sheen=(.15,.13,.15),spots=[(60,430,3.6,7.2,(22,24,18),lambda a,b:(1.0 if b<.42 else .28 if b<.62 else .03)*(1 if a>.13 else .5))]))
def brown(Ls,s): return trout(Ls,s,[(0,(74,58,30)),(.05,(74,58,30)),(.22,(116,92,44)),(.42,(168,134,68)),(.64,(214,182,112)),(.86,(238,220,176))],dict(fin=(128,104,54),finEdge=(110,86,44),finLow=(206,160,84),sheen=(.15,.12,.07),lip=(206,176,110),spots=[(61,150,6.5,12.5,(30,22,14),lambda a,b:1.0 if b<.46 else .30 if b<.62 else 0,(222,196,140)),(62,48,5.5,9,(186,48,26),lambda a,b:1.0 if .34<b<.66 and a>.27 and a<.86 else 0,(226,204,160))]))
def cutthroat(Ls,s): return trout(Ls,s,[(0,(84,80,42)),(.05,(84,80,42)),(.24,(132,124,68)),(.45,(188,168,104)),(.68,(222,196,142)),(.88,(236,206,166))],dict(stripe=(204,130,104),sk=.35,slash=1,fin=(140,120,68),finEdge=(120,98,56),finLow=(210,140,90),sheen=(.13,.12,.08),spots=[(63,240,5.2,10,(22,20,14),lambda a,b:max(0,min(1,(a-.22)*1.75))*(1.0 if b<.5 else .4 if b<.7 else .05)+.05*(b<.3))]))
hdS=np.sign(V[hd][:,2].mean()); V0=V-[(V[:,0].min()+V[:,0].max())/2,0,0]
def troutfins(P,ymid):
    x=P[:,0]; y=P[:,1]; k=np.interp(x,[.18,.2,.25,.3,.4,.45,.55,.66,.72],[.066,.070,.080,.091,.110,.119,.128,.126,.118]); h=y-k
    a=(x>.455)&(x<.675)&(h>.004); hm=np.interp(x,[.46,.50,.60,.625,.67],[.030,.046,.074,.060,.0]); y[a]=k[a]+hm[a]*np.clip(h[a]/np.interp(x[a],[.46,.54,.58,.61,.66,.675],[.012,.03,.062,.085,.035,.01]),0,1)**.8
    b=(x>.235)&(x<=.455)&(h>.004); q=np.exp(-((x-.300)/.045)**2); y[b]=k[b]+np.clip(h[b],0,.09)*.30*q[b]+.001; x[b]=np.where(x[b]<.30,x[b]-.012*q[b]*np.clip(h[b]/.06,0,1),x[b])
    lo=np.interp(x,[.18,.25,.35,.42,.5],[-.04,-.048,-.066,-.078,-.084]); c_=(x>.19)&(x<.47)&(y<lo-.004); y[c_]=lo[c_]+(y[c_]-lo[c_])*.72; return P
def shape(name,yk,zk,fork,head=0,arch=0):
    P=np.stack([V0[:,2]*hdS,V0[:,1],-V0[:,0]*hdS],-1); x0,x1=P[:,0].min(),P[:,0].max(); globals().update(XR=(x0,x1)); LEN=x1-x0; P[:,0]=(P[:,0]-x0)/LEN; P[:,1]/=LEN; P[:,2]/=LEN; body=(P[:,0]>.3)&(P[:,0]<.9)&(np.abs(P[:,2])>.02); P[:,1]-=P[body][:,1].mean(); x=P[:,0].copy()
    ymid=P[x<.03][:,1].mean(); P[:,1]=(P[:,1]-ymid)*np.interp(x,[0,.18,.35,1],[1,1,yk,yk])+ymid*yk; ymid*=yk; tail=np.clip((.17-x)/.17,0,1); h=np.abs(P[x<.17][:,1]-ymid).max(); P[:,0]+=fork*np.exp(-((P[:,1]-ymid)/(h*.5))**2)*tail**1.5; P[:,1]=ymid+(P[:,1]-ymid)*(1+.1*tail*(fork>.03)); P[:,2]*=zk
    if name in('rainbow','brown','cutthroat'): P=troutfins(P,ymid)
    up=P[:,1]>0; P[:,1]+=head*up*np.exp(-((x-.9)/.07)**2)*np.clip(P[:,1]/.06,0,1)
    return np.round(P,5).ravel().tolist()
def make(name,fn,shp):
    if not os.path.exists(f'game/{name}_color.jpg') or os.environ.get('REDO'):
        A=fn(L[:S//2],11); L2=L[S//2:][::-1]; yoff=-9;xoff=6; B=fn(cv2.warpAffine(L2,np.float32([[1,0,-xoff],[0,1,-yoff]]),(S,S//2),borderMode=cv2.BORDER_REPLICATE),51); B=cv2.warpAffine(B.astype(np.float32),np.float32([[1,0,xoff],[0,1,yoff]]),(S,S//2),borderMode=cv2.BORDER_REPLICATE)[::-1]
        T=np.vstack([A,B]).astype(np.float32); ray=np.clip(L/np.maximum(gaussian_filter(L,9),.02),.5,1.7); pc=dict(smallmouth=c(140,118,70),snook=c(196,172,80),redfish=c(196,140,96),striper=c(176,176,160),rainbow=c(176,150,128),brown=c(206,160,84),cutthroat=c(210,140,90))[name]*(1+(ray-1))[...,None]; T[850:1160,1575:2048]=pc[850:1160,1575:2048]
        cv2.imwrite(f'game/{name}_color.jpg',(np.clip(T,0,1)[...,::-1]*255).astype(np.uint8),[1,82]); cv2.imwrite(f'f_{name}.jpg',cv2.resize((np.clip(T[:S//2],0,1)[...,::-1]*255).astype(np.uint8),(1024,512),interpolation=3))
    json.dump(dict(p=shp),open(f'game/{name}.json','w'),separators=(',',':')); print(name)
make('smallmouth',smallmouth,shape('smallmouth',.88,1.1,.055)); make('snook',snook,shape('snook',.74,1.02,.085)); make('redfish',redfish,shape('redfish',.84,1.18,.0,.016)); make('striper',striper,shape('striper',.80,1.08,.085))

make('rainbow',rainbow,shape('rainbow',.80,1.05,.035,.010)); make('brown',brown,shape('brown',.82,1.08,.012,.008)); make('cutthroat',cutthroat,shape('cutthroat',.80,1.05,.03,.010))
