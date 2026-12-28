import numpy as np,soundfile as sf,glob,subprocess,os
from scipy.signal import butter,sosfiltfilt,sosfilt,resample
SR=44100; REEL_T=.8; REEL_W=.15; rng=np.random.default_rng(8)
def L(k): x,sr=sf.read(glob.glob(f'raw/{k}*')[0]); return (x.mean(1) if x.ndim>1 else x).astype(np.float64)
def bp(x,lo=None,hi=None,o=4):
    if lo: x=sosfiltfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfiltfilt(butter(o,hi,'low',fs=SR,output='sos'),x)
    return x
def cut(x,a,b,fi=.002,fo=.05): y=x[int(a*SR):int(b*SR)].copy(); n=max(1,int(fi*SR)); m=max(1,int(fo*SR)); y[:n]*=np.linspace(0,1,n); y[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2; return y
def rate(x,r): n=int(len(x)/r); return np.interp(np.arange(n)*r,np.arange(len(x)),x) if r>=1 else resample(x,n)
def N(x,p=1.): return x/max(1e-9,abs(x).max())*p
def add(b,x,t,g=1.): i=int(t*SR); n=min(len(x),len(b)-i); 
def mix(dur,parts):
    b=np.zeros(int(dur*SR))
    for x,t,g in parts:
        i=int(t*SR); n=min(len(x),len(b)-i)
        if n>0: b[i:i+n]+=x[:n]*g
    return b
def sat(x,k=1.6): return np.tanh(x*k)/np.tanh(k)
def tail(x,s): n=int(s*SR); x=x.copy(); x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; return x
def save(name,x,peak=.9): x=N(x,peak); sf.write(f'out/{name}.wav',x,SR,subtype='PCM_16')
# ---- grains
def onsets(x,th,gap=.05,pre=.002,ln=.05,lo=200):
    y=abs(bp(x,lo)); e=np.convolve(y,np.ones(88)/88,'same'); r=[];last=-1
    for i in np.nonzero(e>th*e.max())[0]:
        if i-last>gap*SR: r.append(i)
        last=i
    G=[]
    for i in r:
        a=max(0,int(i-pre*SR)); g=x[a:a+int(ln*SR)].copy()
        if len(g)<int(ln*SR): continue
        g[:40]*=np.linspace(0,1,40); g*=np.exp(-np.linspace(0,1,len(g))*2.2); g[-200:]*=np.linspace(1,0,200); G.append(N(g))
    return G
drops=[g for k,th in(('5-257349',.18),('1-50623',.05),('3-164593',.03),('5-241846',.02)) for g in onsets(L(k),th,ln=.07)]
print('drops',len(drops))
A=bp(L('4-174797'),230,o=2); Bz=bp(L('5-241846'),70); s1=bp(L('3-164592'),80); s2=bp(L('3-164593'),80); s3=bp(L('3-164594'),80); s6=bp(L('3-164595'),80); sh=bp(L('1-50623'),90)
def noise(n,lo,hi): return N(bp(rng.normal(size=n),lo,hi))
def rain(t0,t1,n,g=.2,lo=.55,hi=1.2,dec=1.6):
    P=[]
    for i in range(n):
        u=rng.random()**1.7; t=t0+(t1-t0)*u; P.append((rate(drops[rng.integers(len(drops))],rng.uniform(lo,hi)),t,g*rng.uniform(.15,1)*np.exp(-dec*u)))
    return P
def fizz(d,g): n=int(d*SR); e=np.exp(-np.linspace(0,5,n))*(1-np.exp(-np.linspace(0,40,n))); return (noise(n,2500,9500)*e*g)
# ---- lure landing
save('plop1',tail(mix(.62,[(cut(s2,.035,.5),0,1.),(rate(cut(sh,1.215,1.5),.85),.01,.35)]+rain(.12,.5,7,.16)),.15))
save('plop2',tail(mix(.62,[(rate(cut(sh,3.69,4.1),.8),0,1.),(rate(cut(s1,.02,.4),1.1),.02,.45)]+rain(.12,.5,6,.14)),.15))
save('plop3',tail(mix(.66,[(rate(cut(s3,.085,.4),1.05),0,.9),(rate(cut(sh,1.215,1.5),.7),.03,.5)]+rain(.14,.55,8,.15)),.15))
# ---- twitching a topwater: a hollow chug and a little spit of water
save('chug1',tail(mix(.5,[(rate(cut(sh,3.70,4.05),.62),0,1.),(bp(rate(cut(s6,.02,.33),.8),None,5000),.02,.35)]+rain(.1,.35,8,.18,.8,1.4)),.12))
save('chug2',tail(mix(.5,[(rate(cut(sh,1.27,1.6),.6),0,1.),(bp(rate(cut(s1,.1,.4),.75),None,5000),.01,.45)]+rain(.1,.35,9,.18,.8,1.4)),.12))
save('chug3',tail(mix(.5,[(rate(cut(sh,1.52,1.85),.58),0,.9),(bp(rate(cut(s2,.12,.35),.7),None,4500),.0,.6)]+rain(.08,.33,7,.18,.8,1.4)),.12))
# ---- fish: strikes, re-entry, thrashing
def splash(ev,r,extra,dur,n,name,dr=1.7):
    a,b=ev; p=[(rate(cut(A,a,b,.001,.35),r),0,.5),(rate(cut(Bz,3.225,4.2,.001,.2),r*.92),.012,1.),(rate(cut(s3,.085,.75,.001,.2),r*.8),.03,.6)]
    for x,a_,b_,t,g,rr in extra: p.append((rate(cut(x,a_,b_,.001,.15),rr),t,g))
    x=mix(dur,p); x=sat(N(x),1.9); x=x+mix(dur,rain(.32,dur*.92,n,.24,.55,1.25,dr))+mix(dur,[(fizz(dur*.8,.05),.1,1.)])
    save(name,tail(x,dur*.35))
splash((.865,1.9),1.02,[(s6,.0,.3,.05,.4,.8)],1.35,34,'hit1'); splash((3.545,4.6),1.1,[(s1,.02,.5,.04,.6,.8)],1.3,30,'hit2'); splash((.865,1.9),1.16,[(s2,.03,.75,.03,.7,.75)],1.25,30,'hit3')
splash((3.545,4.75),.80,[(s3,.085,.8,.07,.7,.55),(s1,.02,.5,.16,.5,.6)],2.1,80,'big1'); splash((.865,2.2),.76,[(s6,.0,.35,.1,.7,.55),(s2,.03,.75,.12,.6,.6)],2.2,90,'big2'); splash((3.545,4.75),.88,[(s2,.45,.75,.2,.6,.6),(s1,.02,.5,.05,.6,.55)],2.0,75,'big3')
def thrash(name,n):
    P=[];t=0
    for i in range(n):
        x,a,b=[(s1,.02,.45),(s3,.09,.35),(s3,.42,.7),(s2,.03,.3),(s2,.55,.75),(s6,0,.3),(Bz,3.22,3.7)][rng.integers(7)]; P.append((rate(cut(N(x),a,b,.001,.08),rng.uniform(.6,.95)),t,rng.uniform(.4,1)*(1-.5*i/n))); t+=rng.uniform(.075,.16)
    d=t+.7; save(name,tail(sat(mix(d,P+rain(.1,d*.85,40,.25)),1.3),.4))
thrash('thrash1',8); thrash('thrash2',10)
def swirl(name,r,x,a,b): save(name,tail(bp(mix(.9,[(rate(cut(x,a,b,.03,.2),r),0,.55),(rate(cut(Bz,3.34,4.0,.05,.25),r+.12),.02,1.),(rate(cut(s3,.42,.75,.05,.15),r+.1),.12,.6)]+rain(.15,.7,9,.12,.45,.8)),110,2800),.3))
swirl('swirl1',.42,s2,.12,.4); swirl('swirl2',.4,s1,.12,.4)
# ---- mechanical grains: a wind-up timer's escapement and a scroll wheel's detents
tick=onsets(bp(L('5-209698'),900),.22,gap=.09,pre=.001,ln=.018,lo=2500); det=onsets(bp(L('2-146877'),700),.10,gap=.04,pre=.001,ln=.014,lo=2000)+onsets(bp(L('5-244651'),700),.12,gap=.04,pre=.001,ln=.014,lo=2000)
print('ticks',len(tick),'detents',len(det))
def loop(x,xf=.12): n=int(xf*SR); a=x[:-n].copy(); w=np.sqrt(np.linspace(0,1,n)); a[:n]=a[:n]*w+x[-n:]*w[::-1]; return a
def body(x,modes):   # graphite frame and handle colour the clicks
    y=x*.55
    for f,q,g in modes:
        w=2*np.pi*f/SR; al=np.sin(w)/(2*q); b=np.array([al,0,-al]); a=np.array([1+al,-2*np.cos(w),1-al]); y=y+g*sosfilt(np.array([[*(b/a[0]),1,a[1]/a[0],a[2]/a[0]]]),x)
    return y
# retrieve: soft pawl ticks over geared, slightly gritty whirr; two slow swells per turn of the handle
T=1/1.15; D=T*4; n=int((D+.12)*SR); x=np.zeros(n+4000); t=0; k=0; when=[]
while t<D+.1:
    ph=(t/T)%1; am=.6+.28*np.cos(2*np.pi*2*ph)+.12*np.cos(2*np.pi*ph+.8); g=rate(tick[rng.integers(len(tick))],rng.uniform(.6,.68)); g=g*np.exp(-np.linspace(0,2.2,len(g))); g2=rate(det[rng.integers(len(det))],rng.uniform(.6,.75)); i=int(t*SR); v=am*(1. if k%2 else .62)*rng.uniform(.6,1.15)
    x[i:i+len(g)]+=g*v; h=int(rng.uniform(.006,.011)*SR); x[i+h:i+h+len(g2)]+=g2*v*.6; when.append(t); t+=(1/25)*(1-.10*np.cos(2*np.pi*2*ph))*rng.uniform(.88,1.12); k+=1
x=x[:n]; tt=np.arange(n)/SR; ph=tt/T; sw_=.6+.32*np.cos(2*np.pi*2*ph)
teeth=np.interp(tt,np.arange(0,D+1,1/61),rng.uniform(.25,1,len(np.arange(0,D+1,1/61)))); teeth=teeth*(.55+.45*np.sin(2*np.pi*61*tt+1.5*np.sin(2*np.pi*ph)+np.interp(tt,np.arange(0,D+1,.05),rng.normal(0,.9,len(np.arange(0,D+1,.05))))))
whirr=noise(n,350,3600)*teeth*sw_
x=body(N(x),[(520,3,.5),(1350,5,.7),(2700,6,.6)])*REEL_T+body(N(whirr),[(640,3,.6),(1500,4,.5)])*REEL_W; save('reel',loop(bp(x,160,9000)),.8)
# drag: the clicker pulled round by a running fish
D=1.6; n=int((D+.12)*SR); x=np.zeros(n+4000); t=0;k=0
while t<D+.1:
    g=rate(tick[rng.integers(len(tick))],rng.uniform(.80,.86)); i=int(t*SR); x[i:i+len(g)]+=g*rng.uniform(.75,1); g2=det[rng.integers(len(det))]; x[i+130:i+130+len(g2)]+=g2*.45; t+=1/46*rng.uniform(.97,1.03)
x=x[:n]; x=body(N(x),[(780,5,.7),(1900,8,1.),(3400,9,.6)])+noise(n,1500,6000)*.03; save('drag',loop(bp(x,250,11000)),.85)
# cast: rod swish, then the spool spinning up and dying away
D=2.1; n=int(D*SR); tt=np.arange(n)/SR; f=60+250*np.exp(-((tt-.22)/.16)**2*(tt<.22))*np.exp(-np.clip(tt-.22,0,9)*1.05); x=np.zeros(n+4000); t=.07
while t<D-.05:
    fr=np.interp(t,tt,f); g=rate(det[rng.integers(len(det))],rng.uniform(1.,1.25))[:int(.006*SR)]; g=g*np.exp(-np.linspace(0,4,len(g))); i=int(t*SR); x[i:i+len(g)]+=g*rng.uniform(.8,1)*np.clip(fr/220,.1,1); t+=rng.uniform(.82,1.18)/fr
x=body(N(x[:n]),[(900,3,.6),(2600,5,.8)]); sw=np.zeros(n); m=int(.34*SR); w=np.exp(-((np.arange(m)/m-.42)/.2)**2); nz=rng.normal(size=m)
for q in range(8):
    fc=380+1150*np.exp(-((q/7-.45)/.3)**2); a=int(q*m/8); b=int((q+1)*m/8)+600; seg=bp(nz,fc*.6,fc*1.7,2)[max(0,a-600):min(m,b)]; h=np.hanning(len(seg)); sw[max(0,a-600):max(0,a-600)+len(seg)]+=seg*h
sw[:m]=N(sw[:m]*w); line=noise(n,2600,8000)*np.clip(f/300,0,1)**1.4; save('cast',tail(sw*.8+x*.40*np.clip((tt-.08)/.1,0,1)+line*.05*np.clip((tt-.1)/.1,0,1),.4),.85)
# hook set, line break, bail thumb
m=int(.2*SR); w=np.exp(-((np.arange(m)/m-.35)/.18)**2); h=mix(.32,[(N(bp(rng.normal(size=m),350,1800)*w),0,.6),(rate(N(drops[0]),.5),.09,.25),(np.sin(2*np.pi*72*np.arange(int(.12*SR))/SR)*np.exp(-np.linspace(0,6,int(.12*SR))),.08,.6)]+[(rate(tick[i],.8),.10+i*.012,.4) for i in range(5)]); save('set',h)
sn=mix(.4,[(rate(N(tick[2]),.55),0,1.),(N(bp(rng.normal(size=int(.05*SR)),1200,9000))*np.exp(-np.linspace(0,7,int(.05*SR))),0,.7),(np.sin(2*np.pi*np.cumsum(np.linspace(420,140,int(.16*SR)))/SR)*np.exp(-np.linspace(0,6,int(.16*SR))),.004,.35)]); save('snap',sn)
save('thumb',mix(.09,[(rate(tick[1],.6),0,1.),(rate(det[2],.6),.02,.7)]))
for i in range(3): save(f'drip{i+1}',mix(.2,[(rate(drops[(3+i*4)%len(drops)],.95),0,1.)]))
# ---- the place: real field recordings, cleaned and overlapped so they don't obviously repeat
def bed(name,parts,dur,lo,hi=None,xf=.9,p=.7):
    P=[]
    for k,t,g,r in parts: y=L(k); y=y[:np.nonzero(abs(y)>1e-5)[0][-1]]; y=N(bp(y,lo,hi)); e=int(.8*SR); y=rate(y,r); y[:e]*=np.linspace(0,1,e)**.5; y[-e:]*=np.linspace(1,0,e)**.5; P.append((y,t,g))
    save(name,mix(dur,P),p)
bed('birds',[('4-187769-B',0,1.,1),('4-223127',3.9,.8,1),('4-182795',8.1,.6,1),('4-187769-B',11.6,.7,.94),('3-181132',14.,.7,1),('4-223127',17.6,.6,.95)],22.,700,9000)
bed('songbird',[('2-122616',0,1.,.97)],5,900,8000); bed('crows',[('5-214869',0,1.,1)],5,400,3500)
bed('crickets',[('4-195707',0,1.,1),('4-195707',4.1,.9,.985),('4-195707',8.3,1.,1.01)],12.8,1500,None)
bed('frogs',[('5-187201-A',0,1.,1),('5-187201-B',4.2,1.,1),('5-187201-A',8.6,.7,.96)],13.4,200,6000)
cr=L('2-91912-A'); save('creak1',bp(cut(cr,1.95,2.85,.02,.2),90,3200)); save('creak2',bp(rate(cut(cr,.05,.95,.02,.2),.9),90,3000))
mv=N(bp(cut(L('5-241846'),.05,3.15,.3,.4),180)); P=[]
for i in range(9): y=rate(mv,rng.uniform(.62,.95)); P.append((y,i*1.75+rng.uniform(-.2,.2),rng.uniform(.35,.8)))
for i in range(34): x,a_,b_=[(s2,.42,.72),(s3,.3,.7),(s3,.42,.72),(s6,.0,.3),(Bz,3.36,3.9),(s1,.2,.5)][rng.integers(6)]; y=rate(cut(N(x),a_,b_,.06,.12),rng.uniform(.6,.95)); P.append((y*np.hanning(len(y))**.5,rng.uniform(.3,15.),rng.uniform(.1,.62)**1.6))
lap=mix(16.,P+rain(.2,15.5,70,.16,.5,1.,0)); save('lap',bp(lap,170,4200,2),.6)

# ---- more places: surf, mangrove insects, paddle strokes, a trolling motor
bed('waves',[('4-182613-A',0,1.,1),('4-182613-B',4.1,1.,1),('5-208810-A',8.2,.9,1),('5-208810-B',12.3,.9,1),('2-125966',16.4,.8,1),('4-182613-A',20.4,.9,.94)],25.4,60,None,p=.85)
bed('insects',[('3-155766',0,1.,1),('4-202749',4.1,.8,1),('3-155766',8.2,.9,.95)],13.,900,None)
def stroke(name,seedr):
    x=mix(1.15,[(rate(cut(Bz,3.30,4.0,.10,.3),.55*seedr),0,1.),(rate(cut(s3,.40,.75,.08,.15),.6*seedr),.10,.8),(rate(cut(mv,.6,1.5,.15,.4),.7),.05,.9),(rate(cut(s2,.45,.75,.05,.12),.8*seedr),.42,.35)]+rain(.55,1.05,16,.30,.7,1.2,1.)); save(name,tail(bp(x,140,5200,2),.3))
stroke('stroke1',1.); stroke('stroke2',.9); stroke('stroke3',1.12)
D=2.0; n=int((D+.12)*SR); tt=np.arange(n)/SR; wob=np.interp(tt,np.arange(0,D+1,.1),rng.normal(0,.5,len(np.arange(0,D+1,.1)))); m=sum(a*np.sin(2*np.pi*f*tt+wob*(f/200)+q) for f,a,q in((92,.5,0),(184,.45,1),(276,.16,2),(552,.12,.3),(828,.05,1.7),(1380,.03,.9)))
wash=noise(n,180,1500)*(.7+.3*np.sin(2*np.pi*5.5*tt)); save('motor',loop(bp(N(m)*.20*(.8+.2*np.interp(tt,np.arange(0,D+1,.03),rng.random(len(np.arange(0,D+1,.03)))))+N(noise(n,240,2600)*(.55+.45*np.sign(np.sin(2*np.pi*92*tt+wob*.4))))*.30+wash*.55,90,3400)),.8)
