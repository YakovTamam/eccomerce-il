# python packcut.py dir outdir : the knife of the opening, five lights and its outline in two pictures
import sys; from pack import enc,lum,put; from grade import *
d,o=sys.argv[1:3]; L=lambda k: exr(f"{d}/{k}.exr"); put(enc(L("sun")*1.5+L("fill")*1.2+L("sky")*.10,2.),f"{o}/cut-0.avif",84); g=[enc(lum(L(f"g{i}")),4.) for i in range(5)]
put(np.dstack(g[:3]),f"{o}/cut-1.avif",78); put(np.dstack([g[3],g[4],(L("alpha")[...,0]*255+.5).astype("u1")]),f"{o}/cut-2.avif",82)
