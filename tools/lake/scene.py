import bpy,numpy as np,json,math,sys,os,time
W=os.path.expanduser('~/work/'); A=W+'node_modules/@dgreenheck/ez-tree/src/'
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
MOOD=args[0]; RX=int(args[1]); SPP=int(args[2]); OUT=args[3]
rng=np.random.default_rng(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
hid=bpy.data.collections.new('src')
EYE=2.15
# ---------- helpers
def mesh(name,v,f,uv=None,smooth=True,mat=None,link=True,fl=None):
    m=bpy.data.meshes.new(name); v=np.asarray(v,np.float32); f=np.asarray(f,np.int32); n=f.shape[1]
    m.vertices.add(len(v)); m.vertices.foreach_set('co',v.ravel())
    m.loops.add(f.size); m.loops.foreach_set('vertex_index',f.ravel())
    m.polygons.add(len(f)); m.polygons.foreach_set('loop_start',np.arange(0,f.size,n,dtype=np.int32))
    if smooth: m.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    if uv is not None:
        l=m.uv_layers.new(name='uv'); l.data.foreach_set('uv',np.asarray(uv,np.float32)[f.ravel()].ravel())
    if mat:
        for x in (mat if isinstance(mat,list) else [mat]): m.materials.append(x)
    m.update(); m.validate()
    if link:
        o=bpy.data.objects.new(name,m); col.objects.link(o); return o
    return m
def inst(m,loc,rot=(0,0,0),s=1):
    o=bpy.data.objects.new(m.name,m); o.location=loc; o.rotation_euler=rot
    o.scale=(s,s,s) if np.isscalar(s) else s; col.objects.link(o); return o
def img(p,data=False):
    i=bpy.data.images.load(p,check_existing=True)
    if data: i.colorspace_settings.name='Non-Color'
    return i
class M:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name)
        try: s.m.use_nodes=True
        except Exception: pass
        s.t=s.m.node_tree; s.t.nodes.clear(); s.out=s.n('ShaderNodeOutputMaterial')
        a=s.n('ShaderNodeOutputAOV'); a.aov_name='water'; s.a=a; a.inputs['Value'].default_value=0
    def n(s,t,**k):
        n=s.t.nodes.new(t)
        for a,b in k.items(): setattr(n,a,b)
        return n
    def l(s,a,b): s.t.links.new(a,b)
    def tex(s,p,data=False,scale=None,coord='UV',box=False):
        c=s.n('ShaderNodeTexCoord'); mp=s.n('ShaderNodeMapping'); s.l(c.outputs[coord],mp.inputs[0])
        if scale: mp.inputs['Scale'].default_value=scale
        t=s.n('ShaderNodeTexImage',image=img(p,data)); s.l(mp.outputs[0],t.inputs[0])
        if box: t.projection='BOX'; t.projection_blend=.3
        return t
    def noise(s,scale,detail=6,rough=.6,coord='Object',stretch=None,dist=0):
        c=s.n('ShaderNodeTexCoord'); src=c.outputs[coord]
        if stretch: mp=s.n('ShaderNodeMapping'); s.l(src,mp.inputs[0]); mp.inputs['Scale'].default_value=stretch; src=mp.outputs[0]
        t=s.n('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=detail; t.inputs['Roughness'].default_value=rough; t.inputs['Distortion'].default_value=dist
        s.l(src,t.inputs['Vector']); return t.outputs[0]
    def ramp(s,f,stops):
        r=s.n('ShaderNodeValToRGB'); e=r.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for x,(p,c) in zip(e,stops): x.position=p; x.color=(*c,1)
        s.l(f,r.inputs[0]); return r.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode)
        for sock,v in ((x.inputs[0],f),(x.inputs[6],a),(x.inputs[7],b)):
            if hasattr(v,'node'): s.l(v,sock)
            else: sock.default_value=v if np.isscalar(v) else (*v,1)
        return x.outputs[2]
    def bump(s,h,st=.4,d=.02):
        b=s.n('ShaderNodeBump'); b.inputs['Strength'].default_value=st; b.inputs['Distance'].default_value=d; s.l(h,b.inputs['Height']); return b.outputs[0]
    def pbr(s,c,rough=.7,normal=None,spec=.3):
        p=s.n('ShaderNodeBsdfPrincipled')
        if hasattr(c,'node'): s.l(c,p.inputs['Base Color'])
        else: p.inputs['Base Color'].default_value=(*c,1)
        if hasattr(rough,'node'): s.l(rough,p.inputs['Roughness'])
        else: p.inputs['Roughness'].default_value=rough
        p.inputs['Specular IOR Level'].default_value=spec
        if normal: s.l(normal,p.inputs['Normal'])
        return p.outputs[0]
    def end(s,sh): s.l(sh,s.out.inputs[0]); return s.m
    def trans(s,sh,c,f=.45):
        t=s.n('ShaderNodeBsdfTranslucent')
        if hasattr(c,'node'): s.l(c,t.inputs[0])
        else: t.inputs[0].default_value=(*c,1)
        x=s.n('ShaderNodeMixShader'); x.inputs[0].default_value=f; s.l(sh,x.inputs[1]); s.l(t.outputs[0],x.inputs[2]); return x.outputs[0]
    def cut(s,sh,al):
        t=s.n('ShaderNodeBsdfTransparent'); g=s.n('ShaderNodeMath',operation='GREATER_THAN'); s.l(al,g.inputs[0]); g.inputs[1].default_value=.5
        x=s.n('ShaderNodeMixShader'); s.l(g.outputs[0],x.inputs[0]); s.l(t.outputs[0],x.inputs[1]); s.l(sh,x.inputs[2]); return x.outputs[0]
    def rnd(s): return s.n('ShaderNodeObjectInfo').outputs['Random']
