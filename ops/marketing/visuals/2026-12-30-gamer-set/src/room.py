# Gamer desk set, vertical 9:16. python room.py samples scale -> out/lay/*.exr (one file per light), uv.exr, mask.exr
import bpy,bmesh,sys,os,math,re,time,random
from mathutils import Vector
TT=time.time(); SPP=int(sys.argv[1]); K=float(sys.argv[2]); random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def link(o): C.objects.link(o); return o
def nt(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; return m,m.node_tree,m.node_tree.nodes["Principled BSDF"]
def mat(name,col,rough,metal=0,bump=None,coat=0,spec=.5):
    m,t,b=nt(name); b.inputs["Base Color"].default_value=(*[col]*3,1) if not isinstance(col,tuple) else (*col,1)
    b.inputs["Roughness"].default_value=rough; b.inputs["Metallic"].default_value=metal; b.inputs["Coat Weight"].default_value=coat; b.inputs["Specular IOR Level"].default_value=spec
    if bump:
        sc,st,d=bump; g=t.nodes.new("ShaderNodeTexCoord"); n=t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=sc; n.inputs["Detail"].default_value=4; u=t.nodes.new("ShaderNodeBump"); u.inputs["Strength"].default_value=st; u.inputs["Distance"].default_value=d
        t.links.new(g.outputs["Object"],n.inputs["Vector"]); t.links.new(n.outputs[0],u.inputs["Height"]); t.links.new(u.outputs[0],b.inputs["Normal"])
        r=t.nodes.new("ShaderNodeMapRange"); r.inputs[3].default_value=rough*.8; r.inputs[4].default_value=rough*1.25; n2=t.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value=5; n2.inputs["Detail"].default_value=6; t.links.new(g.outputs["Object"],n2.inputs["Vector"]); t.links.new(n2.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs["Roughness"])
    return m
def emi(name,e):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); E=t.nodes.new("ShaderNodeEmission"); E.inputs[1].default_value=e; t.links.new(E.outputs[0],t.nodes.new("ShaderNodeOutputMaterial").inputs[0]); return m
def obj(name,V,F,m,lg=None,smooth=False):
    d=bpy.data.meshes.new(name); d.from_pydata(V,[],F); d.materials.append(m); d.update(); o=link(bpy.data.objects.new(name,d)); o["lg"]=lg or "wash"
    if smooth: d.shade_smooth()
    return o
def box(name,c,s,m,bev=0,seg=3,lg=None,rot=0):
    x,y,z=[q/2 for q in s]; V=[(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)]; F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=obj(name,V,F,m,lg); o.location=c; o.rotation_euler[2]=rot
    if bev: b=o.modifiers.new("b","BEVEL"); b.width=bev; b.segments=seg; b.limit_method="NONE"; o.data.shade_smooth(); 
    return o
def tube(name,pts,r,m,lg,cyc=False):
    cu=bpy.data.curves.new(name,"CURVE"); cu.dimensions="3D"; cu.bevel_depth=r; cu.bevel_resolution=5; cu.use_fill_caps=True; sp=cu.splines.new("POLY"); sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    sp.use_cyclic_u=cyc; cu.materials.append(m); o=link(bpy.data.objects.new(name,cu)); o["lg"]=lg; return o
