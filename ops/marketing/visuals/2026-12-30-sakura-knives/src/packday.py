# python packday.py srcdir outdir : daylight layers -> 0 sky, 1 sun, 2 three gleams; and a finished still for the page without WebGL
import sys,os,numpy as np; from grade import exr,Image; from pack import enc,glow,lum,put
src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True)
for n in (sys.argv[3:] or ("tsubomi","hanami","mankai","yozakura","hanafubuki")):
    L=lambda k: exr(f"{src}/{n}/{k}.exr"); a,s,g=L("amb"),L("sun"),[lum(L(f"g{i}")) for i in range(3)]
    put(enc(glow(a),2.),f"{out}/{n}-0.avif",84); put(enc(glow(s),2.),f"{out}/{n}-1.avif",84); put(np.dstack([enc(q,4.) for q in g]),f"{out}/{n}-2.avif",78)
    c=(a+s+(g[0]*.3+g[1]*.8+g[2]*.3)[...,None])*1.02; h,w=c.shape[:2]; m=int(h*16/9); c=c[:,(w-m)//2:(w+m)//2]; c=c/(1+c*.34)*1.16+.006; c=np.clip(c,0,1); c=np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055); c=c*.72+c*c*(3-2*c)*.28; Image.fromarray((c*255+.5).astype("u1")).resize((1600,900),Image.LANCZOS).save(f"{out}/{n}.webp",quality=84)
