import numpy as np,wave
from scipy.signal import butter,sosfilt
SR=48000;LOOP=15.2;N=int(SR*LOOP);rng=np.random.default_rng(5);out=np.zeros((N,2))
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def put(s,t,g=1,pan=0):
    i=int(t*SR)
    for k in range(len(s)):pass
    idx=(i+np.arange(len(s)))%N;out[idx,0]+=s*g*(1-max(0,pan));out[idx,1]+=s*g*(1+min(0,pan))
def nz(d):return rng.normal(size=int(d*SR))
def env(d,k):return np.exp(-np.arange(int(d*SR))/SR*k)
io=lambda x:np.where(x<.5,4*x**3,1-(-2*x+2)**3/2);cl=lambda x:np.clip(x,0,1);ez=lambda x:cl(x)**2*(3-2*cl(x))
t=np.arange(N)/SR;p=np.where(t<3.45,.5*ez((t-.5)/2.95),.5+.5*ez((t-3.35)/1.6));p=np.where(t>=12.7,1-np.where(t<13.75,.5*ez((t-12.6)/1.15),.5+.5*ez((t-13.7)/1.3)),p)
xx=cl(p/.485);r=xx+.06*np.sin(xx*2*np.pi-np.pi)*(xx<1);r=cl(r);sl=np.floor(r*23.8).astype(int);ch=np.where(np.diff(sl)!=0)[0]
last=-1
for i in ch:
    if i/SR-last<.012:continue
    last=i/SR;a=rng.uniform(.75,1.1);f=rng.uniform(1100,2000)
    put(bp(nz(.09),f,f*2.1)*env(.09,55),i/SR,.30*a,rng.uniform(-.25,.25));put(bp(nz(.12),120,340)*env(.12,38),i/SR,.55*a)
v=np.abs(np.gradient(r)*SR);v=np.convolve(v,np.ones(2400)/2400,'same');rum=bp(nz(LOOP),70,420)[:N];out+=(rum*np.clip(v,0,1.5)*.26)[:,None]+(bp(nz(LOOP),900,3800)[:N]*np.clip(v,0,1.5)*.045)[:,None]
def thud(tm,g):
    d=.5;x=np.arange(int(d*SR))/SR;put(np.sin(2*np.pi*(58*x+22*(1-np.exp(-x*20))/20))*np.exp(-x*11),tm,g);put(bp(nz(.18),200,1400)*env(.18,30),tm,g*.5)
o=ch[ch/SR<5];thud(o[-1]/SR,.55);c=ch[ch/SR>12];thud(min(c[-1]/SR,14.95),.75)
def clink(tm,g,pan=0):
    d=.3;x=np.arange(int(d*SR))/SR;s=sum(np.sin(2*np.pi*f*x*rng.uniform(.99,1.01))*np.exp(-x*k)*q for f,k,q in((3120,22,.5),(4730,30,.35),(6870,42,.2)));put(s,tm,g,pan);put(bp(nz(.05),2000,6000)*env(.05,90),tm,g*.5,pan)
    put(bp(nz(.35),500,2600)*np.sin(np.pi*np.arange(int(.35*SR))/(.35*SR))**2,tm,g*.75,pan)   # cloth
for k,tm in enumerate((4.35,5.35,5.62,5.86,6.05,6.27,6.55,7.3,7.5,7.68)):clink(tm,.10,(-.5+.1*k))
clink(8.05,.2);clink(11.75,.13)
def tick(tm,g=.16):put(bp(nz(.03),1800,5200)*env(.03,170),tm,g*3);put(bp(nz(.05),300,800)*env(.05,90),tm,g*2)
for tm in(8.05,9.45,10.35,11.75):tick(tm)
x=np.arange(int(.7*SR))/SR;put((np.sin(2*np.pi*880*x)*np.exp(-x*7)+.7*np.sin(2*np.pi*1318.5*x)*np.exp(-np.maximum(x-.09,0)*6)*(x>.09)),10.38,.12)
# quiet street outside, warm room hum inside
lp=lambda z,f:sosfilt(butter(2,f,'low',fs=SR,output='sos'),z);st=np.stack([lp(nz(LOOP)[:N],500),lp(nz(LOOP)[:N],500)],1)
F=int(.5*SR);w=np.linspace(0,1,F)[:,None];st[:F]=st[:F]*w+st[-F:]*(1-w)*0+st[:F]*0;out+=st*.05
b=sum(np.sin(2*np.pi*round(f*LOOP)/LOOP*t)*g for f,g in((55,.5),(110,.28),(165,.12),(220.5,.08)));out+=(b*np.convolve(ez((p-.1)/.8),np.ones(4800)/4800,'same')*.075)[:,None]
out=np.tanh(out*1.15);out*=.82/np.abs(out).max();w=wave.open('snd.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes());w.close();print('ok',len(ch))
