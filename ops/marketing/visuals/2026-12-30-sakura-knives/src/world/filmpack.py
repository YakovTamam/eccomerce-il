# python filmpack.py dir W|P outdir [quality] : pictures of the flight -> avif, their depth -> small grey webp (log scale), camera -> json
import sys,os,json,numpy as np; from scipy.ndimage import median_filter,gaussian_filter; from filmlook import look,exr,Image
from concurrent.futures import ThreadPoolExecutor
d,t,o=sys.argv[1:4]; q=int(sys.argv[4]) if len(sys.argv)>4 else 62; os.makedirs(o,exist_ok=True); Z0,Z1=.25,400.
def one(i):
    n=f"{round(i/60*1000):04d}"
    if not os.path.exists(f"{d}/{n}_done"): return 0
    f=f"{o}/{t}{i:02d}.avif"
    if os.path.exists(f) and os.path.getsize(f) and os.path.exists(f[:-5]+"d.webp") and os.path.getmtime(f)>os.path.getmtime(f"{d}/{n}_done"): return 1
    look(d,n).save(f,quality=q,speed=6); z=exr(f"{d}/{n}_z.exr")[...,0]; z=median_filter(z,5); k=2; h,w=z.shape; h-=h%k; w-=w%k; z=z[:h,:w].reshape(h//k,k,w//k,k).transpose(0,2,1,3).reshape(h//k,w//k,-1); z=np.median(z,-1)
    v=np.log(np.clip(z,Z0,Z1)/Z0)/np.log(Z1/Z0); Image.fromarray((v*255+.5).astype("u1")).save(f"{o}/{t}{i:02d}d.webp",lossless=True,quality=100,method=4); return 1
if __name__=="__main__":
    with ThreadPoolExecutor(3) as ex: r=list(ex.map(one,range(61)))
    c=json.load(open(d+"/cams.json")); out={"tall":c["tall"],"cam":[[round(v,4) for v in p] for p in c["cam"]],"house":c["house"],"edge":c["edge"],"bench":c["bench"]}
    if r[60]:   # where the blade stands in the last picture, so half of the petal can fall behind it
        z=exr(f"{d}/1000_z.exr")[...,0]; h,w=z.shape; M=np.array(c["cam"][240][:12]).reshape(3,4); L=c["cam"][240][12]; H=np.array(c["house"]).reshape(3,4); tx=18/L; X,Y=np.meshgrid((np.arange(w)+.5)/w*2-1,1-(np.arange(h)+.5)/h*2); P=np.stack([X*tx*z,Y*tx*h/w*z,-z],-1)@M[:,:3].T+M[:,3]; Q=(P-H[:,3])@H[:,:3]; e=np.array(c["edge"]); m=(np.abs(Q[...,1]-e[1])<.009)&(Q[...,2]>e[2]-.06)&(Q[...,2]<e[2]+.004)&(np.abs(Q[...,0]-e[0])<.35)
        col=(np.abs(Q[...,0]-(e[0]-.03))<.002)&m; out["top"]=round(float(Q[...,2][col].max()),4) if col.any() else float(e[2]); m=gaussian_filter(median_filter(m.astype("f4"),3),.7); Image.fromarray((m*255).astype("u1")).save(f"{o}/{t}m.webp",lossless=True,method=6); print("blade top",out["top"],"edge",e[2],"mask",round(float(m.mean()),4))
    json.dump(out,open(f"{o}/{t}.json","w"),separators=(",",":")); S=sum(os.path.getsize(f"{o}/{f}") for f in os.listdir(o) if f.startswith(t)); print(t,sum(r),"frames",S//1000,"KB")
