# male version: the opening is video, every other scene is a still with camera moves and live phone screens
import sys
_b=sys.argv;s2=open('build2.py').read();sys.argv=_b[:1];exec(s2[:s2.index('def do(i)')])
os.makedirs('bg3',exist_ok=True)
big=lambda p:cv2.GaussianBlur(cv2.imread(p),(0,0),.45).astype(np.float32);K=1080/1536
WT,UPI,PK=big('wait.png'),big('up.png'),big('pack.png')
PK=np.concatenate([cv2.resize(PK[:400],(1536,626),interpolation=cv2.INTER_CUBIC),PK[400:2494]])
def cam(im,z,px,py,dx=0,dy=0,rot=0):          # zoom z around a point given in output pixels, with drift
    M=np.vstack([cv2.getRotationMatrix2D((540,960),rot,1),[0,0,1]])@np.float64([[z,0,px*(1-z)+dx],[0,z,py*(1-z)+dy],[0,0,1]])@np.diag([K,K,1])
    return cv2.warpAffine(im,M[:2],(1080,1920),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
hh=lambda t,a=1:(a*(3.2*np.sin(t*1.7)+1.6*np.sin(t*3.9+1)),a*(2.8*np.cos(t*1.35)+1.4*np.sin(t*4.3)),a*.10*np.sin(t*1.1+.5))
sml=lambda p:cv2.resize(cv2.imread(p),(1080,1920),interpolation=cv2.INTER_AREA)
ds=sml('dive.png');DB,_=quad(ds);DF,DA=plate(ds,DB);U0=R('ui0.png')
ms=sml('m2.png');MB,_=quad(ms);MF,MA=plate(ms,MB)
def dive(t):
    e=.06*cl((t-8.2)/1.5)+.94*(lambda x:x*x*(3-2*x))(cl((t-9.55)/1.95));q=mix(DB,full,e)
    dx,dy,_=hh(t,1-e);q=(q+np.float32([dx,dy])).astype(np.float32);H=P(DB,q);bg=WP(DF,H);al=WP(DA,H)
    x=cl((t-8.35)/.15);u=U0*(1-x)+u1*x;y=cl((t-11.28)/.2);u=u*(1-y)+C[0]*y;k=wd(q)/w
    if k<.8:u=cv2.GaussianBlur(u,(0,0),max(.01,.38/k))
    return bg*(1-al[...,None])+WP(u,P(S,q))*al[...,None]
MA3=np.vstack([cv2.estimateAffinePartial2D(MB,NB)[0],[0,0,1]])
def wake(t):
    o=MF*(1-MA[...,None])+WP(cv2.GaussianBlur(G[6],(0,0),1.1),P(S,MB))*MA[...,None]
    e=1-io((t-20.4)/2.2);s=sc_(t);A3=MA3*e+np.eye(3)*(1-e)
    M=(np.float64([[s,0,PV[0]*(1-s)],[0,s,PV[1]*(1-s)],[0,0,1]])@A3)[:2];return cv2.warpAffine(o,M,(WW,HH),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
f2=frame
def frame(t):
    if t<2.7:return clip('close',t)
    if t<6.3:
        x=(t-2.7)/3.6;dx,dy,r=hh(t);return cam(WT,1.03+.10*x,560,1000,dx,dy,r)*(1+.025*np.sin(t*5.1)*np.sin(t*2.3))
    if t<8.2:return clip('close',t-6.3+3.1)
    if t<11.5:return dive(t)
    if t<23.2:return f2(t)
    if t<25.1:
        x=(t-23.2)/1.9;dx,dy,r=hh(t);return cam(UPI,1.14-.08*x,620,1000,dx,30-55*x+dy,r)
    dx,dy,r=hh(t,1-.8*cl((t-28)/.8));o=cam(PK,1.02+.075*io((t-25.1)/3.4)+.03*cl((t-28.1)/6),560,820,dx,dy,r)
    if t>28.1:
        x=io((t-28.1)/.5);bl=cv2.resize(cv2.GaussianBlur(cv2.resize(o,(270,480),interpolation=cv2.INTER_AREA),(0,0),7),(1080,1920),interpolation=cv2.INTER_CUBIC);o=o*(1-x)+(bl*.36+np.float32([13,11,11])*.5)*x
    return o
def do(i):
    o=frame(i/FPS+1e-6)
    if i/FPS>=2.7:o=o+np.random.default_rng(i).normal(0,1.6,(1920,1080,1)).astype(np.float32)   # same light grain as the opening
    cv2.imwrite(f'bg3/{i:05d}.jpg',np.clip(o,0,255).astype(np.uint8),[1,95])
if __name__=='__main__':
    cv2.setNumThreads(1);L=[int(float(a)*FPS+.5) for a in _b[1:]] or range(int(T*FPS))
    with ProcessPoolExecutor(4) as ex:list(ex.map(do,L,chunksize=4))
