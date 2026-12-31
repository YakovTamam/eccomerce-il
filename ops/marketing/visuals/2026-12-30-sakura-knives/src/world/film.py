# The bright world of Sakura: one old cherry tree on a morning bank, a stream, a workshop. 1 unit = 1 m.
# python film.py out samples scale still|T,T,.. [tall] : pictures at places (0 to 1) along the flight of the petal, from the tree to the knife
import bpy,math,sys,os,random,time,numpy as np
from mathutils import Vector,Matrix
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
from mathutils import noise as MN
OUT,SPP,K=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]); AT=[float(q) for q in sys.argv[4].split(",")] if sys.argv[4]!="all" else [i/60 for st in(4,2,1) for i in range(0,61,st) if st==4 or i%(st*2)]; TALL="tall" in sys.argv; T0=time.time(); R=np.random.default_rng(5); rnd=random.Random(5)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def link(o,par=None): S.collection.objects.link(o); o.parent=par; return o
def mesh(name,V,F,mat=None,smooth=True,uv=None,normals=None):
    me=bpy.data.meshes.new(name); me.from_pydata(np.asarray(V).tolist(),[],[tuple(int(i) for i in f) for f in F]); 
    if uv is not None:
        l=me.uv_layers.new(name="UV"); ix=np.empty(len(me.loops),"i4"); me.loops.foreach_get("vertex_index",ix); l.data.foreach_set("uv",np.asarray(uv,"f4")[ix].ravel())
    if mat: me.materials.append(mat)
    if smooth and len(me.polygons): me.polygons.foreach_set("use_smooth",np.ones(len(me.polygons),bool))
    me.update(); return link(bpy.data.objects.new(name,me))
class N:
    def __init__(s,name): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes["Principled BSDF"]; s.o=[n for n in s.t.nodes if n.type=="OUTPUT_MATERIAL"][0]
    def add(s,k,inp={},**p):
        n=s.t.nodes.new("ShaderNode"+k)
        for a,b in p.items(): setattr(n,a,b)
        for a,b in inp.items():
            if hasattr(b,"is_output"): s.t.links.new(b,n.inputs[a])
            else: n.inputs[a].default_value=b
        return n
    def set(s,**k):
        for a,b in k.items():
            i=s.b.inputs[a.replace("_"," ")]
            if hasattr(b,"is_output"): s.t.links.new(b,i)
            else: i.default_value=b
        return s
    def ramp(s,v,*st):
        n=s.add("ValToRGB",{0:v}); e=n.color_ramp.elements
        while len(e)<len(st): e.new(.5)
        for q,(p,c) in zip(e,st): q.position=p; q.color=(*c,1)
        return n.outputs[0]
    def noise(s,v,sc,det=3,ro=.55): return s.add("TexNoise",{"Vector":v,"Scale":sc,"Detail":det,"Roughness":ro}).outputs[0]
    def pos(s): return s.add("NewGeometry").outputs["Position"]
    def bump(s,h,d,st=1.): return s.add("Bump",{"Height":h,"Distance":d,"Strength":st}).outputs[0]
    def glow(s,col,f):   # light passes through it
        t=s.add("BsdfTranslucent",{0:col}); m=s.add("MixShader",{0:f,1:s.b.outputs[0],2:t.outputs[0]}); s.t.links.new(m.outputs[0],s.o.inputs[0]); return s
def scatter(name,child,P,Nn=None,sc=None,rot=None):   # many copies through geometry nodes
    me=bpy.data.meshes.new(name); me.from_pydata(np.asarray(P).tolist(),[],[]); n=len(P)
    a=me.attributes.new("sc","FLOAT","POINT"); a.data.foreach_set("value",np.asarray(sc if sc is not None else np.ones(n),"f4"))
    a=me.attributes.new("rt","FLOAT_VECTOR","POINT"); a.data.foreach_set("vector",np.asarray(rot,"f4").ravel())
    o=link(bpy.data.objects.new(name,me)); g=bpy.data.node_groups.new(name,"GeometryNodeTree"); g.interface.new_socket("Geometry",in_out="INPUT",socket_type="NodeSocketGeometry"); g.interface.new_socket("Geometry",in_out="OUTPUT",socket_type="NodeSocketGeometry")
    A=g.nodes.new; i=A("NodeGroupInput"); u=A("NodeGroupOutput"); q=A("GeometryNodeInstanceOnPoints"); L=g.links.new
    s=A("GeometryNodeInputNamedAttribute"); s.data_type="FLOAT"; s.inputs[0].default_value="sc"; r=A("GeometryNodeInputNamedAttribute"); r.data_type="FLOAT_VECTOR"; r.inputs[0].default_value="rt"; e=A("FunctionNodeEulerToRotation")
    c=A("GeometryNodeCollectionInfo"); c.inputs[0].default_value=child; c.inputs[1].default_value=True; c.inputs[2].default_value=True; q.inputs["Pick Instance"].default_value=True
    L(i.outputs[0],q.inputs["Points"]); L(c.outputs[0],q.inputs["Instance"]); L(r.outputs[0],e.inputs[0]); L(e.outputs[0],q.inputs["Rotation"]); L(s.outputs[0],q.inputs["Scale"]); L(q.outputs[0],u.inputs[0]); m=o.modifiers.new("g","NODES"); m.node_group=g; return o
def group(name,obs):
    c=bpy.data.collections.new(name)
    for o in obs: S.collection.objects.unlink(o); c.objects.link(o)
    return c
# ---------------------------------------------------------------- petals and flowers
def petal(n=5,k=6,L=.021,W=.018,cup=.20,curl=.12):
    v=np.linspace(0,1,k); u=np.linspace(-1,1,n); U,Vv=np.meshgrid(u,v); w=W/2*np.interp(Vv,[0,.2,.45,.7,.9,1],[.12,.5,.88,1,.84,.52]); y=Vv*L*(1-.12*np.exp(-(np.abs(U)/.2)**2)*np.clip((Vv-.6)/.4,0,1)-.08*U**2*Vv)
    z=L*(cup*U**2*np.sin(np.pi*Vv**.8)+curl*Vv**2.2); q=np.arange(n*k).reshape(k,n); F=np.stack([q[:-1,:-1],q[:-1,1:],q[1:,1:],q[1:,:-1]],-1).reshape(-1,4); return np.column_stack([(U*w).ravel(),y.ravel(),z.ravel()]),F,np.column_stack([(U.ravel()+1)/2,Vv.ravel()])
