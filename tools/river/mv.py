import numpy as np,cv2,sys
W,H=int(sys.argv[1]),int(sys.argv[2]); C=np.fromfile('mtn_c.raw',np.uint8).reshape(H,W,4)/255.; L=np.fromfile('mtn_l.raw',np.uint8).reshape(H,W,4)/255.
O=[]
for k,(sc,am,sky,hz) in enumerate((((2.9,1.4,.62),(.44,.47,.58),(.90,.80,.72),.00022),((3.7,3.05,2.2),(.40,.52,.72),(.55,.70,.88),.00010),((1.7,.66,.36),(.56,.45,.54),(.86,.68,.66),.00020))):
    c=C[...,:3]**2; k_=c*(np.array(am)*1.5+np.array(sc)*(L[...,k:k+1]**2*3)*.50); k_=(k_*(2.2*k_+.03))/(k_*(2.1*k_+.55)+.10); h=1-np.exp(-L[...,3:]**2*9000*hz); k_=k_*(1-h)+h*np.array(sky)**2; a=C[...,3:]; O.append(np.sqrt(np.clip(k_,0,1))*a+(1-a)*np.array(sky))
x0,x1=[int(float(v)*W) for v in sys.argv[3:5]]; K=[int(k) for k in (sys.argv[5] if len(sys.argv)>5 else '012')]; cv2.imwrite('/root/work/pv.jpg',(np.vstack([O[k][:,x0:x1] for k in K])[...,::-1]*255).clip(0,255).astype(np.uint8),[1,92])