# ---------- materials
LF=A+'lib/assets/leaves/'; BK=A+'lib/assets/bark/'
def leafmat(kind,tint,hv):
    m=M('leaf_'+kind); t=m.tex(LF+kind+'_color.png'); h=m.n('ShaderNodeHueSaturation')
    r=m.n('ShaderNodeMapRange'); m.l(m.rnd(),r.inputs[0]); r.inputs[3].default_value=.5-hv; r.inputs[4].default_value=.5+hv; m.l(r.outputs[0],h.inputs['Hue'])
    rv=m.n('ShaderNodeMapRange'); m.l(m.rnd(),rv.inputs[0]); rv.inputs[3].default_value=.72; rv.inputs[4].default_value=1.12; m.l(rv.outputs[0],h.inputs['Value'])
    h.inputs['Saturation'].default_value=.78
    m.l(t.outputs[0],h.inputs['Color']); c=m.mix(1.0,h.outputs[0],tint,'MULTIPLY')
    return m.end(m.cut(m.trans(m.pbr(c,.5,None,.35),c,.42),t.outputs[1]))
LM={'oak':leafmat('oak',(.52,.54,.42),.028),'ash':leafmat('ash',(.5,.55,.42),.03),'aspen':leafmat('aspen',(.56,.7,.5),.03),'pine':leafmat('pine',(.46,.55,.46),.015)}
# the aspen photo is autumn gold: turn it mostly green, with a few turning trees
for nd in LM['aspen'].node_tree.nodes:
    if nd.type=='MAP_RANGE' and abs(nd.inputs[3].default_value-.47)<1e-3: nd.inputs[3].default_value=.535; nd.inputs[4].default_value=.62
def barkmat(k):
    m=M('bark_'+k); t=m.tex(BK+k+'_color_1k.jpg'); n=m.tex(BK+k+'_normal_1k.jpg',True); nm=m.n('ShaderNodeNormalMap'); m.l(n.outputs[0],nm.inputs['Color'])
    return m.end(m.pbr(m.mix(1.0,t.outputs[0],(.75,.72,.68),'MULTIPLY'),.9,nm.outputs[0],.15))
BM={k:barkmat(k) for k in ('oak','birch','pine')}
def ground():
    m=M('ground'); P=A+'app/public/'
    g=m.tex(P+'grass.jpg',scale=(.45,.45,.45),coord='Object',box=True); d=m.tex(P+'dirt_color.jpg',scale=(.7,.7,.7),coord='Object',box=True); dn=m.tex(P+'dirt_normal.jpg',True,scale=(.7,.7,.7),coord='Object',box=True)
    geo=m.n('ShaderNodeNewGeometry'); s=m.n('ShaderNodeSeparateXYZ'); m.l(geo.outputs['Position'],s.inputs[0])
    a=m.n('ShaderNodeMath',operation='MULTIPLY_ADD'); m.l(m.noise(.6,5),a.inputs[0]); a.inputs[1].default_value=1.4; m.l(s.outputs[2],a.inputs[2])
    f=m.ramp(a.outputs[0],[(.55,(0,0,0)),(.95,(1,1,1))]); dry=m.ramp(m.noise(.12,5),[(.4,(.62,.66,.42)),(.62,(.9,.8,.5))])
    c=m.mix(f,m.mix(1.0,d.outputs[0],(.62,.52,.4),'MULTIPLY'),m.mix(1.0,g.outputs[0],dry,'MULTIPLY'))
    wet=m.ramp(s.outputs[2],[(.03,(.33,.31,.3)),(.22,(1,1,1))]); c=m.mix(1.0,c,wet,'MULTIPLY')
    r=m.ramp(s.outputs[2],[(.03,(.25,)*3),(.22,(.9,)*3)])
    return m.end(m.pbr(c,r,m.bump(m.noise(6,8),.5,.08),.3))
def wood(name,base,dark,stretch,wet=True):
    m=M(name); g=m.noise(5,9,.65,stretch=stretch,dist=.4); k=m.noise(1.3,6,.6)
    c=m.mix(k,m.ramp(g,[(.3,dark),(.5,base),(.72,tuple(min(1,x*1.35) for x in base))]),tuple(x*.75 for x in base))
    if wet:
        geo=m.n('ShaderNodeNewGeometry'); s=m.n('ShaderNodeSeparateXYZ'); m.l(geo.outputs['Position'],s.inputs[0])
        c=m.mix(1.0,c,m.ramp(s.outputs[2],[(.02,(.3,.3,.27)),(.14,(1,1,1))]),'MULTIPLY')
    v=m.mix(m.rnd(),(.8,.8,.8),(1.08,1.05,1.0)); c=m.mix(1.0,c,v,'MULTIPLY')
    return m.end(m.pbr(c,.82,m.bump(g,.55,.012),.25))