# ---- shell. y grows away from the camera; screen centre at y=0
WY=.52; DZ=.75
wall=mat("wall",.60,.50,bump=(170,.30,.0016)); box("wall",(0,WY+.05,1.6),(6,.1,3.4),wall)
box("floor",(0,-1.5,-.05),(6,6,.1),mat("floor",.12,.5)); box("ceil",(0,-1.5,3.25),(6,6,.1),mat("ceil",.25,.8))
for x in(-2.6,2.6): box("side",(x,-1.5,1.6),(.1,6,3.4),wall)
desk=mat("desk",.27,.30,bump=(1500,.10,.0005),coat=.12); box("desk",(0,-.135,DZ-.02),(2.6,1.308,.04),desk,.004)
# mat with fine printed lines: speed lines taken from the slope of the logo
m,t,b=nt("mat"); b.inputs["Roughness"].default_value=.78; g=t.nodes.new("ShaderNodeTexCoord"); mp=t.nodes.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value[2]=math.radians(-40); w=t.nodes.new("ShaderNodeTexWave"); w.inputs["Scale"].default_value=17; w.inputs["Distortion"].default_value=5.5; w.inputs["Detail"].default_value=0; w.inputs["Detail Scale"].default_value=.22
r=t.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position=.03; r.color_ramp.elements[0].color=(.085,.085,.085,1); r.color_ramp.elements[1].position=.055; r.color_ramp.elements[1].color=(.035,.035,.035,1)
t.links.new(g.outputs["Object"],mp.inputs[0]); t.links.new(mp.outputs[0],w.inputs[0]); t.links.new(w.outputs[1],r.inputs[0]); t.links.new(r.outputs[0],b.inputs["Base Color"])
n=t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=1500; u=t.nodes.new("ShaderNodeBump"); u.inputs["Strength"].default_value=.35; u.inputs["Distance"].default_value=.0006; t.links.new(n.outputs[0],u.inputs["Height"]); t.links.new(u.outputs[0],b.inputs["Normal"])
# ---- monitor: 16:9, concave
W,H,R,CZ=1.02,.574,1.35,1.262
def P(u,v,back=0):  # u,v 0..1 on the screen
    a=(u-.5)*W/R; q=R+back; return (q*math.sin(a),q*math.cos(a)-R,CZ+(v-.5)*H)
NX,NY=6,3; se=emi("scr",3.0)
for i in range(NX):
    for j in range(NY):
        n=10; V=[P((i+k/n)/NX,(j+l)/NY) for k in range(n+1) for l in(0,1)]; F=[(2*k,2*k+2,2*k+3,2*k+1) for k in range(n)]; o=obj(f"scr{i}{j}",V,F,se,f"s{i}{j}",True); o["screen"]=1
bez=mat("bezel",.018,.32,bump=(1200,.05,.0004)); n=72; bw=.0095
def shell(name,u0,u1,v0,v1,f,bk,m):
    V=[];F=[]
    for k in range(n+1):
        q=u0+(u1-u0)*k/n; V+=[P(q,v0,f),P(q,v1,f),P(q,v1,bk),P(q,v0,bk)]
    for k in range(n):
        for a in range(4): F.append((4*k+a,4*k+(a+1)%4,4*k+4+(a+1)%4,4*k+4+a))
    F+=[(0,1,2,3),(4*n+3,4*n+2,4*n+1,4*n)]; o=obj(name,V,F,m); b=o.modifiers.new("b","BEVEL"); b.width=.0016; b.segments=2; b.angle_limit=1; return o
du,dv=bw/W,bw/H
shell("btop",-du,1+du,1,1+dv,-.004,.03,bez); shell("bbot",-du,1+du,-dv*2.1,0,-.004,.03,bez); shell("bl",-du,0,0,1,-.004,.03,bez); shell("br",1,1+du,0,1,-.004,.03,bez); shell("back",-du*.5,1+du*.5,-dv,1+dv*.5,.012,.05,bez)
al=mat("alu",.10,.34,1,bump=(4000,.12,.0003))
# ---- neon on the wall: the brand mark and two speed lines
def bez2(p0,p1,p2,p3,n=10): return [tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d for a,b,c,d in zip(p0,p1,p2,p3)) for t in [k/n for k in range(1,n+1)]]
src=open("/home/user/eccomerce-il/public/brand/mark.svg").read(); d=re.search(r'<path d="(M[^"]+z)"',src,re.I).group(1); q0=[]; tk=re.findall(r"[MCLz]|-?[\d.]+",d); pts=[];i=0;cmd=""
while i<len(tk):
    if tk[i] in "MCLz": cmd=tk[i]; i+=1
    if cmd=="z": break
    k=6 if cmd=="C" else 2; a=[float(q) for q in tk[i:i+k]]; i+=k
    pts+= bez2(pts[-1],a[:2],a[2:4],a[4:]) if cmd=="C" else [tuple(a)]
NE=emi("neon",26); LX,LZ,LW=-.30,2.03,.40
def L(p): return (LX+(p[0]-1025)/1360*LW,WY-.022,LZ-(p[1]-950)/1360*LW)
q=[pts[0]]
for p in pts[1:]:
    if math.dist(p,q[-1])>9: q.append(p)
