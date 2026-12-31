# python look.py dir out.png [exposure] : morning haze and a soft, bright film look
import sys,numpy as np; sys.path.insert(0,"../sakura2"); from grade import exr,G,Image
d,o=sys.argv[1:3]; ex=float(sys.argv[3]) if len(sys.argv)>3 else 1.; a=exr(d+"/img.exr"); m=exr(d+"/mist.exr")[...,:1]; h,w=a.shape[:2]; m=G(m,(w/900,w/900,0))
y=np.linspace(0,1,h)[:,None,None]; x=np.linspace(0,1,w)[None,:,None]; sun=np.exp(-(((x-.12)/.45)**2+((y-.18)/.5)**2)); air=np.array([.93,.90,.86])*(1-sun)+np.array([1.25,1.06,.90])*sun; A=np.clip(exr(d+"/alpha.exr")[...,:1],0,1); m=np.where(A>.02,(m-(1-A))/np.maximum(A,.02),0).clip(0,1); sky=np.array([.70,.83,.95])*(1-sun)+np.array([1.30,1.12,.96])*sun; up=np.clip(1-y*1.75,0,1)**.8; sky=air*(1-up)+sky*up; f=np.clip(1-np.exp(-m*600/62),0,.95); a=a*(1-f)+air*f*A+sky*(1-A); a=a*(1-exr(d+"/aira.exr")[...,:1])+exr(d+"/air.exr")
a=a*ex; q=np.clip(a-.85,0,3); a=a+sum(G(q,(r*w/1920,r*w/1920,0))*k for r,k in((8,.10),(45,.10),(160,.10)))+sun*.05
a=a/(1+a*.34)*1.16; a=np.clip(a,0,None); a=a+.012; l=a.mean(-1,keepdims=True); a=np.clip(l+(a-l)*1.22,0,1); a=np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055); s=a*a*(3-2*a); a=a*.72+s*.28
a=a+np.random.default_rng(1).normal(0,.006,a.shape[:2])[...,None]; Image.fromarray((np.clip(a,0,1)*255+.5).astype("u1")).save(o)