pm=N("petal"); rn=pm.add("ObjectInfo").outputs["Random"]; v=pm.add("SeparateXYZ",{0:pm.add("UVMap",uv_map="UV").outputs[0]}).outputs[1]
pc=pm.ramp(v,(0,(.72,.10,.22)),(.16,(.94,.44,.55)),(.45,(.985,.70,.76)),(1,(.99,.85,.88))); pc=pm.add("HueSaturation",{"Saturation":pm.add("MapRange",{0:rn,3:.65,4:1.35}).outputs[0],"Value":pm.add("MapRange",{0:rn,3:1.0,4:.92}).outputs[0],"Color":pc}).outputs[0]
pm.set(Base_Color=pc,Roughness=.55,Specular_IOR_Level=.25).glow(pc,.58); cen=N("centre").set(Base_Color=(.62,.13,.17,1),Roughness=.6); stam=N("stamen").set(Base_Color=(.86,.60,.24,1),Roughness=.6)
def flower(seed,open_=1.):
    r=np.random.default_rng(seed); V=[];F=[];U=[];n=0
    for i in range(5):
        p,f,u=petal(cup=r.uniform(.12,.3),curl=r.uniform(.05,.25)); a=i*math.tau/5+r.uniform(-.08,.08); M=np.array((Matrix.Rotation(a,3,"Z")@Matrix.Rotation(math.radians(r.uniform(12,34)/open_),3,"X"))); p=p@M.T; V.append(p); F.append(f+n); U.append(u); n+=len(p)
    return np.concatenate(V),np.concatenate(F),np.concatenate(U)
def cluster(seed):   # a pompon of a few flowers on short stems, looking outwards
    r=np.random.default_rng(seed); V=[];F=[];U=[];n=0; k=8
    for i in range(k):
        z=1-2*(i+.5)/k*.82; a=i*2.4+r.uniform(-.3,.3); d=Vector((math.cos(a)*math.sqrt(1-z*z),math.sin(a)*math.sqrt(1-z*z),z)); p,f,u=flower(seed*50+i,r.uniform(.6,1.2)); M=np.array((d.to_track_quat("Z","Y")@Matrix.Rotation(r.uniform(0,6),3,"Z").to_quaternion()).to_matrix()); p=p@M.T*r.uniform(.9,1.15)+np.array(d)*r.uniform(.028,.044); V.append(p); F.append(f+n); U.append(u); n+=len(p)
    return mesh(f"cl{seed}",np.concatenate(V),np.concatenate(F),pm.m,uv=np.concatenate(U))
CL=group("clusters",[cluster(i) for i in range(1,7)])
def loose(i): p,f,u=petal(7,8,.024,.021,.12+.05*i,.04+.09*i); p[:,1]-=.011; return mesh(f"lp{i}",p,f,pm.m,uv=u)
LP=group("loose",[loose(i) for i in range(4)])
# ---------------------------------------------------------------- the land
SX=lambda y: 3.2+1.5*np.sin(y*.16+.4)+.05*y   # middle of the stream
def land(x,y):
    x=np.asarray(x,float); y=np.asarray(y,float); d=np.abs(x-SX(y)); h=1.05*np.exp(-(((x+4.6)/5.2)**2+((y-1)/5.5)**2))+.16*np.sin(x*.42+1)*np.cos(y*.31)+.05*np.sin(x*1.7+y*.9)+.03*np.sin(y*2.3-x*.8); h=h+.35*np.clip((x-6)/5,0,1)**1.5+.02*np.clip(y-6,0,60); bank=np.clip((d-.75)/1.2,0,1); bank=bank*bank*(3-2*bank); return h*bank-.42*(1-bank)
g=np.linspace(-1,1,420); gx=np.sign(g)*np.abs(g)**1.6*70; gy=np.linspace(0,1,420)**1.8*110-15; X,Y=np.meshgrid(gx,gy); q=np.arange(X.size).reshape(X.shape); GF=np.stack([q[:-1,:-1],q[:-1,1:],q[1:,1:],q[1:,:-1]],-1).reshape(-1,4)
so=N("soil"); p=so.pos(); so.set(Base_Color=so.ramp(so.noise(p,1.3,5),(.3,(.10,.115,.035)),(.55,(.19,.215,.06)),(.75,(.27,.28,.10))),Roughness=.95,Specular_IOR_Level=.1,Normal=so.bump(so.noise(p,22,4),.03)); mesh("land",np.column_stack([X.ravel(),Y.ravel(),land(X,Y).ravel()]),GF,so.m)
wa=N("water").set(Base_Color=(.045,.075,.07,1),Roughness=.03,Specular_IOR_Level=.7); wp=wa.add("Mapping",{0:wa.pos(),3:(2.4,.8,1)}).outputs[0]; wa.set(Normal=wa.bump(wa.noise(wp,2.2,3),.02,.45)); mesh("water",[(-60,-15,-.16),(60,-15,-.16),(60,90,-.16),(-60,90,-.16)],[(0,1,2,3)],wa.m)
# stones along the stream
st=N("stone"); p=st.pos(); st.set(Base_Color=st.ramp(st.noise(p,3,6,.65),(.3,(.12,.125,.115)),(.6,(.30,.30,.28)),(.8,(.44,.43,.40))),Roughness=.8,Normal=st.bump(st.noise(p,9,5),.03))
def stone(x,y,s,seed):
    r=np.random.default_rng(seed); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=1); o=bpy.context.object; me=o.data; a=np.empty(len(me.vertices)*3); me.vertices.foreach_get("co",a); a=a.reshape(-1,3); d=np.zeros(len(a))
    for i in range(9): n=r.normal(size=3); n/=np.linalg.norm(n); d=np.minimum(d,-(np.clip(a@n-r.uniform(.55,.85),0,1)))+0; a=a-np.clip(a@n-r.uniform(.5,.85),0,1)[:,None]*n*.9
    a=a*np.array([s,s*r.uniform(.6,1),s*r.uniform(.42,.65)]); me.vertices.foreach_set("co",a.ravel()); me.polygons.foreach_set("use_smooth",np.ones(len(me.polygons),bool)); me.materials.append(st.m); o.location=(x,y,float(land(x,y))+s*.06); o.rotation_euler=(0,0,r.uniform(0,6))
for i in range(90):
    y=-11+34*(i/90)**1.15+rnd.uniform(-.4,.4); sd=rnd.choice((-1,1)); stone(float(SX(y))+sd*rnd.uniform(.8,1.7),y,rnd.choice((.12,.16,.2,.28,.4)),i)
# grass
gr=N("grass"); rn=gr.add("ObjectInfo").outputs["Random"]; gc=gr.ramp(rn,(0,(.15,.21,.05)),(.5,(.30,.35,.10)),(1,(.50,.47,.20))); gr.set(Base_Color=gc,Roughness=.6,Specular_IOR_Level=.2).glow(gc,.35)
def tuft(i):
    r=np.random.default_rng(i); V=[];F=[]
    for _ in range(16):
        a,l=r.uniform(0,6.28),r.uniform(.05,.13); b=r.uniform(.1,.7)*l; w=.0022; x0=r.normal(0,.03,2); t=np.array([math.cos(a),math.sin(a)]); s=np.array([-t[1],t[0]])*w; n=len(V)
        for h,k in((0,1),(.5,.8),(.85,.45),(1,.05)): c=x0+t*b*h*h; V+=[(*(c-s*k),l*h),(*(c+s*k),l*h)]
        F+=[(n+j*2,n+j*2+1,n+j*2+3,n+j*2+2) for j in range(3)]
    return mesh(f"tf{i}",V,F,gr.m)
