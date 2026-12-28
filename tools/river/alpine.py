"""Mountain trees: Engelmann spruce, subalpine fir, lodgepole, a silver snag, young firs, willow and bunchgrass, as relightable sprites."""
import os,sys
os.environ.setdefault('SPP','14')
exec(open('/root/work/bake/sprites.py').read().replace("bake/spr/","bake/spr4/").replace("bake/sprq/","bake/spr4q/"))
sys.path.insert(0,'/root/work/bake'); import mtree as MT
def needle(name,c0,c1,tip):
    m=M(name); at=m.n('ShaderNodeVertexColor'); at.layer_name='c'; s=m.n('ShaderNodeSeparateColor'); m.l(at.outputs[0],s.inputs[0]); c=m.mix(s.outputs[0],c0,c1); c=m.mix(s.outputs[1],c,tip); c=m.mix(s.outputs[2],c,(.16,.095,.05)); return m.end(m.trans(m.pbr(c,.55,None,.35),m.mix(1.,c,(1.4,1.5,.9),'MULTIPLY'),.22))
SPR=needle('spr',(.030,.066,.036),(.066,.110,.058),(.115,.175,.070)); FIR=needle('fir',(.024,.060,.032),(.056,.104,.050),(.105,.170,.068)); LOD=needle('lod',(.050,.086,.028),(.100,.138,.046),(.15,.19,.06))
BKS=wood('bks',(.17,.135,.11),(.055,.042,.034),(7,7,1.6),False); BKL=wood('bkl',(.24,.175,.13),(.075,.05,.036),(8,8,1.3),False); SIL=wood('sil',(.36,.34,.32),(.12,.11,.10),(9,9,.7),False)
# a spray: a twig clothed in needles, seen as many fine blades
def spray(r,L,wd,n,droop):
    V=[];F=[];K=[]
    for i in range(n):
        t=(i+r.random())/n; x=L*t; z=-droop*L*t*t; l=wd*(1-.55*t)*r.uniform(.7,1.2); a=r.uniform(0,6.283); el=r.uniform(.35,.8); d=np.array([math.cos(el),math.sin(el)*math.cos(a),math.sin(el)*math.sin(a)*.75+.12]); q=np.array([x,0,z]); s=np.array([0,-math.sin(a),math.cos(a)])*l*.20; o=len(V); V+=[q-s,q+s,q+d*l]; F.append((o,o+1,o+2)); K+=[(r.random(),sm_(.72,1.,t)*.8,0)]*3
    return np.array(V),np.array(F),np.array(K)
