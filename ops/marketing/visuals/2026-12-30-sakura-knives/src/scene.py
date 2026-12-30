# Knife on the burnt-wood table. 1 unit = 1 cm. python scene.py out.exr samples scale [view]
import bpy,math,sys,os,random,time,numpy as np
from mathutils import Vector,Matrix
from tex import SP,ED,X0,X1,Y0,Y1
OUT,SPP,K=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]); VIEW=sys.argv[4] if len(sys.argv)>4 else "hero"; T0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; HERE=os.path.dirname(os.path.abspath(__file__))
class N:
    def __init__(s,name): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes["Principled BSDF"]
    def add(s,k,inp={},**p):
        n=s.t.nodes.new("ShaderNode"+k)
        for a,b in p.items(): setattr(n,a,b)
        for a,b in inp.items():
            if hasattr(b,"is_output"): s.t.links.new(b,n.inputs[a])
            else: n.inputs[a].default_value=b
        return n
    def img(s,f,uv="UV",ext="EXTEND"):
        i=bpy.data.images.load(f"{HERE}/t/{f}.png",check_existing=True); i.colorspace_settings.name="Non-Color"; return s.add("TexImage",{"Vector":s.add("UVMap",uv_map=uv).outputs[0]},image=i,extension=ext,interpolation="Cubic").outputs[0]
    def set(s,**k):
        for a,b in k.items():
            i=s.b.inputs[a.replace("_"," ")]
            if hasattr(b,"is_output"): s.t.links.new(b,i)
            else: i.default_value=b
        return s
    def math(s,op,a,b=0): return s.add("Math",{0:a,1:b},operation=op).outputs[0]
    def rng(s,v,a,b,c,d): return s.add("MapRange",{0:v,1:a,2:b,3:c,4:d}).outputs[0]
    def bump(s,h,dist,st=1,n=None): return s.add("Bump",{"Height":h,"Distance":dist,"Strength":st,**({"Normal":n} if n else {})}).outputs[0]
    def noise(s,v,sc,det=2,ro=.5): return s.add("TexNoise",{"Vector":v,"Scale":sc,"Detail":det,"Roughness":ro}).outputs[0]
    def ramp(s,v,*st):
        r=s.add("ValToRGB",{0:v}); e=r.color_ramp.elements
        while len(e)<len(st): e.new(.5)
        for q,(p,c) in zip(e,st): q.position=p; q.color=(*c,1)
        return r.outputs[0]
def mesh(name,V,F,m,uv=None,parent=None,split=None,mi=None):
    d=bpy.data.meshes.new(name); V=np.asarray(V,"f4"); F=np.asarray(F,"i4") if len({len(f) for f in F})==1 else F
    if isinstance(F,np.ndarray):
        d.vertices.add(len(V)); d.vertices.foreach_set("co",V.ravel()); d.loops.add(F.size); d.loops.foreach_set("vertex_index",F.ravel()); d.polygons.add(len(F)); d.polygons.foreach_set("loop_start",np.arange(0,F.size,F.shape[1],dtype="i4"))
    else: d.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(map(int,f)) for f in F])
    [d.materials.append(q) for q in (m if isinstance(m,list) else [m])]
    if mi is not None: d.polygons.foreach_set("material_index",np.asarray(mi,"i4"))
    d.update(calc_edges=True); d.validate()
    if uv is not None: l=d.uv_layers.new(name="UV"); li=np.empty(len(d.loops),"i4"); d.loops.foreach_get("vertex_index",li); l.data.foreach_set("uv",np.asarray(uv,"f4")[li].ravel())
    d.shade_smooth(); o=bpy.data.objects.new(name,d); S.collection.objects.link(o); o.parent=parent
    if split: e=o.modifiers.new("e","EDGE_SPLIT"); e.split_angle=math.radians(split)
    return o
