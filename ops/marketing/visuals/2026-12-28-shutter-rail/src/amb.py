# seamless 10 s loop for a TV / second screen behind the laptop: orange neon doorway on black concrete, a pulse of light runs along the tube
import numpy as np,cv2,subprocess,sys
W,H,FPS,D=1920,1080,25,10;n=FPS*D;w,h=W//2,H//2
t=cv2.imread('img/inner.png').astype(np.float32)[620:1160,900:1860];t=cv2.cvtColor(t,cv2.COLOR_BGR2GRAY);t=cv2.resize(t,(w,h));t=t/cv2.GaussianBlur(t,(0,0),60);t=np.clip((t-1)*2.6+1,.3,1.7)
Y,X=np.mgrid[0:h,0:w].astype(np.float32);x=(X-w*.5)/h;y=(Y-h*.5)/h
bx,by,r=.62,.34,.05;qx=np.abs(x)-bx+r;qy=np.abs(y)-by+r;d=np.abs(np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r)
ang=np.arctan2(y/by,x/bx)
O=np.float32([.035,.27,1.]);C=np.float32([.62,.86,1.])
rng=np.random.default_rng(2);nn=[rng.normal(size=(H,W)).astype(np.float32) for _ in range(4)];d2=cv2.resize(d,(W,H),interpolation=cv2.INTER_CUBIC)
core=np.exp(-(d2/.0052)**2);halo=np.exp(-(d2/.016)**2);wall=(.020/(d+.020))**1.25;far=np.exp(-d/.30)
ff=subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -color_range tv -movflags +faststart ambient.mp4'.split(),stdin=subprocess.PIPE)
for f in range(n):
    p=2*np.pi*f/n;b=.90+.10*np.sin(p);pu=.78+.42*np.exp(-((np.mod(ang-p+np.pi,2*np.pi)-np.pi)/.75)**2)
    L=(wall*1.15+far*.20)*t*b*pu;P=cv2.resize(pu,(W,H))*b
    im=cv2.resize(L,(W,H))[...,None]*O+(halo*.9*P)[...,None]*O+(core*1.25*P)[...,None]*C
    o=1-np.exp(-im*1.35)+nn[f%4][...,None]*.007;ff.stdin.write((np.clip(o,0,1)*255).astype(np.uint8).tobytes())
ff.stdin.close();ff.wait()
