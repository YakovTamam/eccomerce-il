# python snd.py plan.json out.wav : own sound, made here: soft room tone, low pulse, a click per touch, a swell per change
import sys,json,numpy as np,wave
P=json.load(open(sys.argv[1])); sr=48000; N=int(P["length"]*sr); t=np.arange(N)/sr; rng=np.random.default_rng(1); L=np.zeros(N); R=np.zeros(N)
def lp(x,f): 
    F=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/sr); return np.fft.irfft(F/(1+(q/f)**4),len(x))
FX=len(sys.argv)>3 # any third argument: only clicks and swells, for a song added later
for f,a,p in () if FX else ((55,.10,0),(82.4,.06,1),(110,.05,2),(164.8,.028,3),(220,.016,4)):
    L+=a*np.sin(2*np.pi*f*t+p)*(.75+.25*np.sin(.7*t+p)); R+=a*np.sin(2*np.pi*f*1.003*t+p)*(.75+.25*np.sin(.6*t+p+1))
bt=60/84
for i in range(0 if FX else int(P["length"]/bt)+1):
    s=int(i*bt*sr); q=np.arange(min(N-s,int(.45*sr)))/sr
    if len(q): k=np.sin(2*np.pi*(44*q+9*(1-np.exp(-q*28))/1.0))*np.exp(-q*8)*(.34 if i%2==0 else .16); L[s:s+len(q)]+=k; R[s:s+len(q)]+=k
    s=int((i+.5)*bt*sr); q=np.arange(max(0,min(N-s,int(.07*sr))))/sr; h=rng.normal(0,1,len(q))*np.exp(-q*90)*.022; L[s:s+len(q)]+=h*.6; R[s:s+len(q)]+=h
for e in P["events"]:
    s=int(e["t"]*sr); q=np.arange(int(.05*sr))/sr; c=(rng.normal(0,1,len(q))*np.exp(-q*420)*.30+np.sin(2*np.pi*1900*q)*np.exp(-q*230)*.20); L[s:s+len(q)]+=c; R[s:s+len(q)]+=c
    m=min(N-s,int(1.3*sr)); q=np.arange(m)/sr; w=lp(rng.normal(0,1,m),1400)*np.sin(np.pi*np.clip(q/1.3,0,1))**2*.22; L[s:s+m]+=w*(1-q/1.3*.7); R[s:s+m]+=w*(.3+q/1.3*.7)
x=np.stack([L,R],1); g=np.minimum(1,t/.05)*np.minimum(1,(P["length"]-t)/.5); x=np.tanh(x*g[:,None]*1.35)*.8
w=wave.open(sys.argv[2],"wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x*32767).astype("<i2").tobytes()); w.close()
