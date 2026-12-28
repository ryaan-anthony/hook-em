"""A grizzly, sculpted as one solid from its anatomy, then given a skeleton and a coat. x forward, y up, z to its right; metres, standing on all fours."""
import numpy as np,json,base64
from skimage import measure
import fast_simplification as fs
from scipy.ndimage import gaussian_filter
H=.0135; lo=np.array([-1.12,-.03,-.52]); hi=np.array([1.42,1.28,.52]); n=np.ceil((hi-lo)/H).astype(int); gx,gy,gz=[lo[i]+np.arange(n[i])*H for i in range(3)]; X,Y,Z=np.meshgrid(gx,gy,gz,indexing='ij'); X=X.astype(np.float32);Y=Y.astype(np.float32);Z=Z.astype(np.float32)
def ell(c,r,rot=0):
    x,y,z=X-c[0],Y-c[1],Z-c[2]
    if rot: s,k=np.sin(rot),np.cos(rot); x,y=x*k+y*s,-x*s+y*k
    q=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); g=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)+1e-6; return q*(q-1)/g
def cap(a,b,ra,rb,sq=1.):
    a=np.array(a,float);b=np.array(b,float); d=b-a; L=d@d; t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/L,0,1); return np.sqrt((X-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+((Z-a[2]-t*d[2])/sq)**2)-(ra+(rb-ra)*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
D=ell((-.55,.765,0),(.37,.315,.280))
for s,k in((ell((-.10,.755,0),(.50,.325,.300)),.14),(ell((.32,.765,0),(.34,.350,.285)),.12),(ell((-.08,.60,0),(.42,.20,.255)),.10),(ell((.30,1.055,0),(.235,.165,.130),-.10),.13),(ell((-.42,.925,0),(.30,.13,.17)),.12),
 (cap((.42,.90,0),(.86,.875,0),.255,.180,.92),.13),(cap((.46,.74,0),(.84,.77,0),.215,.140,.9),.10)): D=smin(D,s,k)
# head: broad skull, dished face, square muzzle, heavy cheeks
hd=ell((.965,.885,0),(.170,.142,.150)); hd=smin(hd,ell((.985,.80,0),(.140,.105,.140)),.06); hd=smin(hd,ell((1.030,.930,0),(.080,.052,.085)),.05)
mz=cap((1.05,.822,0),(1.245,.775,0),.088,.066,.92); mz=smin(mz,cap((1.03,.765,0),(1.20,.725,0),.060,.044,1.02),.035); mz=smin(mz,ell((1.275,.800,0),(.042,.034,.040)),.03); hd=smin(hd,mz,.075); hd=smin(hd,ell((1.075,.872,0),(.085,.052,.075)),.05)
for sd in(1,-1):
    hd=smin(hd,ell((.985,.79,sd*.088),(.085,.080,.055)),.05); e=ell((.895,1.030,sd*.122),(.036,.080,.068),.18); e=smax(e,-ell((.935,1.045,sd*.125),(.030,.052,.044),.18),.012); hd=smin(hd,e,.028); hd=smax(hd,-ell((1.095,.892,sd*.090),(.022,.016,.018)),.010)
D=smin(D,hd,.10)
D=smin(D,ell((-.925,.80,0),(.060,.075,.055),.5),.06)
P=dict(sh=(.40,.74,.185),el=(.315,.455,.205),wr=(.375,.155,.195),fp=(.445,.055,.195),hi=(-.60,.76,.155),kn=(-.415,.455,.205),an=(-.665,.165,.185),hp=(-.545,.055,.185))
for sd in(1,-1):
    q={k:(v[0],v[1],v[2]*sd) for k,v in P.items()}
    D=smin(D,ell((.375,.70,sd*.175),(.185,.255,.125),.12),.09); D=smin(D,cap(q['sh'],q['el'],.150,.112,.9),.08); D=smin(D,cap(q['el'],q['wr'],.108,.080),.05); D=smin(D,ell((.42,.30,sd*.2),(.045,.11,.06)),.04)
    f=ell((q['fp'][0]+.02,.062,q['fp'][2]),(.128,.058,.092)); f=smax(f,-(Y-.004),.012); D=smin(D,f,.045)
    D=smin(D,ell((-.55,.67,sd*.165),(.235,.265,.140),-.25),.10); D=smin(D,cap(q['hi'],q['kn'],.190,.130,.85),.08); D=smin(D,cap(q['kn'],q['an'],.112,.076),.05)
    f=ell((q['hp'][0]+.02,.058,q['hp'][2]),(.168,.056,.088)); f=smax(f,-(Y-.004),.012); D=smin(D,f,.05)
    for k in range(5):   # toes
        z0=(k-2)*.034; D=smin(D,ell((q['fp'][0]+.125-abs(k-2)*.012,.036,q['fp'][2]+z0),(.030,.028,.019)),.014); D=smin(D,ell((q['hp'][0]+.172-abs(k-2)*.012,.034,q['hp'][2]+z0*.95),(.028,.026,.018)),.014)
D=gaussian_filter(D,.7); v,f,_,_=measure.marching_cubes(D,0); v=v*H+lo; print('raw',len(v),len(f))
# keep the face and paws finer than the flanks
v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=11500); 
# claws
CV=[];CF=[]
def claw(x,y,z,l):
    o=len(CV); m=5; 
    for i in range(4):
        t=i/3; cx=x+l*t*(1-.22*t); cy=y+.010*t-.030*t*t; r=.0088*(1-t)**.7+.0006
        for j in range(m): a=2*np.pi*j/m; CV.append((cx+.3*r*np.sin(a),cy+r*np.sin(a),z+.72*r*np.cos(a)))
    for i in range(3):
        for j in range(m): a=o+i*m+j; b=o+i*m+(j+1)%m; CF.extend([(a,a+m,b),(b,a+m,b+m)])
for sd in(1,-1):
    for k in range(5): claw(P['fp'][0]+.142-abs(k-2)*.012,.040,sd*P['fp'][2]+(k-2)*.034,.072); claw(P['hp'][0]+.188-abs(k-2)*.012,.036,sd*P['hp'][2]+(k-2)*.032,.042)
nb=len(v); v=np.vstack([v,CV]); f=np.vstack([f,np.array(CF)+nb])
# orientation, normals
a,b,c=[v[f[:,i]] for i in range(3)]; nn=np.cross(b-a,c-a); 
if ((a[:nb]*0+1).size and (nn*( (a+b+c)/3-np.array([0,.7,0]))).sum()<0): f=f[:,[0,2,1]]; a,b,c=[v[f[:,i]] for i in range(3)]; nn=np.cross(b-a,c-a)
N=np.zeros_like(v); [np.add.at(N,f[:,i],nn) for i in range(3)]; N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
# skeleton: name, parent, joint
J=[('hips',-1,(-.58,.82,0)),('spine',0,(-.20,.86,0)),('chest',1,(.18,.86,0)),('neck',2,(.52,.87,0)),('head',3,(.86,.88,0)),('jaw',4,(.99,.80,0)),
 ('fuR',2,P['sh']),('flR',6,P['el']),('fpR',7,P['wr']),('fuL',2,None),('flL',9,None),('fpL',10,None),('huR',0,P['hi']),('hlR',12,P['kn']),('hpR',13,P['an']),('huL',0,None),('hlL',15,None),('hpL',16,None),('tail',0,(-.88,.84,0))]
R=[]
for i,(nm,p,j) in enumerate(J): R.append(np.array(j if j else [R[i-3][0],R[i-3][1],-R[i-3][2]],float))
R=np.array(R); seg={0:(R[0],R[1]),1:(R[1],R[2]),2:(R[2],R[3]),3:(R[3],R[4]),4:(R[4],np.array([1.10,.86,0])),5:(np.array([1.02,.755,0]),np.array([1.20,.725,0])),18:(R[18],np.array([-.95,.76,0]))}
for o,sd in((6,1),(9,-1)): seg[o]=(R[o],R[o+1]);seg[o+1]=(R[o+1],R[o+2]);seg[o+2]=(R[o+2],np.array([P['fp'][0]+.10,.04,sd*P['fp'][2]]))
for o,sd in((12,1),(15,-1)): seg[o]=(R[o],R[o+1]);seg[o+1]=(R[o+1],R[o+2]);seg[o+2]=(R[o+2],np.array([P['hp'][0]+.14,.04,sd*P['hp'][2]]))
rad={0:.31,1:.33,2:.32,3:.22,4:.16,5:.045,18:.05}; 
for o in(6,9): rad[o]=.155;rad[o+1]=.105;rad[o+2]=.075
for o in(12,15): rad[o]=.20;rad[o+1]=.105;rad[o+2]=.070
W=np.zeros((len(v),19))
for k,(a,b) in seg.items():
    d=b-a; t=np.clip(((v-a)@d)/(d@d),0,1); q=np.linalg.norm(v-a-t[:,None]*d,axis=1)/rad[k]; w=np.exp(-(q/.62)**2*1.0)+1e-7/(q+.05)**2
    if k in(6,7,8,12,13,14): w=w*(v[:,2]>-.02)
    if k in(9,10,11,15,16,17): w=w*(v[:,2]<.02)
    if k in(6,9,12,15): w=w*np.clip((.92-v[:,1])/.22,0,1)
    if k in(7,8,10,11): w=w*(v[:,0]>.0)
    if k in(13,14,16,17): w=w*(v[:,0]<.0)
    if k==5: w=w*np.clip((.782-v[:,1]-.0*(v[:,0]))/.02,0,1)*np.clip((v[:,0]-.99)/.05,0,1)*3
    if k<=2: w=w*np.clip((v[:,1]-.30)/.18,0,1)
    W[:,k]=w
W[nb:]=0
for i in range(len(CV)): c_=v[nb+i]; W[nb+i,(8 if c_[2]>0 else 11) if c_[0]>0 else (14 if c_[2]>0 else 17)]=1
# smooth across the surface so joints bend like flesh
E=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); E=np.vstack([E,E[:,::-1]]); dg=np.bincount(E[:,0],minlength=len(v))[:,None].clip(1); W/=W.sum(1,keepdims=True)
for it in range(5): S_=np.zeros_like(W); np.add.at(S_,E[:,0],W[E[:,1]]); W[:nb]=(.5*W+.5*S_/dg)[:nb]
ix=np.argsort(-W,1)[:,:4]; ww=np.take_along_axis(W,ix,1); ww/=ww.sum(1,keepdims=True)
# the coat: which way it lies, how long it is
x,y,z=v.T; sm=lambda a,b,q:(lambda t:t*t*(3-2*t))(np.clip((q-a)/(b-a),0,1)); leg=sm(.60,.34,y); face=sm(.93,1.08,x); F=np.stack([-1+.75*leg,-.42-1.1*leg,0*x],1); F-=N*(F*N).sum(1,keepdims=True); F/=np.linalg.norm(F,axis=1)[:,None]+1e-6
L=.050+.026*np.exp(-((x-.34)/.28)**2)*sm(.7,1.0,y)+.018*np.exp(-((x-.66)/.2)**2)+.014*sm(.75,.55,y)*(1-leg)+.012*sm(-.3,-.8,x); L=L*(1-leg)+.034*leg; L=L*(1-face)+.013*face; L*=1-.75*sm(1.16,1.22,x)*face; L*=sm(.018,.085,y)*.85+.15; ear=(y>1.0)&(x>.84)&(x<.95)&(np.abs(z)>.085); L[ear]=.016; L[(x>1.283)&(y>.77)]=0; L[nb:]=0
for q in(1,-1): L*=1-np.exp(-(((x-1.095)/.024)**2+((y-.892)/.020)**2+((z-q*.086)/.03)**2))
kind=np.zeros(len(v)); kind[nb:]=1; kind[(x>1.283)&(y>.782)&(np.arange(len(v))<nb)]=.5
q16=lambda a,k:base64.b64encode(np.round(np.clip(a/k,-1,1)*32767).astype('<i2').tobytes()).decode(); q8=lambda a:base64.b64encode(np.round(np.clip(a,-1,1)*127).astype(np.int8).tobytes()).decode(); u8=lambda a:base64.b64encode(np.round(np.clip(a,0,1)*255).astype(np.uint8).tobytes()).decode()
json.dump(dict(p=q16(v,2),n=q8(N),f=base64.b64encode(f.astype('<u2').tobytes()).decode(),i=base64.b64encode(ix.astype(np.uint8).tobytes()).decode(),w=u8(ww),d=q8(np.column_stack([F,L/.1])),k=u8(kind),j=np.round(R,4).tolist(),par=[j[1] for j in J],nm=[j[0] for j in J]),open('/root/work/game/bear.json','w'),separators=(',',':'))
import os; print('verts',len(v),'tris',len(f),os.path.getsize('/root/work/game/bear.json')//1024,'KB')
np.savez('/root/work/bear/b.npz',v=v,f=f,N=N,L=L)
