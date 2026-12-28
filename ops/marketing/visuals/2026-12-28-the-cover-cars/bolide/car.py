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
for l in L:
    for i,d in enumerate((.050,.036,.022,.010)): l[1][i]-=d
for n,v in ((0,(.592,.628,.658,.668,.664,.655,.65)),(1,(.588,.624,.652,.662,.66,.652,.648)),(2,(.548,.568,.605,.625,.63,.632,.638)),(3,(.452,.505,.56,.595,.612,.652,.692))): L[n][1][4:11]=v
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
    w=[1,16,28,41,53,64,73,78.5,81,80,76,69.5,62,55,46,38,31]; t=[.634,.645,.664,.696,.742,.798,.857,.908,.944,.955,.941,.914,.884,.853,.823,.797,.77]; b=[.59,.59,.585,.58,.57,.56,.56,.57,.60,.62,.65,.67,.68,.68,.67,.66,.65]
    e=np.linspace(0,1,nx)**1.6; xs=518+(912-518)*e; W=pchip(S,w,xs)*P; T=smooth(S,t,xs); B=smooth(S,b,xs); a=np.linspace(np.pi/2,0,na); V=np.zeros((nx,na,3)); k=np.interp(xs,[518,560,615,700,800,912],[.95,.80,.56,.54,.72,.9])[:,None]; kz=np.interp(xs,[518,560,615,700,800,912],[.86,.78,.60,.58,.76,.86])[:,None]
    V[:,:,0]=X(xs)[:,None]; V[:,:,1]=W[:,None]*np.clip(np.cos(a),0,1)[None]**k; V[:,:,2]=B[:,None]+(T-B)[:,None]*np.clip(np.sin(a),0,1)[None]**kz; q=soft(V,7,3); m=np.clip((np.arange(nx)/RES-10)/25,0,1)[:,None,None]; V=V*(1-m)+q*m; V[:,0,1]=0; return grid(V)