q0=q; tube("logo",[L(p) for p in q],.0036,NE,"neon",True)
for cx in(830,1270):
    for rr in(112,): tube("rim",[L((cx+rr*math.cos(a),1345+rr*math.sin(a))) for a in [k*math.tau/40 for k in range(40)]],.0036,NE,"neon",True)
    for k in range(7):
        a=k*math.tau/7; tube("spoke",[L((cx+x*math.cos(a+y),1345+x*math.sin(a+y))) for x,y in((30,0),(55,.12),(80,.3))],.0022,NE,"neon")
for x,l in((.19,2.2),(.37,2.2)):   # speed lines, slope of the cart's front
    a=math.radians(58); tube("line",[(x+math.cos(a)*s,WY-.024,1.45+math.sin(a)*s) for s in(-.3,l)],.0085,NE,"lines")
clip=mat("clip",.05,.4)
# LED strip with single diodes on the wall, just above the desk
box("bar",(0,WY-.006,DZ+.048),(2.5,.006,.012),mat("bar",.6,.5)); LE=emi("led",60)
for k in range(150): box("led",(-1.24+k*2.48/149,WY-.0105,DZ+.048),(.0055,.002,.0045),LE,lg="strip")
gl=emi("glow",7.5); box("diff",(0,WY-.0095,DZ+.048),(2.48,.001,.010),gl,lg="strip")
# hidden lights
def area(n,loc,rot,sx,sy,p,lg):
    l=bpy.data.lights.new(n,"AREA"); l.shape="RECTANGLE"; l.size=sx; l.size_y=sy; l.energy=p; o=link(bpy.data.objects.new(n,l)); o.location=loc; o.rotation_euler=rot; o["lg"]=lg; o.visible_camera=False; o.visible_glossy=False
area("up",(0,.2,1.0),(math.radians(150),0,0),1.6,.1,9,"wash"); area("top",(-.4,-.5,2.9),(math.radians(-25),0,0),2.2,.6,16,"wash")
def aim(n,loc,to,sx,sy,p,lg,gl=True):
    area(n,loc,(Vector(loc)-Vector(to)).to_track_quat("Z","Y").to_euler(),sx,sy,p,lg); bpy.data.objects[n].visible_glossy=gl
aim("key",(-1.15,-.55,1.75),(0,-.5,DZ),.55,.9,11,"soft"); aim("rimr",(1.2,-.1,1.45),(.1,-.5,DZ),.25,.8,5,"soft"); aim("stl",(-.85,-.30,1.22),(-.05,-.45,DZ),.05,.75,2.6,"soft"); aim("str",(.80,-.22,1.20),(.15,-.50,DZ),.045,.65,2.4,"soft"); aim("top",(.05,-.62,1.95),(.05,-.52,DZ),1.1,.07,2.6,"soft",False); aim("frnt",(.2,-1.9,1.9),(0,-.45,DZ),.9,.4,5,"soft",False)
# ---- props
import props; from props import *
def pmat(name,col,rough,metal=0,fine=(3000,.12,.00008),spec=.5,sheen=0,coat=0,smudge=.25,aniso=0):
    m,t,b=nt(name); b.inputs["Base Color"].default_value=(col,col,col,1) if not isinstance(col,tuple) else (*col,1); b.inputs["Metallic"].default_value=metal; b.inputs["Specular IOR Level"].default_value=spec; b.inputs["Sheen Weight"].default_value=sheen; b.inputs["Coat Weight"].default_value=coat; b.inputs["Coat Roughness"].default_value=.12; b.inputs["Anisotropic"].default_value=aniso
    g=t.nodes.new("ShaderNodeNewGeometry"); n=t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=fine[0]; n.inputs["Detail"].default_value=2; u=t.nodes.new("ShaderNodeBump"); u.inputs["Strength"].default_value=fine[1]; u.inputs["Distance"].default_value=fine[2]*10; t.links.new(g.outputs["Position"],n.inputs["Vector"]); t.links.new(n.outputs[0],u.inputs["Height"]); t.links.new(u.outputs[0],b.inputs["Normal"])
    n2=t.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value=70; n2.inputs["Detail"].default_value=7; n2.inputs["Roughness"].default_value=.62; r=t.nodes.new("ShaderNodeMapRange"); r.inputs[1].default_value=.35; r.inputs[2].default_value=.68; r.inputs[3].default_value=rough*(1-smudge); r.inputs[4].default_value=min(1,rough*(1+smudge)); t.links.new(g.outputs["Position"],n2.inputs["Vector"]); t.links.new(n2.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs["Roughness"]); return m