DECK=wood('deck',(.2,.172,.145),(.045,.036,.029),(1.2,11,11)); POST=wood('post',(.17,.14,.11),(.05,.04,.03),(9,9,.9)); LOG=wood('log',(.2,.175,.15),(.06,.05,.04),(9,9,.8))
def strip(name,c0,c1,tr=.35):
    m=M(name); c=m.mix(m.rnd(),c0,c1); tc=m.n('ShaderNodeTexCoord'); s=m.n('ShaderNodeSeparateXYZ'); m.l(tc.outputs['UV'],s.inputs[0])
    c=m.mix(m.ramp(s.outputs[1],[(.0,(1,1,1)),(.3,(0,0,0))]),c,(.14,.12,.05)); c=m.mix(m.ramp(s.outputs[1],[(.72,(0,0,0)),(1,(.8,.8,.8))]),c,(.3,.23,.1))
    return m.end(m.trans(m.pbr(c,.5,None,.4),c,tr))
REED=strip('reed',(.07,.12,.025),(.15,.17,.045)); GRASS=strip('grass',(.065,.1,.022),(.17,.16,.05)); HEAD=M('head'); HEAD=HEAD.end(HEAD.pbr(HEAD.mix(HEAD.noise(40),(.09,.04,.015),(.2,.1,.045)),.95,None,.1))
def padmat():
    m=M('pad'); tc=m.n('ShaderNodeTexCoord'); s=m.n('ShaderNodeSeparateXYZ'); m.l(tc.outputs['UV'],s.inputs[0])
    w=m.n('ShaderNodeMath',operation='SINE'); q=m.n('ShaderNodeMath',operation='MULTIPLY'); m.l(s.outputs[0],q.inputs[0]); q.inputs[1].default_value=6.283*17; m.l(q.outputs[0],w.inputs[0])
    vein=m.ramp(w.outputs[0],[(.86,(0,0,0)),(1,(1,1,1))]); base=m.mix(m.rnd(),(.075,.17,.028),(.2,.27,.05))
    base=m.mix(m.ramp(m.rnd(),[(.93,(0,0,0)),(.97,(.8,.8,.8))]),base,(.34,.24,.05))
    base=m.mix(m.ramp(m.noise(9,6),[(.6,(0,0,0)),(.72,(.7,.7,.7))]),base,(.16,.12,.035)); c=m.mix(vein,base,m.mix(1.,base,(1.35,1.3,1.2),'MULTIPLY'))
    return m.end(m.trans(m.pbr(c,.28,m.bump(w.outputs[0],.12,.004),.5),c,.2))
PAD=padmat(); PET=M('petal'); PET=PET.end(PET.trans(PET.pbr((.86,.84,.78),.45),(.9,.88,.8),.35)); STA=M('stamen'); STA=STA.end(STA.pbr((.85,.55,.04),.6))
def stone():
    m=M('rock'); c=m.ramp(m.noise(1.6,9,.65),[(.32,(.1,.095,.085)),(.55,(.3,.28,.25)),(.75,(.46,.43,.38))]); geo=m.n('ShaderNodeNewGeometry'); s=m.n('ShaderNodeSeparateXYZ'); m.l(geo.outputs['Position'],s.inputs[0])
    c=m.mix(m.ramp(m.noise(.9,5),[(.52,(0,0,0)),(.62,(.6,.6,.6))]),c,(.09,.12,.035)); c=m.mix(1.0,c,m.ramp(s.outputs[2],[(.03,(.3,.29,.26)),(.18,(1,1,1))]),'MULTIPLY')
    return m.end(m.pbr(c,.85,m.bump(m.noise(7,9,.7),.8,.05),.3))
