# python stills.py srcdir outdir : one finished picture of every knife, for browsers with no WebGL
import sys; from grade import *; from knives import NAMES
for n in NAMES:
    L={k:exr(f"{sys.argv[1]}/{n}/{k}.exr") for k in("sky","sun","fill","g0","g2","g3")}; im=grade(L,dict(sky=.12,sun=1.6,fill=1.,g0=.3,g2=.35,g3=1.),1.12); w,h=im.size; cw=w*1920/3340; ch=cw*9/16; ch=min(ch,h); im.crop((int((w-cw)/2),int((h-ch)/2),int((w+cw)/2),int((h+ch)/2))).resize((1600,int(1600*ch/cw)),Image.LANCZOS).save(f"{sys.argv[2]}/{n}.webp",quality=84)