PM=dict(alu=pmat("p_alu",.30,.34,1,(9000,.10,.00003)),plate=pmat("p_plate",.04,.5),pbt_l=pmat("p_l",.60,.50,0,(5200,.35,.00006)),pbt_m=pmat("p_m",.085,.50,0,(5200,.35,.00006)),pbt_a=pmat("p_a",.27,.48,0,(5200,.35,.00006)),ink_dk=pmat("p_id",.03,.5),ink_lt=pmat("p_il",.72,.5),switch=pmat("p_sw",.5,.25),shell=pmat("p_shell",.050,.33,0,(6000,.22,.00005),smudge=.5),rubber=pmat("p_rub",.034,.60,0,(2600,.5,.00012)),gloss=pmat("p_gl",.02,.16,coat=.6),chrome=pmat("p_cr",.55,.17,1),leather=pmat("p_le",.050,.38,0,(1900,.55,.00012),smudge=.35),cloth=pmat("p_cl",.03,.9,sheen=.5),thread=pmat("p_th",.30,.7,sheen=.4))
# braided cable: two crossed bands
def braid():
    m,t,b=nt("p_br"); b.inputs["Roughness"].default_value=.62; b.inputs["Sheen Weight"].default_value=.08; g=t.nodes.new("ShaderNodeTexCoord"); c=t.nodes.new("ShaderNodeTexChecker"); mp=t.nodes.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value[2]=math.radians(45); mp.inputs["Scale"].default_value=(900,900,900); t.links.new(g.outputs["Object"],mp.inputs[0]); t.links.new(mp.outputs[0],c.inputs[0]); c.inputs["Scale"].default_value=1; c.inputs[1].default_value=(.040,.040,.040,1); c.inputs[2].default_value=(.012,.012,.012,1); t.links.new(c.outputs[0],b.inputs["Base Color"]); u=t.nodes.new("ShaderNodeBump"); u.inputs["Strength"].default_value=.4; u.inputs["Distance"].default_value=.0004; t.links.new(c.outputs[1],u.inputs["Height"]); t.links.new(u.outputs[0],b.inputs["Normal"]); return m
PM["braid"]=braid(); KT=Kit(link,PM,emi)
padm=bpy.data.materials["mat"]; matpad(KT,(0,-.52),.94,.42,DZ,padm); PZ=DZ+.004
# stand: plate with round corners, column with a cable hole, screen joint
def ring(o,w,d,r_,z): return np.column_stack([rrect(w-2*o,d-2*o,max(r_-o,.001),12)+np.array([0,.03]),np.full(52,z)])
V,F=loft([ring(.001,.27,.20,.016,DZ+.001),ring(0,.27,.20,.016,DZ+.002),ring(0,.27,.20,.016,DZ+.0078),ring(.0007,.27,.20,.016,DZ+.0086),ring(.0018,.27,.20,.016,DZ+.0088)],True,True); o=mesh(KT,"foot",V,F,al); e=o.modifiers.new("e","EDGE_SPLIT"); e.split_angle=math.radians(40)
def col(o_,z): return np.column_stack([rrect(.062-2*o_,.034-2*o_,.012-o_,12)+np.array([0,.078]),np.full(52,z)])
V,F=loft([col(-.004,DZ+.0088),col(-.004,DZ+.013),col(-.0032,DZ+.0145),col(0,DZ+.0150),col(0,1.22)],True,True); o=mesh(KT,"neck",V,F,al); e=o.modifiers.new("e","EDGE_SPLIT"); e.split_angle=math.radians(40)
hole=np.array([(0+.017*math.cos(a),.0605,DZ+.085+.026*math.sin(a)) for a in np.linspace(0,math.tau,49)[:-1]]); tubep(KT,"holeR",hole,.0016,PM["gloss"],cyc=True); mesh(KT,"holeF",np.vstack([hole,[[0,.0604,DZ+.085]]]),[(i,(i+1)%48,48) for i in range(48)],PM["rubber"])
# leads that hang behind the screen
tubep(KT,"hd1",smooth([(.045,.10,1.10),(.062,.12,.93),(.085,.17,.80),(.13,.26,DZ+.0035),(.27,.36,DZ+.0035),(.50,.425,DZ+.0035),(1.0,.46,DZ+.0035)],120),.0033,PM["rubber"]); tubep(KT,"hd2",smooth([(-.05,.10,1.10),(-.070,.13,.95),(-.080,.18,.82),(-.10,.27,DZ+.003),(-.24,.35,DZ+.003),(-.50,.44,DZ+.003),(-1.0,.47,DZ+.003)],120),.0024,PM["rubber"])
# neon: clear clips on the wall, black end caps and the lead of the sign
clr=pmat("p_clip",.5,.15,spec=.6)
for x0 in(.19,.37):
    for s0 in(.10,.42,.74): a=math.radians(58); c0=(x0+math.cos(a)*s0,WY-.016,1.45+math.sin(a)*s0); o=box("clip",c0,(.026,.030,.009),clr,.002); o.rotation_euler=(0,-a+math.pi/2,0)
