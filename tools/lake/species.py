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
hdS=np.sign(V[hd][:,2].mean()); V0=V-[(V[:,0].min()+V[:,0].max())/2,0,0]
def shape(name,yk,zk,fork,head=0,arch=0):
    P=np.stack([V0[:,2]*hdS,V0[:,1],-V0[:,0]*hdS],-1); x0,x1=P[:,0].min(),P[:,0].max(); LEN=x1-x0; P[:,0]=(P[:,0]-x0)/LEN; P[:,1]/=LEN; P[:,2]/=LEN; body=(P[:,0]>.3)&(P[:,0]<.9)&(np.abs(P[:,2])>.02); P[:,1]-=P[body][:,1].mean(); x=P[:,0].copy()
    ymid=P[x<.03][:,1].mean(); P[:,1]=(P[:,1]-ymid)*np.interp(x,[0,.18,.35,1],[1,1,yk,yk])+ymid*yk; ymid*=yk; tail=np.clip((.17-x)/.17,0,1); h=np.abs(P[x<.17][:,1]-ymid).max(); P[:,0]+=fork*np.exp(-((P[:,1]-ymid)/(h*.5))**2)*tail**1.5; P[:,1]=ymid+(P[:,1]-ymid)*(1+.1*tail*(fork>.03)); P[:,2]*=zk
    up=P[:,1]>0; P[:,1]+=head*up*np.exp(-((x-.9)/.07)**2)*np.clip(P[:,1]/.06,0,1)
    return np.round(P,5).ravel().tolist()
def make(name,fn,shp):
    if not os.path.exists(f'game/{name}_color.jpg') or os.environ.get('REDO'):
        A=fn(L[:S//2],11); L2=L[S//2:][::-1]; yoff=-9;xoff=6; B=fn(cv2.warpAffine(L2,np.float32([[1,0,-xoff],[0,1,-yoff]]),(S,S//2),borderMode=cv2.BORDER_REPLICATE),51); B=cv2.warpAffine(B.astype(np.float32),np.float32([[1,0,xoff],[0,1,yoff]]),(S,S//2),borderMode=cv2.BORDER_REPLICATE)[::-1]
        T=np.vstack([A,B]).astype(np.float32); ray=np.clip(L/np.maximum(gaussian_filter(L,9),.02),.5,1.7); pc=dict(smallmouth=c(140,118,70),snook=c(196,172,80),redfish=c(196,140,96),striper=c(176,176,160))[name]*(1+(ray-1))[...,None]; T[850:1160,1575:2048]=pc[850:1160,1575:2048]
        cv2.imwrite(f'game/{name}_color.jpg',(np.clip(T,0,1)[...,::-1]*255).astype(np.uint8),[1,82]); cv2.imwrite(f'f_{name}.jpg',cv2.resize((np.clip(T[:S//2],0,1)[...,::-1]*255).astype(np.uint8),(1024,512),interpolation=3))
    json.dump(dict(p=shp),open(f'game/{name}.json','w'),separators=(',',':')); print(name)
make('smallmouth',smallmouth,shape('smallmouth',.88,1.1,.055)); make('snook',snook,shape('snook',.74,1.02,.085)); make('redfish',redfish,shape('redfish',.84,1.18,.0,.016)); make('striper',striper,shape('striper',.80,1.08,.085))
