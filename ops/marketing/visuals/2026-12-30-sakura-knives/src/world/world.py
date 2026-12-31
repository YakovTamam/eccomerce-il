# The bright world of Sakura: one old cherry tree on a morning bank, a stream, a workshop. 1 unit = 1 m.
# python world.py out.exr samples scale [tree]
import bpy,math,sys,os,random,time,numpy as np
from mathutils import Vector,Matrix
from scipy.spatial import cKDTree
OUT,SPP,K=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]); T0=time.time(); R=np.random.default_rng(5); rnd=random.Random(5)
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
bk=N("bark"); p=bk.pos(); s=bk.add("Mapping",{0:p,3:(5,5,16)}).outputs[0]; b1=bk.noise(s,1.1,7,.7); b2=bk.noise(p,3.2,5,.6); bk.set(Base_Color=bk.ramp(b1,(.32,(.020,.014,.012)),(.52,(.075,.055,.047)),(.72,(.19,.155,.135))),Roughness=.85,Specular_IOR_Level=.25,Normal=bk.bump(bk.add("Math",{0:b1,1:b2},operation="ADD").outputs[0],.07,.9))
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
def wood(name,c): m=N(name); q=m.add("TexCoord").outputs["Object"]; w=m.noise(m.add("Mapping",{0:q,3:(9,9,.7)}).outputs[0],2.2,5,.65); m.set(Base_Color=m.ramp(w,(.3,tuple(a*.55 for a in c)),(.7,c)),Roughness=.75,Normal=m.bump(w,.006,.5)); return m.m
wd=wood("timber",(.20,.125,.075)); wl=wood("floor",(.42,.29,.18)); pa=N("paper").set(Base_Color=(.90,.87,.80,1),Roughness=.9).glow((.92,.86,.74,1),.55).m; dk=N("inside").set(Base_Color=(.05,.035,.025,1),Roughness=1).m
def box(c,s,m,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=s; o.location=c; o.parent=ho; o.data.materials.append(m)
    if rot: o.rotation_euler=rot
    return o
W,Dp,Hh=7.2,4.6,2.45; box((0,0,.42),(W+1.6,Dp+1.8,.10),wl); [box((x,y,.2),(.14,.14,.5),wd) for x in np.linspace(-W/2-.6,W/2+.6,6) for y in(-Dp/2-.7,Dp/2+.6)]
for x in np.linspace(-W/2,W/2,5): [box((x,y,.45+Hh/2),(.15,.15,Hh),wd) for y in(-Dp/2,Dp/2)]
box((0,-Dp/2,.45+Hh),(W+.5,.18,.22),wd); box((0,Dp/2,.45+Hh),(W+.5,.18,.22),wd); box((0,-Dp/2,.45+1.95),(W,.10,.09),wd); box((0,Dp/2,1.6),(W,.05,Hh),dk); [box((s*W/2,0,1.6),(.06,Dp,Hh),wl) for s in(-1,1)]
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
roof(); L=bpy.data.lights.new("in","AREA"); L.energy=130; L.color=(1,.66,.36); L.size=2.5; o=link(bpy.data.objects.new("in",L),ho); o.location=(-.6,.6,2.6)
# ---------------------------------------------------------------- hills, far trees in bloom
hl=N("hill"); p=hl.pos(); hl.set(Base_Color=hl.ramp(hl.noise(p,.16,6,.7),(.35,(.05,.085,.045)),(.55,(.10,.135,.06)),(.68,(.42,.26,.27))),Roughness=1,Specular_IOR_Level=0)
for d,h,s in((60,10,1),(105,22,2),(170,42,3)):
    nx,nz=700,30; x=np.linspace(-d*1.5,d*1.5,nx); r=np.random.default_rng(s); y=sum(r.uniform(.4,1)*np.sin(x/d*f*3+r.uniform(0,6))/f for f in(1,2,3,5)); y=(y-y.min())/(np.ptp(y)); top=h*(.35+.65*y)+sum(np.abs(np.sin(x*f+r.uniform(0,6)))*a for f,a in((.9,.5),(1.7,.4),(3.1,.25)))*d/90
    V=[(a,d+(1-k/(nz-1))*-d*.25,-1+(t+1)*math.sin(k/(nz-1)*math.pi/2)+.0*a) for k in range(nz) for a,t in zip(x,top)]; q=np.arange(nx*nz).reshape(nz,nx); mesh("hill",V,np.stack([q[:-1,:-1],q[:-1,1:],q[1:,1:],q[1:,:-1]],-1).reshape(-1,4),hl.m)
for i,(x,y,s) in enumerate(((-17,27,1.0),(-10,36,1.2),(-3,46,1.1),(2.5,35,.9),(20,31,1.1),(28,40,1.3),(-25,34,1.2),(13,46,1.3),(-34,46,1.4),(7,56,1.3))):   # soft pink trees far away
    r=np.random.default_rng(i); n=9000; c=r.normal(size=(16,3))*[2.5,2.,.75]+[0,0,3.7]; q=r.normal(size=(n,3)); q/=np.linalg.norm(q,axis=1)[:,None]; q=q*r.uniform(.6,1,(n,1))*[1.7,1.7,1.1]+c[r.integers(0,16,n)]; scatter(f"far{i}",CL,q*s+[x,y,float(land(x,y))],sc=np.full(n,3.4*s),rot=r.uniform(0,6.28,(n,3))); bpy.ops.mesh.primitive_cone_add(radius1=.3*s,radius2=.12*s,depth=2.6*s,location=(x,y,float(land(x,y))+1.2*s)); bpy.context.object.data.materials.append(bk.m)
# ---------------------------------------------------------------- light, air, camera
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; t=w.node_tree; A=t.nodes.new; bg=t.nodes["Background"]; tc=A("ShaderNodeTexCoord"); SUN=Vector((-.62,.70,.40)).normalized(); dt=A("ShaderNodeVectorMath"); dt.operation="DOT_PRODUCT"; dt.inputs[1].default_value=SUN; nz=A("ShaderNodeVectorMath"); nz.operation="NORMALIZE"; t.links.new(tc.outputs["Generated"],nz.inputs[0]); t.links.new(nz.outputs[0],dt.inputs[0]); rm=A("ShaderNodeValToRGB"); e=rm.color_ramp.elements; e.new(.8)
for q,(p,c) in zip(sorted(e,key=lambda q:q.position),((0,(.60,.72,.82)),(.55,(.86,.88,.88)),(1,(1.25,1.10,.95)))): q.position=p; q.color=(*c,1)
t.links.new(dt.outputs["Value"],rm.inputs[0]); t.links.new(rm.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.2
s=bpy.data.lights.new("sun","SUN"); s.energy=5.2; s.color=(1,.87,.70); s.angle=math.radians(1.6); o=link(bpy.data.objects.new("sun",s)); o.rotation_euler=SUN.to_track_quat("Z","Y").to_euler()
cd=bpy.data.cameras.new("c"); cd.lens=27; cd.sensor_width=36; cam=link(bpy.data.objects.new("c",cd)); S.camera=cam; cp=Vector((.9,-14.6,1.5)); cam.location=cp; cam.rotation_euler=(Vector((-.1,2,3.35))-cp).to_track_quat("-Z","Y").to_euler(); cd.dof.use_dof=True; cd.dof.focus_distance=15.5; cd.dof.aperture_fstop=1.6; cd.clip_end=500
S.render.engine="CYCLES"; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"; c.max_bounces=10; c.diffuse_bounces=6; c.transmission_bounces=8; c.transparent_max_bounces=4; c.sample_clamp_indirect=4; S.render.use_persistent_data=False; S.render.resolution_x,S.render.resolution_y=int(1920*K),int(1080*K); S.view_settings.view_transform="Raw"
S.render.film_transparent=True; V=S.view_layers[0]; V.use_pass_mist=True; ca=bpy.data.collections.new("airc"); S.collection.children.link(ca); cw=bpy.data.collections.new("land"); S.collection.children.link(cw)   # flying petals apart, so the haze does not touch them
for o in list(S.collection.objects): S.collection.objects.unlink(o); (ca if o in AIR else cw).objects.link(o)
V2=S.view_layers.new("air"); V.layer_collection.children["airc"].exclude=True; V2.layer_collection.children["land"].holdout=True; w.mist_settings.start=14; w.mist_settings.depth=600; w.mist_settings.falloff="LINEAR"
D=os.path.abspath(OUT)+"/"; os.makedirs(D,exist_ok=True); S.render.use_compositing=True; S.render.compositor_device="CPU"; t=bpy.data.node_groups.new("c","CompositorNodeTree"); S.compositing_node_group=t; Q=t.nodes.new("CompositorNodeRLayers"); O=t.nodes.new("CompositorNodeOutputFile"); O.format.media_type="IMAGE"; O.format.file_format="OPEN_EXR"; O.format.color_depth="16"; O.directory=D; O.file_name=""; bpy.context.view_layer.update()
O.file_output_items.new("RGBA","img"); O.file_output_items.new("FLOAT","mist"); O.file_output_items.new("FLOAT","alpha"); O.file_output_items.new("RGBA","air"); O.file_output_items.new("FLOAT","aira"); Q2=t.nodes.new("CompositorNodeRLayers"); Q2.layer="air"; t.links.new(Q.outputs["Alpha"],O.inputs["alpha"]); t.links.new(Q2.outputs["Image"],O.inputs["air"]); t.links.new(Q2.outputs["Alpha"],O.inputs["aira"]); t.links.new(Q.outputs["Image"],O.inputs["img"]); t.links.new(Q.outputs["Mist"],O.inputs["mist"])
print("BUILT",round(time.time()-T0),flush=True); bpy.ops.render.render(); print("RENDERED",round(time.time()-T0),flush=True)