TREE={}
def seam(name,on,proj,pts,m="black",r=.0022,n=60,lift=0,mirror=True):
    pts=np.asarray(pts,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; t=np.linspace(0,d[-1],n); q=np.stack([np.interp(t,d,pts[:,k]) for k in (0,1)],1); out=[]
    for a,b in q:
        o,v={"top":((a,b,3),(0,0,-1)),"side":((a,3,b),(0,-1,0)),"front":((-4,a,b),(1,0,0))}[proj]; h=TREE[on].ray_cast(Vector(o),Vector(v))
        if h[0] is not None: out.append(np.array(h[0])+lift*np.array(h[1])*(1 if h[1].dot(Vector(v))<0 else -1))
    return tube(name,out,r,m,n=8,mirror=mirror) if len(out)>3 else print("no hit",name)
def wheel(x,w,out):
    c=(x,0,WR); R=WR; y0,y1=out-w,out; r=.247
    lathe("tire",[(r-.004,y0+.02),(r+.03,y0+.004),(R-.03,y0),(R-.008,y0+.012),(R,y0+.04),(R,y1-.04),(R-.008,y1-.012),(R-.03,y1),(r+.03,y1-.004),(r-.004,y1-.02)],c,"tire",n=96,mirror=True,smooth_ang=50)
    lathe("ring1",[(r-.012,y1-.010),(r-.010,y1-.003),(r-.001,y1-.003),(r+.001,y1-.010)],c,"paint",n=120,mirror=True)
    lathe("cover",[(r-.012,y1-.008),(r-.020,y1-.011),(.170,y1-.020),(.105,y1-.030),(.098,y1-.031)],c,"piano",n=120,mirror=True)
    lathe("ring2",[(.098,y1-.032),(.096,y1-.023),(.086,y1-.024),(.084,y1-.034)],c,"paint",n=96,mirror=True)
    lathe("cone",[(.085,y1-.032),(.074,y1-.075),(.060,y1-.125),(.030,y1-.128)],c,"metal",n=96,mirror=True)
    lathe("rim",[(r-.012,y0+.02),(r-.02,y0+.05),(r-.022,y1-.07),(r-.014,y1-.02),(r+.002,y1-.012)],c,"rim",n=96,mirror=True); lathe("bead",[(r+.030,y1-.0035),(r+.034,y1+.0012),(r+.038,y1-.0005)],c,"tire",n=96,mirror=True)
    lathe("hub",[(.034,y1-.128),(.034,y1-.088),(.030,y1-.082),(.019,y1-.080)],c,"rim",n=6,mirror=True,smooth_ang=20); lathe("nut",[(.0,y1-.058),(.012,y1-.060),(.019,y1-.068),(.019,y1-.082)],c,"red",mirror=True)
def text(name,body,size,loc,rot,m,ex=.0008,sx=1):
    tc=bpy.data.curves.new(name,"FONT"); tc.body=body; tc.size=size; tc.extrude=ex; tc.align_x="CENTER"; tc.align_y="CENTER"; to=bpy.data.objects.new(name,tc); bpy.context.scene.collection.objects.link(to); tc.materials.append(MATS[m]); to.location=loc; to.rotation_euler=rot; to.scale=(sx,1,1); return to
def both(name,body,size,x,y,z,m,**k):   # the same lettering, readable on both flanks
    text(name,body,size,(x,-y,z),(math.pi/2,0,0),m,**k); text(name,body,size,(x,y,z),(math.pi/2,0,math.pi),m,**k)
def bar(name,a,b,w,h,m,up=(0,0,1),**k):
    a,b=map(lambda v:np.array(v,float),(a,b)); t=(b-a)/np.linalg.norm(b-a); u=np.cross(t,up); u/=np.linalg.norm(u); v=np.cross(u,t); q=[-u*w/2-v*h/2,u*w/2-v*h/2,u*w/2+v*h/2,-u*w/2+v*h/2]; return loft(name,[[a+c for c in q],[b+c for c in q]],m,mirror=k.pop("mirror",True),bevel=k.pop("bevel",min(w,h)*.3),**k)
import cabin
def build():
    V,F=body(); TREE["body"]=BVHTree.FromPolygons(V.tolist(),F.tolist())
    # wheel arches, pointed nose in plan
    for x,r in ((FW,.374),(RW,.380)): V,F,_=take(V,F,lambda V,x=x,r=r: np.maximum(np.hypot(V[:,0]-x,(V[:,2]-WR))-r,.84-V[:,1]))
    plan=[(930,-5),(930,140),(440,140),(435,112),(418,77),(408,24),(407,-5)]; f=region("top",top(plan),.004); V,F,_=take(V,F,lambda V: -f(V))
    # carbon parts of the skin
    low=lambda V: np.maximum(V[:,2]-np.interp(V[:,1],[0,.21,.69,.87,.95,1.0],[.352,.352,.425,.485,.54,.57]),V[:,0]-float(X(500)))
    V,F,k=take(V,F,low); obj("skin_front",V,k,"matte",mirror=True)
    gv=region("side",side([(520,440),(552,452),(592,461),(602,482),(618,512),(600,540),(500,540)]),.02); V,F,k=take(V,F,lambda V: np.maximum(gv(V),.86-V[:,1])); obj("skin_vent",V,k,"matte",mirror=True)
    g=region("side",side([(748,489),(768,464),(800,440),(845,432),(890,436),(930,452),(930,560),(800,560),(790,511)]),.02); V,F,k=take(V,F,lambda V: np.maximum(g(V),.86-V[:,1])); obj("skin_rear",V,k,"matte",mirror=True)
    # headlamps
    def x_lamp(a,b,w):
        a,b=np.array(a),np.array(b); u=(b-a)/np.linalg.norm(b-a); n=np.array([-u[1],u[0]])*w; return [a-n*.7,b-n,b+n,a+n*.7]
    for q in (x_lamp((.905,.655),(.705,.462),.0135),x_lamp((.805,.665),(.873,.515),.011)):
        h=region("front",q,.004); V,F,k=take(V,F,lambda V: np.maximum(h(V),V[:,0]-float(X(505)))); obj("lamp",V-[.002,0,0],k,"lamp",mirror=True)
    # openings
    V,F,_=take(V,F,region("top",top([(566,-60),(714,-60),(714,60.5),(566,60.5)]),.004))      # open the skin over the cabin
    dm=region("side",[(float(X(a)),float(Z(b))) for a,b in [(629,370),(716,370),(716,458),(694,476),(629,480.5),(619,462),(627,441)]],.012); dmask=lambda V: np.maximum(dm(V),.215-V[:,1])
    def door(name,V,F,m):
        V,F,k=take(V,F,dmask)
        if len(k): cabin.door_obj(name+"_door",V,k,m)
        return V,F
    def hole(name,V,F,f,d,vec,m="black",edge=.03,**k): V,F,q=take(V,F,f); obj(name,sink(V,q,f,d,vec,edge,**k),q,m,mirror=True); return V,F
    V,F=hole("vent1",V,F,region("top",top([(437,33),(446,61),(476,71),(511,70),(521,63),(500,51),(470,40)]),.03),.12,(.35,0,-1),edge=.05)
    V,F,k=take(V,F,region("top",top([(468,14),(484,34),(505,49),(528,66),(575,79),(575,-9),(500,-9),(500,10)]),.01)); obj("cowl",V,k,"carbon",mirror=True)
    for i in range(3): V,F=hole("louvre",V,F,region("top",top([(505+i*13,110),(512+i*13,110),(521+i*13,98),(513+i*13,98)]),.006),.03,(.3,0,-1),edge=.012)
    duct=region("side",side([(652,440),(700,431),(757,424),(751,436),(737,447),(716,452),(690,449)]),.03); duct2=lambda V: np.maximum(duct(V),.72-V[:,1]); V,F,k=take(V,F,duct2); U=sink(V,k,duct2,.17,(0,-1,-.1),edge=.03,ramp=(float(X(655)),float(X(735)))); U,a,b=cut(U,k,lambda V: V[:,0]-float(X(722))); U1,a=door("duct",U,a,"paint"); obj("duct",U1,a,"paint",mirror=True); obj("duct_in",U,b,"black",mirror=True)
    for i in range(6): t0=.80+i*.022; bar("dslat",(float(X(727))+.004*i,t0,.62),(float(X(733))+.004*i,t0,.775),.05,.004,"black",up=(0,1,0))

    band=region("top",top([(380,-9),(380,3.4),(519,3.4),(519,-9)]),.001); V,F,k=take(V,F,band); obj("band",V,k,"matte",mirror=True)
    ft=region("top",top([(380,-9),(380,130),(478,130),(486,109),(500,101),(530,93),(570,88),(605,85),(650,83.5),(700,84),(700,-9)]),.02); arch=lambda V: np.maximum(np.hypot(V[:,0]-FW,V[:,2]-WR)-.432,.80-V[:,1])
    V,F,k=take(V,F,lambda V: np.maximum(ft(V),-arch(V))); V1,k=door("hood",V,k,"paint"); obj("hood",V1,k,"paint",mirror=True)
    wd=region("side",side([(610,441),(660,448),(716,456),(748,446),(766,424),(757,416),(700,424),(640,434)]),.008); V,F,k=take(V,F,lambda V: np.maximum(wd(V),.70-V[:,1])); V1,k=door("wedge",V,k,"paint"); obj("wedge",V1,k,"paint",mirror=True)
    rb=region("top",top([(757,66),(772,84),(800,90),(860,88),(925,84),(925,10),(850,30)]),.02); V,F,k=take(V,F,rb); obj("tail_blue",V,k,"paint",mirror=True)
    V,F=door("body",V,F,"carbon"); obj("body",V,F,"carbon",mirror=True)
    # canopy
    V,F=canopy(); TREE["can"]=BVHTree.FromPolygons(V.tolist(),F.tolist())
    q=V.copy(); q[:,1]*=.96; q[:,2]-=.038; q,k,_=cut(q,F,region("top",top([(587,-9),(587,25),(604,31),(618,41),(712,41),(712,-9)]),.02)); q[np.abs(q[:,1])<1e-6,1]=0; obj("headliner",q,k,"alcb",mirror=True)
    gb=region("top",top([(500,-9),(500,3.4),(592,3.4),(592,-9)]),.001); V,F,k=take(V,F,gb); obj("band2",V,k,"matte",mirror=True)
    ws=[(float(X(500)),-.05),(float(X(626)),-.05),(float(X(626)),.18),(float(X(629)),.45),(float(X(622)),.60),(float(X(612)),.72),(float(X(500)),.72)]
    f=region("top",ws,.01); V,F,k=take(V,F,f); G=k; V2,G,k=take(V,G,region("top",top([(592,3),(592,17),(606,22),(614,22),(614,3)]),.004)); obj("header",V2+[0,0,.001],k,"paint",mirror=True); obj("windscreen",V2,G,"glass",mirror=True)
    win=region("side",[(float(X(a)),z) for a,z in [(630,.722),(638,.826),(650,.860),(682,.868),(703,.842),(722,.775),(700,.745)]],.03); V,F,k=take(V,F,lambda V: np.maximum(win(V),.3-V[:,1])); V1,k=door("sidewindow",V,k,"glass"); obj("sidewindow",V1,k,"glass",mirror=True)
    cc=(float(X(733)),.822); rd=lambda q: (lambda V: np.maximum(np.hypot(V[:,0]-cc[0],V[:,2]-cc[1])-q,.2-V[:,1]))
    for q,m in ((.013,"red"),(.024,"white"),(.036,"blue2")): V,F,k=take(V,F,rd(q)); obj("roundel",V,k,m,mirror=True)
    def hole2(name,V,F,poly,d,r=.02): return hole(name,V,F,region("top",top(poly),r),d,(0,0,-1),edge=.02)
    V,F=hole2("deck1",V,F,[(748,24),(756,41),(778,43),(815,36),(819,31),(790,27),(768,18)],.09); V,F=hole2("deck2",V,F,[(778,3),(790,14),(822,21),(829,17),(829,3)],.07); V,F=hole2("deck3",V,F,[(741,3),(741,20),(748,13),(752,3)],.04)
    V,F=door("canopy",V,F,"carbon"); obj("canopy",V,F,"carbon",mirror=True)
    # seams
    [seam("bolt","can","top",top([(722,q),(722.5,q+.9)]),"metal",r=.005,n=5) for q in (26,36,46,56,66)]; seam("deckedge","can","top",top([(716,58),(760,52),(840,40),(868,30),(862,14),(862,3)]),r=.004); seam("cap","can","top",top([(842,24),(843.5,24)]),"black",r=.022,n=5); seam("deckline","can","top",top([(716,8),(716,77)]))

    lathe("cap",[(0,0),(.03,.002),(.036,.0),(.036,-.02)],(0,0,0),"rim",n=32) and None
    # spine and fin
    for q in (-1,1): seam("band_l","body","top",top([(409,q*2.2),(516,q*2.2)]),"metal",r=.0022,lift=.001,mirror=False)
    seam("wiper","can","top",top([(532,6),(560,19),(588,27)]),"black",r=.006,lift=.012,mirror=False); seam("wiper2","can","top",top([(545,2),(568,12),(594,17)]),"black",r=.0035,lift=.016,mirror=False)
    prism("fin",np.array([(float(X(a)),z) for a,z in [(700,.92),(716,.972),(760,.985),(938,.998),(944,.983),(930,.94),(912,.905),(906,.75),(850,.80),(780,.86),(740,.89)]]),1,-.008,.008,"carbon",bevel=.005); prism("fin_top",np.array([(float(X(a)),z) for a,z in [(712,.960),(716,.972),(760,.986),(938,.999),(938,.993),(760,.979),(717,.964)]]),1,-.0095,.0095,"paint"); both("w16","W16.4",.108,float(X(835)),.0085,.930,"paint",sx=1.25)
    # roof scoop
    def ring(x,w,z0,z1,r=.045,n=9):
        c=[(w-r,z1-r,0),(-w+r,z1-r,1),(-w+r,z0+r,2),(w-r,z0+r,3)]; o=[]
        for cy,cz,q in c:
            for t in np.linspace(0,np.pi/2,n): o.append((x,cy+r*np.cos(t+q*np.pi/2),cz+r*np.sin(t+q*np.pi/2)))
        def low(p): h=TREE['can'].ray_cast(Vector((float(p[0]),float(p[1])+1e-4,2)),Vector((0,0,-1)))[0]; return (p[0],p[1],max(p[2],h.z-.018)) if h else p     # never below the roof skin, or it shows from the seat
        return [low(p) for p in o]
    sx=[(606,.180,.886,.948,.026),(614,.194,.876,.962,.034),(640,.196,.86,.986,.042),(675,.188,.86,.996,.046),(705,.17,.86,.981,.042),(730,.14,.85,.944,.038),(742,.11,.83,.912,.03)]
    loft("scoop",[ring(float(X(a)),*q) for a,*q in sx],"carbon",caps=False,solid=.010,smooth_ang=50); loft("scoop_in",[ring(float(X(609)),.172,.891,.944,.022),ring(float(X(640)),.14,.90,.94,.018)],"black",smooth_ang=50); loft("scoop_lip",[ring(float(X(603)),.183,.884,.950,.026),ring(float(X(610)),.194,.876,.963,.034),ring(float(X(630)),.199,.868,.981,.040)],"paint",caps=False,solid=.013,smooth_ang=50)
    seam_z=lambda x: float(np.interp(x,[612,640,675,705,712],[.966,.990,.999,.984,.972])); tube("stripe",[(float(X(q)),0,seam_z(q)) for q in np.linspace(606,712,24)],.010,"paint")
    # nose: horseshoe, fascia, splitter
    a=np.linspace(0,np.pi,40); hs=np.concatenate([[(.172,.085),(.186,.16)],np.stack([.192*np.cos(a),.215+.150*np.sin(a)],1),[(-.186,.16),(-.172,.085)]]); hx=lambda z: float(X(395))+ (z-.08)*.42
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(hs,axis=0),axis=1))]; hs=np.stack([np.interp(np.linspace(0,d[-1],80),d,hs[:,i]) for i in (0,1)],1)
    loft("shoe",[[(hx(z)+.10,y*.86,z-.03*(z>.2)),(hx(z)-.030,y*.94,z-.012*(z>.2)),(hx(z)-.040,y*1.0,z),(hx(z)-.030,y*1.08,z+.010*(z>.2)),(hx(z)+.05,y*1.20,z+.012*(z>.24))] for y,z in hs],"matte",close=False,smooth_ang=60)
    loft("shoe_in",[[(hx(z)+.075,y*.95,z) for y,z in hs],[(hx(z)+.10,y*.95,z) for y,z in hs]],"black"); loft("vane",[[(hx(z)+dx,y,z) for dx,z in ((-.005,.09),(.10,.09),(.08,zt_),(.02,zt_))] for y,zt_ in ((.060,.27),(.068,.27))],"matte",mirror=True,bevel=.003); prism("bridge",[(-.125,.268),(.125,.268),(.085,.352),(-.085,.352)],0,hx(.31)-.004,hx(.31)+.05,"matte",bevel=.01)
    b=np.linspace(0,2*np.pi,40,endpoint=False); prism("badge",np.stack([.052*np.cos(b),.312+.026*np.sin(b)],1),0,hx(.312)-.034,hx(.312)-.022,"red",bevel=.004); prism("badge2",np.stack([.057*np.cos(b),.312+.031*np.sin(b)],1),0,hx(.312)-.028,hx(.312)-.012,"metal",bevel=.003)
    edge=[(409,0),(409,24),(418,76),(436,111),(452,112)]; e2=[(412,0),(412,24),(425,74),(448,104),(462,106)]
    pe=lambda q,n=40: np.stack([np.interp(np.linspace(0,1,n),np.linspace(0,1,len(q)),[t[i] for t in q]) for i in (0,1)],1)
    A,B=pe(edge),pe(e2); zt=np.interp(A[:,1]*P,[0,.21,.69,.87,.95,1],[.362,.362,.432,.492,.545,.575]); loft("fascia",[[(float(X(p[0]))+.03,p[1]*P*.985,z),(float(X((p[0]*.5+q[0]*.5)))+.10,q[1]*P*.97,z*.6+.05),(float(X(q[0]))+.02,q[1]*P,.10)] for p,q,z in zip(A,B,zt)],"black",close=False,mirror=True)
    lip=[(394,0),(395,25),(403,52),(414,80),(437,113),(474,115.5),(474,60),(474,0)]; prism("splitter",np.r_[top(lip),top(lip)[-2:0:-1]*[1,-1]],2,.072,.088,"matte",bevel=.006)
    lip2=[(407,28),(415,72),(438,108),(466,110),(466,28)]; prism("splitter2",top(lip2),2,.088,.104,"matte",mirror=True,bevel=.008)
    prism("endplate",np.array([(float(X(a)),z) for a,z in [(437,.09),(472,.09),(463,.20),(457,.33),(455,.47),(447,.44),(438,.36),(434,.22)]]),1,.935,.972,"matte",mirror=True,bevel=.006)
    fx=lambda y: float(X(np.interp(y/P,[24,76,111],[405,414,434]))); tri=rounded([(.880,.165),(.925,.455),(.64,.385)],.03,8); m=tri.mean(0)
    loft("corner",[[(fx(y)+.012+d,m[0]+(y-m[0])*k,m[1]+(z-m[1])*k) for y,z in tri] for k,d in ((1.04,.03),(1.02,-.004),(.96,-.004),(.93,.02))],"matte",caps=False,mirror=True,smooth_ang=50); prism("corner_b",np.stack([np.full(1,0)]*1,0),0,0,0,"paint") if False else loft("corner_blue",[[(fx(y)+.012+d,m[0]+(y-m[0])*k,m[1]+(z-m[1])*k) for y,z in tri] for k,d in ((.95,.012),(.93,.03),(.02,.085))],"paint",mirror=True,smooth_ang=30)
    loft("winglet",[[(float(X(a)),y,z) for a,z in ((446,z0),(476,z0),(478,z0+.012),(449,z0+.014))] for y,z0 in ((.80,.088),(.90,.095),(.965,.13),(.995,.19),(1.0,.215))],"matte",mirror=True,bevel=.003,smooth_ang=50)
    tc=bpy.data.curves.new("badge_text","FONT"); tc.body="BUGATTI"; tc.size=.0205; tc.extrude=.001; tc.align_x="CENTER"; tc.align_y="CENTER"; to=bpy.data.objects.new("badge_text",tc); bpy.context.scene.collection.objects.link(to); tc.materials.append(MATS["white"]); to.location=(hx(.312)-.0345,0,.312); to.rotation_euler=(math.pi/2,0,-math.pi/2)

    # behind the front wheel, sills, floor
    prism("sidepod",np.array([(float(X(a)),z) for a,z in [(551,.07),(556,.46),(596,.46),(614,.16),(612,.07)]]),1,.70,.865,"black",mirror=True)
    sw=lambda q0,q1: [(float(X(np.interp(t,[0,.35,.7,1],q0))),float(np.interp(t,[0,.35,.7,1],q1))) for t in np.linspace(0,1,16)]
    for i in range(4):
        P0=smooth_path=sw([566+i*9,570+i*9.6,577+i*10,588+i*9],[.475-.004*i,.37,.24,.085]); loft("gill",[[(x+dx*.9,y+b*math.sin(math.pi*n/15)*.018,z) for dx,y in ((0,.86),(.004,.935),(.022,.950),(.040,.935),(.040,.86))] for n,(x,z) in enumerate(P0) for b in (1,)],"matte",mirror=True,smooth_ang=50)
    rail=[(545,.545),(566,.515),(590,.492),(606,.455),(614,.36),(620,.22),(626,.09)]; t=np.linspace(0,1,40); rx=smooth(np.linspace(0,1,7),[q[0] for q in rail],t); rz=smooth(np.linspace(0,1,7),[q[1] for q in rail],t)
    loft("rail",[[(float(X(a))+n[0]*w,y,z+n[1]*w) for w,y in ((-.02,.86),(-.022,.945),(0,.965),(.022,.945),(.026,.80))] for a,z,n in ((a,z,(math.sin(q),math.cos(q))) for a,z,q in zip(rx,rz,np.clip(np.arctan2(-np.gradient(rz),np.gradient(rx)*P),0,1.5)))],"matte",mirror=True,smooth_ang=60)
    prism("plate_f",np.array([(float(X(a)),z) for a,z in [(551,.075),(552,.225),(566,.215),(590,.075)]]),1,.93,.946,"matte",mirror=True,bevel=.004); both("maker","BUGATTI",.030,float(X(565)),.9475,.125,"paint")
    for i,m in enumerate(("blue2","white","red")): prism("flag",[(float(X(552.5+i*4.6)),.176),(float(X(557.1+i*4.6)),.176),(float(X(557.1+i*4.6)),.200),(float(X(552.5+i*4.6)),.200)],1,.94,.9478,m,mirror=True)
    prism("sill",top([(548,60),(548,113),(620,116),(760,116),(803,114),(803,60)]),2,.062,.082,"matte",mirror=True,bevel=.006)
    loft("sillbox",[[(float(X(x)),.80,.08),(float(X(x)),yo,.08),(float(X(x)),yo-.02,z*.7+.03),(float(X(x)),yo-.10,z),(float(X(x)),.70,z)] for x,yo,z in [(612,.90,.26),(650,.93,.275),(700,.95,.28),(730,.96,.20),(752,.965,.10)]],"matte",mirror=True,bevel=.006)
    prism("floor",top([(470,-62),(545,-100),(800,-100),(912,-70),(912,70),(800,100),(545,100),(470,62)]),2,.06,.10,"black"); 
    for x in (FW,RW): prism("liner",[(x-.40,.60),(x+.40,.60),(x+.40,.64),(x-.40,.64)],2,.1,.5,"black",mirror=True)
    cabin.build(top,seam,TREE)
    # rear: wing, plates, tail
    def foil(xl,xt,y,z,cam=.02,th=.022,tilt=.05,n=14):
        t=np.linspace(0,1,n); c=xt-xl; u=[(xl+c*q,y,z+tilt*q+cam*4*q*(1-q)*-1+th*(2.2*math.sqrt(q)*(1-q)+.12*(1-q))) for q in t]; l=[(xl+c*q,y,z+tilt*q-cam*4*q*(1-q)-th*.25*(2.2*math.sqrt(q)*(1-q))-.003) for q in t[::-1][1:-1]]; return u+l
    ys=np.linspace(0,112,30); loft("wing",[foil(float(X(np.interp(y,[0,42,60,100,112],[912,911,905,886,879]))),float(X(np.interp(y,[0,40,70,105,112],[951,950,943,926,922]))),y*P,float(np.interp(y,[0,48,75,112],[.93,.93,.955,.96]))) for y in ys],"carbon",mirror=True,smooth_ang=45)
    loft("wing_blue",[[(a,b,z+.0012) for a,b,z in foil(float(X(912)),float(X(950.5)),y,.93)[:14]] for y in np.linspace(.035,.20,8)],"paint",close=False,mirror=True)
    pl=[(862,.80),(882,.93),(890,.985),(899,1.005),(926,1.012),(931,.998),(914,.89),(906,.80),(905,.70),(908,.60),(900,.52),(894,.49),(893,.62),(888,.74)]; prism("plate",np.array([(float(X(a)),z) for a,z in pl]),1,.945,.965,"matte",mirror=True,bevel=.006)
    for sg in (-1,1): text("eb1","E",.115,(float(X(908))-.028,sg*.9665,.930),(math.pi/2,0,0 if sg<0 else math.pi),"paint",sx=-1); text("eb2","B",.115,(float(X(908))+.028,sg*.9665,.930),(math.pi/2,0,0 if sg<0 else math.pi),"paint")
    for s in ((890,.45,.76),): bar("wstay",(float(X(905)),.28,.72),(float(X(925)),.44,.94),.07,.012,"carbon",up=(0,1,0))
    tx=lambda y: float(X(np.interp(y,[0,.3,.7,.95],[925,926,918,908])))
    prism("tailwall",[(float(X(900)),-.60),(float(X(908)),-.30),(float(X(908)),.30),(float(X(900)),.60),(float(X(880)),.60),(float(X(880)),-.60)],2,.30,.66,"black")
    def arm(name,p,q,w,m,dx=0,h=.02):
        t=np.linspace(0,1,12); c=[(tx(p[0]+(q[0]-p[0])*s)+dx,p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s) for s in t]; loft(name,[[(x-.05,y,z-w),(x,y,z-w),(x+h,y,z-w*.5),(x+h,y,z+w*.5),(x,y,z+w),(x-.05,y,z+w)] for x,y,z in c],m,mirror=True,bevel=.004)
    arm("arm1",(.17,.600),(.76,.780),.022,"matte"); arm("arm3",(.76,.780),(.95,.705),.022,"matte"); arm("arm2",(.17,.435),(.74,.300),.022,"matte"); arm("arm4",(.74,.300),(.90,.085),.022,"matte")
    arm("tl1",(.205,.618),(.74,.781),.0095,"tail",dx=.021,h=.005); arm("tl2",(.205,.432),(.68,.319),.0095,"tail",dx=.021,h=.005)
    ol=np.array([(.945,.680),(.76,.752),(.225,.588),(.180,.545),(.180,.490),(.225,.455),(.735,.330),(.79,.285),(.905,.085)]); ol=np.concatenate([ol[:1],rounded(ol,.06,8)[8:-8],ol[-1:]]); e=np.r_[0,np.cumsum(np.linalg.norm(np.diff(ol,axis=0),axis=1))]; t=np.linspace(0,e[-1],90); oy,oz=np.interp(t,e,ol[:,0]),np.interp(t,e,ol[:,1]); tube("outline",[(tx(y)+.012,y,z) for y,z in zip(oy,oz)],.0075,"paint",mirror=True)
    loft("throat",[[(tx(y)+.010-d,.60+(y-.60)*k,.52+(z-.52)*k) for y,z in zip(oy,oz)] for d,k in ((0,1),(.10,.93),(.30,.80))],"matte",close=False,mirror=True,smooth_ang=60)
    for a,b in (((1.62,.30,.30),(1.56,.68,.22)),((1.45,.30,.30),(1.50,.68,.22)),((1.62,.30,.50),(1.54,.68,.50)),((1.85,.26,.40),(1.62,.68,.34))): tube("link",[a,b],.013,"rim",mirror=True)
    yb=.108; prism("pod",rounded([(yb-.074,.405),(yb+.074,.405),(yb+.074,.70),(yb-.074,.70)],.072,10),0,float(X(860)),float(X(930.5)),"carbon",mirror=True,bevel=.006)
    for z in (.485,.625):
        Lt=[(.040,-.06),(.058,-.06),(.062,.028),(.058,.034),(.052,.03),(.048,-.05),(.0,-.05)]; aa=np.linspace(0,2*np.pi,48,endpoint=False); loft("exh",[np.stack([np.full(48,float(X(932))+x),yb+r*np.cos(aa),z+r*np.sin(aa)],1) for r,x in Lt[1:6]],"darkm",caps=False,mirror=True); prism("exh_in",np.stack([yb+.05*np.cos(aa),z+.05*np.sin(aa)],1),0,float(X(932))+.002,float(X(932))+.004,"black",mirror=True)
    loft("diffuser",[[(float(X(x)),y,z) for y in np.linspace(-.80,.80,24)] for x,z in ((850,.07),(880,.12),(905,.19),(930,.27))],"matte",close=False,solid=.012)
    loft("diff_top",[[(float(X(x)),y,z-abs(y)**2*.12) for y in np.linspace(-.80,.80,24)] for x,z in ((900,.40),(928,.385),(932,.36),(931,.28))],"matte",close=False,solid=.008)
    for y in (0,.32,.57): prism("dfin_edge",np.array([(float(X(a)),z) for a,z in [(928,.066),(934,.066),(945.5,.16),(940,.30),(936.5,.30),(941,.16)]]),1,y-.0085,y+.0085,"paint",mirror=y>0,bevel=.002)
    for y in (0,.32,.57): prism("dfin",np.array([(float(X(a)),z) for a,z in [(862,.07),(930,.07),(941,.16),(936,.34 if y<.6 else .27),(905,.24)]]),1,y-.006,y+.006,"carbon",mirror=y>0,bevel=.002)
    prism("rain",[(-.03,.27),(.03,.27),(.03,.35),(-.03,.35)],0,float(X(931)),float(X(934)),"black")
    wheel(FW,.30,.968); wheel(RW,.345,.985)
