import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io import wavfile
sr=48000;rng=np.random.default_rng(3)
bp=lambda x,a,b:sosfilt(butter(2,[a,b],'band',fs=sr,output='sos'),x)
def save(n,x,p=.9):x=np.stack([x,np.roll(x,29)],1);wavfile.write(n,sr,(x/abs(x).max()*p*32767).astype(np.int16))
modes=[(173,.16),(287,.13),(431,.11),(698,.09),(1130,.07),(1742,.05),(2630,.035)]
def hit(L,g,j):
    t=np.arange(int(L*sr))/sr;s=sum(rng.uniform(.5,1)*np.sin(2*np.pi*f*(1+rng.normal(0,j))*t+rng.uniform(0,6))*np.exp(-t/(d*g)) for f,d in modes);return s+bp(rng.normal(size=len(t)),500,6000)*np.exp(-t/.012)*2
# shutter: slats clicking faster and faster (0-1.36 s), then the slam
n=int(3*sr);x=np.zeros(n);t=0.
while t<1.34:
    h=hit(.12,.22,.05);i=int(t*sr);x[i:i+len(h)]+=h*(.10+.22*t/1.34)*rng.uniform(.6,1);t+=.075-.032*t/1.34+rng.uniform(-.006,.006)
tt=np.arange(n)/sr;x+=bp(rng.normal(size=n),180,1600)*np.clip(tt/1.2,0,1)*(tt<1.36)*.5
x*=4;x_up=x.copy();i=int(1.36*sr);h=hit(1.4,1.5,.01);u=np.arange(len(h))/sr;h=h*1.1+3.2*np.sin(2*np.pi*(52*u+18*.05*(1-np.exp(-u/.05))))*np.exp(-u/.16);x[i:i+len(h)]+=h
for k,g in((.055,.5),(.12,.28),(.2,.13)):
    q=hit(.5,.7,.04);a=i+int(k*sr);x[a:a+len(q)]+=q*g
r=np.exp(-np.arange(int(.9*sr))/sr/.22)*rng.normal(size=int(.9*sr));N=n+len(r);wet=np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(r,N))[:n];save('shutter.wav',x+wet/abs(wet).max()*abs(x).max()*.16)
u_=x_up[:int(1.5*sr)].copy();e_=np.minimum(1,np.arange(len(u_))[::-1]/(.25*sr));save('shutter-up.wav',(u_[::-1]*e_[::-1])*e_)
# whoosh
m=int(1.2*sr);w=rng.normal(size=m);u=np.arange(m)/m;env=np.where(u<.62,(u/.62)**2.4,((1-u)/.38)**1.6);save('whoosh.wav',(bp(w,120,700)+bp(w,500,2600)*u*.5)*env)
# night air
save('night.wav',bp(rng.normal(size=12*sr),70,420),.5)
