# final pictures: render of the bottle laid over the plate with its shadow, light grain and a soft glow like a lens
import sys; from view import *
for k in sys.argv[1:]:
    p=np.load(f"plate{k}.npy")*np.load(f"out/{k}_ratio.npy"); r=exr(f"out/{k}_full.exr"); h,w=r.shape[:2]
    m=np.minimum.outer(np.minimum(np.arange(h),np.arange(h)[::-1]),np.full(w,1e9)); m=np.minimum(m,np.minimum(np.arange(w),np.arange(w)[::-1])[None]); m=np.clip(m/24,0,1)[...,None]
    y,x=860,300; p[y:y+h,x:x+w]=p[y:y+h,x:x+w]*(1-m)+r*m
    b=np.clip(p-.75,0,2); b=gaussian_filter(b,(6,6,0))*.35+gaussian_filter(b,(28,28,0))*.35; p=p+b
    a=srgb(knee(p)); rng=np.random.default_rng(int(k)); g=gaussian_filter(rng.normal(0,1,a.shape[:2]),.6)[...,None]; a=a+g*.010*(1-abs(2*a-1)*.6)
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')); im.save(f"out/b{k}.png"); im.save(f"out/b{k}.webp",quality=88,method=6); print(k,im.size)
