"""Beach plants and sand. Sea oats, dune shrubs and beach grass as relightable sprites; a close-up sand tile with shell bits."""
import os,sys
os.environ.setdefault('SPP','16')
exec(open('/root/work/bake/sprites.py').read().replace("bake/spr/","bake/spr3/").replace("bake/sprq/","bake/spr3q/"))
sys.path.insert(0,'/root/work/bake'); import mtree as MT, mathutils
OAT=strip('oat',(.085,.115,.035),(.23,.20,.085)); HD=strip('hd',(.30,.23,.12),(.40,.33,.19)); LOW=strip('low',(.05,.085,.022),(.13,.14,.05))
def tuft(cx,cy,n,h,w,spread,lean,mat,heads=0,seed=0):
    r=np.random.default_rng(seed); V=[];F=[];U=[]; HV=[];HF=[];HU=[]
    for i in range(n):
        a=r.uniform(0,6.283); q=spread*r.random()**.6; x,y=cx+q*math.cos(a),cy+q*math.sin(a); L=h*r.uniform(.5,1.15); b=a+r.normal(0,.7); ln=lean*r.uniform(.3,1.4); wd=w*r.uniform(.6,1.2); o=len(V); sd=np.array([-math.sin(b),math.cos(b),0]); top=None
        for j in range(8):
            t=j/7; d=ln*t**2.1*L; z=L*(t-.32*ln*t**2.6); p=np.array([x+math.cos(b)*d+.10*L*t*t,y+math.sin(b)*d,z]); k=wd*(1-t**1.6)*.5+.0006; V+= [p-sd*k,p+sd*k]; U+=[(0,t),(1,t)]
            if j: F.append((o+2*j-2,o+2*j-1,o+2*j+1,o+2*j))
    for i in range(heads):
        a=r.uniform(0,6.283); q=spread*.6*r.random(); x,y=cx+q*math.cos(a),cy+q*math.sin(a); L=h*r.uniform(1.25,1.65); b=r.normal(.25,.9); ln=r.uniform(.18,.34); P=np.array([[x+math.cos(b)*ln*L*t**2.4,y+math.sin(b)*ln*L*t**2.4,L*(t-.10*t**5)] for t in np.linspace(0,1,10)]); v,_,u,f=MT.tube(P,np.linspace(.0024,.0012,10),3); o=len(HV); HV+=list(v); HU+=[(.5,.5)]*len(v); HF+=[tuple(g+o) for g in f]
        for j in range(46):
            t=.70+.32*(j/46); p=np.array([x+math.cos(b)*ln*L*t**2.4,y+math.sin(b)*ln*L*t**2.4,L*(t-.10*t**5)]); d=np.array([math.cos(b)*.6+r.normal(0,.35),math.sin(b)*.6+r.normal(0,.35),-.75+r.normal(0,.25)]); d/=np.linalg.norm(d); l=r.uniform(.03,.055)*(1.25-abs(j/46-.45)); s=np.cross(d,[r.normal(),r.normal(),.4]); s/=np.linalg.norm(s); o=len(HV); HV+=[p,p+d*l*.5+s*l*.26,p+d*l,p+d*l*.5-s*l*.26]; HU+=[(.5,.5)]*4; HF+=[(o,o+1,o+2),(o,o+2,o+3)]
    mesh('tf',V,F,U,mat=mat)
    if HV: mesh('hd',HV,HF,HU,mat=HD)
def shrub(seed,w,h):
    r=np.random.default_rng(seed); import mathutils
    m=M('sl%d'%seed); at=m.n('ShaderNodeVertexColor'); at.layer_name='c'; m=m.end(m.trans(m.pbr(at.outputs[0],.45,None,.4),m.mix(1.,at.outputs[0],(1.7,1.8,1.),'MULTIPLY'),.25)); V=[];F=[];C=[]
    lobes=[(r.uniform(-w*.36,w*.36),r.uniform(-.3,.3),r.uniform(.15,.52)*h,r.uniform(.22,.36)*w,r.uniform(.28,.44)*h) for _ in range(9)]
    for i in range(5200):
        c=lobes[r.integers(9)]; d=MT.nrm(r.normal(0,1,3)); d[2]=abs(d[2])*1.0-.15; p=np.array(c[:3])+d*[c[3],c[3],c[4]]*r.uniform(.72,1.03)
        if p[2]<.02: continue
        v,u,f=MT.leaf(r.uniform(.035,.06),r.uniform(.014,.024),.3,.1); q=mathutils.Vector(MT.nrm(d+[0,0,.5]+r.normal(0,.5,3))).to_track_quat('Z','Y').to_matrix(); o=len(V); V+=list(v@np.array(q).T+p); F+=[tuple(x+o) for x in f]; C+=[np.array((.045,.075,.030) if r.random()<.7 else (.085,.11,.045))*r.uniform(.7,1.3)]*len(v)
    o=mesh('sh',V,F,np.zeros((len(V),2)),mat=m); at=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.concatenate([np.array(C),np.ones((len(C),1))],1).astype(np.float32).ravel())
    for i in range(14): P=np.linspace([r.normal(0,.12)*w,0,-.05],[r.uniform(-.4,.4)*w,r.uniform(-.2,.2),r.uniform(.4,.85)*h],5); P[1:-1]+=r.normal(0,.03,(3,3)); v,_,u,f=MT.tube(P,np.linspace(.012,.004,5),5); mesh('st',v,f,u,mat=POST)
