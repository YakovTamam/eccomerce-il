# Lights + a site picture -> one frame. Every site has its own room colours (PAL).
import bpy,numpy as np,os
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates,zoom
lin=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4).astype("f4")
hexl=lambda h: lin(np.array([int(h[i:i+2],16)/255 for i in(0,2,4)]))
# tubes, flood, strip, keyboard
PAL={"house":("ff962e","ff6a10","ff7a18","ff9a50"),"safe":("1fd08a","00a060","12c878","8affc8"),"cars":("ff2418","f00008","ff2a10","ff6040"),"perfume":("c05cff","7a14ff","b030ff","e0a0ff"),"blue":("4aa0ff","0a2cff","20a8ff","80d0ff"),"amber":("ff9a2e","ff6408","ff8018","ffb870"),"night":("5aa2ff","0a34ff","2a90ff","90c8ff"),"dawn":("ff6a78","ff1c3c","ff4058","ffa0a8"),"gold":("ffc24a","e08c08","ffb020","ffd890"),"moon":("dfe8ff","7088c8","b8c8ff","ffffff"),"brand":("35c8ff","8a1cff","ff2fb0","60e0ff"),"velvet":("ff3a70","d80038","ff2060","ff90b0")}
def exr(p):
    im=bpy.data.images.load(os.path.abspath(p)); im.colorspace_settings.name="Non-Color"; w,h=im.size; a=np.empty(w*h*4,"f4"); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h,w,4)[::-1,:,:3].copy()
