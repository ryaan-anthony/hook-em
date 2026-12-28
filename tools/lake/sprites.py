# path-traced sprites that can be re-lit at runtime: ambient plus four suns, kept as separate light groups
import os
exec(open('/root/work/bake/lib.py').read())
import ctypes,glob
SD=W+('bake/spr/' if float(os.environ.get('Q','1'))==1 else 'bake/sprq/'); SPP=int(os.environ.get('SPP','14')); Q=float(os.environ.get('Q','1'))
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=SPP; c.use_adaptive_sampling=False; c.max_bounces=5; c.transparent_max_bounces=20; c.diffuse_bounces=2; c.glossy_bounces=2; c.sample_clamp_indirect=4; c.sample_clamp_direct=12; c.use_denoising=False; c.caustics_reflective=False; c.caustics_refractive=False; c.filter_width=1.2
sc.render.film_transparent=True; vl=sc.view_layers[0]
for p in ('use_pass_diffuse_color','use_pass_normal'): setattr(vl,p,True)
try: vl.cycles.denoising_store_passes=True
except Exception as e: print(e)
sc.render.image_settings.media_type='MULTI_LAYER_IMAGE'; sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; sc.render.image_settings.color_depth='32'
w=bpy.data.worlds.new('w'); sc.world=w
try: w.use_nodes=True
except Exception: pass
t=w.node_tree; t.nodes.clear(); o_=t.nodes.new('ShaderNodeOutputWorld'); bg=t.nodes.new('ShaderNodeBackground'); tc=t.nodes.new('ShaderNodeTexCoord'); sx=t.nodes.new('ShaderNodeSeparateXYZ'); rp=t.nodes.new('ShaderNodeValToRGB')
t.links.new(tc.outputs['Generated'],sx.inputs[0]); t.links.new(sx.outputs[2],rp.inputs[0]); rp.color_ramp.elements[0].color=(.22,.24,.2,1); rp.color_ramp.elements[0].position=.0; rp.color_ramp.elements[1].color=(1,1,1,1); rp.color_ramp.elements[1].position=.25; t.links.new(rp.outputs[0],bg.inputs[0]); t.links.new(bg.outputs[0],o_.inputs[0])
G=['amb','front','left','back','right']
for g in G: l=vl.lightgroups.add(); l.name=g
w.lightgroup='amb'
for g,az in (('front',180),('left',-90),('back',0),('right',90)):   # bearing the light comes FROM, camera looks along +Y
    L=bpy.data.lights.new(g,'SUN'); L.energy=3.14; L.angle=.03; lo=bpy.data.objects.new(g,L); col.objects.link(lo); el=26 if g!='back' else 22; lo.rotation_euler=(math.radians(90-el),0,math.radians(180-az)); lo.lightgroup=g
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); col.objects.link(co); sc.camera=co; cam.type='ORTHO'; cam.clip_end=3000
KEEP=set(col.objects)
def clear():
    for o in list(col.objects):
        if o not in KEEP: bpy.data.objects.remove(o)
# ---- Intel's denoiser ships inside bpy
ctypes.CDLL('/usr/local/lib/python3.13/dist-packages/bpy/lib/libOpenImageDenoise_core.so.2.5.0',mode=ctypes.RTLD_GLOBAL) if 0 else None; lib=ctypes.CDLL('/usr/local/lib/python3.13/dist-packages/bpy/lib/libOpenImageDenoise.so.2'); V=ctypes.c_void_p
lib.oidnNewDevice.restype=V; lib.oidnNewFilter.restype=V; lib.oidnNewFilter.argtypes=[V,ctypes.c_char_p]; lib.oidnCommitDevice.argtypes=[V]; S_=ctypes.c_size_t
lib.oidnSetSharedFilterImage.argtypes=[V,ctypes.c_char_p,V,ctypes.c_int,S_,S_,S_,S_,S_]; lib.oidnCommitFilter.argtypes=[V]; lib.oidnExecuteFilter.argtypes=[V]
try: lib.oidnSetFilterBool.argtypes=[V,ctypes.c_char_p,ctypes.c_bool]; setb=lib.oidnSetFilterBool
except AttributeError: lib.oidnSetFilter1b.argtypes=[V,ctypes.c_char_p,ctypes.c_bool]; setb=lib.oidnSetFilter1b
dev=lib.oidnNewDevice(1); lib.oidnCommitDevice(dev)
def den(x,al,nr):
    x=np.ascontiguousarray(x,np.float32); al=np.ascontiguousarray(al,np.float32); nr=np.ascontiguousarray(nr,np.float32); out=np.zeros_like(x); H,W_=x.shape[:2]; f=lib.oidnNewFilter(dev,b'RT')
    for n,a in ((b'color',x),(b'albedo',al),(b'normal',nr),(b'output',out)): lib.oidnSetSharedFilterImage(f,n,a.ctypes.data,3,W_,H,0,0,0)
    setb(f,b'hdr',True); lib.oidnCommitFilter(f); lib.oidnExecuteFilter(f); return out
def shoot(name,px,py,wm,cx=0,z0=0,y=-400):
    if Q==1 and os.path.exists(SD+name+'.npz'): return
    px=int(px*Q);py=int(py*Q); sc.render.resolution_x=px; sc.render.resolution_y=py; cam.ortho_scale=wm if px>=py else wm*py/px; hm=wm*py/px; co.location=(cx,y,z0+hm/2); co.rotation_euler=(math.pi/2,0,0)
    sc.render.filepath=SD+'_tmp%d.exr'%os.getpid(); t0=time.time(); bpy.ops.render.render(write_still=True)
    import OpenEXR; ch={}
    for p in OpenEXR.File(SD+'_tmp%d.exr'%os.getpid()).parts:
        for k,v in p.channels.items(): ch[k]=v.pixels
    g=lambda s:[v for k,v in ch.items() if s in k][0].astype(np.float32)
    al=g('Denoising Albedo')[...,:3]; nr=np.stack([g('Denoising Normal.'+q) for q in 'XYZ'],-1); A=g('Combined.Combined' if any('Combined.Combined' in k for k in ch) else '.Combined')[...,3]
    if name=='probe': print(sorted(ch))
    R={k:den(g('Combined_'+k)[...,:3],al,nr) for k in G}; np.savez_compressed(SD+name+'.npz',a=np.clip(A,0,1).astype(np.float16),**{k:v.astype(np.float16) for k,v in R.items()}); print(name,px,py,'%.0fs'%(time.time()-t0),flush=True)
os.makedirs(SD,exist_ok=True)