ROCK=stone()
def water():
    m=M('water'); m.a.inputs['Value'].default_value=1; g=m.n('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=0; g.inputs[0].default_value=(1,1,1,1)
    # only camera rays see a perfect mirror: everything else sees dark lake water
    d=m.n('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(.035,.05,.035,1); lp=m.n('ShaderNodeLightPath'); x=m.n('ShaderNodeMixShader'); m.l(lp.outputs['Is Camera Ray'],x.inputs[0]); m.l(d.outputs[0],x.inputs[1]); m.l(g.outputs[0],x.inputs[2]); return m.end(x.outputs[0])
# ---------- shoreline: distance of the water's edge by bearing (degrees right of straight ahead)
B=np.array([-180,-95,-72,-58,-47,-38,-28,-16,-4,8,17,24,33,44,55,68,95,180.]); D=np.array([26,24,27,24,33,58,92,118,150,205,330,300,150,92,62,46,30,26.])
def shore(b):
    b=np.asarray(b,float); w=2.2*np.sin(b*.55)+1.4*np.sin(b*1.31+1)+.7*np.sin(b*2.9+2); d=np.interp(b,B,D); return d*(1+w*.022)
def fbm(x,y,o=5):
    r=0;a=1;f=1
    for i in range(o):
        r=r+a*np.sin(x*f*1.3+1.7*i+1.9*np.sin(y*f*.7+i))*np.cos(y*f*1.1+2.3*i+1.6*np.sin(x*f*.8+i*2)); a*=.5; f*=2.03
    return r
def height(x,y):
    b=np.degrees(np.arctan2(x,y)); r=np.hypot(x,y); d=r-shore(b); n=fbm(x*.05,y*.05); n2=fbm(x*.6,y*.6,4)
    bank=np.where(d<0,d*.25,.42*(1-np.exp(-np.clip(d,0,None)/.8))+.05*np.clip(d,0,30)**1.0)
    hill=np.clip(d-8,0,None); h=bank+26*(1-np.exp(-hill/170))*(1+.35*fbm(x*.006,y*.006,3))+n*.35*np.clip(d/12,0,1)+n2*.07*np.clip(d/.7+.4,0,1)
    return h+np.where(r>420,(r-420)*.055*(1+.5*np.sin(b*.09+.5)),0)
bb=np.radians(np.arange(-180,180.01,.5)); offs=np.concatenate([[-6,-2,-1,-.6,-.3],np.arange(-.1,2,.15),np.arange(2,8,.6),np.geomspace(8,1100,60)])
BB,OO=np.meshgrid(bb,offs,indexing='ij'); R=shore(np.degrees(BB))+OO; X=R*np.sin(BB); Y=R*np.cos(BB); Z=height(X,Y); n1,n2=BB.shape; I=np.arange(n1*n2).reshape(n1,n2)
F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4)[:,::-1]
mesh('land',np.stack([X,Y,Z],-1).reshape(-1,3),F,mat=ground())
s=1600; mesh('lake',[(-s,-s,0),(s,-s,0),(s,s,0),(-s,s,0)],[(0,1,2,3)],mat=water(),smooth=False)
# ---------- trees
man=json.load(open(W+'bake/trees/man.json')); T={}
for o in man:
    H=o['l']['max'][1]; tall={'oak_medium':13,'oak_large':18,'ash_medium':14,'ash_large':18,'aspen_medium':12,'aspen_large':16,'pine_medium':15,'pine_large':21,'bush_1':2.6,'bush_2':2.8,'bush_3':1.9}[o['id'][:-2]]
    vs=[];fs=[];us=[];mi=[];off=0
    for part,mm in(('b',0),('l',1)):
        g=lambda a,d=np.float32:np.fromfile(f"{W}bake/trees/{o['id']}_{part}_{a}.bin",d)
        v=g('position').reshape(-1,3)*tall/H; v=np.stack([v[:,0],-v[:,2],v[:,1]],-1); f=g('index',np.uint32).reshape(-1,3).astype(int); vs.append(v); fs.append(f+off); us.append(g('uv').reshape(-1,2)); mi.append(np.full(len(f),mm)); off+=len(v)
    m=mesh(o['id'],np.concatenate(vs),np.concatenate(fs),np.concatenate(us),mat=[BM.get(o['bark'],BM['oak']),LM[o['leaf']]],link=False); m.polygons.foreach_set('material_index',np.concatenate(mi).astype(np.int32)); T.setdefault(o['id'][:-2],[]).append(m)
pool=['oak_medium']*5+['oak_large']*4+['ash_medium']*4+['ash_large']*4+['aspen_medium']*1+['aspen_large']*1+['pine_medium']*3+['pine_large']*4
def plant(kind,x,y,s=1,tilt=.05):
    L=T[kind]; m=L[rng.integers(len(L))]; inst(m,(x,y,float(height(x,y))-.12),(rng.normal(0,tilt),rng.normal(0,tilt),rng.uniform(0,6.283)),s*rng.uniform(.8,1.18))
def polar(b,off): r=shore(b)+off; return r*math.sin(math.radians(b)),r*math.cos(math.radians(b))
cnt=0
for b in np.arange(-100,100,.8):   # bushes and edge trees
    d=float(shore(b)); step=.8*math.pi/180*d
    for k in range(max(1,int(step/1.1+rng.random()))):
        bb_=b+rng.uniform(0,.8)
        if rng.random()<.5: x,y=polar(bb_,rng.uniform(1.0,4.5)); plant(['bush_1','bush_1','bush_2','bush_3'][rng.integers(4)],x,y,rng.uniform(.6,1.25)); cnt+=1
    for k in range(int(step/3.4+rng.random())):
        x,y=polar(b+rng.uniform(0,.8),rng.uniform(3,9)); plant(pool[rng.integers(len(pool))],x,y,rng.uniform(.62,1.0)); cnt+=1
for ring,(o0,o1,dens) in enumerate(((9,30,.028),(30,90,.014),(90,260,.0045))):
    for b in np.arange(-85,85,1.):
        d=float(shore(b)); area=math.radians(1)*((d+o1)**2-(d+o0)**2)/2
        for k in range(min(60,int(area*dens+rng.random()))):
            x,y=polar(b+rng.random(),math.sqrt(rng.uniform(o0*o0,o1*o1))); plant(pool[rng.integers(len(pool))],x,y,rng.uniform(.8,1.15)); cnt+=1
for k in range(2600):              # far ridges, seen through the channel
    b=rng.uniform(-8,42); r=rng.uniform(560,1150); x,y=r*math.sin(math.radians(b)),r*math.cos(math.radians(b)); plant(pool[rng.integers(len(pool))],x,y,rng.uniform(.9,1.3)); cnt+=1
print('trees',cnt)
# ---------- blades: grass tufts, reeds
def blades(n,h,w,spread,lean,seg=6,mat=None,name='tuft'):
    V=[];F=[];U=[]
    for i in range(n):
        a=rng.uniform(0,6.283); rr=spread*math.sqrt(rng.random()); bx,by=rr*math.cos(a),rr*math.sin(a); H=h*rng.uniform(.55,1.1); d=rng.uniform(0,6.283); L=lean*rng.uniform(.2,1.3)*H; pa=rng.uniform(0,3.14); ww=w*rng.uniform(.7,1.2); b0=len(V)
        bend=rng.random()<.12
        for j in range(seg+1):
            t=j/seg; z=H*(t-.32*lean*t**3); q=t**2.1*L
            if bend and t>.62: z-=(t-.62)*H*1.5; q+=(t-.62)*H*.7
            cx,cy=bx+q*math.cos(d),by+q*math.sin(d); k=ww*(1-t**2.2)*.5+.0006
            V+=[(cx-k*math.cos(pa),cy-k*math.sin(pa),z),(cx+k*math.cos(pa),cy+k*math.sin(pa),z)]; U+=[(0,t),(1,t)]
            if j: o=b0+j*2; F.append((o-2,o-1,o+1,o))
    return mesh(name,V,F,U,mat=mat,link=False)
GT=[blades(46,.62,.011,.22,.45,5,GRASS,'grass%d'%i) for i in range(5)]; RD=[blades(34,2.25,.022,.34,.2,8,REED,'reed%d'%i) for i in range(6)]
def tube(P,r,seg=10):
    P=np.asarray(P,float); V=[];F=[];U=[]
    for i,p in enumerate(P):
        t=P[min(i+1,len(P)-1)]-P[max(i-1,0)]; t/=np.linalg.norm(t); a=np.cross(t,[0,0,1.] if abs(t[2])<.9 else [1.,0,0]); a/=np.linalg.norm(a); b=np.cross(t,a)
        for j in range(seg): th=6.283*j/seg; V.append(p+r[i]*(a*math.cos(th)+b*math.sin(th))); U.append((j/seg,i/len(P)))
    for i in range(len(P)-1):
        for j in range(seg): F.append((i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j))
    return V,F,U
V,F,U=tube([(0,0,0),(0,0,1.95),(0,0,2.0),(0,0,2.17),(0,0,2.19),(0,0,2.38)],[.005,.004,.014,.014,.003,.001],8); CAT=mesh('cattail',V,F,mat=[REED,HEAD],link=False)
mi=np.zeros(len(F),np.int32); mi[16:24]=1; mi[8:16]=1; CAT.polygons.foreach_set('material_index',mi)
for b in np.arange(-75,75,.28):
    d=float(shore(b))
    for k in range(2 if d<130 else 1):
        x,y=polar(b+rng.uniform(0,.28),rng.uniform(.02,1.5)); inst(GT[rng.integers(5)],(x,y,float(height(x,y))-.05),(0,0,rng.uniform(0,6.3)),rng.uniform(.8,1.7)*(1 if d<130 else 1.6))
def reeds(cx,cy,rx,ry,n,cat=.5):
    for i in range(n):
        a=rng.uniform(0,6.283); q=math.sqrt(rng.random()); x,y=cx+rx*q*math.cos(a),cy+ry*q*math.sin(a); s_=rng.uniform(.72,1.05)*(1-.25*q)
        inst(RD[rng.integers(6)],(x,y,-.25),(rng.normal(0,.04),rng.normal(0,.04),rng.uniform(0,6.3)),s_)
        if rng.random()<cat: inst(CAT,(x+rng.normal(0,.15),y+rng.normal(0,.15),-.25),(rng.normal(0,.07),rng.normal(0,.07),0),s_*rng.uniform(.95,1.1))
def g(b,r): return r*math.sin(math.radians(b)),r*math.cos(math.radians(b))
for b,r,rx,ry,n in((-33,17,1.5,.8,20),(-39,20.5,2.4,1.3,34),(30,21,1.7,.9,22),(37,25,3.2,1.5,46),(47,27,3.5,1.8,46)): reeds(*g(b,r),rx,ry,n)
for b in np.concatenate([np.arange(-30,-18,.8),np.arange(-6,3,.45),np.arange(36,60,1.)]):
    x,y=polar(b,-rng.uniform(.4,1.8)); reeds(x,y,1.3,.8,6,.4)
# ---------- lily pads
PM=[]
for i in range(6):
    n=30; notch=.2; V=[(0,0,.006)];U=[(0,0)];F=[]; ph=rng.uniform(0,6,3)
    for j in range(n+1):
        a=notch/2+(6.283-notch)*j/n; 
        for rr in(.5,.9,1.): e=1+.03*math.sin(3*a+ph[0])+.02*math.sin(7*a+ph[1]); z=.006+(.0 if rr<1 else .05*max(0,math.sin(2*a+ph[2]))**2); V.append((rr*e*math.cos(a),rr*e*math.sin(a),z+.012*math.sin(3*a+ph[1])*rr)); U.append((a/6.283,rr))
    for j in range(n):
        o=1+j*3; F.append((0,o,o+3,0)); F.append((o,o+1,o+4,o+3)); F.append((o+1,o+2,o+5,o+4))
    tri=[];
    for q in F:
        if q[0]==q[3]: tri.append(q[:3])
        else: tri+= [(q[0],q[1],q[2]),(q[0],q[2],q[3])]
    PM.append(mesh('pad%d'%i,V,tri,U,mat=PAD,link=False))
V=[];F=[];mi=[]
for ring,(n,el,L,w) in enumerate(((8,.25,1.,.3),(8,.65,.92,.27),(7,1.05,.75,.22))):
    for i in range(n):
        a=6.283*(i+.5*ring)/n; b0=len(V)
        for j in range(6):
            t=j/5; q=L*t*math.cos(el*(.75+.5*t)); z=.1+L*t*math.sin(el*(.75+.5*t)); k=w*math.sin(math.pi*min(.97,t*.85+.12))
            for sgn in(-1,1): V.append((q*math.cos(a)-sgn*k*math.sin(a),q*math.sin(a)+sgn*k*math.cos(a),z+.05*abs(sgn)*k))
            if j: o=b0+j*2; F.append((o-2,o-1,o+1,o)); mi.append(0)
for i in range(40):
    a=rng.uniform(0,6.28); r=.16*math.sqrt(rng.random()); b0=len(V); x,y=r*math.cos(a),r*math.sin(a); V+=[(x-.02,y,.15),(x+.02,y,.15),(x*1.3+.02,y*1.3,.45),(x*1.3-.02,y*1.3,.45)]; F.append((b0,b0+1,b0+2,b0+3)); mi.append(1)
FLW=mesh('lily',V,F,mat=[PET,STA],link=False); FLW.polygons.foreach_set('material_index',np.array(mi,np.int32))
placed=[]
def pads(cx,cy,rx,ry,n,fl):
    c=0
    for tr in range(n*9):
        if c>=n: break
        a=rng.uniform(0,6.283); q=rng.random()**.6; x,y=cx+rx*q*math.cos(a),cy+ry*q*math.sin(a); r=rng.uniform(.085,.165)
        if any((x-X_)**2+(y-Y_)**2<(.86*(r+R_))**2 for X_,Y_,R_ in placed[-900:]): continue
        placed.append((x,y,r)); c+=1; inst(PM[rng.integers(6)],(x,y,.002+rng.random()*.004),(rng.normal(0,.03),rng.normal(0,.03),rng.uniform(0,6.3)),r)
        if rng.random()<fl: inst(FLW,(x+r,y,.0),(rng.normal(0,.12),rng.normal(0,.12),rng.uniform(0,6)),rng.uniform(.055,.08))
for b,r,rx,ry,n in((-24,15.5,3.1,1.9,330),(-31,20,3,2,240),(27,17,2.4,1.4,200),(33,20.5,3,1.6,240),(3,31,3.6,1.8,260),(-12,25,1.6,1.,90)): pads(*g(b,r),rx,ry,n,.035)
print('pads',len(placed))
# ---------- laydown log, stump, rocks
def branchy(p0,p1,r0,r1,lvl,seed):
    q=np.random.default_rng(seed); n=14; t=np.linspace(0,1,n)[:,None]; P=np.array(p0)*(1-t)+np.array(p1)*t; L=np.linalg.norm(np.array(p1)-p0); P+=np.cumsum(q.normal(0,L*.007,(n,3)),0)*np.array([1,1,.6])
    r=r0+(r1-r0)*t[:,0]; r*=1+q.normal(0,.05,n); V,F,U=tube(P,r,14 if lvl==0 else 7); mesh('log',V,F,mat=LOG)
    if lvl<3:
        for k in range((9,5,3)[lvl]):
            i=q.integers(3,n-1); d=(P[i]-P[i-1]); d/=np.linalg.norm(d); s_=q.normal(0,1,3); s_[2]=abs(s_[2])*.9+.15; s_/=np.linalg.norm(s_); dd=d*.55+s_*.85; LL=L*q.uniform(.16,.34); branchy(P[i],P[i]+dd*LL,r[i]*.45,r[i]*.1,lvl+1,int(q.integers(1e9)))
bx,by=polar(-50,1.5); ex,ey=g(-43,17.5); branchy((bx,by,1.2),(ex,ey,-.12),.27,.09,0,5)
bx,by=polar(56,1.); ex,ey=g(44,38); branchy((bx,by,.9),(ex,ey,-.1),.22,.07,0,9)
for b,r,h in((14,23,.55),(16.2,24.4,.3),(-7,38,.6)):
    x,y=g(b,r); th=np.linspace(0,6.283,25)[:-1]; V=[];F=[]
    for i,z in enumerate((-.4,.0,h*.6,h)):
        for a in th: rr=.2*(1.35 if i==0 else 1.12 if i==1 else 1.)*(1+.16*math.sin(3*a+r)+.08*math.sin(7*a)); V.append((rr*math.cos(a),rr*math.sin(a),z+(0 if i<3 else .13*math.sin(2*a+r)+.05*math.sin(9*a))))
    for i in range(3):
        for j in range(24): F.append((i*24+j,i*24+(j+1)%24,(i+1)*24+(j+1)%24,(i+1)*24+j))
    V.append((0,0,h-.12)); 
    o=mesh('stump',V,F+[(72+j,72+(j+1)%24,96,96) for j in range(0)],mat=LOG); o.location=(x,y,0); inst(mesh('stumpcap',V,[(72+j,72+(j+1)%24,96) for j in range(24)],mat=LOG,link=False),(x,y,0))
import bmesh
RK=[]
for i in range(6):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1); q=np.random.default_rng(i+40); k=q.normal(0,1,(14,3)); k/=np.linalg.norm(k,axis=1)[:,None]; cut=q.uniform(.55,.9,14)
    for v in bm.verts:
        p=np.array(v.co)
        for a,c in zip(k,cut):
            d=p@a
            if d>c: p-=a*(d-c)*.93
        v.co=p*(1+.03*fbm(p[0]*3+i,p[1]*3+p[2]*2,3))
    m=bpy.data.meshes.new('rock%d'%i); bm.to_mesh(m); m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool)); m.materials.append(ROCK); RK.append(m)
