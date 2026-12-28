import trimesh,numpy as np,cv2,json
from scipy.ndimage import gaussian_filter
g=list(trimesh.load('assets/barra.glb').geometry.values())[0]; V=np.array(g.vertices); UV=np.array(g.visual.uv); F=np.array(g.faces); N=np.array(g.vertex_normals)
print('uv',UV.min(0),UV.max(0)); hd=UV[:,0]<.06; print('head z',V[hd][:,2].mean(),'tail z',V[UV[:,0]>.93][:,2].mean())
S=2048; src=cv2.imread('assets/b_baseColorTexture.png').astype(np.float32)[...,::-1]/255
L=src.mean(-1); 
rng=np.random.default_rng(5)
def fb(sx,sy,o=5,seed=0):
    r=np.random.default_rng(seed); out=0;a=1
    for i in range(o): n=r.normal(size=(S//2,S)); n=gaussian_filter(n,(sy/2**i,sx/2**i),mode='wrap'); out=out+a*n/n.std(); a*=.55
    return out/out.std()
def curve(p): p=np.array(p,float)*2; return lambda x:np.interp(x,p[:,0],p[:,1])
top=curve([(28,272),(45,240),(75,205),(120,165),(200,130),(280,112),(370,104),(480,108),(570,122),(640,146),(700,172),(760,205),(800,225),(850,218),(1000,190)])
bot=curve([(28,280),(36,318),(60,345),(100,366),(150,384),(240,403),(330,421),(420,441),(520,430),(600,414),(680,392),(740,372),(790,355),(850,362),(1000,400)])
yy,xx=np.mgrid[0:S//2,0:S].astype(np.float32); t=top(xx);b=bot(xx); v=(yy-t)/(b-t); u=xx/S
ss=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,k:a*(1-k[...,None])+b*k[...,None]
c=lambda *k:np.array(k,float)/255
def side(Ls,seed):
    hp=Ls/np.maximum(gaussian_filter(Ls,16),.03); hp=np.clip(hp,.45,1.75)
    n1=fb(60,26,5,seed);n2=fb(16,14,4,seed+1);n3=fb(7,7,3,seed+2)
    col=np.broadcast_to(c(50,56,26),(S//2,S,3)).copy()
    w=v+.012*n1
    col=mix(col,c(78,86,42),ss(.04,.24,w)); col=mix(col,c(114,120,66),ss(.22,.4,w)); col=mix(col,c(176,176,118),ss(.46,.6,w)); col=mix(col,c(216,211,178),ss(.58,.74,w)); col=mix(col,c(236,231,214),ss(.76,.95,w))
    # vertical mottling on the back
    mot=ss(.3,1.7,fb(20,60,4,seed+3))*(1-ss(.34,.46,w)); col=mix(col,c(44,50,22),mot*.55)
    # broken lateral band
    line=np.interp(u,[.17,.3,.5,.7,.83],[.42,.43,.45,.48,.5]); blot=fb(26,30,4,seed+4); wid=np.interp(u,[.12,.25,.5,.8,.84],[.018,.045,.062,.075,.085])*(1+.55*blot+.25*n2)
    band=1-ss(.55,1.15,np.abs(v-line)/np.maximum(wid,.004)); band*=np.interp(u,[.16,.24],[.35,1.]); band=band*np.clip(.86+.2*n3,0,1); col=mix(col,c(30,35,19),np.clip(band,0,1)*.9)
    # rows of small specks below the band
    row=np.abs(((v*26)%1)-.5)*2; sp=ss(1.05,1.7,fb(9,5,3,seed+6))*ss(.35,.7,row)*ss(.52,.58,v)*(1-ss(.7,.82,v))*ss(.28,.34,u); col=mix(col,c(74,80,42),sp*.75)
    # head: smoother, greener, dark bars running back from the eye
    hdm=1-ss(.255,.3,u+.03*np.sin((v-.5)*3)); hc=mix(np.broadcast_to(c(58,64,28),col.shape),c(112,120,56),ss(.12,.42,w)); hc=mix(hc,c(168,168,104),ss(.46,.62,w)); hc=mix(hc,c(226,221,196),ss(.64,.8,w))
    ex,ey=196,506
    for ang,ln,wd in((8,300,13),(24,290,12),(-14,230,10)):
        a=np.radians(ang); dx=(xx-ex)*np.cos(a)+(yy-ey)*np.sin(a); dy=-(xx-ex)*np.sin(a)+(yy-ey)*np.cos(a)+6*n1; hc=mix(hc,c(38,42,20),np.exp(-(dy/wd)**2)*ss(18,60,dx)*(1-ss(ln*.5,ln,dx))*np.clip(.75+.3*n2,0,1)*.85)
    hc=mix(hc,c(40,45,20),ss(.6,1.8,n2)*.35*(1-ss(.5,.65,v))); col=mix(col,hc,hdm)
    # opercle spot
    col=mix(col,c(28,32,18),np.exp(-(((xx-556)/34)**2+((yy-508)/30)**2))*.85)
    col*=(1+(hp-1)*.42)[...,None]; col*=(1+.05*n3)[...,None]
    # lips and maxilla keep the source's drawing, recoloured
    lip=np.zeros((S//2,S),np.uint8); cv2.polylines(lip,[np.array([(62,540),(100,556),(160,584),(220,606),(290,622)])],False,255,14); lp=gaussian_filter(lip/255.,3); col=mix(col,np.clip(Ls[...,None]*1.5,.1,.8)*c(196,186,140)*1.35,lp*.6)
    # fins: everything outside the body outline
    fin=np.clip(ss(-.01,-.035,v)+ss(1.01,1.035,v)+ss(.822,.85,u),0,1); ray=np.clip(Ls/np.maximum(gaussian_filter(Ls,9),.02),.5,1.8)
    fc=mix(np.broadcast_to(c(96,98,52),col.shape),c(60,62,32),ss(.86,.97,u)); low=(v>.9)&(u<.82); fc=np.where(low[...,None],c(150,142,96),fc); fc=fc*(1+(ray-1)*1.15)[...,None]*(1+.07*n2)[...,None]
    spk=ss(.9,1.8,fb(8,8,3,seed+8)); fc=mix(fc,c(44,46,24),spk*.5*(~low)); col=mix(col,fc,fin)
    # eye
    for r,cc in((25,c(24,24,14)),(21.5,c(126,92,34)),(17,c(168,128,48)),(12.5,c(10,10,10))): col=mix(col,cc,1-ss(r-1.6,r+1.6,np.hypot(xx-ex,(yy-ey)*1.03)))
    col=mix(col,c(232,232,220),1-ss(2.5,5.5,np.hypot(xx-ex+5,yy-ey+7)))
    return np.clip(col,0,1),Ls
A,_=side(L[:S//2],1)
# other flank: the source draws it mirrored about its own midline; measure the offset, then paint in the same frame
e2=(202,1550); L2=L[S//2:][::-1]; yoff=(S//2-1-(e2[1]-S//2))-506; xoff=e2[0]-196; print('flank offset',xoff,yoff)
M=np.float32([[1,0,-xoff],[0,1,-yoff]]); L2a=cv2.warpAffine(L2,M,(S,S//2),borderMode=cv2.BORDER_REPLICATE); B,_=side(L2a,21)
B=cv2.warpAffine(B.astype(np.float32),np.float32([[1,0,xoff],[0,1,yoff]]),(S,S//2),borderMode=cv2.BORDER_REPLICATE)[::-1]
T=np.vstack([A,B]).astype(np.float32)
# pectoral fins (separate islands): pale amber with rays
Lp=L; ray=np.clip(Lp/np.maximum(gaussian_filter(Lp,9),.02),.5,1.7); pc=c(158,146,92)*(1+(ray-1)*1.0)[...,None]; T[850:1160,1575:2048]=pc[850:1160,1575:2048]
cv2.imwrite('game/bass_color.jpg',(np.clip(T,0,1)[...,::-1]*255).astype(np.uint8),[1,88]); cv2.imwrite('fish_tex.jpg',cv2.resize((np.clip(T,0,1)[...,::-1]*255).astype(np.uint8),(1024,1024),interpolation=3))
n=cv2.imread('assets/b_normalTexture.png'); cv2.imwrite('game/bass_normal.jpg',cv2.resize(n,(1024,1024),interpolation=3),[1,90])
# ---- shape: nose toward +x, up +y
V=V-[(V[:,0].min()+V[:,0].max())/2,0,0]; s=np.sign(V[hd][:,2].mean()); P=np.stack([V[:,2]*s,V[:,1],-V[:,0]*s],-1); NN=np.stack([N[:,2]*s,N[:,1],-N[:,0]*s],-1)
x0,x1=P[:,0].min(),P[:,0].max(); LEN=x1-x0; P[:,0]=(P[:,0]-x0)/LEN; P[:,1]/=LEN; P[:,2]/=LEN
body=(P[:,0]>.3)&(P[:,0]<.9)&(np.abs(P[:,2])>.02); yc=P[body][:,1].mean(); P[:,1]-=yc
x=P[:,0]; P[:,1]*=.93; tail=np.clip((.17-x)/.17,0,1); ymid=P[x<.03][:,1].mean(); h=np.abs(P[x<.17][:,1]-ymid).max()
P[:,0]+=.062*np.exp(-((P[:,1]-ymid)/(h*.5))**2)*tail**1.5; P[:,1]=ymid+(P[:,1]-ymid)*(1+.1*tail)
P[:,2]*=1.12
print('bounds',P.min(0),P.max(0),'verts',len(P)); i=np.argmin(np.hypot(UV[:,0]-196/2048,UV[:,1]-(1-506/2048))); print('eye at',P[i],UV[i]); 
m=np.argmax(P[:,0]); print('nose',P[m])
json.dump(dict(p=np.round(P,5).ravel().tolist(),n=np.round(NN,3).ravel().tolist(),t=np.round(UV,5).ravel().tolist(),i=F.ravel().tolist()),open('game/bass.json','w'),separators=(',',':'))
