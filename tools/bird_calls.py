# real CC0 recordings, trimmed to single calls and set at a distance; wingbeats are shaped noise
import numpy as np,soundfile as sf,sys,os,json
from scipy.signal import butter,lfilter,filtfilt,fftconvolve,resample,resample_poly
sys.path.insert(0,'.'); SR=44100; R=np.random.default_rng(5); OUT='out/animals'; os.makedirs(OUT,exist_ok=True)
def rd(f):
    x,s=sf.read(f); x=x.mean(1) if x.ndim>1 else x; return resample_poly(x,SR,s) if s!=SR else x
def evs(x,th=.18,gap=.10):
    w=int(.01*SR); e=np.array([np.sqrt((x[i:i+w]**2).mean()) for i in range(0,len(x)-w,w)]); on=e>e.max()*th; o=[];i=0
    while i<len(on):
        if on[i]:
            j=i
            while j<len(on) and on[j:j+int(gap/.01)].any(): j+=1
            if (j-i)>6: o.append((i*.01,j*.01,round(float(e[i:j].max()),3)))
            i=j
        i+=1
    return o
if __name__=='__main__':
    from ear import tag
    for f in('seagull_01','seagull_02','seagulls','duck_quack_02'):
        x=rd(f'dl/{f}.ogg'); print(f,round(len(x)/SR,2),'peak',round(abs(x).max(),2),tag(x)[0][:4]); print('  ',[(round(a,2),round(b,2),p) for a,b,p in evs(x)])
    h=json.load(open('hunt.json')); q=[r for r in h if r['cat'] in('crow',) and r['r']<=.62 and .25<r['d']<.9]
    for r in sorted(q,key=lambda r:-(r['goose']+r['duck']+r['bird']*.3+r['wild']*.5))[:10]: print(r['k'],r['ti'],r['r'],round(r['d'],2),r['a'],r['b'],r['top'])
def air(y,wet=.12,rt=.5,lp=6500,hp=300):
    b,a=butter(2,hp/(SR/2),'high'); y=filtfilt(b,a,y); n=int(rt*SR); ir=R.standard_normal(n)*np.exp(-np.arange(n)/SR/(rt/5)); b,a=butter(2,2600/(SR/2)); ir=lfilter(b,a,ir); ir/=np.sqrt((ir**2).sum()); z=np.pad(y,(0,n)); w=fftconvolve(z,ir)[:len(z)]; w*=z.std()/max(w.std(),1e-9); b,a=butter(1,lp/(SR/2)); return lfilter(b,a,z+wet*w)
def cut(x,a,b,fi=.012,fo=.06): y=x[max(0,int(a*SR)):int(b*SR)].copy(); n=int(fi*SR); m=int(fo*SR); y[:n]*=np.linspace(0,1,n)**2; y[-m:]*=np.linspace(1,0,m)**2; return y
def save(k,y,pk=.7): y=y/np.abs(y).max()*pk; e=np.where(np.abs(y)>.005)[0]; y=y[:min(len(y),e[-1]+800)]; y[-400:]*=np.linspace(1,0,400); sf.write(f'{OUT}/{k}.wav',y,SR); os.system(f'ffmpeg -v error -y -i {OUT}/{k}.wav -ac 1 -b:a 64k ../game/snd/{k}.mp3')
def pit(y,r): return resample(y,int(len(y)/r))
if __name__=='__main__':
    for f in os.listdir(OUT): os.remove(f'{OUT}/{f}')
    A,B,C,D=[rd(f'dl/{f}.ogg') for f in('seagull_01','seagull_02','seagulls','duck_quack_02')]
    save('gull1',air(cut(A,0,1.44),.20,.8,5200,420)); save('gull2',air(cut(B,0,.51),.20,.8,5200,420)); save('gull3',air(cut(C,5.17,6.26),.20,.8,5200,420)); save('gulls',air(cut(A,1.44,5.05),.30,1.,4200,420))
    for i,r in enumerate((1.,.93,1.07)): save(f'quack{i+1}',air(cut(D,0,.21,.004,.03)*1.,.12,.4,6000,250))if r==1 else save(f'quack{i+1}',air(pit(cut(D,0,.21,.004,.03),r),.12,.4,6000,250))
    x,_=sf.read('gull/3-117293-A-19.wav') if os.path.exists('gull/3-117293-A-19.wav') else sf.read([f'gull/{r["f"]}' for r in json.load(open('hunt.json')) if r['k']=='3-117293-A'][0])
    y=x[24696-400:39690]; 
    for i,r in enumerate((.62,.67)): save(f'croak{i+1}',air(cut(pit(y,r),0,9,.015,.10),.25,.7,3400,140))
    def flap(rate,nb,lo,hi,n0):
        n=int((nb/rate+.35)*SR); y=np.zeros(n); t=.01
        for k in range(nb):
            m=int(R.uniform(.075,.10)*SR*(9/rate)**.6); e=np.interp(np.linspace(0,1,m),[0,.30,.42,.60,1],[0,.35,1,.35,0])**1.4; z=R.standard_normal(m); b,a=butter(1,[lo/(SR/2),R.uniform(.8,1.25)*hi/(SR/2)],'band'); z=lfilter(b,a,z); g=np.repeat(R.random(m//90+2),90)[:m]; z*=e*(.45+.9*g); j=int(t*SR); y[j:j+m]+=z*np.exp(-k/nb*1.5)*R.uniform(.7,1.2); t+=1/rate*R.uniform(.90,1.10)
        return y
    save('flap1',air(flap(9.2,15,260,3200,0),.06,.2,5200,160),.6); save('flap2',air(flap(8.6,14,240,2800,0),.06,.2,5200,160),.6)
    for f in sorted(os.listdir(OUT)):
        x,_=sf.read(f'{OUT}/{f}'); t,m=tag(np.pad(x,(0,max(0,SR-len(x))))); print(f,round(len(x)/SR,2),t[:4],'duck',round(float(m[99]),2),'bird',round(float(m[106]),2),'flap',round(float(m[116]),2))
