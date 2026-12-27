# v2: adds the night (sleeping owner, orders coming in), the wake-up and the shutter going up
import sys
_a=sys.argv;src=open('build.py').read();src=src[:src.index('def frame(t):')];exec(src)
T=34.6;os.makedirs('bg2',exist_ok=True)
G=[R(f'g{i}.png') for i in range(7)];HH,WW=1920,1080
def plate(st,B):
    f=st.astype(np.float32);b,g,r=cv2.split(f);mx=np.maximum(b,r);al=cv2.GaussianBlur(np.clip((g-mx-18)/70,0,1),(0,0),.8)
    m=np.zeros(al.shape,np.uint8);cv2.fillConvexPoly(m,cv2.convexHull(((B-B.mean(0))*1.04+B.mean(0)).astype(np.int32)),1)
    k=np.maximum(g-np.maximum(b,(r+b)/2),0);return cv2.merge([b+k*.35,g-k+k*.3,r+k*.25]),al*m
nst=cv2.resize(cv2.imread('m1.png'),(WW,HH),interpolation=cv2.INTER_AREA);NB,_=quad(nst);NF,NA=plate(nst,NB)
yy,xx=np.mgrid[0:HH,0:WW].astype(np.float32);BR=np.exp(-(((xx-800)/230)**2+((yy-960)/190)**2))
GL=np.exp(-(((xx-420)/420)**2+((yy-1150)/520)**2))[...,None]*np.float32([1.0,.92,.82])
CTN=[(0,0),(17.25,1),(18.0,2),(18.55,3),(19.05,4),(19.5,5)]
def nui(t):
    k=max(i for i,(a,_) in enumerate(CTN) if t>=a);im=G[CTN[k][1]]
    if k:
        x=cl((t-CTN[k][0])/.12)
        if x<1:im=G[CTN[k-1][1]]*(1-x)+im*x
    return im
PV=np.float32([560,960]);sc_=lambda t:1+.035*cl((t-17.6)/5.4)
def night(t):
    e=1-(1-cl((t-16.55)/1.15))**3;q=mix(full,NB,e);s=sc_(t);q=((q-PV)*s+PV).astype(np.float32)
    dy=np.sin((t-16.5)*2*np.pi/3.6)*2.6*BR;bg0=cv2.remap(NF,xx,(yy+dy).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    pulse=max([np.exp(-(t-a)/.35) for a,_ in CTN[1:] if t>=a]+[0]);bg0=bg0*(1+.35*pulse*GL)
    H=P(NB,q);bg=WP(bg0,H);al=WP(NA,H);u=nui(t);k=wd(q)/w
    if k<.8:u=cv2.GaussianBlur(u,(0,0),max(.01,.38/k))
    return bg*(1-al[...,None])+WP(u,P(S,q))*al[...,None]
WQ=np.load('wq.npy') if os.path.exists('wq.npy') else None
def wake(t):
    i=min(120,max(0,int(round((t-20.2)*24))));st=cv2.imread(f'wv/wake/{i+1:04d}.jpg');B=WQ[i];F,A2=plate(st,B)
    u=WP(cv2.GaussianBlur(G[6],(0,0),1.1),P(S,B));o=F*(1-A2[...,None])+u*A2[...,None];s=sc_(t)
    # line the phone up with the night plate, then ease back to the real framing
    e=1-io((t-20.4)/2.2);A3=np.vstack([cv2.estimateAffinePartial2D(WQ[0],NB)[0],[0,0,1]])*e+np.eye(3)*(1-e)
    M=(np.float32([[s,0,PV[0]*(1-s)],[0,s,PV[1]*(1-s)],[0,0,1]])@A3)[:2].astype(np.float32);return cv2.warpAffine(o,M,(WW,HH),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
UP0=.45
def frame(t):
    if t<11.5:
        return old(t)
    if t<16.15:return customer(t)
    if t<16.55:                                   # into the customer's phone ...
        e=cl((t-16.15)/.4);e=e*e*(3-2*e);q=((CQ-[560,1190])*1.026+[560,1190]).astype(np.float32);q=mix(q,full,e);H=P(B,q);bg=WP(fg,H);al=WP(al0,H);x=cl((e-.5)/.45)
        return bg*(1-al[...,None])+WP(C[5]*(1-x)+G[0]*x,P(S,q))*al[...,None]
    if t<20.2:return night(t)                     # ... and out of the owner's phone
    if t<23.2:
        x=io((t-20.2)/.8);o=wake(t);return o if x>=1 else o*x+night(t)*(1-x)
    if t<25.1:return clip('up',t-23.2+UP0)
    c=t-25.1+1.75;o=clip('pack',min(4.95,c));o=np.concatenate([cv2.resize(o[:280],(1080,440),interpolation=cv2.INTER_CUBIC),o[280:1760]])
    if t>28.1:
        x=io((t-28.1)/.5);z=1+.03*cl((t-28.1)/6);M=cv2.getRotationMatrix2D((540,900),0,z);o=cv2.warpAffine(o,M,(1080,1920),borderMode=cv2.BORDER_REPLICATE)
        bl=cv2.resize(cv2.GaussianBlur(cv2.resize(o,(270,480),interpolation=cv2.INTER_AREA),(0,0),7),(1080,1920),interpolation=cv2.INTER_CUBIC);o=o*(1-x)+(bl*.36+np.float32([13,11,11])*.5)*x
    return o
def old(t):return cv2.imread(f'bg/{int(round(t*24)):05d}.jpg').astype(np.float32)
def do(i):cv2.imwrite(f'bg2/{i:05d}.jpg',np.clip(frame(i/FPS+1e-6),0,255).astype(np.uint8),[1,95])
if __name__=='__main__':
    cv2.setNumThreads(1);L=[int(float(a)*FPS) for a in _a[1:]] or range(int(T*FPS))
    with ProcessPoolExecutor(4) as ex:list(ex.map(do,L,chunksize=4))
