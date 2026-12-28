from core import *
import os; RES=float(os.environ.get("RES","1"))
S=[400,415,435,455,475,508,540,570,600,640,680,715,745,775,805,845,880,912]
L=[ # y in drawing pixels, z in metres
([0]*18,[.40,.425,.46,.50,.54,.60,.62,.62,.62,.62,.62,.64,.66,.67,.67,.67,.67,.66]),
([12,12,12,12,13,14,28,42,48,50,50,47,43,38,33,28,24,20],[.395,.42,.455,.495,.535,.595,.615,.615,.615,.615,.62,.64,.66,.67,.67,.67,.67,.66]),
([24,24,29,36,45,56,64,72,77,81,80,76,69,62,55,46,38,31],[.392,.408,.43,.46,.49,.54,.57,.59,.60,.61,.63,.65,.67,.68,.68,.68,.68,.67]),
([32,34,39,45,52,59,65,74,82,86,85,82,77,72,67,62,58,55],[.37,.385,.40,.42,.445,.485,.53,.57,.60,.645,.69,.735,.755,.755,.745,.735,.72,.70]),
([40,44,54,63,71,78,84,91,94,95,95,95,93,92,90,88,86,84],[.36,.39,.45,.53,.635,.722,.71,.67,.655,.655,.68,.73,.775,.795,.805,.80,.775,.745]),
([48,56,74,86,95,101,103,103,102,101,101,102,103,104,105,105,103,100],[.355,.395,.47,.575,.69,.778,.77,.73,.69,.675,.69,.735,.785,.82,.84,.84,.82,.79]),
([54,66,88,99,106,111,112,110,108,106,106,108,110,112,114,114.5,113,109],[.345,.385,.455,.555,.67,.75,.74,.695,.645,.63,.64,.67,.715,.75,.78,.785,.77,.745]),
([57,71,94,106,112,115,115,112,109,106,106,109,112,115,116,116,115,111],[.32,.35,.40,.47,.56,.62,.615,.58,.55,.53,.53,.55,.59,.63,.67,.69,.69,.67]),
([56,70,93,106,112,115,114,107,100,95,95,99,106,113,116,116,115,111],[.29,.31,.34,.40,.47,.50,.49,.45,.42,.40,.40,.41,.43,.46,.50,.52,.52,.52]),
([55,69,92,105,111,114,113,108,103,100,100,103,108,113,115,115,114,110],[.26,.27,.28,.29,.30,.30,.29,.27,.25,.24,.24,.24,.25,.27,.30,.34,.38,.42])]
FW,RW=(float(X(508)),float(X(845))); WR=.345
def soft(V,sx=9,sy=3):
    sx=max(2,round(sx*RES)); sy=max(1,round(sy*RES))
    for ax,sg in ((0,sx),(1,sy)):
        k=np.exp(-.5*(np.arange(-3*sg,3*sg+1)/sg)**2); k/=k.sum(); n=3*sg; pad=[(0,0)]*3; pad[ax]=(n,n); W=np.pad(V,pad,mode='reflect',reflect_type='odd'); V=np.apply_along_axis(lambda a: np.convolve(a,k,'valid'),ax,W)
    return V
def body(nx=int(820*RES),ns=int(18*RES)):
    xs=np.linspace(400,912,nx); yy=np.array([smooth(S,l[0],xs) for l in L])*P; zz=np.array([smooth(S,l[1],xs) for l in L])
    k=np.arange(len(L)); u=np.linspace(0,len(L)-1,(len(L)-1)*ns+1); V=np.zeros((nx,len(u),3)); V[:,:,0]=X(xs)[:,None]
    for i in range(nx): V[i,:,1]=pchip(k,yy[:,i],u) if False else smooth(k,yy[:,i],u); V[i,:,2]=smooth(k,zz[:,i],u)
    V=soft(V); V[:,0,1]=0; return grid(V)

