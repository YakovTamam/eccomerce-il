# Desk props modelled to real sizes (metres): mechanical keyboard, mouse, headphones, stitched mat
import bpy,math,random,numpy as np
from mathutils import Vector,Matrix
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
mm=.001; FONT="/home/user/eccomerce-il/assets/fonts/Heebo-Medium.ttf"
class Kit:
    def __init__(s,link,M,emi): s.link=link; s.M=M; s.emi=emi; s.font=None
def mesh(K,name,V,F,mats,lg="wash",smooth=True,mi=None,mw=None):
    d=bpy.data.meshes.new(name); d.from_pydata([tuple(v) for v in V],[],[tuple(f) for f in F]); [d.materials.append(m) for m in (mats if isinstance(mats,(list,tuple)) else [mats])]
    if mi is not None: d.polygons.foreach_set("material_index",np.asarray(mi,"i4"))
    d.update(); 
    if smooth: d.shade_smooth()
    o=K.link(bpy.data.objects.new(name,d)); o["lg"]=lg
    if mw is not None: o.matrix_world=mw
    return o
def rrect(w,d,r,n=8):   # rounded rectangle outline, counter clockwise
    r=min(r,w/2-1e-6,d/2-1e-6); P=[]
    for cx,cy,a0 in((w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)):
        for k in range(n+1): a=math.radians(a0+90*k/n); P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return np.array(P)
def loft(rings,cap0=False,cap1=True):
    n=len(rings[0]); V=np.concatenate(rings); F=[]
    for i in range(len(rings)-1):
        for k in range(n): a,b=i*n+k,i*n+(k+1)%n; F.append((a,b,b+n,a+n))
    if cap0: F.append(tuple(range(n))[::-1])
    if cap1: F.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
    return V,F
# ---------------------------------------------------------------- keyboard
U=19.05
ROW={0:(9.6,7.0),1:(9.4,5.5),2:(8.0,3.0),3:(7.6,-2.0),4:(7.9,-7.0),5:(7.9,-7.0)}  # height, tilt towards the hands
def cap(w,row,convex=False):
    """cherry-like cap: straight foot, tapered walls, rolled edge, dished top. returns V,F and top height function (mm)"""
    h,t=ROW[row]; W=w*U-.95; D=18.1; tw,td=W-5.9,14.2; ty=1.0; tan=math.tan(math.radians(t)); dish=.75
    def top(x,y):
        z=h+(y-ty)*tan
        if convex: return z+.5*(1-((y-ty)/(td/2))**2)-.35
        return z-dish*(1-np.clip(x/(tw/2),-1,1)**2)*np.clip(1-((abs(y-ty)/(td/2)))**6,0,1)*(1 if w<1.6 else .8)
    R=[]
    for u,(a,b) in((0,(0,0)),(.04,(0,.02)),(.35,(.36,.36)),(.7,(.72,.70)),(.90,(.915,.89))):
        P=rrect(W+(tw-W)*a,D+(td-D)*a,1.0+1.6*a); y=P[:,1]+ty*a; ze=h+(y-ty)*tan; R.append(np.column_stack([P[:,0],y,ze*b]))
    for k in range(1,5):      # rolled edge
        q=k/4*math.pi/2; i=1.0*(1-math.cos(q)); P=rrect(W+(tw-W)*.93-2*i*.62,D+(td-D)*.93-2*i*.62,2.5-i*.5); y=P[:,1]+ty; e=h+(y-ty)*tan; z1=top(P[:,0],y); R.append(np.column_stack([P[:,0],y,(e-1.0)*(1-math.sin(q))+math.sin(q)*(np.minimum(z1,e))]))
    for f in(.93,.86,.77,.66,.54,.40,.25,.08):
        P=rrect((tw-.8)*f,(td-.8)*f,2.2*f); y=P[:,1]+ty; R.append(np.column_stack([P[:,0],y,top(P[:,0],y)]))
    V,F=loft(R); from scipy.interpolate import LinearNDInterpolator as I; q=V[-52*0-len(R[0])*8:]; it=I(q[:,:2],q[:,2]); return V,F,lambda x,y: np.where(np.isnan(v:=it(x,y)),top(x,y),v)