TF=group("tufts",[tuft(i) for i in range(6)])
n=150000; d=R.uniform(0,1,n)**1.25*32+1.2; a=R.uniform(-.80,.80,n); x=np.sin(a)*d+.0; y=-14.2+np.cos(a)*d; ok=(np.abs(x-SX(y))>1.05+.2*R.uniform(size=n)); x,y,d=x[ok],y[ok],d[ok]; scatter("grass",TF,np.column_stack([x,y,land(x,y)-.005]),sc=R.uniform(.6,1.25,len(x))*(1+d*.018),rot=np.column_stack([R.normal(0,.12,len(x)),R.normal(0,.12,len(x)),R.uniform(0,6.28,len(x))]))
# ---------------------------------------------------------------- the tree: grown towards light, an old one with a wide low crown
TX,TY=-4.4,1.2; TZ=float(land(TX,TY))-.15
def grow():
    blobs=[((0,0,5.2),(4.4,4.2,2.3)),((3.9,-.8,4.2),(3.3,3.,1.6)),((-3.9,.5,4.3),(3.2,3.,1.7)),((.8,3.,4.6),(3.6,2.6,1.9)),((1.2,-3.2,3.9),(3.2,2.5,1.4)),((6.4,.2,3.1),(1.9,2.,1.1))]; A=[]
    for c,r in blobs:
        q=R.normal(size=(1500,3)); q/=np.linalg.norm(q,axis=1)[:,None]; q*=R.uniform(.25,1,(1500,1))**(1/2.2); q=q*r+np.array(c); A.append(q[q[:,2]>c[2]-r[2]*.62])
    A=np.concatenate(A); P=[]; par=[]
    def limb(p0,pts):
        i=p0
        for a in pts:
            k=max(1,int(np.linalg.norm(np.array(a)-P[i])/.22)); b=P[i].copy()
            for j in range(1,k+1): P.append(b+(np.array(a)-b)*j/k+R.normal(0,.018,3)); par.append(i); i=len(P)-1
        return i
    P.append(np.array([0,0,0.])); par.append(-1); f=limb(0,[(.10,.03,.5),(-.08,.0,1.0),(.12,-.05,1.55)])
    limb(f,[(.7,-.1,2.0),(1.5,-.35,2.45),(2.6,-.5,2.95),(3.8,-.6,3.25)]); g=limb(f,[(-.2,.1,2.1),(-.05,.25,2.8),(.25,.3,3.5)]); limb(f,[(-.75,.1,1.95),(-1.6,.3,2.6),(-2.7,.4,3.2)]); limb(g,[(.6,1.,3.9)]); limb(f,[(.4,-.8,2.1),(.8,-1.8,2.7),(1.2,-2.7,3.1)])
    D,DI,DK=.17,1.5,.34; alive=np.ones(len(A),bool)
    for it in range(150):
        Q=np.array(P); t=cKDTree(Q); a=A[alive]
        if len(a)<20: break
        d,i=t.query(a,distance_upper_bound=DI); ok=np.isfinite(d); acc={}
        if not ok.any(): break
        v=(a[ok]-Q[i[ok]])/d[ok][:,None]; s=np.zeros_like(Q); np.add.at(s,i[ok],v); new=0
        for j in np.unique(i[ok]):
            u=s[j]; l=np.linalg.norm(u)
            if l<1e-3: continue
            u=u/l+R.normal(0,.22,3)+np.array([0,0,.03]); u/=np.linalg.norm(u); p=Q[j]+u*D
            if t.query(p)[0]<D*.45: continue
            P.append(p); par.append(int(j)); new+=1
        if not new: break
        d,_=cKDTree(np.array(P)).query(A); alive=alive&(d>DK)
    return np.array(P),np.array(par)
P,par=grow(); n=len(P); kids=[[] for _ in range(n)]
for i in range(1,n): kids[par[i]].append(i)
rad=np.zeros(n); E=2.35
for i in range(n-1,-1,-1): rad[i]=(sum(rad[k]**E for k in kids[i]) if kids[i] else .0052**E)**(1/E)
rad=.004+.40*(rad/rad[0])**1.25; h=P[:,2]; rad=rad*(1+.55*np.exp(-h/.28)); print("TREE",n,"nodes",round(time.time()-T0),"s",flush=True)
bk=N("bark"); p=bk.pos(); s=bk.add("Mapping",{0:p,3:(5,5,19)}).outputs[0]; b1=bk.noise(s,1.5,9,.74); b2=bk.noise(p,9,8,.7); bk.set(Base_Color=bk.ramp(b1,(.36,(.022,.014,.012)),(.50,(.085,.060,.050)),(.60,(.16,.125,.105)),(.72,(.30,.26,.23))),Roughness=.85,Specular_IOR_Level=.25,Normal=bk.bump(bk.add("Math",{0:b1,1:b2},operation="ADD").outputs[0],.045,1.))
cu=bpy.data.curves.new("tree","CURVE"); cu.dimensions="3D"; cu.bevel_depth=1; cu.bevel_resolution=3; cu.use_fill_caps=True; done=set(); O=np.array([TX,TY,TZ]); big=max
stack=[0]
while stack:
    i=stack.pop(); ch=[i]
    while kids[ch[-1]]:
        k=sorted(kids[ch[-1]],key=lambda j:-rad[j]); stack+= [(j) for j in k[1:]]; ch.append(k[0])
    a=par[i]; L=([a] if a>=0 else [])+ch
    if len(L)<2: continue
    sp=cu.splines.new("POLY"); sp.points.add(len(L)-1); pp=P[L].copy(); rr=rad[L].copy()
    if a>=0: rr[0]=min(rr[0],rr[1]*1.35)
    if len(L)>4: pp[1:-1]=pp[1:-1]*.5+(pp[:-2]+pp[2:])*.25
    if rr.max()>.055 and len(L)>4:
        w=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(pp,axis=0),axis=1))]); ws=np.arange(0,w[-1],.035); q=CubicSpline(w,pp)(ws); q2=np.interp(ws,w,rr); m=q2>.045; q,q2,ws=q[m],q2[m],ws[m]
        if len(q)>4:
            tn=np.gradient(q,axis=0); tn/=np.linalg.norm(tn,axis=1)[:,None]; n1=np.cross(tn,[.3,1,.15]); n1/=np.linalg.norm(n1,axis=1)[:,None]; n2=np.cross(tn,n1); ns=72; th=np.linspace(0,math.tau,ns,endpoint=False); V=[]
            for c,rd,a1,b1,sg in zip(q,q2,n1,n2,ws):
                for t in th:
                    d=a1*math.cos(t)+b1*math.sin(t); fl=.42*math.exp(-c[2]/.32)*max(0,math.cos(t*5+1+.4*math.sin(t*2)))**1.5 if a<0 else 0; k=Vector((*(d*rd*9),sg*1.7+i*.37)).to_3d() if 0 else Vector((d[0]*rd*8+i*.31,d[1]*rd*8+d[2]*rd*8,sg*1.8)); z=1-abs(MN.noise(k))*2.1; z2=MN.fractal(Vector((d[0]*rd*26,d[1]*rd*26+d[2]*rd*20,sg*11)),.8,2.1,4); V.append(c+d*rd*(1+fl+.13*z-.09+.055*z2)+O)
            q0=np.arange(len(q)*ns).reshape(len(q),ns); q1=np.roll(q0,-1,1); mesh("trunk",V,np.stack([q0[:-1],q1[:-1],q1[1:],q0[1:]],-1).reshape(-1,4),bk.m); rr=np.where(rr>.05,rr*.8,rr)
    sp.points.foreach_set("co",np.column_stack([pp+O,np.ones(len(L))]).ravel()); sp.points.foreach_set("radius",rr.astype("f4")); sp.use_smooth=True