from mathutils.bvhtree import BVHTree
Z=lambda y: (529-np.asarray(y,float))*.0078
FY=lambda x: (205.5-np.asarray(x,float))*.00757     # front view -> half width
RY=lambda x: (1144-np.asarray(x,float))*.00757
top=lambda pts: np.array([(float(X(a)),b*P) for a,b in pts]); side=lambda pts: np.array([(float(X(a)),float(Z(b))) for a,b in pts])
def region(proj,poly,r=.02):
    f=poly_sd(rounded(poly,r)); i={"top":[0,1],"side":[0,2],"front":[1,2]}[proj]; return lambda V: f(V[:,i])
def take(V,F,f): V,a,b=cut(V,F,f); return V,b,a       # rest, inside
def sink(V,F,f,d,vec,edge=.035,ramp=None):           # push the inside of a region in, softly from its rim
    U=V.copy(); s=np.clip(-f(U)/edge,0,1); s=s*s*(3-2*s)*d
    if ramp: s=s*np.clip((U[:,0]-ramp[0])/(ramp[1]-ramp[0]),0,1)
    return U+s[:,None]*np.asarray(vec,float)
def canopy(nx=int(520*RES),na=int(130*RES)):
    S=[518,520,524,531,542,558,580,605,640,680,715,745,775,805,845,880,912]
    w=[1,16,28,41,53,64,73,78.5,81,80,76,69.5,62,55,46,38,31]; t=[.60,.612,.632,.664,.71,.77,.845,.915,.975,1.0,.985,.955,.92,.885,.85,.82,.79]; b=[.59,.59,.585,.58,.57,.56,.56,.57,.60,.62,.65,.67,.68,.68,.67,.66,.65]
    e=np.linspace(0,1,nx)**1.6; xs=518+(912-518)*e; W=pchip(S,w,xs)*P; T=smooth(S,t,xs); B=smooth(S,b,xs); a=np.linspace(np.pi/2,0,na); V=np.zeros((nx,na,3)); k=np.interp(xs,[518,600,700,912],[.95,.80,.78,.9])[:,None]
    V[:,:,0]=X(xs)[:,None]; V[:,:,1]=W[:,None]*np.clip(np.cos(a),0,1)[None]**k; V[:,:,2]=B[:,None]+(T-B)[:,None]*np.sin(a)[None]**.86; q=soft(V,7,3); m=np.clip((np.arange(nx)/RES-10)/25,0,1)[:,None,None]; V=V*(1-m)+q*m; V[:,0,1]=0; return grid(V)
