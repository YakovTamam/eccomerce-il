# Textures of the blade and of the table, all calculated. python tex.py blade|table
import numpy as np,sys
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter as G,map_coordinates
from scipy.interpolate import PchipInterpolator as PC,CubicSpline as CS
P=16; X0,X1,Y0,Y1=-16,244,-30,27           # mm covered by the blade maps, 16 px per mm
SP=CS([-16,0,60,120,170,205,226,241.5],[22.2,22.2,21.8,20.0,16.2,11.3,6.6,1.4]); ED=CS([-16,0,40,90,140,180,210,230,241.5],[-27,-27,-26.8,-25.4,-21.4,-15.3,-8.4,-2.9,1.4])
def save(a,n,bits=16): Image.fromarray((np.clip(a,0,1)*65535).astype("u2")).save(n) if bits==16 else Image.fromarray((np.clip(a,0,1)*255+.5).astype("u1")).save(n,quality=97)
def noise(sh,sx,sy,rng,oct=1):
    o=0
    for k in range(oct): n=G(rng.normal(0,1,sh).astype("f4"),(sy/2**k,sx/2**k),mode="wrap"); o=o+n/n.std()*.5**k
    return o/o.std()
sm=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def coarse(sh,sx,sy,rng,oct=1,q=4):   # broad noise: calculated small, enlarged
    n=noise((sh[0]//q+8,sh[1]//q+8),sx/q,sy/q,rng,oct); y,x=np.mgrid[0:sh[0],0:sh[1]].astype("f4"); return map_coordinates(n,[y/q+2,x/q+2],order=1)
def blade(name="mankai",kanji="満開",seed=5):
    rng=np.random.default_rng(seed); w,h=(X1-X0)*P,(Y1-Y0)*P; sh=(h,w); x=X0+(np.arange(w)+.5)/P; y=(Y1-(np.arange(h)+.5)/P)[:,None]; e,s=ED(x),SP(x); de=np.gradient(e,x); d=((y-e)/np.sqrt(1+de**2)).astype("f4"); top=(s-y).astype("f4")
    # where the hard core comes out from under the soft layers: a wavy line
    lx=noise((1,w),9*P/2,.01,rng)[0]*.9+noise((1,w),2.6*P/2,.01,rng)[0]*.42+noise((1,w),.8*P/2,.01,rng)[0]*.16; line=np.minimum(12.2,(s-e)*.36)+lx; q=d-line
    # folded steel: many layers cut open at a slant give contour lines
    wr=coarse(sh,20*P/2,7*P/2,rng)*2.9+coarse(sh,7*P/2,3.4*P/2,rng)*1.15+coarse(sh,2.2*P/2,1.3*P/2,rng)*.30; L=d*.62+wr; per=.92
    f=np.sin(2*np.pi*L/per)+.42*np.sin(2*np.pi*L/(per*.37)+1.3); lay=sm(-.85,.05,f); fine=noise(sh,2.2*P,.05*P,rng); grit=noise(sh,.04*P,.9*P,rng)
    # hammer marks along the back
    H=np.zeros(sh,"f4"); pts=[]; tr=0
    while tr<9000:
        tr+=1; a=rng.uniform(X0,X1); b=rng.uniform(0,17.5)
        if all((a-p)**2+(b-q_)**2>3.3**2 for p,q_ in pts): pts.append((a,b))
    for a,b in pts:
        r=rng.uniform(2.5,3.5); cy=SP(a)-b; i0,i1=max(0,int((a-r-X0)*P)),min(w,int((a+r-X0)*P)); j0,j1=max(0,int((Y1-cy-r)*P)),min(h,int((Y1-cy+r)*P))
        if i1<=i0 or j1<=j0: continue
        rr=((x[i0:i1]-a)**2+(y[j0:j1]-cy)**2)/r**2; H[j0:j1,i0:i1]=np.minimum(H[j0:j1,i0:i1],-np.clip(1-rr,0,1)*rng.uniform(.95,1.4))
    fade=sm(18.5,13.5,top)*sm(1.0,4,q); H=G(H,1.6)*fade
    lam=sm(-.10,.10,q)                                     # 1 above the line
    F=ImageFont.truetype("yuji.ttf",int(8.4*P)); T=Image.new("L",(int(11*P),int(10.4*P*len(kanji)))); D=ImageDraw.Draw(T)
    for k,c in enumerate(kanji): D.text((5.5*P,(5.1+10.0*k)*P),c,font=F,fill=255,anchor="mm")
    T=np.asarray(T.rotate(90,expand=True),"f4")/255; K=np.zeros(sh,"f4"); cx,cy=16.5,1.2; j=int((Y1-cy)*P-T.shape[0]/2); i=int((cx-X0)*P); K[j:j+T.shape[0],i:i+T.shape[1]]=T; K=G(K,.7)
    col=np.where(q>0,.30+.46*lay,.74)+fine*.012; col=col*(1-.55*np.exp(-(q/.16)**2))+.10*np.exp(-((q+.8)/.5)**2); col=col*(1-.78*K); col=np.clip(col,.03,.92)
    rough=np.where(q>0,.36-.13*lay,.20)+fine*.010+grit*.012+.10*np.exp(-((q+1.2)/1.0)**2)+.30*K; rough+=coarse(sh,16*P/2,8*P/2,rng,3)*.012
    hgt=.085*H+lam*(.006*(lay-.5)+.006)-.10*K+.0011*grit+.0012*fine               # mm
    save(col,f"t/{name}_col.png"); save(rough,f"t/{name}_rgh.png"); save((hgt+.25)/.5,f"t/{name}_hgt.png"); print(sh,hgt.min(),hgt.max())
def table(seed=3):
    p=5; W,Hh=900,560; sh=(Hh*p,W*p); rng=np.random.default_rng(seed); y=(np.arange(sh[0])/p)[:,None].astype("f4"); x=(np.arange(sh[1])/p)[None].astype("f4"); hgt=np.zeros(sh,"f4"); col=np.zeros(sh,"f4"); rgh=np.zeros(sh,"f4"); edges=[-1,118,262,408,561]
    for b in range(4):
        j0,j1=max(0,int(edges[b]*p)),min(sh[0],int(edges[b+1]*p)); s=(j1-j0,sh[1]); yy=y[j0:j1]-edges[b]; bw=edges[b+1]-edges[b]; c=bw*rng.uniform(.25,.75)
        r=yy-c+coarse(s,150*p/2,26*p/2,rng,q=8)*13+coarse(s,60*p/2,9*p/2,rng,q=8)*2.6
        for _ in range(2): kx,ky,kr=rng.uniform(40,860),rng.uniform(.2,.8)*bw,rng.uniform(5,9); dd=np.sqrt(((x-kx)/2.3)**2+(yy-ky)**2); r=r+np.tanh((yy-ky)/kr)*kr*1.3*np.exp(-dd/(kr*1.7))
        u=np.abs(r)**.93*.27+coarse((1,sh[1]),90*p,1,rng,q=8)*.0; ph=u%1; ring=sm(0,.72,ph)*sm(1,.93,ph); am=1/(1+(G(np.gradient(u,1/p,axis=1),2*p)*16)**2); ring=.45+(ring-.45)*am; fib=noise(s,16*p,.16*p,rng); fib2=noise(s,4*p,.35*p,rng); pit=noise(s,1.4*p,.5*p,rng)
        g=.62*ring+.085*fib+.05*fib2; ck=np.clip(noise(s,22*p,.22*p,rng)-2.5,0,1.2); g-=ck*.9; ed=np.minimum(yy,bw-yy); g-=1.8*np.exp(-(ed/.9)**2); g+=-.25*sm(3.5,0,ed)
        hgt[j0:j1]=g; tone=rng.uniform(.9,1.12); col[j0:j1]=(.010+.020*ring+.004*fib2*ring)*tone; rgh[j0:j1]=.62-.20*ring+.03*pit
    save((hgt+2.6)/4,"t/table_hgt.png"); save(np.clip(col,.002,1)*10,"t/table_col.png"); save(rgh,"t/table_rgh.png"); print(hgt.min(),hgt.max())
if __name__=="__main__": import os; os.makedirs("t",exist_ok=True); blade() if sys.argv[1]=="blade" else table()