def sm_(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def conifer(seed,H,W,kind,bare=.06,dens=1.,mat=SPR,bk=BKS,thin=0,asym=.12,topw=.02):
    r=np.random.default_rng(seed); sp=[spray(r,1.,.24,110,.10) for _ in range(6)]; V=[];F=[];C=[];o=0; BV=[];BF=[];BU=[];bo=0
    lean=r.normal(0,.012,2); P=lambda z:np.array([lean[0]*z+.05*math.sin(z*.6+seed),lean[1]*z,z]); rt=.0088*H if kind!='lod' else .0072*H
    zz=np.linspace(-.3,H*.985,24); v,_,uu,f=MT.tube(np.array([P(z) for z in zz]),np.array([rt*(1-.97*max(0,z)/H)**.9+.004 for z in zz]),12); mesh('tr',v,f,uu,mat=bk)
    z=H*bare; k=0
    while z<H*.985:
        t=z/H; prof=(1-t)**(.78 if kind=='fir' else .92)*(1-.25*math.exp(-((t-bare)/.10)**2)); 
        if kind=='lod': prof=min(1,(1-t)*2.1)**.8*(.55+.45*sm_(bare,bare+.22,t))
        nb=int(r.integers(4,7) if t<.9 else 4); a0=r.uniform(0,6.283)
        for i in range(nb):
            if r.random()<thin*(1-t): continue
            a=a0+6.283*i/nb+r.normal(0,.22); side=1+asym*math.cos(a-1.)+r.normal(0,.13); L=max(topw*H*.5,W*.5*prof*side); 
            if t<bare+.10 and r.random()<.35: L*=r.uniform(.3,.8)
            down={'spr':lerp_(.34,-.55,t),'fir':lerp_(.12,-.45,t),'lod':lerp_(.10,-.75,t)}[kind]+r.normal(0,.07); up=.40 if kind=='spr' else .16; n=max(3,int(L/.30)); ca,sa=math.cos(a),math.sin(a); ax=lambda q:np.array([ca*L*q*(1-.08*q),sa*L*q*(1-.08*q),L*(-down*q+up*q*q*.9)]); base=P(z); pts=np.array([base+ax(q) for q in np.linspace(0,1,6)]); v,_,uu,f=MT.tube(pts,np.linspace(.012+.011*L,.003,6),4); BV.append(v);BF.append(np.array(f)+bo);BU.append(uu);bo+=len(v)
            m=max(6,int(L*(25 if kind!='lod' else 30)*dens))
            for j in range(m):
                q=((j+r.random())/m)**.85; 
                if q<.05+.10*(1-t)*(L>1.2): continue
                sgn=1 if j%2 else -1; l=(.20+.26*L*(1-q)**.8*(.55 if kind=='lod' else 1))*r.uniform(.7,1.25); l=min(l,1.0); yaw=a+sgn*r.uniform(.55,1.05)*(1-.55*q); pit=-down*.9+up*q*1.3-r.uniform(.05,.42)*(1 if kind=='spr' else .3)
                if kind=='lod': pit=r.uniform(-.1,.7); yaw=a+r.normal(0,.9)
                sV,sF,sK=sp[r.integers(6)]; X_=np.array([math.cos(yaw)*math.cos(pit),math.sin(yaw)*math.cos(pit),math.sin(pit)]); Y_=np.array([-math.sin(yaw),math.cos(yaw),0]); Z_=np.cross(X_,Y_); w=(sV*[l,min(l,.55)*1.0,min(l,.55)*1.0])@np.stack([X_,Y_,Z_]); V.append(w+base+ax(q)); F.append(sF+o); o+=len(sV); ck=sK.copy(); ck[:,0]=np.clip(ck[:,0]*.5+r.uniform(0,.5),0,1); ck[:,1]*=(1.1 if q>.6 else .5); 
                if q<.35 and r.random()<.25: ck[:,2]=.8
                C.append(ck)
        z+=H*(.0150 if kind!='lod' else .019)*(1.25-.55*t)*r.uniform(.75,1.25)/dens**.5
    # leader
    for j in range(16): sV,sF,sK=sp[j%6]; a=r.uniform(0,6.283); X_=np.array([math.cos(a)*.5,math.sin(a)*.5,.85]); X_/=np.linalg.norm(X_); Y_=np.array([-math.sin(a),math.cos(a),0]); V.append((sV*[.36,.26,.26])@np.stack([X_,Y_,np.cross(X_,Y_)])+P(H*(.955+.045*j/16))); F.append(sF+o); o+=len(sV); C.append(sK)
    V=np.concatenate(V);F=np.concatenate(F);C=np.concatenate(C); ob=mesh('nd',V,F,np.zeros((len(V),2)),mat=mat,smooth=False); at=ob.data.color_attributes.new('c','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).ravel()); mesh('br',np.concatenate(BV),np.concatenate(BF),np.concatenate(BU),mat=bk); print(seed,'tris',len(F),flush=True)
def lerp_(a,b,t): return a+(b-a)*t
def snag(seed,H):
    r=np.random.default_rng(seed); zz=np.linspace(-.3,H,22); P=lambda z:np.array([.10*math.sin(z*.4),.0,z]); v,_,uu,f=MT.tube(np.array([P(z) for z in zz]),np.array([.017*H*(1-.85*max(0,z)/H)+.01 for z in zz]),14); mesh('sn',v,f,uu,mat=SIL)
    for i in range(120):
        z=H*r.uniform(.10,.97); a=r.uniform(0,6.283); L=(1-z/H)*2.6*r.uniform(.15,1.)+.18; q=np.linspace(0,1,6)[:,None]; p=P(z)+np.array([math.cos(a),math.sin(a),0])*L*q+np.array([0,0,1.])*L*(-.30*q+.18*q**2)+np.cumsum(r.normal(0,.025*L,(6,3)),0); v,_,uu,f=MT.tube(p,np.linspace(.022*L+.008,.004,6),5); mesh('sb',v,f,uu,mat=SIL)
if __name__=='__main__':
    # name, seed, height, width, kind...
    for n,a in dict(al0=dict(seed=3,H=20,W=8.2,kind='spr'),al1=dict(seed=5,H=20,W=6.8,kind='spr',thin=.12,asym=.2),al2=dict(seed=8,H=20,W=5.4,kind='fir',mat=FIR,bare=.03),al3=dict(seed=11,H=20,W=4.6,kind='fir',mat=FIR,bare=.02,asym=.2),al4=dict(seed=14,H=20,W=6.4,kind='lod',mat=LOD,bk=BKL,bare=.42),al5=dict(seed=17,H=20,W=7.4,kind='spr',bare=.10,thin=.25,asym=.25)).items():
        if os.path.exists(SD+n+'.npz'): continue
        clear(); conifer(**a); shoot(n,1024,1024,20.6,z0=-.15)
    if not os.path.exists(SD+'al6.npz'): clear(); snag(4,18.5); shoot('al6',1024,1024,20.6,z0=-.15)
    if not os.path.exists(SD+'al7.npz'):
        clear(); aspen=T['aspen_large'][0]; inst(aspen,(0,0,0),(0,0,1.),19.5/16); shoot('al7',1024,1024,20.6,z0=-.15)
    print('TREES DONE',flush=True)
    # the small stuff: young firs, willow, bunchgrass, a log, fireweed
    for k,(sd,h,w_) in enumerate(((21,2.6,1.5),(22,3.4,1.7))):
        if not os.path.exists(SD+f'yf{k}.npz'): clear(); conifer(sd,h,w_,'fir',bare=.03,dens=1.5,mat=FIR,bk=BKS,topw=.03); shoot(f'yf{k}',512,512,3.6,z0=-.04)
    exec(open('/root/work/bake/dune.py').read().split("def tuft")[1].join(['def tuft','']).split("for i in range(4):\n    clear()")[0],globals())
    WIL=strip('bun',(.075,.105,.030),(.30,.25,.12)); SED=strip('sed',(.055,.105,.026),(.16,.19,.06)); HD=strip('hd2',(.30,.23,.12),(.40,.33,.19)); globals().update(HD=HD)
    for k in range(2):
        if not os.path.exists(SD+f'wil{k}.npz'): clear(); shrub(k+13,2.6,1.9); shoot(f'wil{k}',512,512,3.0,z0=-.05)
    for k in range(2):
        if not os.path.exists(SD+f'gr{k}.npz'):
            clear(); [tuft(rng.uniform(-.55,.55),rng.uniform(-.3,.3),40,.52,.0065,.10,.7,WIL if k==0 else SED,heads=3 if k==0 else 0,seed=130+k*10+q) for q in range(9)]; shoot(f'gr{k}',512,512,1.7,z0=-.04)
    print('ALL DONE',flush=True)