for lo,hi,n in((-20,-9,42),(60,74,60),(-70,-60,26),(9,14,16)):
    for i in range(n): x,y=polar(rng.uniform(lo,hi),rng.uniform(-.7,1.1)); s_=rng.uniform(.18,.75); inst(RK[rng.integers(6)],(x,y,float(height(x,y))+.03),tuple(rng.uniform(0,6.3,3)),(s_*rng.uniform(.8,1.4),s_,s_*rng.uniform(.5,.9)))
# ---------- dock under our feet, plus an old dock and boathouse across the water
def box(c,d,mat,rot=0,jit=0,name='board'):
    x,y,z=[k/2 for k in d]; e=min(d)*.12; V=[];F=[]
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); 
    for v in bm.verts: v.co=(v.co.x*d[0],v.co.y*d[1],v.co.z*d[2])
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=e,segments=2,affect='EDGES'); m=bpy.data.meshes.new(name); bm.to_mesh(m); m.materials.append(mat); o=inst(m,c,(rng.normal(0,jit),rng.normal(0,jit),rot+rng.normal(0,jit))); return o
DZ=EYE-1.62; y=-2.2
while y<2.75: w=.142; box((rng.normal(0,.012),y,DZ-.02+rng.normal(0,.002)),(2.3+rng.uniform(-.03,.03),w,.038),DECK,0,.003); y+=w+rng.uniform(.006,.014)
for x in(-1.02,1.02): box((x,.2,DZ-.12),(.05,5.1,.16),POST)
box((0,2.78,DZ-.12),(2.2,.045,.17),POST)
def pile(x,y,top,r=.095): V,F,U=tube([(0,0,-2),(0,0,0),(0,0,top-.02),(0,0,top)],[r*1.05,r,r*.97,r*.86],20); V=[*V,(0,0,top+.002)]; n=len(V)-1; mesh('pile',V,F,mat=POST).location=(x,y,0); inst(mesh('pc',V,[(60+j,60+(j+1)%20,n) for j in range(20)],mat=LOG,link=False),(x,y,0))
for x in(-1.2,1.2): pile(x,2.62,DZ+.5 if x<0 else DZ+.06)
ROPE=M('rope'); ROPE=ROPE.end(ROPE.pbr((.5,.42,.28),.95,None,.1))
for k in range(4):
    a=np.linspace(0,6.283,24); V,F,U=tube([( -1.2+.112*math.cos(q),2.62+.112*math.sin(q),DZ+.2+k*.026+.004*q/6) for q in a],[.0125]*24,8); mesh('rope',V,F,mat=ROPE)
