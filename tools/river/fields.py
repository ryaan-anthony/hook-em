from terrain import *
from scipy.ndimage import distance_transform_edt,map_coordinates
import json,base64
F=np.fromfile('flow.f32',np.float32).reshape(5,ns,nx).astype(float); h,u,v,e,k=F; zb=np.fromfile('bed.f32',np.float32).reshape(ns,nx); G=9.81
wet=h>.025; u=np.where(wet,u,0); v=np.where(wet,v,0)
# carry the surface on under the banks and through the boulders
d,(jj,ii)=distance_transform_edt(~wet,return_indices=True); e0=e[jj,ii]; e1=gaussian_filter(np.where(wet,e,e0),1.0); e=np.where(wet,e1*.55+e*.45,gaussian_filter(e0,3))
sp=np.hypot(u,v); W=wet.astype(float); nb=lambda a,q:gaussian_filter(a*W,q/D)/np.maximum(gaussian_filter(W,q/D),.05)
E=e+sp**2/2/G; gy,gx=np.gradient(gaussian_filter(np.where(wet,E,e),.8),D); eps=np.maximum(0,-(u*gx+v*gy))*G*W; eps=gaussian_filter(eps,1.)
src=sm(.9,6.5,eps)*W; fr=sp/np.sqrt(G*np.maximum(h,.05)); 
def carry(s,tau,n=260,dt=.12,dif=.6):
    c=s.copy(); J,I=np.mgrid[0:ns,0:nx].astype(float)
    for i in range(n): c=map_coordinates(c,[J-v*dt/D,I-u*dt/D],order=1,mode='nearest'); c=gaussian_filter(c,dif)*np.exp(-dt/tau)*W; c=np.maximum(c,s)
    return c
turb=np.clip(carry(np.clip(eps/7,0,1),4.5),0,1)
# waves that stand still while the water runs through them: their length follows from its speed
ub=np.clip(nb(sp,1.3),.35,4); lam=np.clip(2*np.pi*ub**2/G,.3,6.5); 
fb=nb(fr,1.1); amp=np.minimum(.055*lam,np.minimum(.20,.32*nb(h,.8)))*sm(.42,.80,fb)*(1-.5*sm(1.3,2.0,fb))*np.clip(.35+1.1*nb(turb,1.5),0,1)*sm(.8,1.2,lam)
ang=np.arctan2(nb(v,1.0),nb(u,1.0)); st=np.zeros_like(X); wt=np.zeros_like(X)+.35; r=np.random.default_rng(8); P_=(amp/np.maximum(lam,.8)**1.5).ravel(); P_=P_/P_.sum(); pick=r.choice(P_.size,5200,p=P_)
for p in pick:
    j,i=divmod(int(p),nx); L_=lam[j,i]*r.uniform(.82,1.2); a_=ang[j,i]+r.normal(0,.20); n_=int(1.7*L_/D)+2; j0,j1,i0,i1=max(0,j-n_),min(ns,j+n_+1),max(0,i-n_),min(nx,i+n_+1); dx=X[j0:j1,i0:i1]-X[j,i]; dy=S[j0:j1,i0:i1]-S[j,i]; q=dx*np.cos(a_)+dy*np.sin(a_); w=-dx*np.sin(a_)+dy*np.cos(a_); q=q+.10*w*w/L_
    env=np.exp(-(q/(.75*L_))**2-(w/(.62*L_))**2); c_=np.cos(2*np.pi*q/L_); st[j0:j1,i0:i1]+=env*(c_+.28*np.cos(4*np.pi*q/L_)-.05); wt[j0:j1,i0:i1]+=env**2
st=st/np.sqrt(wt)*amp*.80; st*=sm(.08,.30,nb(h,.4)); st=gaussian_filter(st,.6); eta=e+st*W
np.savez('fields.npz',eta=eta,u=u,v=v,turb=turb,src=src,h=h,zb=zb,Z=Z,st=st)
print('standing',np.abs(st).max().round(2),'turb mean',turb[wet].mean().round(2),'waterline',[float(ss[np.argmax(wet[:,int((x-X0)/D)])].round(1)) for x in(-60,-40,-20,-8,0,8,20,40)],'pool level',np.round(np.median(e[90:110,600:700]),2))
# coarse land for the banks and slopes
def land(X,S):
    z=bed(X,S); W=wid(X); far=np.clip(S-W,0,None); near=np.clip(-S,0,None); r=np.random.default_rng(4); 
    z+=np.where(S>W+1,.10*np.clip(far-8,0,None)*sm(8,26,far),0); return z
CX=np.arange(-170,131,2.); CS=np.arange(-60,121,2.); CXX,CSS=np.meshgrid(CX,CS); L=land(CXX,CSS)
def nz(shape,sc,seed):
    r=np.random.default_rng(seed); g=gaussian_filter(r.standard_normal(shape),sc/2); return g/g.std()
W_=wid(CXX); L+=(.75*nz(L.shape,16,3)+.30*nz(L.shape,5,4))*np.where(CSS>W_,sm(5,22,CSS-W_),sm(9,22,-CSS))
q=lambda a,lo,hi:base64.b64encode(np.round((np.clip(a,lo,hi)-lo)/(hi-lo)*65535).astype('<u2').tobytes()).decode()
b8=lambda a,lo,hi:base64.b64encode(np.round((np.clip(a,lo,hi)-lo)/(hi-lo)*255).astype(np.uint8).tobytes()).decode()
c2=lambda a:a.reshape(ns//2,2,nx//2,2).mean((1,3))
J=dict(x0=X0,s0=S0,d=D,nx=nx,ns=ns,z=q(Z,-6,10),e=q(eta,-6,10),u=b8(c2(u),-2.5,5),v=b8(c2(v),-3,3),t=b8(c2(turb),0,1),f=b8(c2(src),0,1),wx=[round(float(w),2) for w in wid(np.arange(X0,X1+1,2))],cx0=-170,cs0=-60,cd=2,cnx=len(CX),cns=len(CS),c=q(L,-6,50),
 b=[[round(b['x'],2),round(b['s'],2),round(b['r'],2),round(b['top'],2),round(b['g'],2),b['k'],round(b['a'],2),round(b['q'],2)] for b in B])
json.dump(J,open('../game/river.json','w'),separators=(',',':')); import os; print(os.path.getsize('../game/river.json')//1024,'KB')
import cv2
gy,gx=np.gradient(eta,D); s=np.clip(.5+gx*1.4-gy*.8,0,1); im=np.dstack([s]*3); im=im*(1-src[...,None]*.0); im[~wet]=.3; t2=np.dstack([turb*.3,turb,src]); t2[~wet]=.3; P=(np.vstack([im[::-1],t2[::-1]])*255).astype(np.uint8); cv2.imwrite('/root/work/pv.jpg',cv2.resize(P,(1900,int(1900*P.shape[0]/P.shape[1])),interpolation=cv2.INTER_AREA))
