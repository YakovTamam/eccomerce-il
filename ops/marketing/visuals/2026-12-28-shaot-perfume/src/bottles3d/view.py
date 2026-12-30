# view.py k tag out.jpg zoom : tone and show; view.py ratio k : make the shadow map
import sys,os; os.environ["OPENCV_IO_ENABLE_OPENEXR"]="1"; import numpy as np,bpy; from PIL import Image; from scipy.ndimage import gaussian_filter,zoom
def exr(p): i=bpy.data.images.load(os.path.abspath(p)); w,h=i.size; a=np.empty(w*h*i.channels,'f4'); i.pixels.foreach_get(a); return a.reshape(h,w,i.channels)[::-1,:,:3].copy()
srgb=lambda a: np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-9,1)**(1/2.4)-.055); knee=lambda a: np.where(a>.8,.8+.2*(1-np.exp(-(a-.8)/.2)),a)
if __name__=="__main__":
    if sys.argv[1]=="ratio":
        k=sys.argv[2]; a,b=exr(f"out/{k}_shade.exr"),exr("out/0_empty.exr"); r=np.clip(a/np.maximum(b,1e-4),0,3); r=gaussian_filter(r,(1.2,1.2,0)); f=np.ones((2312,1300,3),'f4'); z=zoom(r,(1060/r.shape[0],1300/r.shape[1],1),order=1); f[900:1960]=z; w=np.ones(2312); w[900:1040]=np.linspace(0,1,140); w[1905:]=0; w[1880:1905]=np.linspace(1,0,25); w[:900]=0; f=1+(f-1)*w[:,None,None]; np.save(f"out/{k}_ratio.npy",f.astype('f4')); print("ratio",f.min(),f.max())
    else:
        k,tag,o,z=sys.argv[1:5]; a=srgb(knee(exr(f"out/{k}_{tag}.exr"))); im=Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')); im.resize((int(im.width*float(z)),int(im.height*float(z))),Image.LANCZOS).save(o,quality=94)
