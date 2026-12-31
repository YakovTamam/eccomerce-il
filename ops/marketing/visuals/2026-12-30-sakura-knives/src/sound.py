# python sound.py out.wav seconds : wind, stream, birds, a few plucked strings; silence at the cut, and one thin ring of steel. All made here
import sys,numpy as np,wave
sr=48000; D=float(sys.argv[2]); N=int(D*sr); t=np.arange(N)/sr; rng=np.random.default_rng(4); L=np.zeros(N); R=np.zeros(N)
HOUSE,CUT,SHOP=12.3,20.1,25.7   # seconds: through the door, the cut, the shop
def band(a,b):
    F=np.fft.rfft(rng.normal(0,1,N)); q=np.fft.rfftfreq(N,1/sr); x=np.fft.irfft(F*np.exp(-(q/b)**4)*(1-np.exp(-(q/a)**4)),N); return x/x.std()
s=lambda a,b,x: (lambda u: u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
out=1-s(HOUSE-2,HOUSE+1.5,t)*.86; hush=1-s(CUT-1.3,CUT-.2,t)*.92+s(CUT+1.5,CUT+4,t)*.5
wind=lambda p: band(90,520)*(.55+.45*np.sin(t*.55+p)*np.sin(t*.23+p*2))*.030
drops=lambda: band(700,4200)*(.7+.3*np.sin(t*2.1)*np.sin(t*3.7+1))*.017*s(1,8,t)
L+=(wind(0)+drops())*out*hush; R+=(wind(1.4)+drops())*out*hush
def add(at,x,pan,v):
    i=int(at*sr); x=x[:max(0,N-i)]; L[i:i+len(x)]+=x*v*np.cos(pan*np.pi/2); R[i:i+len(x)]+=x*v*np.sin(pan*np.pi/2)
def pluck(f,d=4.5,soft=.5):
    n=int(sr/f); b=rng.uniform(-1,1,n); b=np.convolve(np.r_[b,b],np.ones(5)/5,"same")[:n]; o=np.empty(int(d*sr)); g=.9965 if f>300 else .9975
    m=len(o)//n+1; bl=[]; 
    for _ in range(m): bl.append(b); b=g*((1-soft)*b+soft*np.roll(b,1))
    o=np.concatenate(bl)[:len(o)]; q=np.arange(len(o))/sr; return o*np.minimum(1,q/.002)*np.exp(-q*.55)
def bird(at,pan,v):
    for k in range(rng.integers(2,5)):
        d=.09; q=np.arange(int(d*sr))/sr; f0=rng.uniform(3000,3900); add(at+k*.15,np.sin(2*np.pi*(f0*q+rng.uniform(-3500,4500)*q*q))*np.sin(np.pi*q/d)**2,pan,v)
for a,p in ((1.6,.2),(4.4,.8),(7.1,.35),(10.2,.7),(12.6,.15)): bird(a,p,.016)
n={"D3":146.83,"A3":220,"D4":293.66,"Eb4":311.13,"G4":392,"A4":440,"Bb4":466.16,"D5":587.33}
for a,k,p,v in ((.6,"D4",.4,.20),(2.0,"A4",.6,.14),(3.2,"G4",.5,.14),(4.8,"Eb4",.4,.15),(6.2,"D4",.55,.17),(6.25,"D3",.45,.16),(8.4,"Bb4",.6,.13),(9.6,"A4",.5,.14),(11.0,"G4",.4,.14),(12.6,"A3",.5,.17),(14.4,"D4",.45,.15),(16.2,"Eb4",.55,.12),(17.8,"D4",.5,.11),(SHOP-.3,"D3",.45,.18),(SHOP,"A3",.5,.15),(SHOP+.3,"D4",.55,.15),(SHOP+2.4,"G4",.6,.12),(SHOP+3.6,"A4",.4,.13),(SHOP+5.6,"Bb4",.55,.11),(SHOP+6.6,"A4",.5,.12),(SHOP+8.0,"D4",.5,.14),(SHOP+8.05,"D3",.45,.13)): add(a,pluck(n[k]),p,v)
q=np.arange(int(4*sr))/sr; add(CUT,sum(a*np.sin(2*np.pi*f*q)*np.exp(-q*d) for f,a,d in ((2637,1,1.5),(5120,.45,2.6),(7033,.25,4)))*np.minimum(1,q/.004),.5,.022)
def room(x):   # a small wooden room around it all
    m=int(1.6*sr); h=rng.normal(0,1,m)*np.exp(-np.arange(m)/sr*3.6); H=np.fft.rfft(h,N+m); f=np.fft.rfftfreq(N+m,1/sr); y=np.fft.irfft(np.fft.rfft(x,N+m)*H*np.exp(-(f/3800)**2),N+m)[:N]; return y/np.sqrt((h*h).sum())
L,R=L+room(L)*.32,R+room(R)*.32; g=np.minimum(1,t/1.0)*np.minimum(1,(D-t)/1.6); x=np.stack([L,R],1)*g[:,None]; x=np.tanh(x*(.55/np.abs(x).max())*1.2)
w=wave.open(sys.argv[1],"wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x*32767).astype("<i2").tobytes()); w.close(); print("peak",np.abs(x).max().round(2),[float(20*np.log10(np.sqrt((x[int(a*sr):int((a+2)*sr)]**2).mean()))).__round__() for a in range(0,int(D)-2,3)])