def grid(nx,ny,flip=False): a=np.arange(nx*ny).reshape(ny,nx); q=np.stack([a[:-1,:-1],a[:-1,1:],a[1:,1:],a[1:,:-1]],-1).reshape(-1,4); return q[:,::-1] if flip else q
def load(f): i=bpy.data.images.load(f"{HERE}/t/{f}.png",check_existing=True); i.colorspace_settings.name="Non-Color"; w,h=i.size; a=np.empty(w*h*4,"f4"); i.pixels.foreach_get(a); return a.reshape(h,w,4)[...,0]
from scipy.ndimage import map_coordinates as MC
# ------------------------------------------------------------ table: 90 x 56 cm, grain along x
TW,TH=90.,56.; A=load("table_hgt"); nx,ny=1700,1060; gx,gy=np.meshgrid(np.linspace(0,1,nx),np.linspace(0,1,ny)); hz=(MC(A,[gy.ravel()*(A.shape[0]-1),gx.ravel()*(A.shape[1]-1)],order=1)*4-2.6)*.055
m=N("table"); c=m.img("table_col"); h=m.img("table_hgt"); col=m.ramp(m.math("MULTIPLY",c,1.9),(0,(.0035,.0032,.0034)),(.5,(.016,.0135,.0125)),(1,(.040,.031,.026))); m.set(Base_Color=col,Roughness=m.img("table_rgh"),Specular_IOR_Level=.32,Normal=m.bump(h,.20,.8)); TAB=mesh("table",np.column_stack([(gx.ravel()-.5)*TW,(gy.ravel()-.5)*TH,hz]),grid(nx,ny),m.m,np.column_stack([gx.ravel(),gy.ravel()]))
def floor(x,y): return float(MC(A,[[(y/TH+.5)*(A.shape[0]-1)],[(x/TW+.5)*(A.shape[1]-1)]],order=1)[0]*4-2.6)*.055
# ------------------------------------------------------------ knife, local axes: x to the tip, y to the back, z up
kn=bpy.data.objects.new("knife",None); S.collection.objects.link(kn)
def blade(tex):
    nx,ny=1300,220; u=np.linspace(0,1,nx); x=-1.6+(241.4+1.6)*0+np.linspace(-13,241.45,nx); s=SP(x); e=ED(x); v=np.linspace(0,1,ny)
    # the neck: behind the heel the blade narrows to the tang
    hl=np.clip((-x)/13,0,1); e=np.where(x<0,-27+(27+6.0)*np.sqrt(np.clip(1-(1-np.clip(-x/6.5,0,1))**2,0,1)),e); s=np.where(x<0,22.2-6.2*np.clip((-x-6.5)/3,0,1)**.6,s)
    X,Vv=np.meshgrid(x,v); Yy=e+(s-e)*Vv; H=np.maximum(s-e,.02); full=(SP(x)-ED(x)); d=np.clip(Yy-ED(np.maximum(x,0)),0,None); T=np.interp(x,[-13,0,120,200,241.4],[3.4,2.6,2.0,1.45,.55]); half=T/2*(1-(1-np.clip(d/np.maximum(full,.05),0,1))**1.9); half=np.minimum(half,d*.26+.012); half*=1-.35*np.clip((Vv-.975)/.025,0,1)**2
    M=load(tex+"_hgt"); uu=(X-X0)/(X1-X0); vv=(Yy-Y0)/(Y1-Y0); disp=(MC(M,[vv.ravel()*(M.shape[0]-1),uu.ravel()*(M.shape[1]-1)],order=1)*.5-.25).reshape(X.shape)*np.clip(half/.3,0,1)
    f=np.column_stack([X.ravel(),Yy.ravel(),(half+disp).ravel()])*.1; b=np.column_stack([X.ravel(),Yy.ravel(),-half.ravel()])*.1; n=nx*ny; a=np.arange(n).reshape(ny,nx)
    def side(q): return np.stack([q[:-1],q[1:],q[1:]+n,q[:-1]+n],-1)
    F=np.concatenate([grid(nx,ny),grid(nx,ny,True)+n,side(a[0])[:,::-1],side(a[-1]),side(a[:,0]),side(a[:,-1])[:,::-1]]); uv=np.column_stack([uu.ravel(),vv.ravel()])
    m=N("steel"); c=m.img(tex+"_col"); r=m.img(tex+"_rgh"); hh=m.img(tex+"_hgt"); g=m.add("NewGeometry").outputs[0]; sm=m.noise(m.add("Mapping",{0:m.add("UVMap",uv_map="UV").outputs[0],3:(26,6,1)}).outputs[0],1,5,.6)
    m.set(Metallic=1.,Base_Color=m.ramp(c,(0,(.012,.012,.014)),(.30,(.17,.172,.182)),(.80,(.50,.503,.515)),(1,(.80,.80,.81))),Roughness=m.math("ADD",r,m.rng(sm,.35,.7,-.03,.05)),Normal=m.bump(hh,.05,1.0),Anisotropic=.35)
    return mesh("blade",np.concatenate([f,b]),F,m.m,np.concatenate([uv,uv]),kn,35)
