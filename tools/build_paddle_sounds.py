"""Paddle strokes: a blade slipping into still water and drawing back. Made from quiet lapping, not a splash:
no sharp front, almost nothing bright, a low swirl under it and a few faint drips as the blade lifts."""
import numpy as np,soundfile as sf,subprocess
from scipy.signal import butter,sosfiltfilt
SR=44100; r=np.random.default_rng(3); G='/root/work/game/snd/'
rd=lambda n:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',G+n+'.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).astype(float)
def bp(x,lo,hi,o=2): return sosfiltfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
lap=rd('lap'); sw=[rd('swirl1'),rd('swirl2')]; dr=[rd(f'drip{i}') for i in(1,2,3)]
def level(x):   # even out the little slaps so nothing pops
    e=np.sqrt(np.convolve(x**2,np.hanning(3500)/np.hanning(3500).sum(),'same'))+1e-3; return x/e**.75
def slow(x,k): n=int(len(x)*k); return np.interp(np.arange(n)/k,np.arange(len(x)),x)
def env(n,a,b): t=np.arange(n)/SR; T=n/SR; return np.clip(t/a,0,1)**2*(3-2*np.clip(t/a,0,1))*np.clip((T-t)/b,0,1)**1.7
for i,(at,k) in enumerate(((1.2,1.0),(5.1,1.06),(10.3,1.03))):
    n=int(1.5*SR); body=np.zeros(n)   # nine quiet moments of lapping laid over each other: no single slap stands out
    for q in range(9): p=int(r.uniform(.2,14)*SR); y=slow(lap[p:p+int(1.6*SR)],r.uniform(.9,1.1))[:n]; y=y/(np.sqrt((y**2).mean())+1e-4); body[:len(y)]+=np.tanh(y*.45)
    hush=r.normal(size=n); body=bp(body/body.std()+.35*hush,230,1500,1); body*=env(n,.40,1.0); x=body/abs(body).max()
    for q in range(3): d=bp(slow(dr[(i+q)%3],1.15),350,2600); p=int((.95+.15*q+.05*r.random())*SR); m=min(len(d),n-p); x[p:p+m]+=d[:m]/abs(d).max()*(.085-.02*q)
    x*=env(n,.05,.25); x/=np.sqrt((x**2).mean()); x*=.05; x=np.tanh(x*2)/2; sf.write(f'out/stroke{i+1}.wav',x,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-v','error','-y','-i',f'out/stroke{i+1}.wav','-codec:a','libmp3lame','-q:a','3',G+f'stroke{i+1}.mp3'],check=True)