LAY=[
 [("Esc","",1,"a"),None,.5]+[(f"F{i}","",1,"m" if 5<=i<=8 else "l") if True else 0 for i in range(1,5)]+[None,.25]+[(f"F{i}","",1,"m") for i in range(5,9)]+[None,.25]+[(f"F{i}","",1,"l") for i in range(9,13)],
 [("`",";",1,"m")]+[(c,"",1,"l") for c in "1234567890-="]+[("Backspace","",2,"m"),("Home","",1,"m")],
 [("Tab","",1.5,"m")]+[(a,b,1,"l") for a,b in zip("QWERTYUIOP[]",["/","'","ק","ר","א","ט","ו","ן","ם","פ","",""])]+[("\\","",1.5,"m"),("PgUp","",1,"m")],
 [("Caps Lock","",1.75,"m")]+[(a,b,1,"l") for a,b in zip("ASDFGHJKL;'",["ש","ד","ג","כ","ע","י","ח","ל","ך","ף",","])]+[("Enter","",2.25,"a"),("PgDn","",1,"m")],
 [("Shift","",2.25,"m")]+[(a,b,1,"l") for a,b in zip("ZXCVBNM,./",["ז","ס","ב","ה","נ","מ","צ","ת","ץ","."])]+[("Shift","",1.75,"m"),("^","",1,"m"),("End","",1,"m")],
 [("Ctrl","",1.25,"m"),("Win","",1.25,"m"),("Alt","",1.25,"m"),("","",6.25,"l"),("Alt","",1,"m"),("Fn","",1,"m"),("Ctrl","",1,"m"),("<","",1,"m"),("v","",1,"m"),(">","",1,"m")]]
def text(K,s,size,m,lg,fn,x,y,align="LEFT"):
    if K.font is None: K.font=bpy.data.fonts.load(FONT)
    c=bpy.data.curves.new("t","FONT"); c.body=s; c.font=K.font; c.size=size; c.align_x=align; c.align_y="CENTER"; c.resolution_u=4; o=bpy.data.objects.new("t",c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); d=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V=np.array([v.co[:] for v in d.vertices]); F=[tuple(p.vertices) for p in d.polygons]; bpy.data.objects.remove(o)
    if not len(V): return None
    V[:,0]+=x; V[:,1]+=y; V[:,2]=fn(V[:,0],V[:,1])+.07; return V,F