def octa(x,h,w,cut,off=0):   # section of the handle in the y-z plane (mm): flats up, down, left, right
    c=cut; P=[(h/2-c,-w/2),(h/2,-w/2+c),(h/2,w/2-c),(h/2-c,w/2),(-h/2+c,w/2),(-h/2,w/2-c),(-h/2,-w/2+c),(-h/2+c,-w/2)]; O=[]; r=.9
    for i in range(8):
        a,b,d=[np.array(P[(i+k)%8],float) for k in(-1,0,1)]; ua=(a-b)/np.linalg.norm(a-b); ud=(d-b)/np.linalg.norm(d-b)
        for t in np.linspace(0,1,6): O.append((1-t)**2*(b+ua*r)+2*t*(1-t)*b+t*t*(b+ud*r))
    O=np.array(O); return np.column_stack([np.full(len(O),x),O[:,0]+off,O[:,1]])*.1
def loft(name,R,mat):
    n=len(R[0]); V=np.concatenate(R); F=[]
    for i in range(len(R)-1):
        for k in range(n): a,b=i*n+k,i*n+(k+1)%n; F.append((a,b,b+n,a+n))
    F+=[tuple(range(n))[::-1],tuple(range((len(R)-1)*n,len(R)*n))]; return mesh(name,V,F,mat,None,kn,32)
def handle():
    off=lambda x: 10.5-(-x-13)*.035
    # cherry wood
    m=N("cherry"); o=m.add("TexCoord").outputs["Object"]; w=m.add("TexWave",{"Vector":m.add("Mapping",{0:o,1:(0,1.9,2.6),2:(0,.05,.03),3:(.16,1,1)}).outputs[0],"Scale":.80,"Distortion":5.5,"Detail":3,"Detail Scale":.55},wave_type="RINGS",rings_direction="X").outputs[1]
    f=m.noise(m.add("Mapping",{0:o,3:(1.2,42,42)}).outputs[0],1,4,.65); p=m.noise(m.add("Mapping",{0:o,3:(5,95,95)}).outputs[0],1,1); fl=m.noise(m.add("Mapping",{0:o,3:(9,1.4,1.4)}).outputs[0],1,2); mx=m.math("ADD",m.math("MULTIPLY",w,.55),m.math("MULTIPLY",f,.50)); mx=m.math("ADD",mx,m.math("MULTIPLY",fl,.12))
    base=m.ramp(mx,(.28,(.075,.018,.009)),(.52,(.185,.052,.022)),(.80,(.33,.115,.050))); dk=m.rng(p,.30,.36,.45,1); base=m.add("MixRGB",{0:1,1:base,2:dk},blend_type="MULTIPLY").outputs[0]
    m.set(Base_Color=base,Roughness=m.rng(f,.3,.7,.30,.42),Specular_IOR_Level=.5,Coat_Weight=.18,Coat_Roughness=.22,Normal=m.bump(p,.012,.35))
    hn=N("horn"); o=hn.add("TexCoord").outputs["Object"]; q=hn.noise(hn.add("Mapping",{0:o,3:(.55,2.2,2.2)}).outputs[0],1.3,5,.6); hn.set(Base_Color=hn.ramp(q,(.42,(.006,.005,.005)),(.62,(.020,.014,.011)),(.75,(.10,.066,.045))),Roughness=.16,Specular_IOR_Level=.55,Normal=hn.bump(hn.noise(o,60,2),.002,.2))
    cu=N("copper").set(Metallic=1.,Base_Color=(.80,.43,.32,1),Roughness=.22)
    sec=lambda x: (25.0-3.3*(1-min(1,(-x-13)/120)),21.5-2.6*(1-min(1,(-x-13)/120)))
    def part(n,xs,mat,g=0):
        R=[]
        for x,i in xs: h,w=sec(x); R.append(octa(x,h-2*i+g,w-2*i+g,5.4-i*.55,off(x)))
        loft(n,R[::-1],mat)
    part("ferrule",[(-10.2,1.3),(-10.5,.5),(-11.2,.12),(-12,0),(-38.0,0),(-38.2,.10)],hn.m); part("ring",[(-38.2,.04),(-38.3,0),(-40.0,0),(-40.1,.04)],cu.m,.04)
    xs=[(-40.1,.10),(-40.3,0)]+[(x,0) for x in np.linspace(-50,-148.4,10)]+[(-149.1,.18),(-149.7,.65),(-150,1.5)]; part("grip",xs,m.m)
    rs=N("slot").set(Base_Color=(.004,.004,.004,1),Roughness=.5); h=8.2; V=[(-1.012,off(-10)*.1-h*.1,-.24),(-1.012,off(-10)*.1+h*.1,-.24),(-1.012,off(-10)*.1+h*.1,.24),(-1.012,off(-10)*.1-h*.1,.24)]; mesh("slot",V,[(0,1,2,3)],rs.m,None,kn)