TREE={}
def seam(name,on,proj,pts,m="black",r=.0022,n=60,lift=0,flat=None):
    pts=np.asarray(pts,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; t=np.linspace(0,d[-1],n); q=np.stack([np.interp(t,d,pts[:,k]) for k in (0,1)],1); out=[]
    for a,b in q:
        o,v={"top":((a,b,3),(0,0,-1)),"side":((a,3,b),(0,-1,0)),"front":((-4,a,b),(1,0,0))}[proj]; h=TREE[on].ray_cast(Vector(o),Vector(v))
        if h[0] is not None: out.append(np.array(h[0])+lift*np.array(h[1])*(1 if h[1].dot(Vector(v))<0 else -1))
    return tube(name,out,r,m,n=8,mirror=True) if len(out)>3 else print("no hit",name)
def wheel(x,w,out):
    c=(x,0,WR); R=WR; y0,y1=out-w,out; r=.247
    lathe("tire",[(r-.004,y0+.02),(r+.03,y0+.004),(R-.03,y0),(R-.008,y0+.012),(R,y0+.04),(R,y1-.04),(R-.008,y1-.012),(R-.03,y1),(r+.03,y1-.004),(r-.004,y1-.02)],c,"tire",n=96,mirror=True,smooth_ang=50)
    lathe("stripe",[(r+.052,y1-.0005),(r+.058,y1+.0008),(r+.064,y1-.0005)],c,"blue",mirror=True)
    lathe("rim",[(r-.012,y0+.02),(r-.02,y0+.05),(r-.022,y1-.07),(r-.014,y1-.03),(r+.002,y1-.012),(r+.004,y1-.018),(r-.002,y1-.03)],c,"rim",n=96,mirror=True)
    for i in range(10):
        for s in (-1,1):
            a=2*np.pi*(i+.5)/10; secs=[]
            for q,(rr,yy,hw,th) in enumerate([(.045,-.075,.012,.03),(.09,-.062,.010,.026),(.16,-.042,.0085,.02),(.222,-.026,.010,.018),(.240,-.022,.014,.018)]):
                aa=a+s*(.022/rr if rr<.1 else .030/rr*(1+(rr-.1)*3.2)) ; u=np.array([np.cos(aa),0,np.sin(aa)]); v=np.array([-np.sin(aa),0,np.cos(aa)]); p=np.array(c)+u*rr+np.array([0,y1+yy,0]); secs.append([p-v*hw,p-v*hw*.55+np.array([0,.007,0]),p+v*hw*.55+np.array([0,.007,0]),p+v*hw,p+v*hw-np.array([0,th,0]),p-v*hw-np.array([0,th,0])])
            loft("spoke",secs,"rim",mirror=True,smooth_ang=40)
    lathe("hub",[(.0,y1-.052),(.018,y1-.052),(.022,y1-.056),(.022,y1-.07),(.034,y1-.07),(.038,y1-.075),(.056,y1-.078),(.06,y1-.1)],c,"rim",mirror=True); lathe("nut",[(.0,y1-.046),(.017,y1-.047),(.021,y1-.055)],c,"red",mirror=True)
    lathe("disc",[(.09,y1-.15),(.195,y1-.15),(.195,y1-.185),(.09,y1-.185)],c,"disc",mirror=True); lathe("bell",[(.0,y1-.12),(.085,y1-.125),(.095,y1-.15)],c,"metal",mirror=True)
    a=np.linspace(.25,1.25,16); cal=np.concatenate([np.stack([x+.205*np.cos(a),WR+.205*np.sin(a)],1),np.stack([x+.125*np.cos(a[::-1]),WR+.125*np.sin(a[::-1])],1)]); prism("caliper",cal,1,y1-.215,y1-.112,"gloss",mirror=True,bevel=.008)
def bar(name,a,b,w,h,m,up=(0,0,1),**k):
    a,b=map(lambda v:np.array(v,float),(a,b)); t=(b-a)/np.linalg.norm(b-a); u=np.cross(t,up); u/=np.linalg.norm(u); v=np.cross(u,t); q=[-u*w/2-v*h/2,u*w/2-v*h/2,u*w/2+v*h/2,-u*w/2+v*h/2]; return loft(name,[[a+c for c in q],[b+c for c in q]],m,mirror=k.pop("mirror",True),bevel=k.pop("bevel",min(w,h)*.3),**k)
def build():
    V,F=body(); TREE["body"]=BVHTree.FromPolygons(V.tolist(),F.tolist())
    # wheel arches, pointed nose in plan
    for x,r in ((FW,.374),(RW,.380)): V,F,_=take(V,F,lambda V,x=x,r=r: np.maximum(np.hypot(V[:,0]-x,(V[:,2]-WR))-r,.84-V[:,1]))
    plan=[(930,-5),(930,140),(437,140),(431,112),(411,77),(399.5,24),(399.5,-5)]; f=region("top",top(plan),.004); V,F,_=take(V,F,lambda V: -f(V))
    # carbon parts of the skin
    low=lambda V: np.maximum(V[:,2]-np.interp(V[:,1],[0,.21,.64,.83,.95,1.0],[.335,.335,.385,.45,.545,.58]),V[:,0]-float(X(500)))
    V,F,k=take(V,F,low); obj("skin_front",V,k,"carbon",mirror=True,solid=.006)
    gv=region("side",side([(520,440),(552,452),(592,461),(602,482),(618,512),(600,540),(500,540)]),.02); V,F,k=take(V,F,lambda V: np.maximum(gv(V),.86-V[:,1])); obj("skin_vent",V,k,"carbon",mirror=True,solid=.006)
    g=region("side",side([(748,489),(768,464),(800,440),(845,432),(890,436),(930,452),(930,560),(800,560),(790,511)]),.02); V,F,k=take(V,F,lambda V: np.maximum(g(V),.86-V[:,1])); obj("skin_rear",V,k,"carbon",mirror=True,solid=.006)
    # headlamps
    def x_lamp(a,b,w):
        a,b=np.array(a),np.array(b); u=(b-a)/np.linalg.norm(b-a); n=np.array([-u[1],u[0]])*w; return [a-n*.7,b-n,b+n,a+n*.7]
    for q in (x_lamp((.905,.655),(.705,.462),.0135),x_lamp((.805,.665),(.873,.515),.011)):
        h=region("front",q,.004); V,F,k=take(V,F,lambda V: np.maximum(h(V),V[:,0]-float(X(505)))); obj("lamp",V-[.002,0,0],k,"lamp",mirror=True)
    # openings
    def hole(name,V,F,f,d,vec,m="black",edge=.03,**k): V,F,q=take(V,F,f); obj(name,sink(V,q,f,d,vec,edge,**k),q,m,mirror=True); return V,F
    V,F=hole("vent1",V,F,region("top",top([(446,31),(457,63),(486,67),(500,56)]),.03),.075,(.5,0,-1))
    for i in range(5): V,F=hole("louvre",V,F,region("top",top([(493+i*8.5,110),(497+i*8.5,110),(508+i*8.5,97),(503+i*8.5,97)]),.006),.03,(.3,0,-1),edge=.012)
    duct=region("side",side([(652,440),(700,431),(757,424),(751,436),(737,447),(716,452),(690,449)]),.03); duct2=lambda V: np.maximum(duct(V),.72-V[:,1]); V,F,k=take(V,F,duct2); U=sink(V,k,duct2,.17,(0,-1,-.1),edge=.03,ramp=(float(X(655)),float(X(735)))); U,a,b=cut(U,k,lambda V: V[:,0]-float(X(722))); obj("duct",U,a,"paint",mirror=True); obj("duct_in",U,b,"black",mirror=True)
    V,F=hole("vent2",V,F,region("top",top([(782,68),(810,83),(829,60)]),.015),.05,(-.4,0,-1))
    obj("body",V,F,"paint",mirror=True,solid=.005)
    # canopy
    V,F=canopy(); TREE["can"]=BVHTree.FromPolygons(V.tolist(),F.tolist())
    ws=[(float(X(500)),-.05),(float(X(626)),-.05),(float(X(626)),.18),(float(X(629)),.45),(float(X(622)),.60),(float(X(612)),.72),(float(X(500)),.72)]
    f=region("top",ws,.01); V,F,k=take(V,F,f); obj("windscreen",V,k,"glass",mirror=True)
    win=region("side",[(float(X(a)),z) for a,z in [(630,.725),(640,.845),(652,.885),(682,.90),(702,.87),(722,.79),(700,.755)]],.03); V,F,k=take(V,F,lambda V: np.maximum(win(V),.3-V[:,1])); obj("sidewindow",V,k,"glass",mirror=True)
    def hole2(name,V,F,poly,d,r=.02): return hole(name,V,F,region("top",top(poly),r),d,(0,0,-1),edge=.02)
    V,F=hole2("deck1",V,F,[(746,31),(761,43),(822,34),(768,18)],.06); V,F=hole2("deck2",V,F,[(780,4.5),(817,20),(825,14),(824,4.5)],.05); V,F=hole2("deck3",V,F,[(880,5),(880,12),(888,24),(911.5,24),(911.5,5)],.03)
    obj("canopy",V,F,"paint",mirror=True,solid=.006)
    # seams
    seam("door","body","side",side([(612,440),(612,462),(628,481),(694,476),(717,458)])); seam("door2","can","top",top([(629,25),(716,25),(716,77)])); seam("deckline","can","top",top([(716,8),(716,77)]))
    seam("hood","body","top",top([(420,22),(460,36),(505,55),(545,66)]),r=.004); seam("fend","body","top",top([(431,75),(470,86),(505,94),(560,100)]))
    lathe("cap",[(0,0),(.03,.002),(.036,.0),(.036,-.02)],(0,0,0),"rim",n=32) and None
    # spine and fin
    seam("spine","body","top",top([(404,0),(470,0),(516,0)]),"carbon",r=.011); seam("spine2","can","top",top([(520,0),(560,0),(602,0)]),"carbon",r=.009)
    prism("fin",np.array([(float(X(a)),z) for a,z in [(700,.97),(716,1.022),(760,1.035),(938,1.045),(944,1.03),(930,.985),(912,.95),(906,.77),(850,.83),(780,.90),(740,.94)]]),1,-.009,.009,"paint",bevel=.006)
    # roof scoop
    def ring(x,w,z0,z1,r=.045,n=9):
        c=[(w-r,z1-r,0),(-w+r,z1-r,1),(-w+r,z0+r,2),(w-r,z0+r,3)]; o=[]
        for cy,cz,q in c:
            for t in np.linspace(0,np.pi/2,n): o.append((x,cy+r*np.cos(t+q*np.pi/2),cz+r*np.sin(t+q*np.pi/2)))
        return o
    sx=[(604,.198,.925,1.050,.05),(612,.205,.92,1.062,.055),(640,.205,.90,1.078,.06),(675,.2,.90,1.075,.06),(705,.185,.90,1.045,.055),(730,.15,.88,.995,.045),(742,.11,.86,.955,.035)]
    loft("scoop",[ring(float(X(a)),*q) for a,*q in sx],"paint",caps=False,solid=.012,smooth_ang=50); loft("scoop_in",[ring(float(X(607)),.185,.935,1.05,.045),ring(float(X(640)),.15,.95,1.03,.035)],"black",smooth_ang=50); loft("scoop_lip",[ring(float(X(603)),.200,.923,1.052,.05),ring(float(X(609)),.2075,.916,1.064,.055)],"carbon",caps=False,solid=.016,smooth_ang=50)
    # nose: horseshoe, fascia, splitter
    a=np.linspace(0,np.pi,40); hs=np.concatenate([[(.205,.085),(.212,.20)],np.stack([.212*np.cos(a),.245+.150*np.sin(a)],1),[(-.212,.20),(-.205,.085)]]); hx=lambda z: float(X(396))+ (z-.08)*.10
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(hs,axis=0),axis=1))]; hs=np.stack([np.interp(np.linspace(0,d[-1],80),d,hs[:,i]) for i in (0,1)],1)
    loft("shoe",[[(hx(z)-.012,y*1.0,z),(hx(z)-.014,y*1.05,z+.008*(z>.2)),(hx(z)+.03,y*1.09,z+.012*(z>.24)),(hx(z)+.05,y*.98,z-.012)] for y,z in hs],"carbon",smooth_ang=40)
    prism("shoe_in",hs,0,float(X(406)),float(X(410)),"black"); tube("shoe_l",[(hx(.24)-.014,.0,.085),(hx(.24)-.014,0,.36)],.008,"carbon"); lathe("tow",[(.03,-.008),(.042,-.008),(.042,.008),(.03,.008),(.03,-.008)],(float(X(395)),0,.16),"red")
    b=np.linspace(0,2*np.pi,40,endpoint=False); prism("badge",np.stack([.052*np.cos(b),.345+.026*np.sin(b)],1),0,hx(.34)-.03,hx(.34)-.018,"red",bevel=.004); prism("badge2",np.stack([.057*np.cos(b),.345+.031*np.sin(b)],1),0,hx(.34)-.024,hx(.34)-.012,"metal",bevel=.003)
    edge=[(400,0),(400,24),(412,76),(432,111),(452,112)]; e2=[(404,0),(404,24),(420,74),(446,104),(462,106)]
    pe=lambda q,n=40: np.stack([np.interp(np.linspace(0,1,n),np.linspace(0,1,len(q)),[t[i] for t in q]) for i in (0,1)],1)
    A,B=pe(edge),pe(e2); zt=np.interp(A[:,1]*P,[0,.21,.64,.83,.95,1],[.345,.345,.395,.46,.55,.58]); loft("fascia",[[(float(X(p[0]))+.03,p[1]*P*.985,z),(float(X((p[0]*.5+q[0]*.5)))+.10,q[1]*P*.97,z*.6+.05),(float(X(q[0]))+.02,q[1]*P,.10)] for p,q,z in zip(A,B,zt)],"black",close=False,mirror=True)
    lip=[(394,0),(395,25),(403,52),(414,80),(437,113),(474,115.5),(474,60),(474,0)]; prism("splitter",np.r_[top(lip),top(lip)[-2:0:-1]*[1,-1]],2,.075,.093,"carbon",bevel=.006)
    lip2=[(407,28),(415,72),(438,108),(466,110),(466,28)]; prism("splitter2",top(lip2),2,.093,.118,"carbon",mirror=True,bevel=.01)
    prism("endplate",np.array([(float(X(a)),z) for a,z in [(434,.08),(474,.08),(468,.14),(462,.20),(452,.50),(440,.44),(431,.30)]]),1,.955,.985,"carbon",mirror=True,bevel=.006)
    fr=[(.93,.17),(.90,.38),(.67,.335),(.80,.165)]; fx=lambda y: float(X(np.interp(y/P,[24,76,111],[402,414,436])))-.004
    R=rounded(fr,.05,8); R=np.r_[R,R[:1]]; tube("duct_frame",[(fx(y),y,z) for y,z in R],.012,"carbon",mirror=True); Q=R[:-1]; m=Q.mean(0); loft("funnel",[[(fx(m[0]+(y-m[0])*k)+d,m[0]+(y-m[0])*k,m[1]+(z-m[1])*k) for y,z in Q] for k,d in ((1,0),(.9,.03),(.72,.10))],"paint",caps=False,mirror=True); loft("funnel_in",[[(fx(m[0]+(y-m[0])*k)+d,m[0]+(y-m[0])*k,m[1]+(z-m[1])*k) for y,z in Q] for k,d in ((.75,.095),(.6,.12))],"black",mirror=True)
    tc=bpy.data.curves.new("badge_text","FONT"); tc.body="BUGATTI"; tc.size=.0205; tc.extrude=.001; tc.align_x="CENTER"; tc.align_y="CENTER"; to=bpy.data.objects.new("badge_text",tc); bpy.context.scene.collection.objects.link(to); tc.materials.append(MATS["white"]); to.location=(hx(.34)-.0305,0,.345); to.rotation_euler=(math.pi/2,0,-math.pi/2)
    for y in (.30,.60): bar("strut",(fx(y)+.01,y,.10),(fx(y)+.02,y*.98,.345 if y<.5 else .37),.10,.010,"carbon",up=(0,1,0))
    # behind the front wheel, sills, floor
    prism("sidepod",np.array([(float(X(a)),z) for a,z in [(551,.07),(556,.44),(588,.49),(601,.38),(616,.16),(612,.07)]]),1,.70,.90,"carbon",mirror=True,bevel=.012)
    for i,(a,c) in enumerate([(562,581),(575,594),(588,606)]): loft("fin",[[(float(X(a+q)),y,.475-.0) for q,y in ((0,.93-.01*i),(7,.955-.012*i),(9,.95-.012*i),(2,.90))],[(float(X(c+q)),y,.085) for q,y in ((0,.96),(9,.985),(11,.98),(2,.93))]],"carbon",mirror=True,bevel=.003)
    for i,m in enumerate(("blue","white","red")): prism("flag",[(float(X(556+i*8)),.180),(float(X(564+i*8)),.180),(float(X(564+i*8)),.196),(float(X(556+i*8)),.196)],1,.9,.903,m,mirror=True)
    prism("sill",top([(548,60),(548,113),(620,116),(760,116),(803,114),(803,60)]),2,.062,.082,"carbon",mirror=True,bevel=.006)
    loft("sillbox",[[(float(X(x)),.80,.08),(float(X(x)),yo,.08),(float(X(x)),yo-.02,z*.7+.03),(float(X(x)),yo-.10,z),(float(X(x)),.70,z)] for x,yo,z in [(612,.90,.26),(650,.93,.275),(700,.95,.28),(730,.96,.20),(752,.965,.10)]],"carbon",mirror=True,bevel=.006)
    prism("floor",top([(470,-62),(545,-100),(800,-100),(912,-70),(912,70),(800,100),(545,100),(470,62)]),2,.06,.10,"black"); prism("tub",top([(478,-45),(560,-80),(790,-80),(900,-50),(900,50),(790,80),(560,80),(478,45)]),2,.10,.42,"black")
    for x in (FW,RW): prism("liner",[(x-.40,.60),(x+.40,.60),(x+.40,.64),(x-.40,.64)],2,.1,.5,"black",mirror=True)
    # cabin
    for y in (-.27,.27):
        loft("seat",[[(x+dx,y+w*s,z+dz) for s,dx,dz in ((-1,0,.05),(-.8,.02,.0),(.8,.02,0),(1,0,.05),(1,.10,.05),(-1,.10,.05))] for x,z,w in ((-.62,.44,.2),(-.35,.42,.21),(-.22,.50,.22),(-.12,.70,.2),(-.06,.86,.12))],"seat",smooth_ang=60,bevel=.01)
    prism("dash",[(-1.05,-.55),(-.86,-.6),(-.86,.6),(-1.05,.55)],2,.5,.63,"carbon",bevel=.03); prism("wheel_s",rounded([(-.42,.60),(-.12,.60),(-.12,.75),(-.42,.75)],.04),0,-.80,-.775,"black",bevel=.008)
    # mirrors
    prism("mirror",rounded([(.905,.755),(1.075,.765),(1.085,.845),(.915,.845)],.035),0,float(X(611)),float(X(631)),"carbon",mirror=True,bevel=.02); bar("mstalk",(float(X(620)),.88,.66),(float(X(620)),.955,.78),.05,.014,"carbon",up=(0,1,0))
    # rear: wing, plates, tail
    def foil(xl,xt,y,z,cam=.02,th=.022,tilt=.05,n=14):
        t=np.linspace(0,1,n); c=xt-xl; u=[(xl+c*q,y,z+tilt*q+cam*4*q*(1-q)*-1+th*(2.2*math.sqrt(q)*(1-q)+.12*(1-q))) for q in t]; l=[(xl+c*q,y,z+tilt*q-cam*4*q*(1-q)-th*.25*(2.2*math.sqrt(q)*(1-q))-.003) for q in t[::-1][1:-1]]; return u+l
    ys=np.linspace(0,112,30); loft("wing",[foil(float(X(np.interp(y,[0,42,60,100,112],[912,911,905,886,879]))),float(X(np.interp(y,[0,40,70,105,112],[951,950,943,926,922]))),y*P,float(np.interp(y,[0,48,75,112],[.975,.975,1.005,1.01]))) for y in ys],"carbon",mirror=True,smooth_ang=45)
    pl=[(862,.80),(882,.93),(890,1.045),(899,1.065),(926,1.07),(931,1.055),(914,.92),(906,.80),(905,.70),(908,.60),(900,.52),(894,.49),(893,.62),(888,.74)]; prism("plate",np.array([(float(X(a)),z) for a,z in pl]),1,.945,.967,"carbon",mirror=True,bevel=.006)
    for s in ((890,.45,.76),): bar("wstay",(float(X(905)),.28,.72),(float(X(925)),.44,.985),.07,.012,"carbon",up=(0,1,0))
    tx=lambda y: float(X(np.interp(y,[0,.3,.7,.95],[925,926,918,908])))
    prism("tailwall",[(float(X(900)),-.60),(float(X(908)),-.30),(float(X(908)),.30),(float(X(900)),.60),(float(X(880)),.60),(float(X(880)),-.60)],2,.30,.66,"black")
    def arm(name,p,q,w,m,dx=0,h=.02):
        t=np.linspace(0,1,12); c=[(tx(p[0]+(q[0]-p[0])*s)+dx,p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s) for s in t]; loft(name,[[(x-.05,y,z-w),(x,y,z-w),(x+h,y,z-w*.5),(x+h,y,z+w*.5),(x,y,z+w),(x-.05,y,z+w)] for x,y,z in c],m,mirror=True,bevel=.004)
    arm("arm1",(.20,.605),(.76,.775),.034,"paint"); arm("arm2",(.20,.43),(.76,.285),.034,"carbon"); arm("arm3",(.76,.775),(.94,.70),.03,"paint"); arm("arm4",(.76,.285),(.90,.09),.03,"carbon")
    arm("tl1",(.235,.622),(.72,.768),.0085,"tail",dx=.021,h=.006); arm("tl2",(.235,.418),(.72,.293),.0085,"tail",dx=.021,h=.006)
    loft("armv",[[(tx(y)-.05,y,z0),(tx(y)+.02,y,z0),(tx(y)+.02,y,z1),(tx(y)-.05,y,z1)] for y,z0,z1 in ((.195,.40,.64),(.24,.42,.615),(.30,.50,.54))],"paint",mirror=True,bevel=.006)
    yb=.108; prism("pod",rounded([(yb-.078,.405),(yb+.078,.405),(yb+.078,.70),(yb-.078,.70)],.075,10),0,float(X(905)),float(X(932)),"carbon",mirror=True,bevel=.006)
    for z in (.485,.625):
        Lt=[(.040,-.06),(.058,-.06),(.062,.028),(.058,.034),(.052,.03),(.048,-.05),(.0,-.05)]; aa=np.linspace(0,2*np.pi,48,endpoint=False); loft("exh",[np.stack([np.full(48,float(X(932))+x),yb+r*np.cos(aa),z+r*np.sin(aa)],1) for r,x in Lt[1:6]],"titan",caps=False,mirror=True); prism("exh_in",np.stack([yb+.05*np.cos(aa),z+.05*np.sin(aa)],1),0,float(X(932))+.002,float(X(932))+.004,"black",mirror=True)
    loft("diffuser",[[(float(X(x)),y,z) for y in np.linspace(-.80,.80,24)] for x,z in ((850,.07),(880,.12),(905,.19),(930,.27))],"carbon",close=False,solid=.012)
    loft("diff_top",[[(float(X(x)),y,z-abs(y)**2*.12) for y in np.linspace(-.80,.80,24)] for x,z in ((900,.40),(928,.385),(932,.36),(931,.28))],"carbon",close=False,solid=.008)
    for y in (0,.32,.57,.80): prism("dfin",np.array([(float(X(a)),z) for a,z in [(862,.07),(930,.07),(941,.16),(936,.34 if y<.6 else .27),(905,.24)]]),1,y-.006,y+.006,"carbon",mirror=y>0,bevel=.002)
    prism("rain",[(-.035,.30),(.035,.30),(.035,.37),(-.035,.37)],0,float(X(934)),float(X(937)),"tail")
    wheel(FW,.30,.968); wheel(RW,.345,.985)