def keyboard(K,loc,rot):
    M=K.M; TILT=math.radians(5.5); W=16*U; D=6.25*U; B=Matrix.Translation(loc)@Matrix.Rotation(rot,4,"Z")@Matrix.Rotation(TILT,4,"X")@Matrix.Scale(mm,4); rng=random.Random(2)
    # case: aluminium tray, inner well, polished chamfer
    bx=7.5; O=lambda i,z,r=9: np.column_stack([rrect(W+2*bx-2*i,D+2*bx-2*i,max(1,r-i),12),np.full(52,z)]); zt=13.2
    V,F=loft([O(5,0),O(1.2,0),O(0,1.4),O(0,zt-1.3),O(.35,zt-.35),O(1.3,zt),O(bx-2.2,zt),O(bx-1.4,zt-.8),O(bx-1.4,4.0)],True,False); o=mesh(K,"kb_case",V,F,M["alu"],mw=B); 
    V,F=loft([O(bx-1.5,4.4)],False,True); mesh(K,"kb_plate",V,F,M["plate"],smooth=False,mw=B)
    Vs={k:[] for k in("l","m","a")}; Fs={k:[] for k in Vs}; T={"dk":([],[]),"lt":([],[])}; HV,HF,LV,LF=[],[],[],[]
    def add(A,AF,V,F): n=sum(len(q) for q in A); A.append(V); AF.extend([tuple(i+n for i in f) for f in F])
    cy=D/2
    for r,row in enumerate(LAY):
        x=-W/2; y=cy-(r+.5+(.25 if r else 0))*U; i=0
        while i<len(row):
            q=row[i]
            if q is None: x+=row[i+1]*U; i+=2; continue
            a,b,w,c=q; i+=1; V,F,top=cap(w,r,w>5); cx=x+w*U/2; x+=w*U
            j=(rng.gauss(0,.05),rng.gauss(0,.05),rng.gauss(0,.05)); t=rng.gauss(0,.0045); V=V.copy(); V[:,0],V[:,1]=V[:,0]*math.cos(t)-V[:,1]*math.sin(t),V[:,0]*math.sin(t)+V[:,1]*math.cos(t)
            off=np.array([cx+j[0],y+j[1],10.4+j[2]]); add(Vs[c],Fs[c],V+off,F)
            ink="lt" if c in("m","a") else "dk"; ww=w*U-6.9
            for s,sz,px,py,al in((a,(5.9 if len(a)==1 else 3.5),-ww/2+.4 if not(len(a)==1 and not b and c=="l" and a.isdigit()) else -ww/2+.4,3.3,"LEFT"),(b,5.2,ww/2-.3,-1.6,"RIGHT")):
                if s:
                    q=text(K,s,sz,None,None,top,px,py,al)
                    if q: add(*T[ink],q[0]+off,q[1])
            # switch housing and its lamp
            for sx in([0] if w<2 else [-w*U/2+U*.62,0,w*U/2-U*.62] if w<5 else [-50,0,50]):
                P=[np.column_stack([rrect(q,q,1.2,3),np.full(16,z)]) for q,z in((14.4,4.4),(14.2,7.2),(11.2,10.6))]; v,f=loft(P); add(HV,HF,v+np.array([cx+sx,y,0]),f)
                v=np.array([[-3.2,7.3,0],[3.2,7.3,0],[3.2,8.7,0],[-3.2,8.7,0]])+np.array([cx+sx,y,7.4]); add(LV,LF,v,[(0,1,2,3)])
    for k in Vs: mesh(K,"kb_"+k,np.concatenate(Vs[k]),Fs[k],M["pbt_"+k],mw=B)
    for k in T: mesh(K,"kb_t"+k,np.concatenate(T[k][0]),T[k][1],M["ink_"+k],smooth=False,mw=B)
    mesh(K,"kb_sw",np.concatenate(HV),HF,M["switch"],mw=B); mesh(K,"kb_led",np.concatenate(LV),LF,K.emi("kled",170),"keys",False,mw=B)
    # knob, top right: knurled aluminium
    n=96; kx=W/2-U*.5-.5; ky=cy-U*.5; R=[]
    for z,r_,kn in((6,8.6,0),(12.6,8.6,0),(12.8,8.9,1),(21.5,8.9,1),(22.0,8.5,0),(22.6,7.9,0),(22.6,7.2,0),(22.2,6.9,0)):
        a=np.arange(n)*math.tau/n; q=r_+(np.where(np.arange(n)%2,.22,-.10) if kn else 0); R.append(np.column_stack([kx+q*np.cos(a),ky+q*np.sin(a),np.full(n,z)]))
    V,F=loft(R); o=mesh(K,"kb_knob",V,F,M["alu"],mw=B); b=o.modifiers.new("e","EDGE_SPLIT"); b.split_angle=math.radians(32)
    return B,(W,D)
def tubep(K,name,P,r,m,lg="wash",res=6,cyc=False,rad=None):
    cu=bpy.data.curves.new(name,"CURVE"); cu.dimensions="3D"; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=True; sp=cu.splines.new("POLY"); sp.points.add(len(P)-1); sp.use_cyclic_u=cyc
    for i,(p,q) in enumerate(zip(sp.points,P)): p.co=(*[float(v) for v in q],1); p.radius=1 if rad is None else rad[i]
    sp.use_smooth=True; cu.materials.append(m); o=K.link(bpy.data.objects.new(name,cu)); o["lg"]=lg; return o
