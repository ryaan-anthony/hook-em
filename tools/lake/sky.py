# keep the photographed sky, remove everything man-made/ground near the horizon
import os; os.environ["OPENCV_IO_ENABLE_OPENEXR"]="1"
import cv2,numpy as np
from scipy.ndimage import gaussian_filter1d
def clean(src,out,cut,scale=1,h2=None,flip=False,sat=1.):
    a=cv2.imread(src,-1).astype(np.float32); H,W=a.shape[:2]
    if h2: a=cv2.resize(a,(h2*2,h2),interpolation=cv2.INTER_CUBIC).clip(0); H,W=a.shape[:2]
    el=90-(np.arange(H)+.5)/H*180; i=np.searchsorted(-el,-cut); row=np.median(a[i-6:i],0)
    row=np.stack([gaussian_filter1d(np.minimum(row[:,c],np.percentile(row[:,c],99.7)),W/90,mode='wrap') for c in range(3)],-1)
    blend=np.clip((el-cut)/3,0,1)[:,None,None]; a=a*blend+row[None]*(1-blend) if cut>2 else np.where((el>cut)[:,None,None],a,row[None])
    a=np.where((el<0)[:,None,None],row[None]*np.exp(np.clip(el,-90,0)/14)[:,None,None]*.6+.02*row.mean(),a)
    if 'syfer' in src:
        lum=a.mean(-1); m=(np.abs(lum-cv2.GaussianBlur(lum,(0,0),14))>.06*lum)&(el[:,None]>8)&(np.abs((np.arange(W)/W*360-215.9))[None]>45); print('specks',m.sum())
        m=cv2.dilate(m.astype(np.uint8),np.ones((9,9))); ys,xs=np.nonzero(m)
        for y0 in np.unique(ys):
            r=np.nonzero(m[y0])[0]; good=np.nonzero(m[y0]==0)[0]
            for c in range(3): a[y0,r,c]=np.interp(r,good,a[y0,good,c])
        # thin high cloud
        rng=np.random.default_rng(4); th=np.radians(90-el)[:,None]; ph=np.linspace(0,2*np.pi,W,endpoint=False)[None]; k=1/np.maximum(np.cos(th),.06); X=k*np.sin(th)*np.cos(ph); Y=k*np.sin(th)*np.sin(ph)
        def noise(x,y,N=512):
            g=rng.random((N,N)).astype(np.float32); return cv2.remap(g,((x%N)).astype(np.float32),((y%N)).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
        f=0;amp=1;s_=1.5
        wx=noise(X*1.1+9,Y*1.1+3)*1.3; 
        for o in range(7): f=f+amp*noise((X+.35*Y)*s_*.55+wx+20*o+100,(Y-.35*X)*s_*1.6+wx+70*o+100); amp*=.56; s_*=2.05
        f=(f-f.mean())/f.std(); c=np.clip((f-.05)/2.1,0,1)**1.25*.62*np.clip((el[:,None]-1)/7,0,1); white=np.array([.93,.96,1.])*np.median(a[(el>4)&(el<20)])*1.75; a=a+(c[...,None]*np.maximum(white-a,0)).astype(np.float32)
    if 'spruit' in src:
        # soft low sun: compress the blown-out glare, warm it toward the horizon
        l=a.mean(-1,keepdims=True); a=a/l*(l**.7*.62); az=np.radians(np.arange(W)/W*360-218)[None]; e_=np.radians(np.clip(el,0,90))[:,None]
        ang=np.degrees(np.arccos(np.clip(np.cos(e_)*np.cos(np.radians(9))*np.cos(az)+np.sin(e_)*np.sin(np.radians(9)),-1,1)))
        g=np.exp(-(ang/26)**1.1)[...,None]; h=np.exp(-np.clip(el,0,90)/13)[:,None,None]
        warm=np.array([.42,.72,1.12]); a=a*(1-.85*g)*(1-.8*h*(1-.5*g))+warm*(.85*g*.95)+np.array([.36,.47,.72])*.8*h*(1-.6*g); a+=np.array([.5,1.,1.7])*3*np.exp(-(ang/2.6)**1.6)[...,None]; a=a.astype(np.float32)
        a[el<0]*=np.exp(np.clip(el[el<0],-90,0)/14)[:,None,None]*.6
    a=a*scale; print(out,'median',np.median(a[el>5]),'max',a.max()); cv2.imwrite(out,a.astype(np.float32))
clean('assets/spruit1k.hdr','bake/spruit_clean.hdr',24,1)
clean('assets/syferfontein_18d_clear_2k.hdr','bake/syfer_clean.hdr',1.0,4)
clean('assets/the_sky_is_on_fire_2k.hdr','bake/fire_clean.hdr',1.2,1.6)
