import cv2,numpy as np,os,sys
from concurrent.futures import ProcessPoolExecutor
src_=open('comp.py').read();exec(src_[src_.index('def quad'):src_.index('Q=[quad')])
FPS=24;T=27.4;os.makedirs('bg',exist_ok=True)
A=np.float32([[75.131744,10.514914],[885.28015,-46.36444],[1037.3405,1912.9888],[198.32204,1971.895]])
h,w=2280,1080;S=np.float32([[0,0],[w,0],[w,h],[0,h]]);full=np.float32([[0,-180],[1080,-180],[1080,2100],[0,2100]])
R=lambda p:cv2.imread(p).astype(np.float32)
last=cv2.imread('dv/0121.png');u1=R('ui.png');C=[R(f'c{i}.png') for i in range(1,7)]
st=cv2.resize(cv2.imread('4.png'),(1080,1920),interpolation=cv2.INTER_AREA);B,_=quad(st)
f=st.astype(np.float32);b,g,r=cv2.split(f);mx=np.maximum(b,r);al0=cv2.GaussianBlur(np.clip((g-mx-18)/70,0,1),(0,0),.8);fg=cv2.merge([b,np.minimum(g,np.maximum(b,(r*.5+b*.5))+1),r])
WP=lambda im,H,bd=cv2.BORDER_REPLICATE:cv2.warpPerspective(im,H,(1080,1920),flags=cv2.INTER_LINEAR,borderMode=bd)
P=cv2.getPerspectiveTransform;cl=lambda x:float(np.clip(x,0,1));io=lambda x:(lambda x:x*x*(3-2*x))(cl(x));wd=lambda q:np.linalg.norm(q[1]-q[0])
# chat states over time
CT=[(0,0),(12.55,1),(13.25,2),(13.75,3),(14.55,4),(15.75,5)]
def chat(t):
    k=max(i for i,(a,_) in enumerate(CT) if t>=a);im=C[CT[k][1]]
    if k:
        x=cl((t-CT[k][0])/.14)
        if x<1:im=C[CT[k-1][1]]*(1-x)+im*x
    return im
ctr=B.mean(0);ang=np.arctan2(*(B[1]-B[0])[::-1])
def closeq():
    # upright-ish close view of the customer's phone, under the headline
    k=640/wd(B);a=-ang*.8;M=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])*k
    return ((B-ctr)@M.T+[560,1190]).astype(np.float32)
CQ=closeq()
def mix(q0,q1,e):
    k0,k1=wd(q0),wd(q1);s=(k1/k0)**e;v=(s-1)/(k1/k0-1);return (q0*(1-v)+q1*v).astype(np.float32)
def customer(t):
    if t<13.0:q=mix(full,B,1-(1-cl((t-11.5)/1.45))**3)
    else:q=mix(B,CQ,io((t-13.0)/.9))
    if t>14: q=((q-[560,1190])*(1+.012*(t-14))+[560,1190])
    q=q+np.array([np.sin(t*1.9)*2.2,np.cos(t*1.4)*2.6])*cl((t-11.9)/.5)
    q=q.astype(np.float32);H=P(B,q);bg=WP(fg,H);al=WP(al0,H);sc=wd(q)/w;ui=chat(t);uu=cv2.GaussianBlur(ui,(0,0),max(.01,.4/sc)) if sc<.8 else ui
    return bg*(1-al[...,None])+WP(uu,P(S,q))*al[...,None]
def clip(c,s):return R(f'wv/{c}/{min(121,max(1,int(round(s*24))+1)):04d}.jpg')
def frame(t):
    if t<2.7:return clip('close',t)
    if t<6.3:return clip('wait',t-2.7+1.3)
    if t<8.2:return clip('close',t-6.3+3.1)
    if t<11.1:
        x=(t-8.2)/2.9;return R(f'dv/{int(round(14+107*(x**.85))):04d}.png')
    if t<11.5:
        e=cl((t-11.1)/.4);e=e*(2-e);q=(A*(1-e)+full*e).astype(np.float32);bg=WP(last,P(A,q)).astype(np.float32);x=cl((e-.45)/.5);sc=WP(u1*(1-x)+C[0]*x,P(S,q));m=cv2.GaussianBlur(WP(np.ones((h,w),np.float32),P(S,q),cv2.BORDER_CONSTANT),(0,0),1)[...,None];return bg*(1-m)+sc*m
    if t<16.5:
        o=customer(t)
        if t>16.25:
            x=cl((t-16.25)/.25);o=o*(1-x)+np.float32([205,226,240])*x      # bloom into the morning
        return o
    o=clip('pack',min(4.95,t-16.5+.1))
    o=np.concatenate([cv2.resize(o[:280],(1080,440),interpolation=cv2.INTER_CUBIC),o[280:1760]])      # more wall above her head
    if t<16.85:
        x=1-cl((t-16.5)/.35);o=o*(1-x)+np.float32([205,226,240])*x
    if t>21.1:
        x=io((t-21.1)/.5);z=1+.03*cl((t-21.1)/6);M=cv2.getRotationMatrix2D((540,900),0,z);o=cv2.warpAffine(o,M,(1080,1920),borderMode=cv2.BORDER_REPLICATE)
        sm=cv2.resize(o,(270,480),interpolation=cv2.INTER_AREA);bl=cv2.resize(cv2.GaussianBlur(sm,(0,0),7),(1080,1920),interpolation=cv2.INTER_CUBIC)
        o=o*(1-x)+(bl*.36+np.float32([13,11,11])*.5)*x
    return o
def do(i):cv2.imwrite(f'bg/{i:05d}.jpg',np.clip(frame(i/FPS),0,255).astype(np.uint8),[1,95])
if __name__=='__main__':
    cv2.setNumThreads(1);L=[int(float(a)*FPS) for a in sys.argv[1:]] or range(int(T*FPS))
    with ProcessPoolExecutor(4) as ex:list(ex.map(do,L,chunksize=4))
