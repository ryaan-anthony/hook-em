"""Takes the town, street lamps and hills out of the dusk sky, and a dark ring out of the midday sun, so you can turn all the way around."""
import cv2,numpy as np
O='/root/work/game/'; a=cv2.imread(O+'sky-dusk.jpg').astype(np.float32); H,W=a.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); el=(1-(yy+.5)/H)*90
u=xx/W*1800; cut=16.; clean=np.clip(np.minimum(u-540,1330-u)/60,0,1)   # 1 where the view is already open sky
b=np.roll(a,W//2,1)     # work with the bad half in the middle, away from the seam
# street lamps first: borrow clean sky from just beside each one
for x0,x1,e in((96,136,33),(1368,1408,20)):
    c0,c1=int(x0/1800*W),int(x1/1800*W); soft=cv2.GaussianBlur(a,(0,0),9); k=np.clip((xx-c0)/(c1-c0),0,1)[...,None]; f=soft[:,c0-40:c0-39]*(1-k)+soft[:,c1+40:c1+41]*k
    w=np.clip((xx-c0+40)/40,0,1)*np.clip((c1+40-xx)/40,0,1)*np.clip((e+4-el)/6,0,1); w=(w*w*(3-2*w))[...,None]; a=a*(1-w)+f*w
def ry(v): return np.clip((1-v/90)*H-.5,0,H-1).astype(np.float32)
src=np.where(el<cut,cut+(cut-el)*1.15+1.5*np.sin(xx/W*6.283*5),el); mir=cv2.remap(a,xx,ry(src),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP); mir=cv2.GaussianBlur(np.concatenate([mir[:,-200:],mir,mir[:,:200]],1),(0,0),3)[:,200:-200]
prof=np.stack([a[:,int(k/1800*W)-60:int(k/1800*W)+60].mean(1) for k in(600,1290)]).mean(0)[:,None]; prof=cv2.GaussianBlur(np.repeat(prof,9,1).astype(np.float32),(0,0),12)[:,4:5]; g=np.clip(1-el/cut,0,1)[...,None]**1.1*.72; fill=mir*(1-g)+prof*g
m=(1-clean)*np.clip((cut+3.5-el)/5,0,1); out=a*(1-m[...,None])+fill*m[...,None]
out+=np.random.default_rng(2).normal(0,.8,out.shape); cv2.imwrite(O+'sky-dusk.jpg',np.clip(out,0,255).astype(np.uint8),[1,86])
d=cv2.imread(O+'sky-day.jpg'); cy=int((808-450)/450*H); cx=W//2; print(d[cy-14:cy+15:4,cx].tolist()); r=np.hypot(yy-cy,xx-cx); q=d[cy-60:cy+60,cx-60:cx+60]; c=d[(r>26)&(r<34)].mean(0); k=np.clip((26-r)/8,0,1)[...,None]; d=d*(1-k)+np.maximum(c,250)*k; cv2.imwrite(O+'sky-day.jpg',np.clip(d,0,255).astype(np.uint8),[1,86])
