exec(open('/root/work/bake/sprites.py').read())
P=[]
for tr in range(4000):
    if len(P)>190: break
    a=rng.uniform(0,6.283); q=rng.random()**.55; x,y=1.75*q*math.cos(a),1.75*q*math.sin(a); r=rng.uniform(.085,.165)
    if any((x-X_)**2+(y-Y_)**2<(.84*(r+R_))**2 for X_,Y_,R_ in P): continue
    P.append((x,y,r)); inst(PM[rng.integers(6)],(x,y,.002+rng.random()*.004),(rng.normal(0,.04),rng.normal(0,.04),rng.uniform(0,6.3)),r)
    if rng.random()<.05: inst(FLW,(x+r,y,0),(0,0,rng.uniform(0,6)),rng.uniform(.055,.08))
_l=co.location
def top():
    global shoot
    import types
src=open('/root/work/bake/sprites.py').read(); src=src[src.index('def shoot('):src.index('os.makedirs(SD')].replace("co.location=(cx,y,z0+hm/2); co.rotation_euler=(math.pi/2,0,0)","co.location=(0,0,50); co.rotation_euler=(0,0,0)"); exec(src); shoot('pads',1024,1024,4.0)
