# python hero.py dir W|P outdir : the last picture, larger, over the one of filmpack.py
import sys,numpy as np; from scipy.ndimage import median_filter; from filmlook import look,exr,Image
d,t,o=sys.argv[1:4]; look(d,"1000").save(f"{o}/{t}60.avif",quality=66,speed=6); z=median_filter(exr(f"{d}/1000_z.exr")[...,0],5)[::2,::2]
v=np.log(np.clip(z,.25,400)/.25)/np.log(1600); Image.fromarray((v*255+.5).astype("u1")).save(f"{o}/{t}60d.webp",lossless=True); print(t,z.shape)
