import sys,numpy as np; sys.path.insert(0,"../sakura2"); from grade import exr,G,Image
d,o,ex=sys.argv[1],sys.argv[2],float(sys.argv[3]); a=exr(d+"/img.exr")*ex; w=a.shape[1]; q=np.clip(a-.9,0,4); a=a+sum(G(q,(r*w/1920,r*w/1920,0))*k for r,k in((8,.08),(45,.06),(160,.05)))
a=a/(1+a*.34)*1.16+.006; l=a.mean(-1,keepdims=True); a=np.clip(l+(a-l)*1.06,0,1); a=np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055); s=a*a*(3-2*a); a=a*.7+s*.3; Image.fromarray((np.clip(a,0,1)*255+.5).astype("u1")).save(o)
