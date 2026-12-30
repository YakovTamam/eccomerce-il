# python grade.py dir out.png sky sun glint fill [exposure]
import sys,bpy,os,numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as G
def exr(p):
    im=bpy.data.images.load(os.path.abspath(p)); im.colorspace_settings.name="Non-Color"; w,h=im.size; a=np.empty(w*h*4,"f4"); im.pixels.foreach_get(a); return a.reshape(h,w,4)[::-1,:,:3].copy()
def grade(L,k,ex=1.):
    a=sum(L[n]*v for n,v in k.items())*ex; w=a.shape[1]; q=np.clip(a-1,0,8); a=a+sum(G(q,(r*w/1920,r*w/1920,0))*m for r,m in((6,.05),(30,.035),(90,.02)))
    A,B,C,D,E=2.51,.03,2.43,.59,.14; a=np.clip(a*.72,0,None); a=(a*(A*a+B))/(a*(C*a+D)+E); a=np.clip(a,0,1); y=np.linspace(-1,1,a.shape[0])[:,None,None]; x=np.linspace(-1,1,w)[None,:,None]; a=a*(1-.30*np.clip(x*x*.55+y*y*.55,0,1)**1.4)
    a=np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055); b=G(a,(.9,.9,0)); a=a+(a-b)*.35+np.random.default_rng(1).normal(0,.006,a.shape[:2])[...,None]; return Image.fromarray((np.clip(a,0,1)*255+.5).astype("u1"))
if __name__=="__main__":   # python grade.py dir out.png exposure sky=1 sun=2 ...
    d,o,e=sys.argv[1:4]; k={a.split("=")[0]:float(a.split("=")[1]) for a in sys.argv[4:]}; grade({n:exr(f"{d}/{n}.exr") for n in k},k,float(e)).save(o)
