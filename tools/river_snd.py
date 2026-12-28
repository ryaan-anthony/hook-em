"""The river: a brook loop from CC0 recordings that read as running water, with bubbles rung at their natural pitch; stones underfoot; a bear's huff."""
exec(open('ocean.py').read().split("if __name__=='__main__':")[0].replace("raw/{k}*","{'raw' if glob.glob(f'raw/{k}*') else 'gull'}/{k}*"))
import os
r=np.random.default_rng(12); P=L('2-73027-A'); Q=L('4-163264-A'); T_=L('5-198321-A')
def bubbles(dur,rate,seed,lo,hi):   # each bubble rings at 3.26/radius Hz, rising a little as it nears the surface
    q=np.random.default_rng(seed); n=int(dur*SR); o=np.zeros((n,2)); t=0; amp=1.
    while t<dur:
        t+=q.exponential(1/rate)*(1.6+1.2*np.sin(t*.9+seed)); f=lo*(hi/lo)**(q.random()**1.4); d=(.13*3.26/f*1000/1000+.0072*f**.5*3.26/f)*q.uniform(3,6); d=min(max(d,.006),.09); m=int(d*6*SR); tt=np.arange(m)/SR; sl=q.uniform(.02,.25)*f/d*.12; y=np.sin(2*np.pi*(f*tt+.5*sl*tt**2))*np.exp(-tt/d)*np.minimum(1,tt/.0012); g=q.lognormal(-1.6,.8)*(600/f)**.35; p=q.random(); i=(int(t*SR)+np.arange(m))%n; o[i,0]+=y*g*np.sqrt(1-p); o[i,1]+=y*g*np.sqrt(p)
    return o
D_=12.7; src=[even(bp(x,280,6500,1),.12) for x in(P,Q,T_,P[::-1],Q[::-1])]; bed=stereo(src,D_,60); bed/=bed.std(); bub=bubbles(D_,190,3,420,3200)+1.25*bubbles(D_,34,4,170,520); bub=np.stack([bp(np.concatenate([c,c,c]),150,5200,1)[len(c):2*len(c)] for c in bub.T],1); bub/=bub.std(); x=bed*.62+bub*.62
finish('brook',x,.095)
from ear import tag
y,_=sf.read('out/brook.wav') if os.path.exists('out/brook.wav') else (x,SR); print('brook heard as',tag(y)[0])
OUT='/root/work/game/snd/'
def save(k,y,pk): y=y/np.abs(y).max()*pk; sf.write('/tmp/_.wav',y,SR); os.system(f'ffmpeg -v error -y -i /tmp/_.wav -ac 1 -b:a 64k {OUT}{k}.mp3')
# a boot on river stones: grit, then one or two stones knock
for k in range(4):
    n=int(.34*SR); t=np.arange(n)/SR; y=np.zeros(n); g=r.standard_normal(n)*np.exp(-((t-.035)/.03)**2)*(.4+.6*np.repeat(r.random(n//60+1),60)[:n]); y+=bp(g,900,6500,1)*.55
    for j in range(int(r.integers(2,4))):
        t0=r.uniform(.01,.12)+j*.03; m=n-int(t0*SR); tt=np.arange(m)/SR; b=np.zeros(m)
        for f in r.uniform(620,1050)*np.array([1,1.71,2.53,3.62,4.4]): b+=np.sin(2*np.pi*f*r.uniform(.97,1.03)*tt)*np.exp(-tt/r.uniform(.006,.016))*r.uniform(.3,1)*(900/f)**.6
        y[int(t0*SR):]+=b*r.uniform(.18,.42)*np.minimum(1,tt/.0006)
    save(f'stone{k+1}',bp(y,240,6000,1),.5)
for k in(1,2):
    x,s=sf.read(f'dl/bear_0{k}.ogg'); x=x.mean(1) if x.ndim>1 else x; from scipy.signal import resample_poly; x=resample_poly(x,SR,s) if s!=SR else x; print('bear',k,round(len(x)/SR,2),tag(x)[0]); e=min(len(x),int(2.6*SR)); y=x[:e].copy(); y[-6000:]*=np.linspace(1,0,min(6000,e))**2; save(f'bear{k}',bp(y,70,3200,1),.6)
