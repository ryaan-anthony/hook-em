"""Writes the live 3-D trees for the game: wood meshes (two levels of detail) with baked sky visibility, leaf sprigs, and where every sprig and clump goes."""
import sys,json,base64,math; sys.path.insert(0,'/root/work/bake'); import numpy as np, mtree as MT
b64=lambda a:base64.b64encode(a.tobytes()).decode(); G=lambda p:np.stack([p[...,0],p[...,2],-p[...,1]],-1)   # to y-up; +z faces open water
G=lambda p:np.stack([p[...,0],p[...,2],-p[...,1]],-1); out=dict(trees=[],sprigs=[])
NB=[np.array(o,float) for o in((0,0,0),(-2.1,.2,0),(2.1,.2,0),(-1.2,2.2,0),(1.2,2.2,0),(0,4.2,.2),(3.6,1.4,0),(-3.6,1.4,0))]
def wood(t,lod):
    V,N,U,F,K=MT.woodmesh(t,lod); ao=MT.vis(V+N*.03,N,t['L'],NB,k=26); 
    # roots crowd each other too: darken toward the middle of the tangle
    d=np.linalg.norm(V[:,:2]-[0,.25],axis=1); ao*=np.where(K==1,np.clip(.45+.55*d/1.1,0,1),1); U=np.array(U); U[:,1]-=np.floor(U[:,1].min()); 
    return dict(n=len(V),p=b64(np.round(G(V)*4000).astype('<i2')),m=b64(np.round(G(N)*127).astype(np.int8)),u=b64(np.round(U*512).astype('<i2')),a=b64(np.round(np.clip(ao**.8,0,1)*255).astype(np.uint8)),k=b64(K.astype(np.uint8)),f=b64(F.astype('<u2')))
for k in MT.TREES:
    t=MT.tree(**k); P,D=t['sp'],t['sd']; r=np.random.default_rng(1); ao=np.clip(MT.vis(P,None,t['L'],NB,start=.02),0,1)
    # sprigs facing the water or the sky are the ones you see close up
    seen=(-P[:,1]*.5+D[:,2]*.3-D[:,1]*.6+r.uniform(0,.35,len(P))); order=np.argsort(-seen); 
    q=np.concatenate([G(P),G(D),ao[:,None]**.8],1)[order]
    # clumps: spread over the crown just under the surface, plus a dark core
    C=[]; 
    for i in r.permutation(len(P)):
        c=P[i]-D[i]*.22
        if all(np.linalg.norm(c-x)>.70 for x in C): C.append(c)
    n=len(C); L=t['L']; core=[np.array(c[:3])*[.8,.8,1]+r.normal(0,.12,3) for c in L[:7]]; C=np.array(C+core); a=np.clip(MT.vis(C,None,L,NB,start=.25),0,1)**.8; cen=np.array([np.mean([c[0] for c in L]),np.mean([c[1] for c in L]),np.mean([c[2] for c in L])]); nn=MT.nrm((C-cen)*[1,1,1.2]+[0,0,.3])
    out['trees'].append(dict(H=t['H'],near=wood(t,0),far=wood(t,1),sp=b64(q.astype('<f4')),ns=len(q),cl=b64(np.concatenate([G(C),G(nn),a[:,None]],1).astype('<f4')),nc=len(C),crown=[[round(float(x),2) for x in (c[0],c[2],-c[1],c[3],c[4])] for c in L])); print(k['seed'],len(q),n,'ao',np.percentile(ao,[5,50,95]).round(2),np.percentile(a,[5,50,95]).round(2))
for i in range(5):
    v,u,f,k,c=MT.sprig(100+i,n=[3,4,3,2,4][i],pod=i==4) if i<4 else MT.sprig(9,seedling=True)
    if i==3: v,u,f,k,c=MT.sprig(104,n=3,pod=True)
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); m=np.zeros_like(v); [np.add.at(m,f[:,j],fn) for j in range(3)]; m=MT.nrm(m); out['sprigs'].append(dict(n=len(v),p=b64(np.round(v*20000).astype('<i2')),m=b64(np.round(m*127).astype(np.int8)),u=b64(np.round(np.asarray(u,float)*255).astype(np.uint8)),c=b64(np.stack([c*255,k*100],1).astype(np.uint8)),f=b64(f.astype('<u2')))); print('sprig',i,len(v),len(f))
# one fallen leaf for the water
v,u,f=MT.leaf(.11,.05,.12,-.25); out['leaf']=dict(p=np.round(v,4).ravel().tolist(),u=np.round(u,3).ravel().tolist(),f=f.ravel().tolist())
json.dump(out,open('/root/work/game/mangrove.json','w'),separators=(',',':')); import os; print(os.path.getsize('/root/work/game/mangrove.json')//1024,'KB')
