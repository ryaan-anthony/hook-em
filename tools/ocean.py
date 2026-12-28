"""Ocean sound layers for the beach. Real surf recordings (public domain), taken apart into steady textures with no waves left in them,
so the game can shape every swell, crash and wash itself, in time with what is on screen.
 roar: tumbling whitewater   hiss: bright spray and fizz   wash: a thin sheet running over sand   deep: the weight under a wave"""
import numpy as np,soundfile as sf,glob,subprocess,sys
from scipy.signal import butter,sosfiltfilt,sosfilt
SR=44100; G='/root/work/game/snd/'
def L(k): x,sr=sf.read(glob.glob(f'raw/{k}*')[0]); return (x.mean(1) if x.ndim>1 else x).astype(float)
def bp(x,lo=None,hi=None,o=2):
    if lo: x=sosfiltfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfiltfilt(butter(o,hi,'low',fs=SR,output='sos'),x)
    return x
def even(x,win=.18,p=1.):   # take the swell out: same loudness everywhere
    n=int(win*SR); w=np.hanning(n); e=np.sqrt(np.convolve(x**2,w/w.sum(),'same'))+1e-4; return x/e**p
def soft(x,k=2.6): s=x.std(); return np.tanh(x/(s*k))*s*k     # rounds off anything that pops
def weave(src,dur,seed,gmin=1.6,gmax=3.2,hop=.62):   # long overlapping grains at random places: endless, never the same twice
    r=np.random.default_rng(seed); n=int(dur*SR); out=np.zeros(n); t=0.
    while t<dur:
        x=src[r.integers(len(src))]; g=int(r.uniform(gmin,gmax)*SR); g=min(g,len(x)-10); a=r.integers(0,len(x)-g); y=x[a:a+g].copy(); y*=np.sin(np.linspace(0,np.pi,g))**.9*(1 if r.random()<.5 else -1); i=(int(t*SR)+np.arange(g))%n; np.add.at(out,i,y); t+=g/SR*(1-hop)
    return out                                          # it wraps, so it loops without a seam
A,B,C,D,E,F_=[L(k) for k in('4-182613-A','4-182613-B','5-208810-A','5-208810-B','4-204618-A','2-133863-A')]
def stereo(src,dur,seed,mid=.45,**k): m,l,r=[weave(src,dur,seed+i,**k) for i in range(3)]; return np.stack([m*mid+l*(1-mid),m*mid+r*(1-mid)],1)
def finish(name,x,lv):
    x=np.stack([soft(even(np.concatenate([c[-SR:],c,c[:SR]]),.5,.8))[SR:-SR] for c in x.T],1); x=x/np.sqrt((x**2).mean())*lv; print(name,'peak %.2f'%abs(x).max(),'crest %.1f dB'%(20*np.log10(abs(x).max()/lv))); sf.write(f'out/{name}.wav',x,SR,subtype='PCM_16')
    # a little of the start is repeated at the end and trimmed off again in the game, so mp3 padding never makes a gap
    y=np.concatenate([x[-int(.25*SR):],x,x[:int(.25*SR)]]); sf.write('out/_t.wav',y,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-v','error','-y','-i','out/_t.wav','-codec:a','libmp3lame','-b:a','112k' if name!='deep' else '64k',G+f'{name}.mp3'],check=True)
roar=[even(bp(x,70,2600,1)) for x in(A,B,A[::-1],B[::-1])]+[even(bp(E[int(.6*SR):int(2.7*SR)],90,3000,1)),even(bp(C[int(1.*SR):],90,3000,1))]
hiss=[even(bp(x,900,9000,1)) for x in(C[int(1*SR):],D,E[int(.3*SR):int(3*SR)],F_[int(2.2*SR):int(3.5*SR)],C[int(1*SR):][::-1],D[::-1])]
wash=[even(bp(x,1500,11000,1),.10) for x in(E[int(2.6*SR):],D[int(1.6*SR):int(3.4*SR)],E[int(2.6*SR):][::-1],C[int(2*SR):int(4*SR)])]
if __name__=='__main__':
    finish('roar',bp(stereo(roar,13.7,1).T,60,None).T,.115); finish('hiss',stereo(hiss,12.1,20).astype(float),.10); finish('wash',stereo(wash,10.9,40),.09)
    r=np.random.default_rng(9); n=int(11.3*SR); f=np.fft.rfftfreq(n,1/SR); d=np.stack([np.fft.irfft(np.fft.rfft(r.normal(size=n))*np.where(f>28,1/np.maximum(f,28)**1.1,0)*np.exp(-(f/150)**2),n) for _ in range(2)],1); m=d.mean(1,keepdims=True); finish('deep',m*.7+d*.3,.13)
