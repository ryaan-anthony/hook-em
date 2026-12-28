import numpy as np,cv2
D='/root/work/bake/spr2/'; O='/root/work/game/'
for n,g in(('litter',1.),('oyster',1.),('bark',1.)):
    d=np.load(D+n+'.npz'); c=d['c'].astype(np.float32); print(n,c.mean((0,1)),np.percentile(c,99)); c=np.sqrt(np.clip(c,0,1)); m=d['n'].astype(np.float32); m/=np.linalg.norm(m,axis=-1,keepdims=True)+1e-6
    cv2.imwrite(O+f'm{n}.jpg',np.rint(c[...,::-1]*255).astype(np.uint8),[1,88]); 
    if n!='litter': cv2.imwrite(O+f'm{n}-n.jpg',np.rint((m*.5+.5)[...,::-1]*255).astype(np.uint8),[1,90])
    cv2.imwrite(f'/root/work/x_{n}.jpg',cv2.resize(np.rint(np.clip(c*1.5,0,1)[...,::-1]*255).astype(np.uint8),(600,600)))
cv2.imwrite('/root/work/pv.jpg',np.hstack([cv2.imread(f'/root/work/x_{n}.jpg') for n in('litter','oyster','bark')]+[cv2.resize(cv2.imread(O+'moyster-n.jpg'),(600,600))]))