cu.materials.append(bk.m); link(bpy.data.objects.new("tree",cu))
tw=np.where(rad<.030)[0]; tw=tw[par[tw]>=0]; k=30; I=np.repeat(tw,k); f=R.uniform(0,1,len(I))[:,None]; C=P[I]*(1-f)+P[par[I]]*f; off=R.normal(size=(len(I),3)); off/=np.linalg.norm(off,axis=1)[:,None]; C=C+off*R.uniform(.02,.30,(len(I),1))*np.array([1,1,.8]); keep=R.uniform(size=len(I))<np.where(P[I,2]>2.2,1,.5); C=C[keep]
print("CLUSTERS",len(C),flush=True); scatter("bloom",CL,C+O,sc=R.uniform(1.0,1.7,len(C)),rot=R.uniform(0,6.28,(len(C),3)))
# petals on the grass and the water, and in the air
def rain(n,sx,sy,cx,cy): return R.normal(cx,sx,n),R.normal(cy,sy,n)
x,y=rain(120000,4.4,4.4,TX+1.2,TY-1.8); z=np.maximum(land(x,y)+R.uniform(.02,.115,len(x)),-.155); scatter("fallen",LP,np.column_stack([x,y,z]),sc=R.uniform(1.0,1.6,len(x)),rot=np.column_stack([R.normal(0,.35,len(x)),R.normal(0,.35,len(x)),R.uniform(0,6.28,len(x))]))
n=70; d=R.uniform(1.1,4.5,n); a=R.uniform(-.6,.6,n); e=R.uniform(-.2,.42,n); AIR=[scatter("near",LP,np.column_stack([.9+np.sin(a)*d,-14.6+np.cos(a)*d,1.5+e*d]),sc=R.uniform(1.,1.3,n),rot=R.uniform(0,6.28,(n,3)))]
n=1500; x=R.uniform(-10,11,n); y=R.uniform(-11,9,n); z=land(x,y)+R.uniform(.2,5.,n); AIR.append(scatter("air",LP,np.column_stack([x,y,z]),sc=R.uniform(1.2,1.8,n),rot=R.uniform(0,6.28,(n,3))))
# ---------------------------------------------------------------- the workshop
HX,HY,HA=9.6,12.5,math.radians(-24); HZ=float(land(HX,HY)); ho=link(bpy.data.objects.new("house",None)); ho.location=(HX,HY,HZ-.05); ho.rotation_euler=(0,0,HA)
ho=ho
def wood(name,c): m=N(name); q=m.add("TexCoord").outputs["Object"]; w=m.noise(m.add("Mapping",{0:q,3:(9,9,.7)}).outputs[0],2.2,5,.65); m.set(Base_Color=m.ramp(w,(.3,tuple(a*.55 for a in c)),(.7,c)),Roughness=.75,Normal=m.bump(w,.006,.5)); return m.m
wd=wood("timber",(.20,.125,.075)); wl=None; 
def planks(name,c,wid,seam=1):
    m=N(name); q=m.add("TexCoord",object=ho).outputs["Object"]; xyz=m.add("SeparateXYZ",{0:q}); f=m.add("Math",{0:xyz.outputs[1],1:wid},operation="DIVIDE").outputs[0]; fl=m.add("Math",{0:f},operation="FLOOR").outputs[0]; fr=m.add("Math",{0:f},operation="FRACT").outputs[0]
    sh=m.add("CombineXYZ",{0:m.add("Math",{0:fl,1:3.7},operation="MULTIPLY").outputs[0],1:fl,2:0.}).outputs[0]; v=m.add("VectorMath",{0:q,1:sh},operation="ADD").outputs[0]; w1=m.noise(m.add("Mapping",{0:v,3:(1.1,26,26)}).outputs[0],1.6,5,.6); w2=m.noise(m.add("Mapping",{0:v,3:(5,190,190)}).outputs[0],1.,3,.6); w=m.add("Math",{0:m.add("Math",{0:w1,1:.7},operation="MULTIPLY").outputs[0],1:m.add("Math",{0:w2,1:.3},operation="MULTIPLY").outputs[0]},operation="ADD").outputs[0]
    col=m.ramp(w,(.34,tuple(a*.62 for a in c)),(.50,c),(.66,tuple(min(1,a*1.14) for a in c))); e=m.add("Math",{0:fr,1:.018/wid*.2},operation="LESS_THAN").outputs[0]; col=m.add("MixRGB",{0:e,1:col,2:(c[0]*.2,c[1]*.17,c[2]*.14,1)}).outputs[0]; m.set(Base_Color=col,Roughness=.62,Normal=m.bump(w,.0012,.6)); return m.m
