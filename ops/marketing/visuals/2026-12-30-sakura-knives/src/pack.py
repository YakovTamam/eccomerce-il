# python pack.py srcdir outdir : eight light layers of every knife -> three small pictures. base = sun, fill and a little sky; a,b = the five places of the moving light
import sys,os,io,numpy as np; from grade import exr,G,Image; from knives import NAMES
def glow(a): w=a.shape[1]/3340*1920; q=np.clip(a-1,0,8); return a+sum(G(q,(r*w/1920,r*w/1920,0)[:a.ndim])*m for r,m in((6,.05),(30,.035),(90,.02)))
enc=lambda a,m: (np.cbrt(np.clip(a/m,0,1))*255+.5).astype("u1"); lum=lambda a: a@np.array([.2126,.7152,.0722],"f4")
def put(a,n,q): Image.fromarray(a).save(n,quality=q,subsampling="4:4:4",speed=4); print(n,os.path.getsize(n)//1000,"KB")
if __name__=="__main__":
    src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); q1,q2=(int(a) for a in (sys.argv[3:5] or (86,80)))
    for n in NAMES:
        d=f"{src}/{n}"
        if not all(os.path.exists(f"{d}/{k}.exr") for k in("sky","g4","fill")): print("missing",n); continue
        L=lambda k: exr(f"{d}/{k}.exr"); put(enc(glow(L("sun")*1.6+L("fill")+L("sky")*.12),2.),f"{out}/{n}-0.avif",q1); g=[glow(lum(L(f"g{i}"))) for i in range(5)]
        put(np.dstack([enc(a,4.) for a in g[:3]]),f"{out}/{n}-1.avif",q2); put(np.dstack([enc(g[3],4.),enc(g[4],4.),np.zeros_like(g[0],"u1")]),f"{out}/{n}-2.avif",q2)