def across(b,L):
    d=float(shore(b)); ux,uy=math.sin(math.radians(b)),math.cos(math.radians(b)); rot=-math.radians(b)
    for i in range(int(L/.16)): r=d+2-i*.16; box((ux*r,uy*r,.55),(1.5,.145,.04),DECK,rot,.006)
    for i in range(0,int(L),2):
        for s_ in(-.7,.7): r=d+1-i; pile(ux*r+uy*s_,uy*r-ux*s_,.95,.07)
    r=d+6; c=(ux*r,uy*r); z0=float(height(*c))
    TIN=M('tin'); TIN=TIN.end(TIN.pbr(TIN.mix(TIN.noise(1.2,6),(.2,.09,.05),(.3,.27,.25)),.55,None,.5)); WALL=wood('wall',(.27,.2,.15),(.09,.06,.045),(9,9,1.),False); DARK=M('dark'); DARK=DARK.end(DARK.pbr((.012,.012,.014),.15,None,.6))
    W_,Dp,Hh=6.,5.,2.7
    for i in range(24): box((c[0]+uy*(-W_/2+.125+i*.25)-ux*Dp/2,c[1]-ux*(-W_/2+.125+i*.25)-uy*Dp/2,z0+Hh/2+.1),(.24,.05,Hh),WALL,rot,.003)
    for s_ in(-1,1): box((c[0]+uy*s_*W_/2,c[1]-ux*s_*W_/2,z0+Hh/2+.1),(.08,Dp,Hh),WALL,rot)
    P=lambda a,t,z:(c[0]+uy*a+ux*t,c[1]-ux*a+uy*t,z0+z)
    mesh('gable',[P(-W_/2,-Dp/2+.02,Hh),P(W_/2,-Dp/2+.02,Hh),P(0,-Dp/2+.02,Hh+1.7)],[(0,1,2)],mat=WALL,smooth=False)
    mesh('roof',[P(-W_/2-.5,-Dp/2-.6,Hh-.2),P(0,-Dp/2-.6,Hh+1.75),P(W_/2+.5,-Dp/2-.6,Hh-.2),P(-W_/2-.5,Dp/2+.4,Hh-.2),P(0,Dp/2+.4,Hh+1.75),P(W_/2+.5,Dp/2+.4,Hh-.2)],[(0,1,4,3),(1,2,5,4)],mat=TIN,smooth=False)
    for a,w,h,z in((-1.7,1.,1.,1.6),(1.7,1.,1.,1.6),(0,1.05,2.05,1.1)): o=box((*P(a,-Dp/2-.04,z)[:3],),(w,.04,h),DARK,rot); box(P(a,-Dp/2-.05,z+h/2+.05),(w+.2,.07,.1),DECK,rot); [box(P(a+s_*(w/2+.05),-Dp/2-.05,z),(.1,.07,h),DECK,rot) for s_ in(-1,1)]