pa=N("paper").set(Base_Color=(.90,.87,.80,1),Roughness=.9).glow((.92,.86,.74,1),.55).m; dk=N("inside").set(Base_Color=(.05,.035,.025,1),Roughness=1).m
def box(c,s,m,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=s; o.location=c; o.parent=ho; o.data.materials.append(m)
    if rot: o.rotation_euler=rot
    return o
pl=N("plaster"); pl.set(Base_Color=pl.ramp(pl.noise(pl.pos(),5,6,.7),(.3,(.66,.63,.57)),(.7,(.78,.755,.70))),Roughness=1,Normal=pl.bump(pl.noise(pl.pos(),60,4),.002)); pl=pl.m; W,Dp,Hh=7.2,4.6,2.45; wl=planks("floor",(.52,.42,.31),.19); box((0,0,.42),(W+1.6,Dp+1.8,.10),wl); [box((x,y,.2),(.14,.14,.5),wd) for x in np.linspace(-W/2-.6,W/2+.6,6) for y in(-Dp/2-.7,Dp/2+.6)]
for x in np.linspace(-W/2,W/2,5): [box((x,y,.45+Hh/2),(.15,.15,Hh),wd) for y in(-Dp/2,Dp/2) if not(x==0 and y>0)]
box((0,-Dp/2,.45+Hh),(W+.5,.18,.22),wd); box((0,Dp/2,.45+Hh),(W+.5,.18,.22),wd); box((0,-Dp/2,.45+1.95),(W,.10,.09),wd); box((0,Dp/2,.45+.42),(W,.06,.84),pl); box((0,Dp/2,.45+2.2),(W,.06,.5),pl); box((0,Dp/2-.02,1.31),(3.7,.16,.06),wd); box((0,Dp/2,2.43),(3.7,.14,.09),wd); [box((s*W/2,0,1.6),(.06,Dp,Hh),pl) for s in(-1,1)]
def shoji(cx,cy,w=1.72,h=1.9):
    box((cx,cy,.5+h/2),(w-.02,.012,h),pa); [box((cx+s*(w/2-.03),cy-.012,.5+h/2),(.05,.035,h),wd) for s in(-1,1)]; [box((cx,cy-.012,.5+z),(w,.035,.05),wd) for z in(.03,h-.03)]; [box((cx+(i/5-.5)*w,cy-.012,.5+h/2),(.014,.02,h),wd) for i in range(1,5)]; [box((cx,cy-.012,.5+h*j/8),(w,.02,.014),wd) for j in range(1,8)]
for i,x in enumerate((-2.7,-.9,.9,2.7)):
    if i!=1: shoji(x,-Dp/2+.05)
shoji(-2.4,-Dp/2+.12); [box((x,-Dp/2,.45+2.2),(1.72,.012,.36),pa) for x in(-2.7,-.9,.9,2.7)]
rf=N("thatch"); q=rf.add("TexCoord").outputs["Object"]; w=rf.noise(rf.add("Mapping",{0:q,3:(14,1.2,1.2)}).outputs[0],2,6,.7); rf.set(Base_Color=rf.ramp(w,(.3,(.105,.085,.062)),(.7,(.29,.245,.185))),Roughness=1,Normal=rf.bump(w,.06,1))
def roof():   # a thick thatched roof with soft edges
    nu,nv=90,40; ew,ed=W/2+1.35,Dp/2+1.45; top=5.1; ev=2.75; V=[]
    for lay,t in((0,0),(1,-.34)):
        for j in range(nv+1):
            v=j/nv*2-1; h=1-abs(v)
            for i in range(nu+1):
                u=i/nu*2-1; end=min(1,(1-abs(u))*ew/(1.5)); hh=min(h*1.0,.52+.48*end if abs(u)>.0 else 1); hip=np.clip((1-abs(u))*ew/1.9,0,1); z=ev+(top-ev)*min(h**.92,.18+hip*1.05)*1.0; V.append((u*ew,v*ed,z+t-.10*(1-h)**6))
    n=(nu+1); q=np.arange(n*(nv+1)).reshape(nv+1,n); F=np.stack([q[:-1,:-1],q[:-1,1:],q[1:,1:],q[1:,:-1]],-1).reshape(-1,4); m=q.size; ring=np.concatenate([q[0],q[1:,-1],q[-1,::-1][1:],q[::-1,0][1:-1]]); r2=np.roll(ring,-1); side=np.column_stack([ring,ring+m,r2+m,r2]); o=mesh("roof",V,np.concatenate([F,F[:,::-1]+m,side]),rf.m); o.parent=ho; mo=o.modifiers.new("s","SUBSURF"); mo.levels=mo.render_levels=1
    box((0,0,top+.02),(ew*1.25,.42,.24),wd)
box((0,0,2.93),(W,Dp,.05),wl); [box((x,0,2.84),(.17,Dp,.2),wd) for x in np.linspace(-W/2,W/2,5)]; [box((x,Dp/2,1.87),(.10,.10,1.06),wd) for x in(-1.8,-.02+1.82)]
def shoji2(cx,cy,w,z0,h,nx=4,ny=5,side=0):
    def b(dx,dy,z,sx,sy,sz,m): box((cx+dx,cy+dy,z),(sx,sy,sz),m) if not side else box((cx+dy,cy+dx,z),(sy,sx,sz),m)
    b(0,0,z0+h/2,w,.010,h,pa); [b((i/nx-.5)*w,-.014*(side or 1),z0+h/2,.016 if 0<i<nx else .045,.022,h,wd) for i in range(nx+1)]; [b(0,-.014*(side or 1),z0+h*j/ny,w,.022,.016 if 0<j<ny else .045,wd) for j in range(ny+1)]
for x in(-2.7,2.7): shoji2(x,Dp/2,1.7,1.33,1.07)
for y in(-1.1,1.1): shoji2(-W/2+.05,y,1.9,1.25,1.2,5,5,-1)
bw=planks("bench",(.60,.49,.365),.285); dw=wood("dark",(.085,.05,.032)); BZ=1.17; box((0,1.72,BZ-.04),(3.5,.86,.08),bw); [box((x,y,.8),(.10,.10,.68),bw) for x in(-1.6,1.6) for y in(1.38,2.05)]; box((0,1.42,.75),(3.1,.05,.12),bw)
def lathe(prof,c,m,n=40,rot=None):
    t=np.linspace(0,math.tau,n,endpoint=False); V=[(a*math.cos(q),a*math.sin(q),z) for a,z in prof for q in t]; k=np.arange(len(prof)*n).reshape(-1,n); k1=np.roll(k,-1,1); o=mesh("lathe",V,np.stack([k[:-1],k1[:-1],k1[1:],k[1:]],-1).reshape(-1,4),m); o.parent=ho; o.location=c
    if rot: o.rotation_euler=rot
    return o
cer=[N("cer%d"%i).set(Base_Color=(*c,1),Roughness=.35).m for i,c in enumerate(((.55,.50,.42),(.10,.14,.17),(.32,.17,.11),(.72,.70,.64)))]; iron=N("iron").set(Base_Color=(.05,.05,.055,1),Metallic=.9,Roughness=.55).m; stw=N("whet").set(Base_Color=(.46,.37,.27,1),Roughness=.95).m; st2=N("whet2").set(Base_Color=(.26,.29,.30,1),Roughness=.95).m
bowl=lambda x,y,z,s,m: lathe([(a*s,b*s) for a,b in((0,.02),(.35,0),(.40,.05),(.75,.28),(1,.72),(.96,.73),(.70,.33),(.3,.12),(0,.11))],(x,y,z),m)
vase=lambda x,y,z,s,m: lathe([(a*s,b*s) for a,b in((0,0),(.42,0),(.62,.35),(.66,.8),(.45,1.25),(.24,1.5),(.27,1.72),(.22,1.7),(.2,1.5),(0,1.4))],(x,y,z),m)
box((-.98,1.62,BZ+.02),(.34,.13,.04),dw); box((-.98,1.62,BZ+.065),(.25,.085,.05),stw); box((-1.42,1.80,BZ+.02),(.34,.13,.04),dw); box((-1.42,1.80,BZ+.065),(.25,.085,.05),st2)
lathe([(0,.02),(.115,0),(.125,.20),(.112,.20),(.105,.03),(0,.03)],(-1.32,1.45,BZ),bw); [lathe([(.1235+.002*0,z),(.1265,z+.004),(.1235,z+.02)],(-1.32,1.45,BZ),iron) for z in(.03,.15)]
bowl(1.02,1.62,BZ,.085,cer[3]); bowl(1.28,1.85,BZ,.11,cer[1]); vase(1.52,1.93,BZ,.10,cer[0])
# a flowering twig in the vase
q=bpy.data.curves.new("twig","CURVE"); q.dimensions="3D"; q.bevel_depth=.005; k=q.splines.new("POLY"); k.points.add(9); TWP=[np.array([1.52-.10*t-.38*t*t,1.93-.05*t,BZ+.15+.62*t]) for t in np.linspace(0,1,10)]
for a,b in zip(k.points,TWP): a.co=(*b,1); a.radius=1
q.materials.append(bk.m); link(bpy.data.objects.new("twig",q),ho); tp=np.concatenate([np.array(b)+R.normal(0,.035,(5,3)) for b in TWP[3:]]); o=scatter("twf",CL,tp,sc=R.uniform(.7,1.,len(tp)),rot=R.uniform(0,6.28,(len(tp),3))); o.parent=ho
[box((W/2-.18,y,z),(.30,2.6,.035),dw) for y in(0.6,) for z in(1.45,1.95,2.4)]
for i in range(15):
    y=-.55+(i%5)*.52+rnd.uniform(-.06,.06); z=(1.47,1.97,2.42)[i//5]; (bowl if i%3 else vase)(W/2-.2,y,z,rnd.uniform(.075,.12),cer[(i*7)%4])
for i in range(7):   # hammers and tongs on the back wall, over the window and at its side
    x=2.02+.21*i; ln=rnd.uniform(.26,.36); box((x,Dp/2-.07,2.05-ln/2),(.028,.028,ln),bw) if i<0 else None
for i in range(6):
    y=-1.9+.30*i; ln=rnd.uniform(.30,.42); box((W/2-.07,y-0,2.1-ln/2),(.03,.03,ln),bw) if i<2 else None
rail=[box((-2.72,Dp/2-.08,2.50),(1.5,.04,.05),dw)]
for i in range(6):
    x=-3.32+.24*i; ln=(.40,.34,.44,.30,.38,.33)[i]; box((x,Dp/2-.10,2.44-ln/2),(.026,.026,ln),bw); box((x,Dp/2-.10,2.44-ln),((.11,.13,.09,.14,.10,.12)[i],.05,.05),iron)
box((-2.6,-.2,.72),(.95,.95,.5),N("clay").set(Base_Color=(.36,.27,.20,1),Roughness=1).m); box((-2.6,-.2,.985),(.62,.62,.03),iron); em=N("ember"); em.set(Base_Color=(.02,.01,.01,1),Emission_Color=(1,.22,.04,1),Emission_Strength=em.add("MapRange",{0:em.noise(em.pos(),16,4),1:.48,2:.66,3:0,4:14}).outputs[0]); box((-2.6,-.2,1.0),(.52,.52,.03),em.m)
lathe([(0,0),(.20,0),(.21,.42),(.19,.44),(0,.44)],(-1.55,-.55,.47),bw); box((-1.55,-.55,.97),(.36,.15,.12),iron); box((-1.55,-.55,1.05),(.42,.17,.05),iron)
x,y=R.uniform(-1.6,.4,120),-2.2+np.abs(R.normal(0,.9,120)); o=scatter("inside",LP,np.column_stack([x,y,np.full(120,.485)]),sc=R.uniform(1.,1.5,120),rot=np.column_stack([R.normal(0,.2,120),R.normal(0,.2,120),R.uniform(0,6.28,120)])); o.parent=ho
# the knife stands on its spine in a small rest, edge up, tip to the left
with bpy.data.libraries.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),"knife.blend")) as (a,b): b.objects=[n for n in a.objects]
KB=[o for o in b.objects if o.name.startswith("knife")][0]; [S.collection.objects.link(o) for o in b.objects]; vb=np.array([v.co for v in [o for o in b.objects if o.name.startswith("blade")][0].data.vertices])*.01; top=vb[:,1].max(); low=vb[:,1].min(); KC=np.array([.05,1.52,BZ+.088]); KB.parent=ho; KB.matrix_basis=Matrix.Translation(KC+np.array([.075,0,top]))@Matrix.Rotation(math.pi,4,"Z")@Matrix.Rotation(-math.pi/2,4,"X")@Matrix.Scale(.01,4); EDGE=KC[2]+top-low; print("EDGE",EDGE,"blade",vb.min(0),vb.max(0))
for m in {x for o in b.objects if o.type=="MESH" for x in o.data.materials}:
    for q in m.node_tree.nodes:
        if q.type=="BUMP": q.inputs["Distance"].default_value*=.01
        if q.type in("TEX_NOISE","MAPPING"): print("KM",m.name,q.type,[l.from_node.type+"."+l.from_socket.name for l in q.inputs["Vector"].links])
