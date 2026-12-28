# USGS 1/3 arc-second survey of the Teton range (public domain), out of quantized-mesh tiles, onto a flat 8 m grid
import struct,gzip,glob,os,sys,math,numpy as np,cv2
from scipy.interpolate import LinearNDInterpolator
R='/tmp/gt/r/tiles/14/'; Z=14; CELL=8.; lat0=43.77; k=math.cos(math.radians(lat0)); M=20037508.342789244
def tile(p):
    b=open(p,'rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
    lo,hi=struct.unpack_from('<2f',b,24); n=struct.unpack_from('<I',b,88)[0]; a=np.frombuffer(b,'<u2',3*n,92).astype(int); a=(a>>1)^-(a&1); u,v,h=np.cumsum(a.reshape(3,n),1)
    o=92+6*n; w=4 if n>65536 else 2; o+=(-o)%w; t=struct.unpack_from('<I',b,o)[0]; c=np.frombuffer(b,'<u%d'%w,3*t,o+4).astype(int); idx=np.zeros(3*t,int); hw=0
    for i,q in enumerate(c): idx[i]=hw-q; hw+=q==0
    return u/32767,v/32767,lo+h/32767*(hi-lo),idx.reshape(-1,3)
def merc(lon,lat): return lon/180*M,math.log(math.tan(math.pi/4+math.radians(lat)/2))/math.pi*M
fs=glob.glob(R+'*/*.terrain'); T=2*M/2**Z; xs=[int(f.split('/')[-2]) for f in fs]; ys=[int(os.path.basename(f)[:-8]) for f in fs]
print(len(fs),min(xs),max(xs),min(ys),max(ys)); print('lon',(min(xs)*T-M)/M*180,((max(xs)+1)*T-M)/M*180)
cx,cy=merc(float(sys.argv[1]),float(sys.argv[2])); half=float(sys.argv[3])/k; N=int(2*half*k/CELL); H=np.full((N,N),np.nan,np.float32); nt=0; nv=0
S=k/CELL # merc m -> pixels
for f,x,y in zip(fs,xs,ys):
    x0=x*T-M; y0=y*T-M
    if x0>cx+half or x0+T<cx-half or y0>cy+half or y0+T<cy-half: continue
    u,v,h,I=tile(f); px=((x0+u*T)-(cx-half))*S; py=((y0+v*T)-(cy-half))*S; nt+=1; nv+=len(u); P=np.stack([px,py],1)
    A=P[I]; hh=h[I]
    for tr,q in zip(A,hh):
        a0=np.ceil(tr.min(0)-1e-6).astype(int); a1=np.floor(tr.max(0)+1e-6).astype(int); a0=np.maximum(a0,0); a1=np.minimum(a1,N-1)
        if (a1<a0).any(): continue
        X,Y=np.meshgrid(np.arange(a0[0],a1[0]+1),np.arange(a0[1],a1[1]+1)); (ax,ay),(bx,by),(cx_,cy_)=tr; d=(by-cy_)*(ax-cx_)+(cx_-bx)*(ay-cy_)
        if abs(d)<1e-9: continue
        l0=((by-cy_)*(X-cx_)+(cx_-bx)*(Y-cy_))/d; l1=((cy_-ay)*(X-cx_)+(ax-cx_)*(Y-cy_))/d; l2=1-l0-l1; m=(l0>=-1e-4)&(l1>=-1e-4)&(l2>=-1e-4); H[Y[m],X[m]]=(l0*q[0]+l1*q[1]+l2*q[2])[m]
print('tiles',nt,'verts',nv,'N',N,'nan',np.isnan(H).mean(),'range',np.nanmin(H),np.nanmax(H)); np.save('/root/work/riv/teton/H.npy',H)
g=np.nan_to_num(H,nan=np.nanmin(H)); gy,gx=np.gradient(g,CELL); s=(-gx*.6+gy*.6+1)/np.sqrt(gx**2+gy**2+1)/1.4; im=np.clip(s*200+20,0,255).astype(np.uint8)[::-1]; cv2.imwrite('/root/work/pv.jpg',cv2.resize(im,(1200,1200),interpolation=cv2.INTER_AREA))