across(-20.5,9)
# ---------- light
MO={'dawn':dict(f='spruit_clean.hdr',sun=218,at=33,k=1.),'day':dict(f='syfer_clean.hdr',sun=215.9,at=-118,k=1.),'dusk':dict(f='fire_clean.hdr',sun=239.6,at=6,k=1.)}[MOOD]
w=bpy.data.worlds.new('w'); sc.world=w
try: w.use_nodes=True
except Exception: pass
t=w.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputWorld'); bg=t.nodes.new('ShaderNodeBackground'); e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(W+'bake/'+MO['f']); mp=t.nodes.new('ShaderNodeMapping'); tc=t.nodes.new('ShaderNodeTexCoord')
t.links.new(tc.outputs['Generated'],mp.inputs[0]); t.links.new(mp.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],bg.inputs[0]); t.links.new(bg.outputs[0],o.inputs[0])
# blender equirect: image centre looks down +X... measured: u=.5 -> -Y? handled by azimuth below
sunaz=MO['sun']; at=MO['at']
# direction for u: phi = -(u*2pi - pi) measured from +X toward +Y => bearing right of +Y = 90-deg(phi)
phi=-(sunaz-180); bearing=90-phi
mp.inputs['Rotation'].default_value=(0,0,math.radians(at-bearing))
bg.inputs[1].default_value=MO['k']; w.cycles.sampling_method='AUTOMATIC'
if MOOD=='dawn':
    L=bpy.data.lights.new('sun','SUN'); L.energy=5.; L.angle=.02; L.color=(1.,.66,.36); lo=bpy.data.objects.new('sun',L); col.objects.link(lo); el=11.; lo.rotation_euler=(math.radians(90-el),0,math.radians(180-at))