for px,pz in((360,585),(1690,812),(1330,1228),(760,1190)): x_,_,z_=L((px,pz)); tubep(KT,"clip",[(x_,WY-.001,z_),(x_,WY-.024,z_)],.0036,clr,res=8)
x_,_,z_=L((720,1127)); tubep(KT,"lead",smooth([(x_,WY-.022,z_),(x_-.012,WY-.006,z_-.05),(x_-.02,WY-.004,z_-.25),(x_-.015,WY-.004,z_-.9)],80),.0013,PM["rubber"])
PM.update(bmetal=pmat("k_met",.050,.36,1,(7000,.16,.00003),smudge=.3),bcap=pmat("k_cap",.008,.46,0,(5200,.40,.00006),spec=.38,smudge=.35),bgloss=pmat("k_gl",.004,.2),bsoft=pmat("k_soft",.009,.50,0,(1900,.55,.00012),spec=.22,smudge=.3),glowplate=pmat("k_gp",.42,.45))
import kb2; hold=PM["chrome"]; PM["chrome"]=PM["bmetal"]; KB,(kw,kd)=kb2.keyboard(KT,Vector((.0,-.525,PZ+.0055)),math.radians(-1.6)); cable(KT,KB,kw,kd+.0,DZ,None); PM["chrome"]=hold
KT.mark=[([((p[0]-1025)/1360,-(p[1]-950)/1360) for p in q0],True)]+[([((cx+112*math.cos(a)-1025)/1360,-(1345+112*math.sin(a)-950)/1360) for a in [k*math.tau/24 for k in range(24)]],True) for cx in(830,1270)]
headphones(KT,Vector((-.30,-.245,DZ)),math.radians(20))
print('BUILD',round(time.time()-TT),flush=True)
# ---- lights to groups, camera
S.world=bpy.data.worlds.new("w"); S.world.use_nodes=True; S.world.node_tree.nodes["Background"].inputs[1].default_value=0
G=["neon","lines","strip","wash","soft","keys"]+[f"s{i}{j}" for i in range(NX) for j in range(NY)]
if os.environ.get("BORDER"):
    G=G[:6]+["s21"]
    for o in S.objects:
        if o.get("screen"): o["lg"]="s21"
