# 360 skies for the places you move through, graded to match the pond
import cv2,numpy as np
SKY=dict(dawn=('spruit_clean.hdr',218,.95,1.),day=('syfer_clean.hdr',215.9,.6,.86),dusk=('fire_clean.hdr',239.6,.40,.86))
for m,(f,sz,ev,sat) in SKY.items():
    a=cv2.imread('/root/work/bake/'+f,-1)[...,::-1].astype(np.float32); H,W=a.shape[:2]; W2,H2=4096,1024
    a=np.roll(a,int(-sz/360*W)+W//2,1); a=cv2.resize(a[:H//2],(W2,H2),interpolation=cv2.INTER_CUBIC).clip(0,40)   # sun at the middle column
    x=a*ev; t=np.clip(x*(2.2*x+.03)/(x*(2.1*x+.55)+.10),0,1); l=x@np.array([.21,.72,.07],np.float32); lt=np.clip(l*(2.2*l+.03)/(l*(2.1*l+.55)+.10),0,1); t=np.clip(.55*t+.45*np.clip(x*(lt/np.maximum(l,1e-5))[...,None],0,1),0,1)
    if m=='dusk': yl=np.clip((np.minimum(t[...,0],t[...,1])-t[...,2])*1.6,0,1); t[...,1]*=1-.3*yl; t[...,2]+=.10*yl
    g=(t@np.array([.21,.72,.07],np.float32))[...,None]; o=np.sqrt(np.clip(g+(t-g)*sat,0,1)); o=o+np.random.default_rng(1).normal(0,.004,o.shape); cv2.imwrite(f'/root/work/game/sky-{m}.jpg',(np.clip(o,0,1)[...,::-1]*255).astype(np.uint8),[1,86]); print(m)
