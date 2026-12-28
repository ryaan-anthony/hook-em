import numpy as np,cv2
from terrain import *
F=np.fromfile('flow.f32',np.float32).reshape(5,ns,nx); h,u,v,e,k=F; b=np.fromfile('bed.f32',np.float32).reshape(ns,nx); sp=np.hypot(u,v)
wet=h>.02; fr=sp/np.sqrt(9.81*np.maximum(h,.03))
print('speed pool',sp[40:120,560:700].mean().round(2),'max',sp.max().round(2),'Fr>1 frac',(fr[wet]>1).mean().round(3),'waterline shift near: ', [float(ss[np.argmax(wet[:,int((x-X0)/D)])].round(1)) for x in(-90,-60,-40,-20,-8,0,8,20,40,60)],'surface at x',[float(np.median(e[:,int((x-X0)/D)][wet[:,int((x-X0)/D)]]).round(2)) for x in(-90,-60,-40,-20,-8,0,8,20,40,60,80)])
def cm(a,lo,hi,m=wet): o=cv2.applyColorMap((np.clip((a-lo)/(hi-lo),0,1)*255).astype(np.uint8),cv2.COLORMAP_TURBO); o[~m]=(90,100,110); return o[::-1]
gy,gx=np.gradient(e); sh=np.clip(.5+gx*2.2-gy*1.2,0,1); s=(sh*255).astype(np.uint8); s=cv2.cvtColor(s,cv2.COLOR_GRAY2BGR); s[~wet]=(70,90,110); s=s[::-1]
P=np.vstack([cm(sp,0,3.5),cm(h,0,2),s,cm(np.sqrt(k),0,.8)]); c=P[:, :]; cv2.imwrite('/root/work/pv.jpg',cv2.resize(c,(1900,int(1900*P.shape[0]/P.shape[1])),interpolation=cv2.INTER_AREA),[1,92])
