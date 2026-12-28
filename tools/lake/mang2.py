"""Renders the mangrove sprites (whole trees, leaf clumps, the far treeline) and the ground, bark and oyster textures from the trees grown in mtree.py."""
import os,sys
os.environ.setdefault('SPP','16')
exec(open('/root/work/bake/sprites.py').read().replace("bake/spr/","bake/spr2/").replace("bake/sprq/","bake/spr2q/"))
sys.path.insert(0,'/root/work/bake'); import mtree as MT
bpy.context.scene.render.threads_mode='AUTO'
def leafm():
    m=M('ml'); tc=m.n('ShaderNodeTexCoord'); s=m.n('ShaderNodeSeparateXYZ'); m.l(tc.outputs['UV'],s.inputs[0]); at=m.n('ShaderNodeVertexColor'); at.layer_name='c'; sep=m.n('ShaderNodeSeparateColor'); m.l(at.outputs[0],sep.inputs[0])
    top=m.ramp(sep.outputs[0],[(.0,(.018,.044,.010)),(.45,(.030,.066,.013)),(.80,(.056,.098,.020)),(.93,(.10,.14,.03)),(.965,(.36,.27,.035)),(1.,(.30,.13,.03))]); rib=m.ramp(s.outputs[0],[(.455,(0,0,0)),(.5,(.55,.55,.55)),(.545,(0,0,0))]); top=m.mix(rib,top,(.15,.19,.06))
    geo=m.n('ShaderNodeNewGeometry'); c=m.mix(geo.outputs['Backfacing'],top,m.mix(.55,top,(.17,.2,.07)))
    tw=m.mix(sep.outputs[1],c,(.10,.085,.06)); tr=m.mix(1.,top,(2.6,2.9,1.1),'MULTIPLY'); p=m.pbr(tw,.30,None,.5); return m.end(m.trans(p,tr,.24))
LEAF=leafm()
def barkm():
    m=M('mb'); at=m.n('ShaderNodeVertexColor'); at.layer_name='c'; sep=m.n('ShaderNodeSeparateColor'); m.l(at.outputs[0],sep.inputs[0]); geo=m.n('ShaderNodeNewGeometry'); s=m.n('ShaderNodeSeparateXYZ'); m.l(geo.outputs['Position'],s.inputs[0])
    g=m.noise(9,8,.65); c=m.ramp(g,[(.3,(.075,.058,.046)),(.5,(.17,.142,.118)),(.68,(.30,.275,.245))]); li=m.ramp(m.noise(3.1,4,.6),[(.52,(0,0,0)),(.62,(1,1,1))]); c=m.mix(m.mix(1.,li,(.7,.7,.7),'MULTIPLY'),c,(.40,.40,.36))
    a=m.n('ShaderNodeMath',operation='MULTIPLY_ADD'); m.l(m.noise(4,5),a.inputs[0]); a.inputs[1].default_value=.3; m.l(s.outputs[2],a.inputs[2]); band=m.ramp(a.outputs[0],[(.50,(1,1,1)),(.66,(0,0,0))]); oy=m.ramp(m.noise(34,6,.75),[(.40,(.035,.034,.026)),(.52,(.13,.12,.10)),(.66,(.40,.38,.33))]); low=m.ramp(a.outputs[0],[(.36,oy if False else (1,1,1)),(.46,(0,0,0))]); c=m.mix(band,c,m.mix(low,(.05,.045,.034),oy)); return m.end(m.pbr(c,.75,m.bump(m.noise(30,6,.7),.6,.015),.35))
