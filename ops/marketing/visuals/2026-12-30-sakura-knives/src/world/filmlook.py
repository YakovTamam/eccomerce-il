# python filmlook.py dir name : haze and the bright film look for one picture of the flight
import sys,os,numpy as np; sys.path.insert(0,"../sakura2"); from grade import exr,G,Image
def look(d,n,wid=None):
    t=int(n)/1000; E=lambda k: exr(f"{d}/{n}_{k}.exr"); ex=1.07*np.interp(t,[0,.62,.72,.80,.9,1],[1,1.0,1.15,1.7,1.5,1.35])
    a=E("img")*ex; h,w=a.shape[:2]; y=np.linspace(0,1,h)[:,None,None]; x=np.linspace(0,1,w)[None,:,None]; sx=np.interp(t,[0,.25,.5,1],[.12,-.1,-.45,-.6]); sun=np.exp(-(((x-sx)/.45)**2+((y-.18)/.5)**2))
    q=np.clip(a-.85,0,3); a=a+sum(G(q,(r*w/1920,r*w/1920,0))*k for r,k in((8,.10),(45,.10),(160,.10)))+sun*.05*(t<.7)
    a=a/(1+a*.34)*1.16; a=np.clip(a,0,None)+.010; l=a.mean(-1,keepdims=True); a=np.clip(l+(a-l)*1.22,0,1); a=np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055); s=a*a*(3-2*a); a=a*.72+s*.28; return Image.fromarray((np.clip(a,0,1)*255+.5).astype("u1"))
if __name__=="__main__":
    d,o,c=sys.argv[1],sys.argv[2],int(sys.argv[3]); ns=sorted(f[:4] for f in os.listdir(d) if f.endswith("done")); I=[look(d,n) for n in ns]; w,h=I[0].size; S=Image.new("RGB",(w*c,h*-(-len(I)//c)))
    for i,im in enumerate(I): S.paste(im,((i%c)*w,(i//c)*h))
    S.save(o)
