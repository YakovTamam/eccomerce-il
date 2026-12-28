# 16 s sound: a ticking watch, a ratchet on every spin, parts leaving and snapping back. All synthesized.
import numpy as np, wave
R=48000;D=16.0;n=int(R*D);t=np.arange(n)/R;rng=np.random.default_rng(8);o=np.zeros((n,2))
def bp(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/R);return np.fft.irfft(F/(1+(lo/np.maximum(f,1))**6)/(1+(f/hi)**6),len(x))
def put(s,sec,g,pan=0.):
    i=int(sec*R);m=min(len(s),n-i)
    if m>0:o[i:i+m,0]+=s[:m]*g*(1-pan);o[i:i+m,1]+=s[:m]*g*(1+pan)
def tick(f,d=90,L=.12):
    m=int(L*R);q=np.arange(m)/R;s=bp(rng.standard_normal(m),1500,9000)*np.exp(-q*400);s/=abs(s).max();return s*.6+np.sin(2*np.pi*f*q)*np.exp(-q*d)*.35+np.sin(2*np.pi*f*2.76*q)*np.exp(-q*d*1.6)*.2
def ring(f,L=1.4,d=4):
    m=int(L*R);q=np.arange(m)/R;return sum(np.sin(2*np.pi*f*k*q+k)*np.exp(-q*d*k**.7)*a for k,a in((1,.5),(2.76,.3),(5.4,.14),(8.9,.06)))*np.minimum(1,q*900)
def thud(f=70,L=.7):
    m=int(L*R);q=np.arange(m)/R;return np.sin(2*np.pi*(f*q+18*np.exp(-q*22)/22*-1))*np.exp(-q*7)*np.minimum(1,q*250)
def whoosh(L,up):
    m=int(L*R);q=np.arange(m)/R/L;x=rng.standard_normal(m);a=bp(x,200,900);b=bp(x,1500,6000);a/=abs(a).max();b/=abs(b).max();k=q if up else 1-q;return (a*(1-k)+b*k*.7)*np.sin(np.pi*q)**2
F=lambda f:(f+1)/30
for i in range(64):put(tick(3100 if i%2 else 2500),i*.25,.055 if i%4 else .085,(-.2,.2)[i%2])
for j in range(6):
    f=378+j*13
    for k in range(8):put(tick(1700+j*90+k*35,130,.08),F(f)+.02+.34*(k/8)**1.7,.19*(1-k*.06),-.5+k*.12)
    put(thud(58+j*3),F(f),.5);put(whoosh(.45,1),F(f)-.05,.14)
put(thud(52,.9),F(14),.7);put(whoosh(.8,1),F(14),.22);put(tick(1500),F(14),.3)
put(whoosh(1.0,1),F(28),.24);put(ring(1175,1.8,3),F(52),.10)
for k in range(12):put(tick(2100+k*55,140,.07),F(54+k*3.5),.16,-.4+k*.07)      # the bezel clicks round
put(ring(1760,1.6,3),F(120),.09,.3);put(whoosh(.9,0),F(124),.14);put(ring(1319,1.8,3),F(150),.08,-.3);put(whoosh(.9,0),F(156),.18)
put(tick(1300),F(222),.35);put(whoosh(1.5,1),F(222),.28)
for k,p in enumerate((523,659,784,880,1047,1319,1568)):put(ring(p),F(224)+.10+k*.125,.15,-.5+k*.16);put(tick(1900+k*160),F(224)+.10+k*.125,.22)
put(whoosh(.8,1),F(264),.16);put(tick(1300),F(320),.35);put(whoosh(1.0,0),F(320),.24)
for k,p in enumerate((1568,1319,1047,880,784,659,523)):put(tick(2300-k*150,60),F(322)+.12+k*.105,.30,.5-k*.16)
put(thud(46,1.1),F(322)+.95,.95);put(ring(392,1.6,3),F(322)+.95,.16)
put(tick(1300),F(362),.25);put(whoosh(.7,0),F(362),.18)
for hz,a in((49,.085),(73.4375,.055),(98,.035),(146.875,.018)):
    k=round(hz*D)/D
    for c in(0,1):o[:,c]+=a*(.65+.35*np.sin(2*np.pi*t*2/D+c+hz))*np.sin(2*np.pi*(k+c/D)*t)
o=np.tanh(o*1.3);o/=abs(o).max()/.86
w=wave.open('bed.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((o*32767).astype('<i2').tobytes())