L=bpy.data.lights.new("card","AREA"); L.shape="RECTANGLE"; L.size=2.6; L.size_y=.9; L.energy=46; L.color=(1,.97,.95); o=link(bpy.data.objects.new("card",L),ho); o.location=(-.5,-.9,2.15); o.rotation_euler=(Vector((-.5,-.9,2.15))-Vector((0,1.5,1.3))).to_track_quat("Z","Y").to_euler(); o.visible_camera=False; kc=bpy.data.collections.new("knifeonly"); [kc.objects.link(x) for x in b.objects if x.type=="MESH"]; o.light_linking.receiver_collection=kc
for dx in(-.10,.02): box((KC[0]+dx-.0,KC[1]-.011,KC[2]-.030),(.013,.010,.075),dw); box((KC[0]+dx,KC[1]+.011,KC[2]-.028),(.013,.010,.075),dw)
box((KC[0]-.04,KC[1],KC[2]-.077),(.20,.06,.022),dw)
L=bpy.data.lights.new("beam","AREA"); L.energy=4; L.color=(1,.90,.78); L.size=.22; L.spread=math.radians(50); o=link(bpy.data.objects.new("beam",L),ho); o.location=(-1.9,1.95,2.55); o.rotation_euler=(Vector((-1.9,1.95,2.55))-Vector((.05,1.5,1.3))).to_track_quat("Z","Y").to_euler()
roof(); L=bpy.data.lights.new("in","AREA"); L.energy=55; L.color=(1,.90,.78); L.size=2.5; o=link(bpy.data.objects.new("in",L),ho); o.location=(-.6,.6,2.6)
# ---------------------------------------------------------------- hills, far trees in bloom
hl=N("hill"); p=hl.pos(); hl.set(Base_Color=hl.ramp(hl.noise(p,.16,6,.7),(.35,(.05,.085,.045)),(.55,(.10,.135,.06)),(.68,(.42,.26,.27))),Roughness=1,Specular_IOR_Level=0)
for d,h,s in((60,10,1),(105,22,2),(170,42,3)):
    nx,nz=700,30; x=np.linspace(-d*1.5,d*1.5,nx); r=np.random.default_rng(s); y=sum(r.uniform(.4,1)*np.sin(x/d*f*3+r.uniform(0,6))/f for f in(1,2,3,5)); y=(y-y.min())/(np.ptp(y)); top=h*(.35+.65*y)+sum(np.abs(np.sin(x*f+r.uniform(0,6)))*a for f,a in((.9,.5),(1.7,.4),(3.1,.25)))*d/90
    V=[(a,d+(1-k/(nz-1))*-d*.25,-1+(t+1)*math.sin(k/(nz-1)*math.pi/2)+.0*a) for k in range(nz) for a,t in zip(x,top)]; q=np.arange(nx*nz).reshape(nz,nx); mesh("hill",V,np.stack([q[:-1,:-1],q[:-1,1:],q[1:,1:],q[1:,:-1]],-1).reshape(-1,4),hl.m)
