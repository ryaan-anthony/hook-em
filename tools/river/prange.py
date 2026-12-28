# colour and light rings for the game; edges bled outwards so the skyline has no fringe
import numpy as np,cv2,sys
from PIL import Image
from scipy.ndimage import distance_transform_edt
W,H=8192,1024; C=np.fromfile('mtn_c.raw',np.uint8).reshape(H,W,4); L=np.fromfile('mtn_l.raw',np.uint8).reshape(H,W,4)
m=C[...,3]>200; d,(j,i)=distance_transform_edt(~m,return_indices=True); c=C.copy(); c[...,:3]=C[...,:3][j,i]; l=L[j,i]; far=d>12; c[far,:3]=(90,95,100); l[far]=l[far]//2+60
Image.fromarray(c,'RGBA').save('../game/range.webp',quality=84,alpha_quality=90,method=5); Image.fromarray(l,'RGBA').save('../game/range-l.webp',quality=80,alpha_quality=80,method=5)