blade("mankai"); handle()
# lies on its side: the handle and the edge near the tip touch the wood
kn.matrix_world=Matrix.Translation((-3.9,-1.5,1.10))@Matrix.Rotation(math.radians(15),4,"Z")@Matrix.Rotation(math.radians(2.55),4,"Y")
# ------------------------------------------------------------ petals
def petalmat():
    m=N("petal"); t=m.t; u=m.add("SeparateXYZ",{0:m.add("UVMap",uv_map="UV").outputs[0]}); v=u.outputs[1]; x=u.outputs[0]; rn=m.add("ObjectInfo").outputs["Random"]
    ang=m.math("DIVIDE",m.math("SUBTRACT",x,.5),m.math("ADD",v,.25)); ve=m.noise(m.add("CombineXYZ",{0:m.math("MULTIPLY",ang,34),1:m.math("MULTIPLY",v,1.6),2:rn}).outputs[0],1,3,.55)
    c=m.ramp(m.math("ADD",v,m.math("MULTIPLY",m.math("SUBTRACT",ve,.5),.22)),(.0,(.66,.11,.21)),(.18,(.86,.40,.50)),(.50,(.94,.66,.72)),(1.,(.95,.75,.79))); tn=m.add("HueSaturation",{"Saturation":m.rng(rn,0,1,.85,1.35),"Value":m.rng(rn,0,1,.98,.86),"Color":c}).outputs[0]
    m.set(Base_Color=tn,Roughness=.5,Specular_IOR_Level=.3,Sheen_Weight=.12,Normal=m.bump(ve,.012,.5)); tr=m.add("BsdfTranslucent",{0:tn}); mx=m.add("MixShader",{0:.42,1:m.b.outputs[0],2:tr.outputs[0]}); t.links.new(mx.outputs[0],[n for n in t.nodes if n.type=="OUTPUT_MATERIAL"][0].inputs[0]); return m.m
PM=petalmat(); rnd=random.Random(11)
def petalgeo(L=1.5,W=1.25,cup=.22,curl=.12,tw=0,seed=0,notch=.12):
    r=np.random.default_rng(seed); n,k=34,40; v=np.linspace(0,1,k); u=np.linspace(-1,1,n); U,Vv=np.meshgrid(u,v); wid=W/2*np.interp(Vv,[0,.06,.2,.4,.62,.8,.93,1],[.07,.13,.42,.78,1,.96,.74,.50]); nt=notch*np.exp(-(np.abs(U)/.17)**1.3)-.10*np.abs(U)**3*0; ln=L*(1-nt*np.clip((Vv-.55)/.45,0,1)-.10*np.abs(U)**2.2*Vv)
    x=U*wid; y=Vv*ln; a,b=r.uniform(-1,1,2); z=cup*(U**2)*np.sin(np.pi*np.clip(Vv,0,1)**.8)*.8+curl*Vv**2.4*1.4+.035*np.sin(U*5+a*3)*Vv**2+.03*np.sin(Vv*7+b*4)*U+tw*U*Vv; return np.column_stack([x.ravel(),(y-L*0).ravel(),z.ravel()]),grid(n,k),np.column_stack([(U.ravel()+1)/2,Vv.ravel()])
