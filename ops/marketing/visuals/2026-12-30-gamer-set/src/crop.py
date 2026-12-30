import sys; from comp import *
# crop.py lay _ palette x0,y0,x1,y1 out zoom : lights of a test render, no screen picture
lay,_,pal,box,out,k=sys.argv[1:7]
class R(Room):
    def __init__(s): pass
r=R(); r.kb=None; G=["neon","lines","strip","wash","soft","keys"]; r.lay={n:exr(f"{lay}/{n}.exr") for n in G}; r.gain=dict(neon=1,lines=1,strip=1.3,wash=2.4,soft=.9,keys=1); r.h,r.w=r.lay["neon"].shape[:2]; r._bloom=lambda a: np.zeros_like(a); b,g=r.tint(pal); q=np.clip(b-.9,0,12); g=sum(gaussian_filter(q,(z,z,0))*w for z,w in((10,.10),(36,.07))); s=exr(f"{lay}/s21.exr").mean(-1)/3*1.25
o=b+g+s[...,None]*np.array([.16,.12,.09]); o=(1-np.exp(-o*1.45))**1.2; o=np.where(o<=.0031308,o*12.92,1.055*np.clip(o,1e-6,1)**(1/2.4)-.055); print(o.shape); im=Image.fromarray((np.clip(o,0,1)*255).astype("u1")); k=float(k); im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS).save(out,quality=94)