def smooth(P,n=200):   # Catmull-Rom through points
    P=[np.array(p,float) for p in P]; P=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; O=[]
    for i in range(1,len(P)-2):
        for t in np.linspace(0,1,n//(len(P)-3),endpoint=False): a,b,c,d=P[i-1:i+3]; O.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(O+[P[-2]])
def cable(K,B,W,D,z0,end):
    # aviator plug and coil, then a straight braided run
    p0=np.array(B@Vector((W*.20,D/2+7,6))); M=K.M
    a=smooth([p0,p0+[0,.018,-.004],p0+[-.012,.034,.0]],40); 
    s=p0+np.array([-.018,.046,0]); s[2]=z0+.0098; dirv=np.array([-.985,.17,0]); dirv/=np.linalg.norm(dirv); side=np.array([-dirv[1],dirv[0],0]); n=17; t=np.linspace(0,n,n*28); r=.0072; L=.118
    s[2]+=.004; coil=s+np.outer(t/n*L,dirv)+np.outer(np.sin(t*math.tau)*r,side)+np.outer((np.cos(t*math.tau))*r,[0,0,1]); coil[:,2]+=0
    P=np.concatenate([a,smooth([a[-1],(a[-1]+coil[0])/2+[0,0,.003],coil[0]],20)[1:-1],coil]); tubep(K,"coil",P,.0021,M["braid"])
    e=coil[-1]; q=smooth([e,e+dirv*.008],8); f=e+dirv*.012; f[2]=z0+.0065
    for x0,x1,r_ in((.0,.012,.0052),(.0125,.026,.0062),(.0265,.040,.0050)): tubep(K,"avi",[f+dirv*x0,f+dirv*(x0+.0006),f+dirv*(x1-.0006),f+dirv*x1],r_,M["chrome"],rad=[.86,1,1,.86],res=12)
    tubep(K,"run",smooth([f+dirv*.038,[f[0]-.056,f[1]+.012,z0+.0050],[-.166,-.262,z0+.0022],[-.158,-.13,z0+.0022],[-.185,.02,z0+.0022],[-.30,.17,z0+.0022],[-.55,.30,z0+.0022],[-1.0,.34,z0+.0022]],160),.0021,M["braid"])
# ---------------------------------------------------------------- mouse
def mouse(K,loc,rot):
    s=.32; X=np.arange(-36,36,s,"f4"); Y=np.arange(-66,66,s,"f4"); Z=np.arange(-1.5,44,s,"f4"); x,y,z=np.meshgrid(X,Y,Z,indexing="ij",sparse=True)
    yy=np.linspace(-66,66,400); pch=lambda ks: np.interp(yy,[k for k,_ in ks],[v for _,v in ks]); g=lambda a: gaussian_filter(a,14)
    Hy=g(pch([(-66,20),(-55,30),(-35,38.5),(-12,40.5),(10,38),(35,30.5),(55,22),(66,17)])); Wy=g(pch([(-66,30),(-45,32.5),(-20,31.5),(5,28.5),(25,28.8),(50,30.5),(66,30)])); H=np.interp(Y,yy,Hy)[None,:,None].astype("f4"); W=np.interp(Y,yy,Wy)[None,:,None].astype("f4")
    # body: superellipse section, rounded ends, thumb scoop on the left
    ye=np.where(y>0,y/62.5,y/63.5); en=np.clip(1-np.abs(ye)**3.6,0,1)**(1/2.7); scoop=2.6*np.exp(-((z-13)/9)**2)*np.exp(-((y-4)/30)**2)*(x<0)
    w=W*(.60+.40*en)*en**.35-scoop-2.2*np.clip(1-z/9,0,1)**2; h=H*(.30+.70*en)*np.where(en>0,1,0)
    q=(np.abs(x/np.maximum(w,1))**2.7+np.abs(np.clip(z,0,None)/np.maximum(h,1))**2.35)**(1/2.5); f=(q-1)*np.minimum(np.maximum(w,1),np.maximum(h,1))*.92; f=np.maximum(f,-z); f=np.where(en<=0,5,f).astype("f4")
    def cut(f,d,half,depth):   # groove along a surface where d is the distance to its line
        k=np.maximum(np.abs(d)-half,-(f+depth)); r=.35; a=np.clip(.5+.5*(f+k)/r,0,1); return np.maximum(f,-k)+.0*a
    ybk=2.0+(x/30)**2*-7
    f=cut(f,np.where(y>ybk,x,9),.34,3)                                   # between the buttons
    f=cut(f,np.where(z>11.2,y-ybk,9),.30,2)                              # buttons / palm
    f=cut(f,np.where(y>ybk-.3,z-(11.2+.02*(y-0)),9),.30,2)               # buttons / side
    f=cut(f,z-3.4,.32,1.4)                                               # base plate
    slot=np.sqrt(np.maximum(np.abs(y-34)-9.5,0)**2+x**2)-4.6; f=np.maximum(f,-np.maximum(slot,-(f+13)))   # wheel slot
    dp=np.sqrt(np.maximum(np.abs(y-11)-2.6,0)**2+x**2)-2.4; f=cut(f,dp,.28,1.6)                            # dpi button
    for c,l in((13,9.0),(-8,9.0)):                                        # thumb buttons
        sd=np.sqrt(np.maximum(np.abs(y-c)-l+2,0)**2+np.maximum(np.abs(z-23.2-.03*(y-c))-.6,0)**2)-2.2; sd=np.where(x<-8,sd,9); f=cut(f,sd,.28,1.6); f=np.where((sd<-.3)&(f<1.2),f-.75*np.clip(-sd/1.0,0,1),f)
    f=gaussian_filter(f.astype("f4"),.62); v,F,_,_=marching_cubes(f,0); v=v*s+[X[0],Y[0],Z[0]]; c=v[F].mean(1); F=F[:,::-1]
    side=(np.abs(c[:,0])>14)&(c[:,2]>3.8)&(c[:,2]<17.5-.05*np.abs(c[:,1]))&(np.abs(c[:,1])<44); th=(c[:,0]<-14)&(np.abs(c[:,2]-23.2)<2.6)&((np.abs(c[:,1]-13)<8.8)|(np.abs(c[:,1]+8)<8.8)); base=c[:,2]<3.4
    mi=np.where(base,1,np.where(side,1,np.where(th,2,0))); B=Matrix.Translation(loc)@Matrix.Rotation(rot,4,"Z")@Matrix.Scale(mm,4); M=K.M
    mesh(K,"mouse",v,F,[M["shell"],M["rubber"],M["gloss"]],mi=mi,mw=B)
    # wheel: tyre with blocks and two glowing rims
    n=120; a=np.arange(n)*math.tau/n; cz,cy_=21.6,34; R=[]
    for xx,r_ in((-3.6,8.6),(-3.6,10.6),(-2.9,11.6),(-1.0,11.9),(1.0,11.9),(2.9,11.6),(3.6,10.6),(3.6,8.6)):
        k=(np.where(np.arange(n)%5<3,0,-.75) if r_>11 else 0); R.append(np.column_stack([np.full(n,xx),cy_+(r_+k)*np.cos(a),cz+(r_+k)*np.sin(a)]))
    V,F=loft(R,True,True); o=mesh(K,"wheel",V,F,M["rubber"],mw=B); e=o.modifiers.new("e","EDGE_SPLIT"); e.split_angle=math.radians(28)
    for sx in(-1,1): o=tubep(K,"wglow",[(sx*3.75,cy_+10.1*math.cos(t),cz+10.1*math.sin(t)) for t in a],.34,K.emi("wg",9),"keys",4,True); o.matrix_world=B
    # glowing brand mark on the palm, laid on the surface
    from scipy.spatial import cKDTree; up=v[v[:,2]>20]; tr=cKDTree(up[:,:2])
    for P,cy in K.mark:
        P=np.array(P); xy=np.column_stack([P[:,0]*17+0,P[:,1]*17-27]); d,i=tr.query(xy,k=6); z=up[i][...,2].mean(1)+.02; o=tubep(K,"mlogo",np.column_stack([xy,z]),.27,K.emi("ml",5),"keys",3,cy); o.matrix_world=B
    return B
def surf_mark(K,B,L): pass
# ---------------------------------------------------------------- headphones, one cup standing, band on the desk
def headphones(K,loc,rot):
    M=K.M; B=Matrix.Translation(loc)@Matrix.Rotation(rot,4,"Z")@Matrix.Scale(mm,4); rnd=np.random.default_rng(5)
    def oval(a,ry,rz,e=2.35): c,s=np.cos(a),np.sin(a); return np.sign(c)*np.abs(c)**(2/e)*ry,np.sign(s)*np.abs(s)**(2/e)*rz
    n=160; a=np.arange(n)*math.tau/n; zc=48.5; yc=-8
    for sg in(-1,1):
        def lathe(name,prof,m,wob=None,lg="wash",caps=(True,True)):
            R=[]
            for i,(x,k) in enumerate(prof):
                y,z=oval(a,38+k,43+k); 
                if wob is not None: q=wob(a,i/len(prof)); y,z=y*(1+q),z*(1+q)
                R.append(np.column_stack([np.full(n,sg*x),yc+y,zc+z]))
            V,F=loft(R,*caps); F=F if sg>0 else [f[::-1] for f in F]; return mesh(K,name,V,F,m,lg,mw=B)
        X=74
        pr=[(X-3+0,-22),(X-3,-16)]+[(X-3-17*.5+17*.62*math.cos(t)*1.0,-7.5+9.0*math.sin(t)) for t in np.linspace(math.pi*.02,math.pi*.98,22)]
        # cushion: a leather ring with fine wrinkles
        W_=lambda a,u: .006*np.sin(a*31+3*np.sin(a*3))*math.sin(u*math.pi)**2+.004*np.sin(a*53+1)*math.sin(u*math.pi)**2
        ring=[]; 
        for t in np.linspace(0,math.tau,40,endpoint=False): ring.append((X-10+8.8*math.cos(t),-9.5+10.5*math.sin(t)))
        R=[]
        for i,(x,k) in enumerate(ring+[ring[0]]):
            y,z=oval(a,38+k,43+k); t=i/40*math.tau; q=.45*(np.sin(a*37+4*np.sin(a*3+t))*.6+np.sin(a*61+t*2))*max(0,math.sin(t))**.5; R.append(np.column_stack([np.full(n,sg*x)-sg*q*.6,yc+y+q*np.cos(a),zc+z+q*np.sin(a)]))
        V,F=loft(R,False,False); mesh(K,"cush",V,F if sg<0 else [f[::-1] for f in F],M["leather"],mw=B)
        lathe("mesh",[(X-7,-19),(X-6.8,-30)],M["cloth"],caps=(False,True))
        lathe("cupA",[(X-2,-6),(X-2,-1.2),(X-1,-.2),(X+7,0),(X+8,-.8),(X+8,-3)],M["shell"]); lathe("cupB",[(X+8.6,-3),(X+8.6,-1.0),(X+10,-.4),(X+15,-2.2),(X+19,-6.5),(X+20.6,-11),(X+20.8,-13)],M["shell"],caps=(True,False))
        lathe("dish",[(X+20.8,-13),(X+20.2,-13.8),(X+19.6,-15),(X+19.4,-24),(X+19.6,-36)],M["gloss"])
        y,z=oval(a,38-14.2,43-14.2); o=tubep(K,"hring",np.column_stack([np.full(n,sg*(X+20.3)),yc+y,zc+z]),.75,K.emi("hr",7),"keys",4,True); o.matrix_world=B
        # yoke
        th=np.linspace(0,math.pi,60); y,z=oval(th,38+4.5,43+4.5,2.2); P=np.column_stack([np.full(60,sg*(X+4.5)),yc+np.sin(th)*47,zc+np.cos(th)*46.6]); 
        o=tubep(K,"yoke",P,2.5,M["alu"],rad=[1]*60); o.matrix_world=B
        for q in(-1,1): o=tubep(K,"pivot",[(sg*(X+4.5),yc,zc+q*z) for z in(41.5,41.8,48.0,48.5)],4.6,M["alu"],rad=[.9,1,1,.86],res=12); o.matrix_world=B
    # band: steel strip, slider, padded leather with a seam
    t=np.linspace(0,math.pi,140); bx=np.sign(np.cos(t))*np.abs(np.cos(t))**.82*(74+4.5); by=yc+46+np.sin(t)**.9*88; bz=np.full(140,48.5)
    P=np.column_stack([bx,by,bz]); 
    def strip(i0,i1,off,hw,ht,m,name,puff=0):
        T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.column_stack([-T[:,1],T[:,0],0*T[:,0]]); R=[]; idx=range(i0,i1)
        for i in idx:
            u=(i-i0)/(i1-1-i0); e=min(1,min(u,1-u)*14); e=math.sqrt(max(e,.02)); c=rrect(ht*(e if puff else 1),hw*2*(.8+.2*e if puff else 1),min(ht,hw)*.48,5); pf=puff*.35*math.sin(i*1.9) if puff else 0
            R.append(P[i]+np.outer(c[:,0]*(1+pf*.12)+off,N[i])+np.outer(c[:,1],[0,0,1]))
        V,F=loft(R,True,True); o=mesh(K,name,V,F,m,mw=B); e=o.modifiers.new("e","EDGE_SPLIT"); e.split_angle=math.radians(50); return o
    strip(0,140,0,7,1.6,M["alu"],"band"); strip(22,118,2.2 if True else 0,16,11,M["leather"],"pad",1)
    for zz in(-1,1): 
        T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.column_stack([-T[:,1],T[:,0],0*T[:,0]]); Q=[P[i]+N[i]*sd+np.array([0,0,zz*11.5]) for sd in(-3.7,) for i in range(26,114)]; o=tubep(K,"seam",Q,.45,M["leather"]); o.matrix_world=B
# ---------------------------------------------------------------- mat with a stitched edge
def matpad(K,c,w,d,z,top):
    M=K.M; P=lambda i,zz: np.column_stack([rrect(w-2*i,d-2*i,.008-i,10),np.full(44,z+zz)]); V,F=loft([P(0,0),P(0,.003),P(.0008,.0038),P(.0024,.0040)],False,True); o=mesh(K,"pad",V,F,top); o.location=(*c,0)
    L=[]; per=rrect(w-.0022,d-.0022,.007,10); per=np.vstack([per,per[:1]]); seg=np.linalg.norm(np.diff(per,axis=0),axis=1); s=np.concatenate([[0],np.cumsum(seg)]); n=int(s[-1]/.0019); q=np.arange(n)*s[-1]/n; px,py=np.interp(q,s,per[:,0]),np.interp(q,s,per[:,1]); T=np.column_stack([np.gradient(px),np.gradient(py)]); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.column_stack([-T[:,1],T[:,0]]); 
    VV=[];FF=[]; prof=[(-.0024,.0040),(-.0016,.0049),(0,.0052),(.0013,.0046),(.0018,.0030),(.0018,.0004)]
    for i in range(n):
        if py[i]<-.05 and abs(px[i])<w/2-.01: continue
        b=len(VV)
        for j,(o_,zz) in enumerate(prof):
            for k in(-1,1): e=T[i]*(k*.00078+o_*.35); VV.append((c[0]+px[i]-N[i][0]*o_+e[0],c[1]+py[i]-N[i][1]*o_+e[1],z+zz-(0 if k<0 else 0)))
            VV.append((c[0]+px[i]-N[i][0]*o_+T[i][0]*o_*.35,c[1]+py[i]-N[i][1]*o_+T[i][1]*o_*.35,z+zz+.0005))
        for j in range(len(prof)-1):
            r=b+3*j; FF+=[(r,r+2,r+5,r+3),(r+2,r+1,r+4,r+5)]
    mesh(K,"stitch",VV,FF,M["thread"])
