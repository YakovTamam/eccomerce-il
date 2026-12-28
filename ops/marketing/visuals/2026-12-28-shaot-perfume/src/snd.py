# 16 s sound bed: low room tone, a lamp click on every tap, a hiss on every spray.
import numpy as np, wave
R=48000;D=16.0;n=int(R*D);t=np.arange(n)/R;rng=np.random.default_rng(4)
def bp(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/R);F*=1/(1+(lo/np.maximum(f,1))**6)*1/(1+(f/hi)**6);return np.fft.irfft(F,len(x))
o=np.zeros((n,2))
# pad: loops because every partial fits the length
for hz,a,ph in[(55,.10,0),(82.5,.07,1),(110,.05,2),(164.8125,.028,3),(220,.018,4),(261.625,.012,5),(329.625,.010,.5)]:
    k=round(hz*D)/D
    for c in(0,1):
        lf=.6+.4*np.sin(2*np.pi*t*(1+(c+int(ph))%3)/D+ph+c)
        o[:,c]+=a*lf*np.sin(2*np.pi*(k+c/D)*t+ph)
air=bp(rng.standard_normal(n),200,900);o+=(air/np.abs(air).max()*.02)[:,None]
def put(s,f,g,pan=.5):
    i=int((f+4)/30*R);m=min(len(s),n-i);o[i:i+m,0]+=s[:m]*g*(1.3-pan);o[i:i+m,1]+=s[:m]*g*(.3+pan)
def click(pitch):
    m=int(.5*R);q=np.arange(m)/R
    s=bp(rng.standard_normal(m),900,5200)*np.exp(-q*170);s/=np.abs(s).max()
    s2=np.roll(s,int(.022*R))*.55;s2[:int(.022*R)]=0
    hum=np.sin(2*np.pi*100*q)*np.exp(-q*9)*.10*(1+np.sin(2*np.pi*31*q)*(q<.24))
    bell=sum(np.sin(2*np.pi*pitch*k*q)*np.exp(-q*(7+4*k))/k for k in(1,2.01,3.02))*.10
    return s+s2+hum+bell
def boom():
    m=int(1.1*R);q=np.arange(m)/R;return np.sin(2*np.pi*(62*q-14*q*q))*np.exp(-q*4.2)*np.minimum(1,q*60)
def hiss():
    m=int(1.3*R);q=np.arange(m)/R
    s=bp(rng.standard_normal(m),2600,11000);s/=np.abs(s).max()
    e=np.minimum(1,q/.018)*np.where(q<.30,1,np.exp(-(q-.30)*6.5))
    c=bp(rng.standard_normal(m),500,2500)*np.exp(-q*140);return s*e+c/np.abs(c).max()*.5
for f,p in[(22,523),(160,392),(294,659)]:put(click(p),f,.42);put(boom(),f,.36)
for f in(122,258,384):put(click(330),f,.24)
for f,p in[(402,587),(416,466),(430,392)]:put(click(p),f,.32)
put(click(784),340,.22)
for f in(66,204):put(hiss(),f,.42,.35)
o=np.tanh(o*1.15);o/=np.abs(o).max()/.84
w=wave.open('bed.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((o*32767).astype('<i2').tobytes())