VL=S.view_layers[0]; [VL.lightgroups.add(name=g) for g in G]
for o in S.objects: o.lightgroup=o.get("lg","wash")
cd=bpy.data.cameras.new("c"); cam=link(bpy.data.objects.new("c",cd)); S.camera=cam; cam.location=(0,-1.36,1.235); cam.rotation_euler=(math.radians(90),0,0); cd.sensor_fit="HORIZONTAL"; cd.sensor_width=36; cd.lens=36*1.36/1.03; cd.shift_y=-.088; cd.dof.use_dof=True; cd.dof.focus_distance=1.36; cd.dof.aperture_fstop=float(os.environ.get('FS','36'))
S.render.engine="CYCLES"; c=S.cycles; c.samples=SPP; c.max_bounces=7; c.diffuse_bounces=4; c.glossy_bounces=4; c.sample_clamp_indirect=4; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=False; c.caustics_reflective=False; c.caustics_refractive=False
BR=os.environ.get('BORDER')
if BR: S.render.use_border=True; S.render.use_crop_to_border=True; S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=[float(q) for q in BR.split(',')]
S.render.resolution_x,S.render.resolution_y=[int(q*K)//2*2 for q in(1080,1920)]; S.view_settings.view_transform="Raw"; VL.cycles.denoising_store_passes=True; S.render.compositor_device="CPU"; S.render.use_compositing=True
OUT=os.path.abspath(os.environ.get("LAY","out/lay"))+"/"; os.makedirs(OUT,exist_ok=True)
def comp(depth):
    t=bpy.data.node_groups.new("c","CompositorNodeTree"); S.compositing_node_group=t; R=t.nodes.new("CompositorNodeRLayers"); O=t.nodes.new("CompositorNodeOutputFile"); O.format.media_type="IMAGE"; O.format.file_format="OPEN_EXR"; O.format.color_depth=depth; O.directory=OUT; bpy.context.view_layer.update(); return t,R,O
if "uvonly" not in sys.argv:
    t,R,O=comp("16")
    for g in G:
        O.file_output_items.new("RGBA",g); d=t.nodes.new("CompositorNodeDenoise"); src=[q for q in R.outputs if q.name.lower().endswith(g) and "ombined" in q.name][0]; t.links.new(src,d.inputs["Image"]); t.links.new(R.outputs["Denoising Albedo"],d.inputs["Albedo"]); t.links.new(R.outputs["Denoising Normal"],d.inputs["Normal"]); t.links.new(d.outputs[0],O.inputs[g])
    O.file_name=""; t0=time.time(); bpy.ops.render.render(); print("ROOM",round(time.time()-t0))
if BR: print('DONE'); sys.exit()
# screen position: u,v and a soft mask
black=emi("blk",0)
for o in S.objects:
    if o.get("screen"): i,j=int(o.name[3]),int(o.name[4])
    if o.type in("MESH","CURVE","FONT") and not o.get("screen"): o.data.materials.clear(); o.data.materials.append(black)
me=bpy.data.materials.new("uv"); me.use_nodes=True; t=me.node_tree; t.nodes.clear(); g=t.nodes.new("ShaderNodeNewGeometry"); sx=t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Position"],sx.inputs[0])
def M(op,a,b=None):
    n=t.nodes.new("ShaderNodeMath"); n.operation=op
    for k,v in enumerate((a,b)):
        if v is None: continue
        if isinstance(v,(int,float)): n.inputs[k].default_value=v
        else: t.links.new(v,n.inputs[k])
    return n.outputs[0]
uu=M("ADD",M("MULTIPLY",M("ARCSINE",M("DIVIDE",sx.outputs[0],1.35)),1.35/W),.5); vv=M("ADD",M("DIVIDE",M("SUBTRACT",sx.outputs[2],CZ),H),.5); cb=t.nodes.new("ShaderNodeCombineXYZ"); t.links.new(uu,cb.inputs[0]); t.links.new(vv,cb.inputs[1]); cb.inputs[2].default_value=1; E=t.nodes.new("ShaderNodeEmission"); t.links.new(cb.outputs[0],E.inputs[0]); t.links.new(E.outputs[0],t.nodes.new("ShaderNodeOutputMaterial").inputs[0])
se2=me
for o in S.objects:
    if o.get("screen"): o.data.materials.clear(); o.data.materials.append(se2)
cd.dof.use_dof=False; c.max_bounces=0; c.use_adaptive_sampling=False; VL.cycles.denoising_store_passes=False
for name,sp,fw in(("uv",1,.01),("mask",48,1.5)):
    c.samples=sp; c.filter_width=fw; t2,RR,O=comp("32"); O.file_output_items.new("RGBA",name); t2.links.new(RR.outputs["Image"],O.inputs[0]); O.file_name=""; bpy.ops.render.render()
# where the keyboard is: comp.py keeps it black in every room colour
for o in S.objects:
    if o.type in("MESH","CURVE","FONT"): o.data.materials.clear(); o.data.materials.append(se2 if o.name.startswith(("kb_","wr_","coil","avi")) else black)
c.samples=48; c.filter_width=1.5; t2,RR,O=comp("32"); O.file_output_items.new("RGBA","kb"); t2.links.new(RR.outputs["Image"],O.inputs[0]); O.file_name=""; bpy.ops.render.render()
print("DONE")
