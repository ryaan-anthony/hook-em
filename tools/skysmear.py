# the lowest rows of the day sky had been stretched straight down, which left faint upright bands; melt them sideways into haze
import cv2,numpy as np
a=cv2.imread('/root/work/old_surf/sky-day_old.jpg').astype(np.float32); h,w=a.shape[:2]
wrap=np.concatenate([a[:,-700:],a,a[:,:700]],1); y0,y1=940,978
def hb(s): return cv2.GaussianBlur(wrap,(0,0),sigmaX=s,sigmaY=1.2,borderType=cv2.BORDER_REPLICATE)[:,700:-700]
b1,b2=hb(28),hb(150); y=np.arange(h,dtype=np.float32)[:,None,None]; k1=np.clip((y-y0)/20,0,1); k2=np.clip((y-y0-12)/(y1-y0-12),0,1); k1=k1*k1*(3-2*k1); k2=k2*k2*(3-2*k2)
o=a*(1-k1)+b1*k1; o=o*(1-k2)+b2*k2; r=np.random.default_rng(1); o+=(r.random((h,w,1))-.5)*1.2*k1
cv2.imwrite('/root/work/game/sky-day.jpg',np.clip(o+.5,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,88,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444 if hasattr(cv2,'IMWRITE_JPEG_SAMPLING_FACTOR_444') else 0x111111])