def petal(x,y,rot,seed,z=None,flip=False,tilt=(0,0),sc=1):
    r=np.random.default_rng(seed); V,F,uv=petalgeo(1.42*r.uniform(.88,1.1),1.18*r.uniform(.88,1.1),r.uniform(.10,.30),r.uniform(.04,.2),r.uniform(-.10,.10),seed); V[:,1]-=.7; V[:,2]-=V[:,2].min(); o=mesh("petal",V,F,PM,uv)
    M=Matrix.Rotation(rot,4,"Z")@Matrix.Rotation(math.pi if flip else tilt[0],4,"X")@Matrix.Rotation(tilt[1],4,"Y")@Matrix.Scale(sc,4); W3=np.array([M@Vector(v) for v in V[::7]]); zz=(floor(x,y)+.03 if z is None else z)-W3[:,2].min(); o.matrix_world=Matrix.Translation((x,y,zz))@M; return o
def blossom(x,y,z,rot,tilt,seed,sc=1.):
    e=bpy.data.objects.new("bl",None); S.collection.objects.link(e); e.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(tilt[0],4,"X")@Matrix.Rotation(tilt[1],4,"Y")@Matrix.Rotation(rot,4,"Z")@Matrix.Scale(sc,4); r=np.random.default_rng(seed)
    for i in range(5):
        V,F,uv=petalgeo(1.55*r.uniform(.94,1.05),1.42*r.uniform(.94,1.05),.20,.10,r.uniform(-.06,.06),seed*7+i); a=i*math.tau/5+r.uniform(-.05,.05); up=math.radians(20+r.uniform(-6,8)); M=np.array((Matrix.Rotation(a,4,"Z")@Matrix.Rotation(up,4,"X")@Matrix.Translation((0,.10,.012*(i%2)))).to_3x3()); V=V@M.T; V[:,2]+=.02*(i%3); o=mesh("bp",V,F,PM,uv,e)
    fil=N("fil").set(Base_Color=(.86,.42,.50,1),Roughness=.5); an=N("anth").set(Base_Color=(.80,.46,.10,1),Roughness=.6); cn=N("calyx").set(Base_Color=(.30,.05,.06,1),Roughness=.5)
    for i in range(24):
        a=r.uniform(0,math.tau); l=r.uniform(.42,.78); sp=r.uniform(.12,.62); p=np.array([math.cos(a)*sp*l,math.sin(a)*sp*l,l*math.sqrt(1-.6*sp**2)]); Q=[p*t*np.array([1,1,1])+np.array([math.cos(a),math.sin(a),0])*.05*(1-t) for t in np.linspace(0,1,6)]
        c=bpy.data.curves.new("f","CURVE"); c.dimensions="3D"; c.bevel_depth=.011; c.bevel_resolution=1; s=c.splines.new("POLY"); s.points.add(5)
        for q,w in zip(s.points,Q): q.co=(*w,1)
        c.materials.append(fil.m); o=bpy.data.objects.new("f",c); S.collection.objects.link(o); o.parent=e
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=6,radius=.036,location=p); o=bpy.context.object; o.scale=(1,1,.7); o.data.materials.append(an.m); o.parent=e
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=.14,location=(0,0,-.03)); o=bpy.context.object; o.data.materials.append(cn.m); o.parent=e
bpy.context.view_layer.update()
def on(xk,yk,rot,seed,up=.17,**k): p=kn.matrix_world@Vector((xk,yk,0)); return petal(p.x,p.y,rot,seed,z=p.z+up,**k)
def scatter():
    inside=lambda x,y: (lambda q: -15.6<q.x<24.6 and -3.3<q.y<2.9)(kn.matrix_world.inverted()@Vector((x,y,0)))
    n=0; i=0
    while n<26 and i<4000:
        i+=1; t=rnd.random(); x=rnd.gauss(-13,6) if t<.45 else rnd.uniform(-24,26); y=rnd.gauss(7.5,3) if t<.45 else rnd.uniform(-13,14)
        if inside(x,y) or any(math.dist((x,y),q)<1.5 for q in PT): continue
        PT.append((x,y)); petal(x,y,rnd.uniform(0,6.28),100+i,flip=rnd.random()<.3,tilt=(rnd.gauss(0,.12),rnd.gauss(0,.12))); n+=1
