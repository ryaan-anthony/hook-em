import OpenEXR,numpy as np,cv2,os,sys
W=4096;LA0,LA1=-42,38;H=int(round(W*80/124/2)*2)
def rd(f):
    ch={}
    for p in OpenEXR.File(f).parts:
        for k,v in p.channels.items(): ch[k]=v.pixels.astype(np.float32)
    g=lambda s:[v for k,v in ch.items() if s in k][0]
    c=[v for k,v in ch.items() if 'Combined' in k][0][...,:3]
    return np.clip(c,0,7),g('Depth'),g('water')
def edge(a,h): return cv2.resize(a,(W,h),interpolation=cv2.INTER_CUBIC)
SM=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
P=dict(day=dict(ev=.6,lo=.80,sat=.86,gain=(1.02,1.,.97),pv=.30),dawn=dict(ev=.95,lo=.66,sat=1.0,gain=(1.05,1.,.93),pv=.34),dusk=dict(ev=.40,lo=.66,sat=.86,gain=(1.03,.98,1.),pv=.30))
SKY=dict(dawn=('spruit_clean.hdr',218,33),day=('syfer_clean.hdr',215.9,-118),dusk=('fire_clean.hdr',239.6,6))
saved=False
for m in ('day','dawn','dusk'):
    ff,bf=f'bake/full_{m}.exr',f'bake/band_{m}.exr'; final=os.path.exists(ff) and os.path.exists(bf)
    c,z,w=rd(ff if final else f'bake/t_{m}.exr'); c=edge(np.maximum(c,0),H); z=cv2.resize(z,(W,H),interpolation=cv2.INTER_NEAREST); w=cv2.resize(w,(W,H),interpolation=cv2.INTER_LINEAR)
    if final:
        bc,bz,bw=rd(bf); h=len(bc); y0=int(round((LA1-14)/80*H)); y1=min(H,y0+h); k=np.minimum(np.arange(h),np.arange(h)[::-1])/40.; k=np.clip(k,0,1)[:,None]
        print(m,'band',bc.shape,y0); c[y0:y1]=c[y0:y1]*(1-k[...,None])+bc*k[...,None]; z[y0:y1]=bz; w[y0:y1]=w[y0:y1]*(1-k)+bw*k
    p=P[m]; c=np.maximum(c*p['ev']*np.array(p['gain'],np.float32),1e-5)
    # photographer's shadow lift: compress the broad light/dark balance, keep local contrast
    L=c@np.array([.21,.72,.07],np.float32); s=cv2.resize(np.log2(np.maximum(L,1e-4)),(W//4,H//4),interpolation=cv2.INTER_AREA).astype(np.float32); b=cv2.bilateralFilter(s,0,1.6,26); b=cv2.GaussianBlur(b,(0,0),3); b=cv2.resize(b,(W,H),interpolation=cv2.INTER_LINEAR)
    pv=np.log2(p['pv']); d=b-pv; adj=np.where(d<0,-d*(1-p['lo']),-d*.16); c*=np.exp2(adj)[...,None].astype(np.float32)
    x=c; t=np.clip(x*(2.2*x+.03)/(x*(2.1*x+.55)+.10),0,1); lx=x@np.array([.21,.72,.07],np.float32); lt=np.clip(lx*(2.2*lx+.03)/(lx*(2.1*lx+.55)+.10),0,1); hue=x*(lt/np.maximum(lx,1e-5))[...,None]; t=np.clip(.55*t+.45*np.clip(hue,0,1),0,1)
    if m=='dusk': # sodium yellows toward apricot
        yl=np.clip((np.minimum(t[...,0],t[...,1])-t[...,2])*1.6,0,1); t[...,1]*=1-.3*yl; t[...,2]+=.10*yl; t[...,0]*=1-.02*yl
    g=t@np.array([.21,.72,.07],np.float32); t=np.clip(g[...,None]+(t-g[...,None])*p['sat'],0,1); o=np.sqrt(t)
    if final: o=np.clip(o+(o-cv2.GaussianBlur(o,(0,0),1.1))*.24,0,1)
    cv2.imwrite(f'game/pano-{m}.jpg',(o[...,::-1]*255+.5).astype(np.uint8),[1,86,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444 if hasattr(cv2,'IMWRITE_JPEG_SAMPLING_FACTOR_444') else 0x111111]); cv2.imwrite(f'pv_{m}.jpg',cv2.resize((o[...,::-1]*255).astype(np.uint8),(1200,int(1200*H/W)),interpolation=3))
    if not saved or final:
        q=cv2.resize(w,(2048,H//2),interpolation=cv2.INTER_AREA); zz=cv2.resize(z,(2048,H//2),interpolation=cv2.INTER_NEAREST); zz=np.clip(np.log2(np.clip(zz,1,2040))/11,0,1); near=((q<.6)&(zz*11<3)).astype(np.uint8); dd=cv2.distanceTransform(1-near,cv2.DIST_L2,5)/2048*124; al=SM(.15,4.2,dd); cv2.imwrite('game/mask.png',np.dstack([al*255,zz*255,q*255]).round().clip(0,255).astype(np.uint8)); saved=saved or final
    f,sz,at=SKY[m]; hd=cv2.imread('bake/'+f,-1)[...,::-1]; hh,hw=hd.shape[:2]; h2=cv2.GaussianBlur(np.minimum(hd,np.median(hd)*14),(0,0),hw/700); u=(np.arange(512)+.5)/512; bb=(u-.25)*360; el=90-(np.arange(256)+.5)/256*180; az=(sz+bb-at)%360
    mx=np.broadcast_to((az/360*hw).astype(np.float32),(256,512)); my=np.broadcast_to(((90-np.abs(el))/180*hh).astype(np.float32)[:,None],(256,512)); e=cv2.remap(h2,mx.copy(),my.copy(),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)*p['ev']
    r=np.random.default_rng(1); tl=9+4*np.interp(np.arange(512),np.arange(0,513,8),r.random(65)); tree=np.abs(el)[:,None]<tl[None]; e=np.where(tree[...,None],np.array([.035,.05,.02])*(.6+.8*r.random((256,512,1))),e); e=np.where((el<0)[:,None,None],e*.42+np.array([.012,.018,.012]),e)
    e=e/(1+e*.35); cv2.imwrite(f'game/env-{m}.jpg',(np.clip(e,0,1)[...,::-1]**(1/2.2)*255).astype(np.uint8),[1,92])
    print(m,'final' if final else 'draft',os.path.getsize(f'game/pano-{m}.jpg')//1024,'KB')