MB=barkm()
def colr(o,C): at=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).ravel()); return o
SPR=[]
for i in range(10):
    v,u,f,k,c_=MT.sprig(100+i,n=[3,4,3,2,4][i%5],pod=i==4); u=np.asarray(u,float); C=np.stack([c_,(k==1)*1.,(k==2)*1.],1); C[k==2,0]=.86; o=mesh('spr%d'%i,v,f,u,mat=LEAF,link=False); at=o.color_attributes.new('c','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).ravel()); SPR.append(o)
import mathutils
def put(p,d,s,r,mi=0):
    d=mathutils.Vector(d); q=d.to_track_quat('Z','Y')@mathutils.Quaternion((0,0,1),r.uniform(0,6.28)); o=bpy.data.objects.new('i',SPR[r.integers(10)]); o.rotation_mode='QUATERNION'; o.rotation_quaternion=q; o.location=p; o.scale=(s,s,s); col.objects.link(o)
TC={}
def plant(i,x=0,y=0,rot=0,s=1.,mirror=1,fill=1.):
    if i not in TC:
        t=MT.tree(**MT.TREES[i]); v,n,u,f,k=MT.woodmesh(t,0); m=mesh('wood%d'%i,v,f,u,mat=MB,link=False); TC[i]=(t,m)
    t,m=TC[i]; r=np.random.default_rng(int(abs(x)*100)+i); c,s_=math.cos(rot),math.sin(rot); o=bpy.data.objects.new('w',m); o.location=(x,y,0); o.rotation_euler=(0,0,rot); o.scale=(s*mirror,s,s); col.objects.link(o)
    def tf(p): p=np.array(p)*[mirror,1,1]; return np.array([p[0]*c-p[1]*s_,p[0]*s_+p[1]*c,p[2]])
    for p,d in zip(t['sp'],t['sd']):
        put(tf(p)*s+[x,y,0],tf(d),s*r.uniform(1.0,1.35),r)
        if r.random()<fill: q=p-d*r.uniform(.12,.4)+r.normal(0,.12,3); put(tf(q)*s+[x,y,0],tf(d)+r.normal(0,.35,3),s*r.uniform(1.0,1.3),r)
what=args[0] if args else 'all'
if what=='test':
    plant(int(args[1])); shoot('mtest',1024,1024,6.4,z0=-.1); sys.exit()
if what in('trees','all'):
    for j,(a,b,m1) in enumerate(((0,3,1),(2,1,-1),(4,0,-1),(1,2,1))):
        clear(); plant(a,0,0,0,1,m1); plant(b,rng.uniform(-.9,.9),1.7,rng.uniform(-.4,.4),1.04,-m1,.6); shoot(f'mtree{j}',1024,1024,7.0,z0=-.12)
if what in('clumps','all'):
    for j in range(4):
        clear(); r=np.random.default_rng(50+j); n=0
        for i in range(62):
            d=MT.nrm(r.normal(0,1,3)); d[2]=abs(d[2])*.8-.25; q=d*np.array([.50,.42,.40])*r.uniform(.45,1.)**.5; put(q+[0,0,.62],MT.nrm(d+[0,-.15,.75]+r.normal(0,.2,3)),r.uniform(1.,1.3),r)
        for i in range(4):
            a=r.uniform(-.3,.3,2); p1=np.array([a[0],a[1]*.5,.62+r.uniform(-.1,.2)]); v,nn,u,f=MT.tube(np.linspace([a[0]*.15,.15,.36],p1,4)+np.r_[np.zeros((1,3)),r.normal(0,.02,(2,3)),np.zeros((1,3))],np.linspace(.012,.005,4),6); mesh('st',v,f,u,mat=MB)
        shoot(f'mcl{j}',512,512,1.45,z0=-.09)
if what in('far','all'):
    clear(); w_=52.
    for k in range(27):
        x=-26+52*(k+rng.uniform(.15,.85))/27; plant(int(rng.integers(5)),x,rng.uniform(0,1.6),rng.uniform(-.3,.3),rng.uniform(.9,1.12),rng.choice([-1,1]),.0)
        if abs(x)>22.5: plant(int(rng.integers(5)),x-52*np.sign(x),.8,0,1.,1,.0)
    shoot('mfar',4096,512,w_,z0=-.1)
if what in('tex','all'):
    # top-down tiles: mud with fallen leaves; and close-up bark and oyster crust
    def tile(name,px,w):
        co.location=(0,0,50); co.rotation_euler=(0,0,0); sc.render.resolution_x=sc.render.resolution_y=px; cam.ortho_scale=w; sc.render.filepath=SD+'_t.exr'; bpy.ops.render.render(write_still=True); import OpenEXR; ch={}
        for p in OpenEXR.File(SD+'_t.exr').parts:
            for k,v in p.channels.items(): ch[k]=v.pixels
        g=lambda s:[v for k,v in ch.items() if s in k][0].astype(np.float32)
        al=g('Denoising Albedo')[...,:3]; nr=np.stack([g('Denoising Normal.'+q) for q in 'XYZ'],-1); np.savez_compressed(SD+name+'.npz',c=den(g('Combined_amb')[...,:3],al,nr).astype(np.float16),n=nr.astype(np.float16),f=den(g('Combined_front')[...,:3],al,nr).astype(np.float16)); print(name)
    def wrap(v,f,w,mat,col_=None):
        # copy across the tile edges so the texture repeats
        c=v.mean(0); out=[]
        for a in(-1,0,1):
            for b in(-1,0,1):
                if abs(c[0]+a*w)<w*.72 and abs(c[1]+b*w)<w*.72:
                    o=mesh('t',v+[a*w,b*w,0],f,np.zeros((len(v),2))+.3,mat=mat,smooth=col_ is not None)
                    if col_ is not None: colr(o,np.repeat([col_],len(v),0))
    def plane(w,h,mat,n=220):
        g=np.linspace(-w*.75,w*.75,n); X,Y=np.meshgrid(g,g); Z=h(X,Y); v=np.stack([X,Y,Z],-1).reshape(-1,3); i=np.arange((n-1)*n).reshape(n-1,n)[:,:-1].ravel(); mesh('pl',v,np.stack([i,i+1,i+n+1,i+n],1),mat=mat)
    def pn(w,seed,oct=5,base=2,rough=.55):
        r=np.random.default_rng(seed); K=[(int(r.integers(-base*2**o,base*2**o+1)),int(r.integers(-base*2**o,base*2**o+1)),r.uniform(0,6.283),rough**o) for o in range(oct) for _ in range(7)]
        return lambda X,Y: sum(a*np.sin(2*math.pi*(i*X+j*Y)/w+p) for i,j,p,a in K)/4
    clear(); w_=1.8; mud=M('mud'); mud=mud.end(mud.pbr(mud.ramp(mud.noise(14,8,.7),[(.35,(.020,.016,.012)),(.6,(.052,.043,.032))]),.4,mud.bump(mud.noise(40,6,.7),.5,.01),.4)); plane(w_,(lambda f:lambda X,Y:f(X,Y)*.022)(pn(w_,3)),mud); dead=M('dead'); at=dead.n('ShaderNodeVertexColor'); at.layer_name='c'; dead=dead.end(dead.pbr(at.outputs[0],.5,None,.35)); r=np.random.default_rng(4)
    for i in range(330):
        v,u,f=MT.leaf(r.uniform(.07,.125),r.uniform(.035,.052),r.uniform(-.5,.7),r.uniform(-.6,.8)); a=r.uniform(0,6.283); t=r.normal(0,.35,2); R_=np.array(mathutils.Euler((math.pi/2+t[0],t[1],a)).to_matrix()); p=np.array([*r.uniform(-w_/2,w_/2,2),.012+.030*r.random()]); q=r.random(); c_=np.array((.030,.020,.013) if q<.5 else (.10,.052,.022) if q<.78 else (.22,.13,.045) if q<.9 else (.36,.26,.05) if q<.95 else (.07,.09,.025))*r.uniform(.7,1.3); wrap(v@R_.T+p,f,w_,dead,c_)
    for i in range(46):
        a=r.uniform(0,6.283); L_=r.uniform(.08,.34); p=np.array([*r.uniform(-w_/2,w_/2,2),.02]); P=p+np.linspace(-.5,.5,5)[:,None]*L_*np.array([math.cos(a),math.sin(a),0])+r.normal(0,.008,(5,3)); v,_,_,f=MT.tube(P,np.full(5,r.uniform(.002,.006)),5); wrap(v,f,w_,dead,np.array((.10,.085,.07))*r.uniform(.4,1.4))
    tile('litter',1024,w_)
    clear(); w_=.32; ph=pn(w_,9,5,3,.62); shell=M('shell'); at=shell.n('ShaderNodeVertexColor'); at.layer_name='c'; shell=shell.end(shell.pbr(shell.mix(shell.ramp(shell.noise(90,6,.7),[(.35,(0,0,0)),(.7,(1,1,1))]),(.045,.042,.034),at.outputs[0]),.55,shell.bump(shell.noise(160,5,.7),.7,.002),.4)); base=M('osb'); base=base.end(base.pbr((.03,.028,.021),.6)); plane(w_,lambda X,Y:ph(X,Y)*.004,base,120)
    for i in range(300):
        L_=r.uniform(.022,.052); W_=L_*r.uniform(.45,.7); a=r.uniform(0,6.283); el=r.uniform(.15,1.15); na,nr_=16,5; V_=[]; F_=[]
        for q in range(nr_+1):
            for e in range(na): th=6.283*e/na; rr=q/nr_*(1+.10*math.sin(th*5+i)+r.normal(0,.05)); V_.append((math.cos(th)*rr*W_/2,math.sin(th)*rr*L_/2+L_*.35,-.012*(rr**2)*L_/.04+.0012*math.sin(q*3.1+i)))
        for q in range(nr_):
            for e in range(na): b=q*na+e; c1=q*na+(e+1)%na; F_.append((b,c1,c1+na,b+na))
        R_=np.array((mathutils.Matrix.Rotation(a,3,'Z')@mathutils.Matrix.Rotation(el,3,'X'))); wrap(np.array(V_)@R_.T+[*r.uniform(-w_/2,w_/2,2),.004],np.array(F_),w_,shell,np.array((.46,.43,.37))*r.uniform(.45,1.25)*[1,r.uniform(.94,1.02),r.uniform(.86,1.04)])
    tile('oyster',512,w_)
    clear(); w_=.32; b1=pn(w_,21,6,2,.66); rg=np.random.default_rng(8); LN_=[(*rg.uniform(-w_/2,w_/2,2),rg.uniform(.003,.008),rg.uniform(.0012,.0022)) for _ in range(260)]
    def bh(X,Y):
        Z=b1(X*.0+X,Y*1.)*.0022
        for x,y,a,b in LN_: dx=(X-x+w_/2)%w_-w_/2; dy=(Y-y+w_/2)%w_-w_/2; q=(dx/a)**2+(dy/b)**2; Z+=.0011*np.exp(-q*1.2)-.0006*np.exp(-q*6)
        return Z
    bk=M('bk'); geo=bk.n('ShaderNodeNewGeometry'); s=bk.n('ShaderNodeSeparateXYZ'); bk.l(geo.outputs['Position'],s.inputs[0]); mr=bk.n('ShaderNodeMapRange'); bk.l(s.outputs[2],mr.inputs[0]); mr.inputs[1].default_value=-.0025; mr.inputs[2].default_value=.0032; bk=bk.end(bk.pbr(bk.ramp(mr.outputs[0],[(0.,(.06,.045,.035)),(.45,(.19,.155,.125)),(.8,(.34,.30,.26)),(1.,(.46,.42,.37))]),.8)); plane(w_,bh,bk,420); tile('bark',512,w_)
print('DONE',what)