# ---------- camera and render
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); col.objects.link(co); co.location=(0,0,EYE); co.rotation_euler=(math.pi/2,0,0); sc.camera=co
cam.type='PANO'
LON=62; LA0,LA1=-42,38
tgt=cam if hasattr(cam,'panorama_type') else cam.cycles
tgt.panorama_type='EQUIRECTANGULAR'; tgt.longitude_min=-math.radians(LON); tgt.longitude_max=math.radians(LON); tgt.latitude_min=math.radians(LA0); tgt.latitude_max=math.radians(LA1)
cam.clip_end=5000
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.adaptive_min_samples=12; c.max_bounces=6; c.transparent_max_bounces=24; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=3; c.sample_clamp_indirect=6; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.caustics_reflective=False; c.caustics_refractive=False; c.filter_width=1.2
sc.render.resolution_x=RX; sc.render.resolution_y=int(round(RX*(LA1-LA0)/(2*LON)/2)*2); sc.render.resolution_percentage=100; sc.render.threads_mode='AUTO'; sc.render.use_persistent_data=False
c.use_auto_tile=True; c.tile_size=2048
vl=sc.view_layers[0]; vl.use_pass_z=True; a=vl.aovs.add(); a.name='water'; a.type='VALUE'
sc.render.image_settings.media_type='MULTI_LAYER_IMAGE'; sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
sc.render.image_settings.color_depth='16'; sc.render.image_settings.exr_codec='ZIP'
if len(args)>4:
    b0,b1=float(args[4]),float(args[5]); r=sc.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x=0; r.border_max_x=1; r.border_min_y=(b0-LA0)/(LA1-LA0); r.border_max_y=(b1-LA0)/(LA1-LA0)
sc.render.filepath=W+'bake/'+OUT
t0=time.time(); bpy.ops.render.render(write_still=True); print('render',time.time()-t0,sc.render.resolution_x,sc.render.resolution_y)
