# python sweep.py dir outdir part parts : light runs along the blade, 7 s loop at 30 fps
import sys,os,math,numpy as np; from grade import *; from scipy.ndimage import zoom
d,o,a,n=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); os.makedirs(o,exist_ok=True); L={k:exr(f"{d}/{k}.exr") for k in("sky","sun","fill","g0","g1","g2","g3","g4")}; N=210
for f in range(a,N,n):
    t=f/N; s=t*t*(3-2*t) if False else t; p=-1.6+7.4*s; k=dict(sky=.11,sun=1.6+.12*math.sin(t*math.tau),fill=1.); 
    for i in range(5): k[f"g{i}"]=1.25*max(0,math.cos(min(1,abs(p-i)/1.35)*math.pi/2))**2
    e=.35*(.5+.5*math.cos(t*math.tau)); k["g3"]+=e
    im=grade(L,k,1.12); z=1.0+.035*(.5-.5*math.cos(t*math.tau)); w,h=im.size; cw,ch=w/z,h/z; x,y=(w-cw)*.52,(h-ch)*.45; im.resize((1920,1080),Image.LANCZOS,box=(x,y,x+cw,y+ch)).save(f"{o}/{f:04d}.jpg",quality=95,subsampling=0)