for i,(x,y,s) in enumerate(((14.6,23,.95),(-17,27,1.0),(-10,36,1.2),(-3,46,1.1),(2.5,35,.9),(20,31,1.1),(28,40,1.3),(-25,34,1.2),(13,46,1.3),(-34,46,1.4),(7,56,1.3))):   # soft pink trees far away
    r=np.random.default_rng(i); n=9000; c=r.normal(size=(16,3))*[2.5,2.,.75]+[0,0,3.7]; q=r.normal(size=(n,3)); q/=np.linalg.norm(q,axis=1)[:,None]; q=q*r.uniform(.6,1,(n,1))*[1.7,1.7,1.1]+c[r.integers(0,16,n)]; scatter(f"far{i}",CL,q*s+[x,y,float(land(x,y))],sc=np.full(n,3.4*s),rot=r.uniform(0,6.28,(n,3))); bpy.ops.mesh.primitive_cone_add(radius1=.3*s,radius2=.12*s,depth=2.6*s,location=(x,y,float(land(x,y))+1.2*s)); bpy.context.object.data.materials.append(bk.m)
# ---------------------------------------------------------------- light, air, camera
SUN=Vector((-.62,.70,.40)).normalized()
AG=bpy.data.node_groups.new("air","ShaderNodeTree"); AG.interface.new_socket("Dir",in_out="INPUT",socket_type="NodeSocketVector"); AG.interface.new_socket("Color",in_out="OUTPUT",socket_type="NodeSocketColor"); AG.interface.new_socket("Sky",in_out="OUTPUT",socket_type="NodeSocketColor")
def ag():
    A=AG.nodes.new; L=AG.links.new; i=A("NodeGroupInput"); o=A("NodeGroupOutput"); d=A("ShaderNodeVectorMath"); d.operation="DOT_PRODUCT"; d.inputs[1].default_value=Vector((-.70,.68,.22)).normalized(); L(i.outputs[0],d.inputs[0]); m=A("ShaderNodeMapRange"); m.interpolation_type="SMOOTHERSTEP"; m.inputs[1].default_value=.45; m.inputs[2].default_value=1.02; L(d.outputs["Value"],m.inputs[0])
    z=A("ShaderNodeSeparateXYZ"); L(i.outputs[0],z.inputs[0]); u=A("ShaderNodeMapRange"); u.interpolation_type="SMOOTHSTEP"; u.inputs[1].default_value=.02; u.inputs[2].default_value=.52; L(z.outputs[2],u.inputs[0])
    def mix(f,a,b):
        x=A("ShaderNodeMixRGB"); L(f,x.inputs[0])
        for k,v in((1,a),(2,b)):
            if hasattr(v,"is_output"): L(v,x.inputs[k])
            else: x.inputs[k].default_value=(*v,1)
        return x.outputs[0]
    a=mix(m.outputs[0],(.93,.90,.86),(1.25,1.06,.90)); b=mix(m.outputs[0],(.70,.83,.95),(1.30,1.12,.96)); L(a,o.inputs[0]); L(mix(u.outputs[0],a,b),o.inputs[1])