PT=[(-11,6.6),(-15.4,9.4)]; scatter(); on(15.4,.9,2.2,7,.14); on(3.6,-3.9,.6,9,.02,tilt=(.25,.2))
blossom(-10.6,7.2,.40,.3,(math.radians(-16),math.radians(14)),3,1.05); blossom(-14.6,9.6,.44,1.1,(math.radians(10),math.radians(-24)),5,.98)
# ------------------------------------------------------------ light, one group each
W=bpy.data.worlds.new("w"); S.world=W; W.use_nodes=True; W.node_tree.nodes["Background"].inputs[1].default_value=0
VL=S.view_layers[0]
def area(n,loc,to,sx,sy,p,g,col=(1,1,1),spread=180):
    l=bpy.data.lights.new(n,"AREA"); l.shape="RECTANGLE"; l.size=sx; l.size_y=sy; l.energy=p; l.color=col; l.spread=math.radians(spread); o=bpy.data.objects.new(n,l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(loc)-Vector(to)).to_track_quat("Z","Y").to_euler(); o.lightgroup=g; return o
G=["sky","sun","fill","g0","g1","g2","g3","g4"]; [VL.lightgroups.add(name=g) for g in G]
if VIEW=="top": cl,ct,lens=(0,-14,78),(0,0,0),70
else: cl,ct,lens=(1.,-41,44),(0,.6,0),46.5
# what the blade mirrors: a tall soft panel behind the table
area("sky",(4,44,40),(3,0,0),70,16,9000,"sky",(.93,.96,1)); area("sun",(-46,30,26),(0,0,0),5,5,15000,"sun",(1,.80,.62)); [area(f"g{i}",(-34+i*18,40,44),(-10+i*7,1,0),5,34,3500,f"g{i}") for i in range(5)]; area("fill",(10,-40,60),(0,0,0),60,30,9000,"fill",(1,.90,.90))
cd=bpy.data.cameras.new("c"); cam=bpy.data.objects.new("c",cd); S.collection.objects.link(cam); S.camera=cam; cam.location=cl; cam.rotation_euler=(Vector(cl)-Vector(ct)).to_track_quat("Z","Y").to_euler(); cd.lens=lens; cd.sensor_width=36; cd.dof.use_dof=True; cd.dof.focus_distance=(Vector(cl)-kn.matrix_world@Vector((7,0,0))).length; cd.dof.aperture_fstop=.55 if VIEW!="top" else 4
S.render.engine="CYCLES"; c=S.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.015; c.max_bounces=6; c.transmission_bounces=4; c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False; c.use_denoising=False; VL.cycles.denoising_store_passes=True
S.render.resolution_x,S.render.resolution_y=int(1920*K),int(1080*K); S.view_settings.view_transform="Raw"; S.render.use_compositing=True; S.render.compositor_device="CPU"
if os.environ.get("B"): S.render.use_border=S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=[float(q) for q in os.environ["B"].split(",")]
D=os.path.abspath(OUT)+"/"; os.makedirs(D,exist_ok=True); t=bpy.data.node_groups.new("c","CompositorNodeTree"); S.compositing_node_group=t; R=t.nodes.new("CompositorNodeRLayers"); O=t.nodes.new("CompositorNodeOutputFile"); O.format.media_type="IMAGE"; O.format.file_format="OPEN_EXR"; O.format.color_depth="16"; O.directory=D; O.file_name=""; bpy.context.view_layer.update()
for g in G:
    O.file_output_items.new("RGBA",g); d=t.nodes.new("CompositorNodeDenoise"); src=[q for q in R.outputs if q.name.lower().endswith(g) and "ombined" in q.name][0]; t.links.new(src,d.inputs["Image"]); t.links.new(R.outputs["Denoising Albedo"],d.inputs["Albedo"]); t.links.new(R.outputs["Denoising Normal"],d.inputs["Normal"]); t.links.new(d.outputs[0],O.inputs[g])
print("BUILT",round(time.time()-T0),flush=True); bpy.ops.render.render(); print("RENDERED",round(time.time()-T0))
