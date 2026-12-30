# Textures of the blades and of the long table, all calculated. python tex.py <knife>|table
import numpy as np,sys,os
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter as G,map_coordinates
from knives import K as KN,P,Y0,Y1
def save(a,n): Image.fromarray((np.clip(a,0,1)*65535).astype("u2")).save(n)
def noise(sh,sx,sy,rng,oct=1):
    o=0
    for k in range(oct): n=G(rng.normal(0,1,sh).astype("f4"),(sy/2**k,sx/2**k),mode="wrap"); o=o+n/n.std()*.5**k
    return o/o.std()
sm=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def coarse(sh,sx,sy,rng,oct=1,q=4):   # broad noise: calculated small, enlarged
    n=noise((sh[0]//q+8,sh[1]//q+8),sx/q,sy/q,rng,oct); y,x=np.mgrid[0:sh[0],0:sh[1]].astype("f4"); return map_coordinates(n,[y/q+2,x/q+2],order=1)
def blade(name):
    k=KN[name]; X0,X1,SP,ED,st=k["X0"],k["X1"],k["sp"],k["ed"],k["style"]
    rng=np.random.default_rng(k["seed"]); w,h=(X1-X0)*P,(Y1-Y0)*P; sh=(h,w); x=X0+(np.arange(w)+.5)/P; xc=np.minimum(x,k["L"]); y=(Y1-(np.arange(h)+.5)/P)[:,None]; e,s=ED(xc),SP(xc); eg=ED(np.minimum(x,148)) if st=="black" else e; de=np.clip(np.gradient(eg,x),-3,3); d=((y-eg)/np.sqrt(1+de**2)).astype("f4"); top=(s-y).astype("f4"); full=np.maximum(s-e,.1)
    lx=noise((1,w),9*P/2,.01,rng)[0]*.9+noise((1,w),2.6*P/2,.01,rng)[0]*.42+noise((1,w),.8*P/2,.01,rng)[0]*.16
    fine=noise(sh,2.2*P,.05*P,rng); grit=noise(sh,.04*P,.9*P,rng); H=np.zeros(sh,"f4"); ENG=.22,.30
    def hammer(depth,rmin,rmax,gap,deep):
        pts=[]
        for _ in range(9000):
            a,b=rng.uniform(X0,X1),rng.uniform(0,deep)
            if all((a-p)**2+(b-q_)**2>gap**2 for p,q_ in pts): pts.append((a,b))
        for a,b in pts:
            r=rng.uniform(rmin,rmax); cy=SP(min(a,k["L"]))-b; i0,i1=max(0,int((a-r-X0)*P)),min(w,int((a+r-X0)*P)); j0,j1=max(0,int((Y1-cy-r)*P)),min(h,int((Y1-cy+r)*P))
            if i1<=i0 or j1<=j0: continue
            rr=((x[i0:i1]-a)**2+(y[j0:j1]-cy)**2)/r**2; H[j0:j1,i0:i1]=np.minimum(H[j0:j1,i0:i1],-np.clip(1-rr,0,1)*rng.uniform(.68,1.)*depth)
        return G(H,1.6)
    def layers(L,per):
        f=np.sin(2*np.pi*L/per)+.42*np.sin(2*np.pi*L/(per*.37)+1.3); return sm(-.85,.05,f)
    if st in("fold","drops"):   # folded steel: many layers cut open give contour lines
        line=np.minimum(12.2 if st=="fold" else 10.5,full*.36)+lx*(1 if st=="fold" else .55); q=d-line
        if st=="fold": L=d*.62+coarse(sh,10*P,3.5*P,rng)*2.9+coarse(sh,3.5*P,1.7*P,rng)*1.15+coarse(sh,1.1*P,.65*P,rng)*.30; lay=layers(L,.92); H=hammer(.12,2.5,3.5,3.3,17.5)*sm(18.5,13.5,top)*sm(1.,4,q)
        else:   # drops: rings around round punches, like petals seen from above
            L=d*.16+coarse(sh,16*P,8*P,rng)*.55+coarse(sh,2.4*P,1.6*P,rng)*.10; pts=[]
            for _ in range(6000):
                a,b=rng.uniform(X0,X1),rng.uniform(Y0,Y1)
                if all((a-p)**2+(b-q_)**2>8.4**2 for p,q_ in pts): pts.append((a,b))
            for a,b in pts:
                R=rng.uniform(3.9,4.9); i0,i1=max(0,int((a-9-X0)*P)),min(w,int((a+9-X0)*P)); j0,j1=max(0,int((Y1-b-9)*P)),min(h,int((Y1-b+9)*P))
                if i1<=i0 or j1<=j0: continue
                dx,dy=x[i0:i1]-a,y[j0:j1]-b; an=np.arctan2(dy,dx)+rng.uniform(0,6); rr=np.sqrt(dx**2+dy**2)/(R*(1+.10*np.cos(5*an))); L[j0:j1,i0:i1]+=3.0*np.exp(-(rr**2)*1.15)
            lay=layers(L,.62)
        lam=sm(-.1,.1,q); col=np.where(q>0,(.30 if st=="fold" else .36)+(.46 if st=="fold" else .40)*lay,.74)+fine*.012; col=col*(1-.55*np.exp(-(q/.16)**2))+.10*np.exp(-((q+.8)/.5)**2)
        rough=np.where(q>0,.36-.13*lay,.20)+fine*.010+grit*.012+.10*np.exp(-((q+1.2)/1.)**2); hgt=H*.72+lam*(.006*(lay-.5)+.006)
    elif st=="pear":   # nashiji: grain like the skin of a pear, over a bright edge
        line=np.minimum(7.6,full*.34)+lx*.34; q=d-line; sp1=noise(sh,.20*P,.16*P,rng); sp2=noise(sh,.62*P,.42*P,rng); lam=sm(-.12,.25,q); col=.80-lam*(.27+.045*np.clip(sp1,-2,2)+.03*sp2)+fine*.010; col+=.08*np.exp(-((q+.6)/.5)**2)
        rough=.19+lam*(.17+.02*sp1)+fine*.010+grit*.010+.08*np.exp(-((q+.9)/.8)**2); hgt=lam*(.0045*sp1+.003*sp2+.004)
    elif st=="black":   # kurouchi: the black skin of the forge stays on the back
        line=np.minimum(9.5,full*.22)+lx*.7; q=d-line; b2=line+5.2+noise((1,w),5*P,.01,rng)[0]*.55+noise((1,w),1.1*P,.01,rng)[0]*.28; q2=d-b2; sk=sm(-.25,.35,q2+noise(sh,.35*P,.2*P,rng)*.16); m1=coarse(sh,5*P,3*P,rng,4); m2=noise(sh,.34*P,.26*P,rng); lam=sm(-.1,.1,q)
        H=hammer(.075,3.2,4.6,4.4,40.)*sk; clad=.56+.05*fine; col=np.where(q>0,clad,.77+.012*fine); col=col*(1-sk)+sk*np.clip(.115+.030*m1+.014*m2,.045,.24); col=col*(1-.45*np.exp(-(q/.16)**2))+.09*np.exp(-((q+.8)/.5)**2)
        rough=np.where(q>0,.30,.20)+fine*.012+grit*.012; rough=rough*(1-sk)+sk*(.43+.035*m1+.03*m2); hgt=H*.8+lam*.005+sk*(.012+.004*m2+.003*m1); ENG=.62,.28
    else:   # mirror: one bevel, a bright misty wave where the edge was hardened
        sg=full*.56; cl=noise((1,w),3.4*P,.01,rng)[0]; line=full*.27+1.5*cl+.95*np.abs(noise((1,w),1.25*P,.01,rng)[0])+.22*noise((1,w),.4*P,.01,rng)[0]; q=d-line; q2=d-sg; mist=np.exp(-np.clip(q,0,None)/1.5)*(q>0)+(q<=0)*np.exp(q/4.2); pt=coarse(sh,1.5*P,1.*P,rng)*.5+.5; up=sm(-.06,.06,q2); gr=noise(sh,5*P,.35*P,rng)
        col=.60+.22*mist*(.8+.2*pt)+.012*gr*(q>0); col=col*(1-up)+up*(.70+.012*fine); rough=.115+.13*mist*(.7+.3*pt)+.006*grit; rough=rough*(1-up)+up*(.205+.014*fine); hgt=.0006*gr*(1-up); lam=0; ENG=.20,.32
    f=k["font"]; F=ImageFont.truetype("yuji.ttf",int(f*P)); T=Image.new("L",(int(f*1.31*P),int(f*1.24*P*len(k["kanji"])))); D=ImageDraw.Draw(T)
    for i,c in enumerate(k["kanji"]): D.text((f*.655*P,f*(.607+1.19*i)*P),c,font=F,fill=255,anchor="mm")
    T=np.asarray(T.rotate(90,expand=True),"f4")/255; E=np.zeros(sh,"f4"); j=int((Y1-k["cy"])*P-T.shape[0]/2); i=int((k["cx"]+f*1.19*(len(k["kanji"])-1)*0-X0)*P-f*.4*P); E[j:j+T.shape[0],i:i+T.shape[1]]=T; E=G(E,.7)
    col=col*(1-E)+E*(ENG[0]*(col if ENG[0]<.5 else 1)); rough=rough+(ENG[1]-(.0 if ENG[0]<.5 else rough))*E+coarse(sh,8*P,4*P,rng,3)*(.012 if st!="mirror" else .004)
    hgt=hgt-.10*E+(.0011*grit+.0012*fine)*(1 if st!="mirror" else .35)
    save(np.clip(col,.03,.92),f"t/{name}_col.png"); save(rough,f"t/{name}_rgh.png"); save((hgt+.25)/.5,f"t/{name}_hgt.png"); print(name,sh,hgt.min(),hgt.max())
TW,TN=1160,5; GAP=580   # mm: one crop per knife, knives 580 mm apart, first one on the right
def table(seed=3):
    p=5; W,Hh=GAP*4+TW,600; sh=(Hh*p,W*p); rng=np.random.default_rng(seed); y=(np.arange(sh[0])/p)[:,None].astype("f4"); x=(np.arange(sh[1])/p)[None].astype("f4"); edges=[-1,128,276,428,601]; out={k:np.zeros(sh,"f4") for k in("hgt","col","rgh")}
    for b in range(4):
        j0,j1=max(0,int(edges[b]*p)),min(sh[0],int(edges[b+1]*p)); s=(j1-j0,sh[1]); yy=y[j0:j1]-edges[b]; bw=edges[b+1]-edges[b]; c=bw*rng.uniform(.25,.75)
        r=yy-c+coarse(s,75*p,13*p,rng,q=8)*13+coarse(s,30*p,4.5*p,rng,q=8)*2.6
        for _ in range(7): kx,ky,kr=rng.uniform(40,W-40),rng.uniform(.2,.8)*bw,rng.uniform(5,9); dd=np.sqrt(((x-kx)/2.3)**2+(yy-ky)**2); r=r+np.tanh((yy-ky)/kr)*kr*1.3*np.exp(-dd/(kr*1.7))
        u=np.abs(r)**.93*.27; ph=u%1; ring=sm(0,.72,ph)*sm(1,.93,ph); am=1/(1+(G(np.gradient(u,1/p,axis=1),2*p)*16)**2); ring=.45+(ring-.45)*am; del r,u,ph,am
        fib=noise(s,16*p,.16*p,rng); fib2=noise(s,4*p,.35*p,rng); g=.62*G(ring,(0,1.6*p))+.085*fib+.05*fib2; ck=np.clip(noise(s,22*p,.22*p,rng)-2.5,0,1.2); g-=ck*.9; ed=np.minimum(yy,bw-yy); g-=1.8*np.exp(-(ed/.9)**2); g+=-.25*sm(3.5,0,ed)
        out["hgt"][j0:j1]=(g+2.6)/4; out["col"][j0:j1]=np.clip((.010+.020*ring+.004*fib2*ring)*rng.uniform(.9,1.12),.002,1)*10; out["rgh"][j0:j1]=.64-.18*ring+.03*noise(s,1.4*p,.5*p,rng); print("plank",b,flush=True)
    for i in range(TN):
        a=(4-i)*GAP*p
        for k,v in out.items(): save(v[:,a:a+TW*p],f"t/table{i}_{k}.png")
if __name__=="__main__": os.makedirs("t",exist_ok=True); table() if sys.argv[1]=="table" else blade(sys.argv[1])
