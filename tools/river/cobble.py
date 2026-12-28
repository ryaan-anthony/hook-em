"""The river bar from straight above: rounded granite, quartzite and slate, bedded in gravel and sand. Tiles seamlessly. Colour with soft contact shade, plus slope and height."""
import os,sys
exec(open('/root/work/bake/sprites.py').read().replace("bake/spr/","bake/spr4/").replace("bake/sprq/","bake/spr4q/"))
import mathutils,bmesh
clear(); w_=3.2; px=2048; r=np.random.default_rng(31); HF=np.zeros((512,512)) # coarse height map used to settle each stone on those below
def stone_mesh(i):
    q=np.random.default_rng(200+i); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1); K=q.normal(0,1,(9,3)); K/=np.linalg.norm(K,axis=1)[:,None]; cut=q.uniform(.72,.97,9); A=q.normal(0,1,(5,3)); ph=q.uniform(0,6,5)
    for v in bm.verts:
        p=np.array(v.co)
        for a,c in zip(K,cut):
            d=p@a; e=.10
            if d>c-e: p-=a*(max(0,d-c)*.9+max(0,min(e,d-c+e))**2/(4*e)*.5)
        p*=1+.045*sum(math.sin(p@(a*1.7)+h) for a,h in zip(A,ph))/2.2; v.co=p
    m=bpy.data.meshes.new('st%d'%i); bm.to_mesh(m); m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool)); return m
SM=[stone_mesh(i) for i in range(14)]
def rockmat(name,c0,c1,band=0,speck=.5,sp=(.05,.05,.05)):
    m=M(name); n=m.noise(2.2,8,.62); c=m.mix(n,c0,c1); v=m.mix(m.rnd(),(.62,.62,.62),(1.25,1.22,1.18)); c=m.mix(1.,c,v,'MULTIPLY')
    if band: g=m.noise(1.1,3,.5,stretch=(1,1,7),dist=.6); c=m.mix(m.ramp(g,[(.47,(0,0,0)),(.52,(1,1,1)),(.56,(0,0,0))]),c,band)
    g=m.noise(46,2,.6); c=m.mix(m.ramp(g,[(.60,(0,0,0)),(.66,(speck,)*3)]),c,sp); g2=m.noise(61,2,.6); c=m.mix(m.ramp(g2,[(.63,(0,0,0)),(.68,(speck*.8,)*3)]),c,(.55,.53,.50)); return m.end(m.pbr(c,.75,m.bump(m.noise(16,6,.65),.22,.02),.3))
MT_=[rockmat('gr',(.26,.25,.235),(.40,.385,.36)),rockmat('gd',(.10,.105,.105),(.19,.19,.18),(.42,.41,.39),.25),rockmat('tan',(.31,.255,.19),(.44,.375,.29),0,.35),rockmat('red',(.23,.145,.115),(.33,.225,.18),0,.35),rockmat('wh',(.50,.485,.45),(.66,.64,.60),0,.18,(.28,.24,.2)),rockmat('sl',(.13,.15,.155),(.21,.235,.235),0,.15),rockmat('gn',(.17,.19,.155),(.27,.285,.235),(.40,.40,.36),.3)]
PW=[.30,.17,.16,.09,.08,.12,.08]; g_=np.arange(512)*w_/512-w_/2; GX,GY=np.meshgrid(g_,g_); cnt=0
def place(R,sink=.35):
    global cnt
    x,y=r.uniform(-w_/2,w_/2,2); a=r.uniform(0,6.283); sx,sy,sz=R*r.uniform(1.,1.45),R*r.uniform(.72,1.),R*r.uniform(.42,.72); dx=(GX-x+w_/2)%w_-w_/2; dy=(GY-y+w_/2)%w_-w_/2; u=dx*math.cos(a)+dy*math.sin(a); v=-dx*math.sin(a)+dy*math.cos(a); q=(u/sx)**2+(v/sy)**2; I=q<.8
    if not I.any(): return
    base=np.quantile(HF[I],.62); z=base+sz*(1-sink*2); 
    if base>R*1.1+.035: return
    dome=z+sz*np.sqrt(np.clip(1-q,0,1)); HF[q<1]=np.maximum(HF[q<1],dome[q<1]); m=SM[r.integers(14)].copy(); m.materials.clear(); m.materials.append(MT_[r.choice(7,p=PW)]); rot=(r.normal(0,.13),r.normal(0,.13),a); cnt+=1
    for i in(-w_,0,w_):
        for j in(-w_,0,w_):
            if abs(x+i)<w_/2+sx*1.2 and abs(y+j)<w_/2+sx*1.2: o=inst(m,(x+i,y+j,z),rot,(sx,sy,sz)); o['k']=cnt
for R,n in((.145,16),(.10,46),(.066,150),(.042,520),(.026,1500),(.0155,3300)):
    for i in range(n): place(R*r.uniform(.8,1.25),.36 if R>.05 else .30)
print('stones',cnt,HF.max(),flush=True)
sm=M('sandr'); gr=sm.noise(700,2,.8); c=sm.mix(sm.ramp(gr,[(.35,(0,0,0)),(.65,(1,1,1))]),(.17,.15,.12),(.34,.31,.26)); sm=sm.end(sm.pbr(c,.9,sm.bump(gr,.4,.002),.2)); mesh('bed',[(-3,-3,0),(3,-3,0),(3,3,0),(-3,3,0)],[(0,1,2,3)],mat=sm)
# object random must match across tile copies: drive it by index
for o in col.objects:
    if 'k' in o: o.pass_index=o['k']
for m in MT_:
    for nd in list(m.node_tree.nodes):
        if nd.type=='OBJECT_INFO':
            t_=m.node_tree; w2=t_.nodes.new('ShaderNodeTexWhiteNoise'); w2.noise_dimensions='1D'; t_.links.new(nd.outputs['Object Index'],w2.inputs['W'])
            for l in list(nd.outputs['Random'].links): t_.links.new(w2.outputs['Value'],l.to_socket)
vl.use_pass_z=True; cam.type='ORTHO'; co.location=(0,0,5); co.rotation_euler=(0,0,0); cam.clip_end=20; sc.render.resolution_x=sc.render.resolution_y=px; cam.ortho_scale=w_; c_=sc.cycles; c_.samples=20; sc.render.filepath=SD+'_cob.exr'; bpy.ops.render.render(write_still=True); import OpenEXR; ch={}
for p in OpenEXR.File(SD+'_cob.exr').parts:
    for k,v in p.channels.items(): ch[k]=v.pixels
print(sorted(ch)); g=lambda s:[v for k,v in ch.items() if s in k][0].astype(np.float32); nr=np.stack([g('Denoising Normal.'+q) for q in 'XYZ'],-1); np.savez_compressed(SD+'cobble.npz',c=den(g('Combined_amb')[...,:3],g('Denoising Albedo')[...,:3],nr).astype(np.float16),n=nr.astype(np.float16),z=(5-g('Depth')).astype(np.float32)); print('COBBLE DONE')
