# sprites -> two textures per atlas: colour+alpha (webp) and light transport (jpg: front/left/right | back/ambient)
import numpy as np,cv2,sys,os
from PIL import Image
D='/root/work/bake/'+(sys.argv[2] if len(sys.argv)>2 else 'spr')+'/'; K=1.2
def load(n,w,h):
    crop=n.endswith('@'); d=np.load(D+n.rstrip('@')+'.npz'); d_=d
    if crop:
        class Q: pass
        k=d['a'].shape[1]; d={f:d_[f][:,k//4:k-k//4] for f in d_.files}; fs=list(d); q=Q(); r={f:cv2.resize(d[f].astype(np.float32),(w,h),interpolation=cv2.INTER_AREA) for f in fs}; return r
    r={k:cv2.resize(d[k].astype(np.float32),(w,h),interpolation=cv2.INTER_AREA) for k in d.files}; return r
def fill(x,a):   # push colour outward so filtering never pulls in black
    out=x*a[...,None]; w=a.copy(); lv=[(out,w)]
    while min(lv[-1][1].shape)>2: o,q=lv[-1]; s=(max(1,q.shape[1]//2),max(1,q.shape[0]//2)); lv.append((cv2.resize(o,s,interpolation=cv2.INTER_AREA),cv2.resize(q,s,interpolation=cv2.INTER_AREA)))
    acc=lv[-1][0]/np.maximum(lv[-1][1],1e-4)[...,None]
    for o,q in lv[-2::-1]: up=cv2.resize(acc,(q.shape[1],q.shape[0]),interpolation=cv2.INTER_LINEAR); k=np.clip(q*1.02,0,1)[...,None]; acc=np.where(q[...,None]>1e-3,o/np.maximum(q,1e-3)[...,None]*k+up*(1-k),up)
    return acc
lum=np.array([.2126,.7152,.0722],np.float32)
def atlas(name,W,H,cells,q=86):
    T1=np.zeros((H,W,4),np.float32); S={k:np.zeros((H,W),np.float32) for k in('front','left','right','back','amb')}
    for n,x,y,w,h in cells:
        if not os.path.exists(D+n.rstrip('@')+'.npz'): print('missing',n); continue
        r=load(n,w,h); a=np.clip(r['a'],0,1); un=lambda k:r[k]/np.maximum(a,.02)[...,None]*(a>.02)[...,None]
        c=fill(sum(un(k)*g for k,g in(('amb',.6),('front',.5),('left',.25),('right',.25),('back',.3))),a); c=c/np.maximum(c@lum,1e-4)[...,None]*.25
        T1[y:y+h,x:x+w,:3]=np.sqrt(np.clip(c,0,1)); T1[y:y+h,x:x+w,3]=a
        for k in S: S[k][y:y+h,x:x+w]=np.sqrt(np.clip(fill((un(k)@lum)[...,None].repeat(3,2),a)[...,0]/K,0,1))
    Image.fromarray((T1*255+.5).astype(np.uint8),'RGBA').save(f'/root/work/game/{name}.webp',quality=q,method=5,exact=True)
    h=lambda k:cv2.resize(S[k],(W//2,H//2),interpolation=cv2.INTER_AREA); L=np.dstack([h('front'),h('left'),h('right')]); R_=np.dstack([h('back'),h('amb'),h('amb')]); T2=np.hstack([L,R_])
    cv2.imwrite(f'/root/work/game/{name}-l.jpg',(T2[...,::-1]*255+.5).astype(np.uint8),[1,88,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,0x111111]); print(name,os.path.getsize(f'/root/work/game/{name}.webp')//1024,os.path.getsize(f'/root/work/game/{name}-l.jpg')//1024,'KB')
SETS=dict(
 alpine=(4096,1536,[(f'al{i}@',i*512,0,512,1024) for i in range(8)]+[(n,i*512,1024,512,512) for i,n in enumerate(('yf0','yf1','wil0','wil1','gr0','gr1'))]+[('../spr/lay',3072,1024,1024,512)]),
 trees=(4096,2048,[(f'tree{i}',i%4*1024,i//4*1024,1024,1024) for i in range(8)]),
 bank=(4096,2048,[(f'bankb{i}' if os.path.exists(D+f'bankb{i}.npz') else f'bank{i}',0,i*512,4096,512) for i in range(3)]+[('reed0',0,1536,512,512),('reed1',512,1536,512,512)]+[(f'snag{i}',1024+i*256,1536,256,512) for i in range(4)]+[('lay',2048,1536,1024,512),('house',3072,1536,1024,512)]),
 far=(4096,512,[('far',0,0,4096,512)]), pads=(1024,1024,[('pads',0,0,1024,1024)]),
 dune=(2048,1024,[(f'oat{i}',i*512,0,512,512) for i in range(4)]+[('shr0',0,512,512,512),('shr1',512,512,512,512),('low0',1024,512,512,512),('low1',1536,512,512,512)]),
 mtrees=(4096,2048,[(f'mtree{i}',i*1024,0,1024,1024) for i in range(4)]+[(f'mcl{i}',i*512,1024,512,512) for i in range(4)]+[('mdead',2048,1024,512,512),('mroots',2560,1024,512,512),('mfar',0,1536,4096,512)]))
for n in sys.argv[1].split(','): atlas(n,*SETS[n])