for i in range(4):
    clear()
    for k in range(5): tuft(rng.uniform(-.45,.45),rng.uniform(-.3,.3),34,.82,.0085,.16,.55,OAT,heads=(3,2,4,1)[i] if k<3 else 1,seed=i*10+k)
    shoot(f'oat{i}',512,512,1.9,z0=-.05)
for i in range(2): clear(); shrub(i+3,1.9,1.05); shoot(f'shr{i}',512,512,2.2,z0=-.05)
for i in range(2):
    clear()
    for k in range(9): tuft(rng.uniform(-.7,.7),rng.uniform(-.3,.3),26,.38,.0075,.14,.9,LOW,seed=90+i*10+k)
    shoot(f'low{i}',512,512,1.9,z0=-.05)
# sand from above
clear()
co.location=(0,0,50); co.rotation_euler=(0,0,0); w_=1.6; px=1024
r=np.random.default_rng(12); K=[(int(r.integers(-3*2**o,3*2**o+1)),int(r.integers(-3*2**o,3*2**o+1)),r.uniform(0,6.283),.5**o) for o in range(5) for _ in range(8)]
g_=np.linspace(-w_*.7,w_*.7,560); X,Y=np.meshgrid(g_,g_); Z=sum(a*np.sin(2*math.pi*(i*X+j*Y)/w_+p) for i,j,p,a in K)*.0028
for i in range(150):
    x,y=r.uniform(-w_/2,w_/2,2); s=r.uniform(.008,.03); dx=(X-x+w_/2)%w_-w_/2; dy=(Y-y+w_/2)%w_-w_/2; q=(dx*dx+dy*dy)/s**2; Z+=-.30*s*np.exp(-q*1.6)+.12*s*np.exp(-(np.sqrt(q)-1.25)**2*5)
n=len(g_); i=np.arange((n-1)*n).reshape(n-1,n)[:,:-1].ravel(); sm=M('sm'); gr=sm.noise(900,2,.8); gr2=sm.noise(5,5,.6); c=sm.mix(sm.ramp(gr,[(.35,(0,0,0)),(.65,(1,1,1))]),(.33,.265,.19),(.53,.455,.35)); c=sm.mix(sm.ramp(sm.noise(700,1,.5),[(.70,(0,0,0)),(.735,(1,1,1))]),c,(.17,.12,.085)); c=sm.mix(sm.ramp(sm.noise(610,1,.5),[(.71,(0,0,0)),(.74,(1,1,1))]),c,(.72,.67,.58)); sm=sm.end(sm.pbr(c,.9,sm.bump(gr,.35,.0016),.2)); mesh('sand',np.stack([X,Y,Z],-1).reshape(-1,3),np.stack([i,i+1,i+n+1,i+n],1),mat=sm)
sh=M('shl'); at=sh.n('ShaderNodeVertexColor'); at.layer_name='c'; sh=sh.end(sh.pbr(at.outputs[0],.35,None,.5))
for i in range(95):
    s=r.uniform(.003,.013)*(2.0 if r.random()<.05 else 1); th=np.linspace(0,6.283,9)[:-1]; V=[(0,0,s*.45)]+[(math.cos(t)*s*(1+.3*r.random()),math.sin(t)*s*.75*(1+.3*r.random()),0) for t in th]; R=np.array(mathutils.Euler((r.normal(0,.4),r.normal(0,.4),r.uniform(0,6.28))).to_matrix()); V=np.array(V)@R.T; x,y=r.uniform(-w_/2,w_/2,2); col_=np.array([(.62,.56,.47),(.50,.36,.26),(.72,.69,.62),(.24,.21,.19),(.55,.42,.30)][r.integers(5)])*r.uniform(.8,1.15)
    for a in(-w_,0,w_):
        for b in(-w_,0,w_):
            if abs(x+a)<w_*.6 and abs(y+b)<w_*.6: o=mesh('s',V+[x+a,y+b,s*.05],[(0,k+1,(k+1)%8+1) for k in range(8)],np.zeros((9,2)),mat=sh); at=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.tile([*col_,1],9).astype(np.float32))
sc.render.resolution_x=sc.render.resolution_y=px; cam.ortho_scale=w_; sc.render.filepath=SD+'_t.exr'; bpy.ops.render.render(write_still=True); import OpenEXR; ch={}
for p in OpenEXR.File(SD+'_t.exr').parts:
    for k,v in p.channels.items(): ch[k]=v.pixels
g=lambda s:[v for k,v in ch.items() if s in k][0].astype(np.float32); nr=np.stack([g('Denoising Normal.'+q) for q in 'XYZ'],-1); np.savez_compressed(SD+'sand.npz',c=den(g('Combined_amb')[...,:3],g('Denoising Albedo')[...,:3],nr).astype(np.float16),n=nr.astype(np.float16)); print('DONE')