def sat(c,s): l=c@np.array([.2126,.7152,.0722]); return np.clip(l+(c-l)*s,0,None)
class Room:
    def __init__(s,lay="out/lay",pal="house",gain=dict(neon=1,lines=1,strip=1.3,wash=2.4,soft=.9,keys=1),screen=1.25):
        g=lambda n: exr(f"{lay}/{n}.exr"); s.lay={n:g(n) for n in gain}; s.gain=gain; s.pal=pal; T,F,B,Q=[hexl(h) for h in PAL[pal]]; lum=lambda c: c/max(.12,float(c@np.array([.35,.5,.15])))*.42
        s.uv=g("uv"); s.mask=np.clip(g("mask")[...,2:3],0,1); s.h,s.w=s.mask.shape[:2]; s.sg=screen
        s.kb=np.clip(g("kb")[...,2:3],0,1) if os.path.exists(f"{lay}/kb.exr") else None
        s.base=s._mix(pal)
        # softer extension of the coordinates over the anti-aliased rim
        m=np.abs(s.uv[...,2]-1)<1e-3; from scipy.ndimage import label; lb,_=label(m); m=lb==np.bincount(lb.ravel())[1:].argmax()+1; ys,xs=np.where(m); s.y0,s.y1,s.x0,s.x1=max(0,ys.min()-2),ys.max()+3,max(0,xs.min()-2),min(s.w,xs.max()+3)
        X,Y=np.meshgrid(np.arange(s.w),np.arange(s.h)); pk=np.random.default_rng(0).choice(int(m.sum()),9000,replace=False); f=lambda k: np.linalg.lstsq(s._b(X[m][pk],Y[m][pk]).astype('f8'),s.uv[...,k][m][pk].astype('f8'),rcond=None)[0]
        sl=(slice(s.y0,s.y1),slice(s.x0,s.x1)); A=s._b(X[sl].ravel(),Y[sl].ravel()); s.U=(A@f(0)).reshape(X[sl].shape); s.V=(A@f(1)).reshape(X[sl].shape); s.sl=sl; q=np.zeros_like(s.mask); q[sl]=s.mask[sl]; s.mask=q
        mm=m[sl]; print("uv fit error px",float(np.abs(s.U-s.uv[...,0][sl])[mm].max()*s.w),float(np.abs(s.V-s.uv[...,1][sl])[mm].max()*s.w*.56))
        s.spill=np.stack([(g(f"s{i}{j}") if os.path.exists(f"{lay}/s{i}{j}.exr") else np.zeros((s.h,s.w,3),"f4"))[::2,::2,:].mean(-1) for i in range(6) for j in range(3)])/3.0; from scipy.ndimage import maximum_filter; s.out=1-maximum_filter(s.mask[...,0],5)[...,None]
        rng=np.random.default_rng(3); s.grain=[gaussian_filter(rng.normal(0,1,(s.h,s.w)),.6*s.w/1080+.2).astype("f4") for _ in range(4)]
        y=np.linspace(-1,1,s.h)[:,None]; x=np.linspace(-1,1,s.w)[None]; s.vig=(1-.20*np.clip((x*x*.6+y*y*.8),0,1.4))[...,None].astype("f4")
        s.baseglow=s._bloom(s.base)
    def _mix(s,pal,k=1):   # black things stay black: less flood light on the keyboard, and most of its colour taken out
        T,F,B,Q=[hexl(h) for h in PAL[pal]]; lum=lambda c: c/max(.12,float(c@np.array([.35,.5,.15])))*.42; o=0
        for n,c in(("neon",T),("lines",T),("strip",B),("wash",F),("soft",F*.52+np.array([.46,.45,.45])),("keys",T)):
            a=s.lay[n]*lum(c)*s.gain[n]*k
            if s.kb is not None and n!="keys": l=(a@np.array([.2126,.7152,.0722],"f4"))[...,None]; a=a*(1-s.kb)+(a*.4+l*.6)*.42*s.kb
            o=o+a
        return o.astype("f4")
    def tint(s,pal):   # the same room in other colours
        b=s._mix(pal,.72 if pal=="moon" else 1); return b,s._bloom(b)
        b=sum(s.lay[n]*lum(c)*s.gain[n]*k for n,c in(("neon",T),("lines",T),("strip",B),("wash",F),("soft",F*.52+np.array([.46,.45,.45])),("keys",T))); return b,s._bloom(b)
    def _b(s,x,y): x=(x-s.w/2)/s.w; y=(y-s.h/2)/s.w; return np.stack([x**i*y**j for i in range(8) for j in range(4)],-1)
    def _bloom(s,a):
        q=np.clip(a-.9,0,12)[::4,::4]; k=s.w/1080; o=sum(gaussian_filter(q,(r*k/4,r*k/4,0))*w for r,w in((10,.10),(36,.07),(110,.05))); return np.stack([zoom(o[...,c],(s.h/o.shape[0],s.w/o.shape[1]),order=1) for c in range(3)],-1).astype("f4")
    def frame(s,img,n=0,flick=1.0,raw=False):
        a=lin(np.asarray(img.convert("RGB"),"f4")/255); H,W=a.shape[:2]
        c=np.stack([a[int((1-(j+1)/3)*H):int((1-j/3)*H),int(i/6*W):int((i+1)/6*W)].mean((0,1)) for i in range(6) for j in range(3)])*s.sg
        sp=np.tensordot(s.spill,c,axes=(0,0)); sp=np.stack([zoom(sp[...,k],(s.h/sp.shape[0],s.w/sp.shape[1]),order=1) for k in range(3)],-1)
        out=s.base*flick*(1-s.mask)+sp*s.out
        pre=max(.01,W/((s.x1-s.x0))*.38); a=gaussian_filter(a,(pre,pre,0)) if pre>.45 else a
        co=[(1-s.V)*H-.5,s.U*W-.5]; scr=np.stack([map_coordinates(a[...,k],co,order=1,mode="nearest") for k in range(3)],-1)*s.sg
        out[s.sl]+=scr*s.mask[s.sl]+.004*s.mask[s.sl]
        q=np.zeros_like(out[::4,::4]); q=(out*s.mask)[::4,::4]; k=s.w/1080; o=gaussian_filter(q,(26*k/4,26*k/4,0))*.055; out=out+s.baseglow*flick+np.stack([zoom(o[...,c],(s.h/o.shape[0],s.w/o.shape[1]),order=1) for c in range(3)],-1)
        out=out*s.vig; m=s.mask
        room=(1-np.exp(-out*1.45))**1.2; scrn=np.clip(out/1.0,0,None); scrn=np.where(scrn>.75,.75+.25*(1-np.exp(-(scrn-.75)/.25)),scrn); o=room*(1-m)+scrn*m
        o=np.where(o<=.0031308,o*12.92,1.055*np.clip(o,1e-6,1)**(1/2.4)-.055); o=o+s.grain[n%4][...,None]*.011*(1-.6*m)
        b=gaussian_filter(o,(1.1,1.1,0)); o=o+(o-b)*.45
        return Image.fromarray((np.clip(o,0,1)*255+.5).astype("u1"))