ag()
for m in bpy.data.materials:
    if not m.node_tree: continue
    t=m.node_tree; o=[n for n in t.nodes if n.type=="OUTPUT_MATERIAL"][0]
    if not o.inputs[0].links: continue
    src=o.inputs[0].links[0].from_socket; A=t.nodes.new; L=t.links.new; lp=A("ShaderNodeLightPath"); g=A("ShaderNodeNewGeometry"); ng=A("ShaderNodeVectorMath"); ng.operation="SCALE"; ng.inputs["Scale"].default_value=-1; L(g.outputs["Incoming"],ng.inputs[0]); q=A("ShaderNodeGroup"); q.node_tree=AG; L(ng.outputs[0],q.inputs[0]); e=A("ShaderNodeEmission"); L(q.outputs[0],e.inputs[0])
    def M(op,a,b=0.):
        x=A("ShaderNodeMath"); x.operation=op
        for k,v in enumerate((a,b)):
            if hasattr(v,"is_output"): L(v,x.inputs[k])
            else: x.inputs[k].default_value=v
        return x.outputs[0]
    near=A("ShaderNodeValue"); near.name="near"; near.outputs[0].default_value=14; k=M("MULTIPLY",M("MAXIMUM",M("SUBTRACT",lp.outputs["Ray Length"],near.outputs[0]),0),-1/62); f=M("MULTIPLY",M("MINIMUM",M("SUBTRACT",1,M("EXPONENT",k)),.95),lp.outputs["Is Camera Ray"]); x=A("ShaderNodeMixShader"); L(f,x.inputs[0]); L(src,x.inputs[1]); L(e.outputs[0],x.inputs[2]); L(x.outputs[0],o.inputs[0])
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; t=w.node_tree; A=t.nodes.new; bg=t.nodes["Background"]; tc=A("ShaderNodeTexCoord"); dt=A("ShaderNodeVectorMath"); dt.operation="DOT_PRODUCT"; dt.inputs[1].default_value=SUN; nz=A("ShaderNodeVectorMath"); nz.operation="NORMALIZE"; t.links.new(tc.outputs["Generated"],nz.inputs[0]); t.links.new(nz.outputs[0],dt.inputs[0]); rm=A("ShaderNodeValToRGB"); e=rm.color_ramp.elements; e.new(.8)
for q,(p,c) in zip(sorted(e,key=lambda q:q.position),((0,(.60,.72,.82)),(.55,(.86,.88,.88)),(1,(1.25,1.10,.95)))): q.position=p; q.color=(*c,1)
t.links.new(dt.outputs["Value"],rm.inputs[0]); t.links.new(rm.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.2; b2=A("ShaderNodeBackground"); q=A("ShaderNodeGroup"); q.node_tree=AG; t.links.new(nz.outputs[0],q.inputs[0]); t.links.new(q.outputs[1],b2.inputs[0]); lp=A("ShaderNodeLightPath"); x=A("ShaderNodeMixShader"); t.links.new(lp.outputs["Is Camera Ray"],x.inputs[0]); t.links.new(bg.outputs[0],x.inputs[1]); t.links.new(b2.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],[n for n in t.nodes if n.type=="OUTPUT_WORLD"][0].inputs[0])
s=bpy.data.lights.new("sun","SUN"); s.energy=5.2; s.color=(1,.87,.70); s.angle=math.radians(1.6); o=link(bpy.data.objects.new("sun",s)); o.rotation_euler=SUN.to_track_quat("Z","Y").to_euler()
cd=bpy.data.cameras.new("c"); cd.sensor_width=36; cam=link(bpy.data.objects.new("c",cd)); S.camera=cam; cd.clip_end=500; cd.clip_start=.02; cd.dof.use_dof=True
HM=Matrix.Translation((HX,HY,HZ-.05))@Matrix.Rotation(HA,4,"Z"); W3=lambda x,y,z: tuple(HM@Vector((x,y,z))); KP=(KC[0]-.03,KC[1],EDGE-.012)
#      time, camera, looks at, focus distance, f-stop, lens
PATH=[(0.00,(.90,-14.6,1.50),(-.1,2,3.35),15.5,1.6,27),(.10,(.98,-13.0,1.62),(.25,2,3.2),14,1.6,27),(.24,(1.55,-7.6,2.25),(2.6,3.5,2.75),10,1.6,27),(.38,(2.75,-2.4,1.62),(5.2,8,1.55),11,1.6,27),(.50,(3.75,2.0,1.02),W3(-.75,-2.0,1.35),9.,1.6,27),(.62,(5.35,5.9,1.12),W3(-.6,-1.2,1.45),5.5,1.8,27),(.74,W3(-.78,-2.75,1.52),W3(-.25,1.5,1.40),3.6,2.,27),(.85,W3(-.42,-.85,1.52),W3(-.02,1.5,1.36),2.2,2.4,28),(.94,W3(-.03,.62,1.44),W3(KP[0],KP[1],KP[2]),.92,3.2,31),(1.0,W3(KP[0]+.0,KP[1]-.50,EDGE+.035),W3(*KP),.50,3.2,34)]
PT=np.array([p[0] for p in PATH]); CP=CubicSpline(PT,np.array([p[1] for p in PATH]),bc_type="clamped"); CL_=CubicSpline(PT,np.array([p[2] for p in PATH]),bc_type="clamped"); CF=lambda t,k: float(np.exp(np.interp(t,PT,np.log([p[k] for p in PATH]))))
def pose(t):
    a=Vector(CP(t)); b=Vector(CL_(t)); a.z=max(a.z,.35); cam.location=a; cam.rotation_euler=(b-a).to_track_quat("-Z","Y").to_euler(); cd.dof.focus_distance=CF(t,3); cd.dof.aperture_fstop=CF(t,4); cd.lens=CF(t,5); cd.sensor_fit="HORIZONTAL"
    if TALL:
        k=[0,.10,.24,.38,.5,.62,.74,.85,.94,1]; cd.lens=float(np.interp(t,k,[37,37,38,41,46,46,42,42,46,47])); b=b+Vector([float(np.interp(t,k,q)) for q in([-2.5,-2.3,-1.2,-.3,0,0,0,0,0,0],[0]*10,[.75,.7,.45,.35,.3,.1,.05,.02,0,0])]); cam.rotation_euler=(b-a).to_track_quat("-Z","Y").to_euler()
    n=14*min(1,1.4-t)
    for m in bpy.data.materials:
        if m.node_tree and "near" in m.node_tree.nodes: m.node_tree.nodes["near"].outputs[0].default_value=n
S.render.engine="CYCLES"; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"; c.max_bounces=10; c.diffuse_bounces=6; c.transmission_bounces=8; c.transparent_max_bounces=4; c.sample_clamp_indirect=4; S.render.use_persistent_data=True; S.render.resolution_x,S.render.resolution_y=(int(1080*K),int(1920*K)) if TALL else (int(1920*K),int(1080*K)); S.view_settings.view_transform="Raw"
V=S.view_layers[0]; V.use_pass_z=True
D=os.path.abspath(OUT)+"/"; os.makedirs(D,exist_ok=True); S.render.use_compositing=True; S.render.compositor_device="CPU"; t=bpy.data.node_groups.new("c","CompositorNodeTree"); S.compositing_node_group=t; Q=t.nodes.new("CompositorNodeRLayers"); O=t.nodes.new("CompositorNodeOutputFile"); O.format.media_type="IMAGE"; O.format.file_format="OPEN_EXR"; O.format.color_depth="16"; O.directory=D; O.file_name=""; bpy.context.view_layer.update()
O.file_output_items.new("RGBA","img"); O.file_output_items.new("FLOAT","z"); t.links.new(Q.outputs["Image"],O.inputs["img"]); t.links.new(Q.outputs["Depth"],O.inputs["z"])
print("BUILT",round(time.time()-T0),flush=True); 
for o in AIR: o.hide_render=True   # petals in the air are drawn live by the page
import json
def cams(ts):
    out=[]
    for f in ts: pose(f); bpy.context.view_layer.update(); out.append([round(v,6) for r in cam.matrix_world for v in r][:12]+[round(cd.lens,4)])
    return out
json.dump({"tall":TALL,"n":240,"cam":cams([i/240 for i in range(241)]),"house":[round(v,6) for r in HM for v in r][:12],"edge":[float(KC[0]),float(KC[1]),float(EDGE)],"bench":float(BZ)},open(D+"cams.json","w"))
for f in AT:
    n=f"{round(f*1000):04d}_"
    if os.path.exists(D+n+"done"): continue
    pose(f); O.file_name=n; t1=time.time(); bpy.ops.render.render(); open(D+n+"done","w").close(); print("RENDERED",f,round(time.time()-t1),flush=True)

