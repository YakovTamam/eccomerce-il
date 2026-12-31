# One knife on its part of the long burnt-wood table. 1 unit = 1 cm. python scene.py <knife> outdir samples scale [hero|wide|cut]  (cut: only the knife, straight, on nothing, for the opening)
import bpy,math,sys,os,random,time,numpy as np
from mathutils import Vector,Matrix
from knives import K as KN,NAMES,Y0,Y1
NAME,OUT,SPP,K=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]); VIEW=sys.argv[5] if len(sys.argv)>5 else "hero"; C=KN[NAME]; IX=NAMES.index(NAME); X0,X1,SP,ED,LEN=C["X0"],C["X1"],C["sp"],C["ed"],C["L"]; T0=time.time()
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
TW,TH=116.,60.; TB=f"table{IX}"; A=load(TB+"_hgt"); nx,ny=2100,1090; gx,gy=np.meshgrid(np.linspace(0,1,nx),np.linspace(0,1,ny)); hz=(MC(A,[gy.ravel()*(A.shape[0]-1),gx.ravel()*(A.shape[1]-1)],order=1)*4-2.6)*.055
m=N("table"); c=m.img(TB+"_col"); h=m.img(TB+"_hgt"); col=m.ramp(m.math("MULTIPLY",c,1.9),(0,(.0035,.0032,.0034)),(.5,(.016,.0135,.0125)),(1,(.040,.031,.026))); m.set(Base_Color=col,Roughness=m.img(TB+"_rgh"),Specular_IOR_Level=.32,Normal=m.bump(h,.20,.8)); TAB=mesh("table",np.column_stack([(gx.ravel()-.5)*TW,(gy.ravel()-.5)*TH,hz]),grid(nx,ny),m.m,np.column_stack([gx.ravel(),gy.ravel()]))
def floor(x,y): return float(MC(A,[[(y/TH+.5)*(A.shape[0]-1)],[(x/TW+.5)*(A.shape[1]-1)]],order=1)[0]*4-2.6)*.055
# ------------------------------------------------------------ knife, local axes: x to the tip, y to the back, z up
kn=bpy.data.objects.new("knife",None); S.collection.objects.link(kn)
NK=(6.2,16.2) if C["sp"](0)-C["ed"](0)>40 else (4.0,13.2)
def blade(tex):
    nx,ny=1300,220; x=np.concatenate([np.linspace(-13,LEN-6,nx-160),LEN-6+6*np.sin(np.linspace(0,1,161)[1:]*np.pi/2)]); xc=np.minimum(x,LEN); s=SP(xc); e=ED(xc); v=np.linspace(0,1,ny); s0,e0=float(SP(0)),float(ED(0)); k=C["h"]; nt,nb=s0-NK[0],s0-NK[1]
    # the neck: behind the heel the blade narrows to the tang
    r=6.5*min(1,(s0-e0)/48); e=np.where(x<0,e0+(nb-e0)*np.sqrt(np.clip(1-(1-np.clip(-x/r,0,1))**2,0,1)),e); s=np.where(x<0,s0-NK[0]*np.clip((-x-r)/3,0,1)**.6,s)
    X,Vv=np.meshgrid(x,v); Yy=e+(s-e)*Vv; full=np.maximum(SP(xc)-ED(xc),.05); d=np.clip(Yy-ED(np.maximum(xc,0)),0,None); T=np.interp(x,[-13,0,LEN*.5,LEN*.83,LEN],C["T"])
    if C["style"]=="mirror": sg=.56*full; half=T/2*np.minimum(1,d/sg); half=half-.10*np.clip((d-sg)/(full-sg),0,1)**2   # one wide bevel, a crisp line, then flat
    else: half=T/2*(1-(1-np.clip(d/full,0,1))**1.9)
    half=np.minimum(half,d*.26+.012); half*=1-.35*np.clip((Vv-.975)/.025,0,1)**2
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
WOOD=dict(cherry=[(.28,(.075,.018,.009)),(.52,(.185,.052,.022)),(.80,(.33,.115,.050))],magnolia=[(.28,(.34,.215,.105)),(.52,(.50,.345,.185)),(.80,(.62,.47,.29))],maple=[(.28,(.27,.115,.060)),(.52,(.46,.225,.125)),(.80,(.60,.345,.205))],ebony=[(.28,(.0045,.0035,.0035)),(.55,(.011,.008,.007)),(.88,(.050,.030,.021))],rosewood=[(.28,(.018,.0055,.005)),(.52,(.070,.017,.013)),(.80,(.165,.046,.028))])
def handle():
    off=lambda x: float(SP(0))-(NK[0]+NK[1])/2-.5-(-x-13)*.035; kh=C["h"]
    # cherry wood
    m=N("cherry"); o=m.add("TexCoord").outputs["Object"]; w=m.add("TexWave",{"Vector":m.add("Mapping",{0:o,1:(0,1.9,2.6),2:(0,.05,.03),3:(.16,1,1)}).outputs[0],"Scale":.80,"Distortion":5.5,"Detail":3,"Detail Scale":.55},wave_type="RINGS",rings_direction="X").outputs[1]
    f=m.noise(m.add("Mapping",{0:o,3:(1.2,42,42)}).outputs[0],1,4,.65); p=m.noise(m.add("Mapping",{0:o,3:(5,95,95)}).outputs[0],1,1); fl=m.noise(m.add("Mapping",{0:o,3:(9,1.4,1.4)}).outputs[0],1,2); mx=m.math("ADD",m.math("MULTIPLY",w,.55),m.math("MULTIPLY",f,.50)); mx=m.math("ADD",mx,m.math("MULTIPLY",fl,.12))
    base=m.ramp(mx,*WOOD[C["wood"]]); dk=m.rng(p,.30,.36,.45,1); base=m.add("MixRGB",{0:1,1:base,2:dk},blend_type="MULTIPLY").outputs[0]
    m.set(Base_Color=base,Roughness=m.rng(f,.3,.7,.30,.42),Specular_IOR_Level=.5,Coat_Weight=.18,Coat_Roughness=.22,Normal=m.bump(p,.012,.35))
    hn=N("horn"); o=hn.add("TexCoord").outputs["Object"]; q=hn.noise(hn.add("Mapping",{0:o,3:(.55,2.2,2.2)}).outputs[0],1.3,5,.6); hn.set(Base_Color=hn.ramp(q,*dict(horn=[(.42,(.006,.005,.005)),(.62,(.020,.014,.011)),(.75,(.10,.066,.045))],blond=[(.36,(.055,.022,.010)),(.52,(.30,.165,.075)),(.70,(.58,.42,.25))],bone=[(.36,(.50,.42,.31)),(.55,(.66,.59,.47)),(.75,(.74,.69,.59))])[C["ferrule"]]),Roughness=.16 if C["ferrule"]!="bone" else .26,Specular_IOR_Level=.55,Normal=hn.bump(hn.noise(o,60,2),.002,.2))
    cu=N("copper").set(Metallic=1.,Base_Color=(.80,.43,.32,1) if C["ring"]=="copper" else (.82,.82,.84,1),Roughness=.22)
    HL=150 if kh>.9 else 124; hw=lambda x: min(1,(-x-13)/(HL-30)); sec=lambda x: ((25.0-3.3*(1-hw(x)))*kh,(21.5-2.6*(1-hw(x)))*kh)
    def part(n,xs,mat,g=0):
        R=[]
        for x,i in xs: h,w=sec(x); R.append(octa(x,h-2*i+g,w-2*i+g,(5.4-i*.55)*kh,off(x)))
        loft(n,R[::-1],mat)
    part("ferrule",[(-10.2,1.3),(-10.5,.5),(-11.2,.12),(-12,0),(-38.0,0),(-38.2,.10)],hn.m); part("ring",[(-38.2,.04),(-38.3,0),(-40.0,0),(-40.1,.04)],cu.m if C["ring"] else hn.m,.04 if C["ring"] else 0)
    xs=[(-40.1,.10),(-40.3,0)]+[(x,0) for x in np.linspace(-50,1.6-HL,10)]+[(.9-HL,.18),(.3-HL,.65),(-HL,1.5)]; part("grip",xs,m.m)
    rs=N("slot").set(Base_Color=(.004,.004,.004,1),Roughness=.5); h=(NK[1]-NK[0])*.41*2; h=h/1.0; V=[(-1.012,off(-10)*.1-h*.1,-.24),(-1.012,off(-10)*.1+h*.1,-.24),(-1.012,off(-10)*.1+h*.1,.24),(-1.012,off(-10)*.1-h*.1,.24)]; mesh("slot",V,[(0,1,2,3)],rs.m,None,kn)
blade(NAME); handle()
# lies on its side: the handle and the edge near the tip touch the wood. The knife is centred on its part of the table
HL=150 if C["h"]>.9 else 124; RZ=1.10*C["h"]; ROT=math.radians(C["rot"]); mid=(LEN-HL)/20; low=float(ED(LEN*.86))*.1
kn.matrix_world=Matrix.Translation((-mid*math.cos(ROT)+.45,-mid*math.sin(ROT)-.35,RZ))@Matrix.Rotation(ROT,4,"Z")@Matrix.Rotation(math.asin((RZ-.03)/(LEN*.1)),4,"Y")
# ------------------------------------------------------------ petals
def petalmat():
    m=N("petal"); t=m.t; u=m.add("SeparateXYZ",{0:m.add("UVMap",uv_map="UV").outputs[0]}); v=u.outputs[1]; x=u.outputs[0]; rn=m.add("ObjectInfo").outputs["Random"]
    ang=m.math("DIVIDE",m.math("SUBTRACT",x,.5),m.math("ADD",v,.25)); ve=m.noise(m.add("CombineXYZ",{0:m.math("MULTIPLY",ang,34),1:m.math("MULTIPLY",v,1.6),2:rn}).outputs[0],1,3,.55)
    c=m.ramp(m.math("ADD",v,m.math("MULTIPLY",m.math("SUBTRACT",ve,.5),.22)),(.0,(.66,.11,.21)),(.18,(.86,.40,.50)),(.50,(.94,.66,.72)),(1.,(.95,.75,.79))); tn=m.add("HueSaturation",{"Saturation":m.rng(rn,0,1,.85,1.35),"Value":m.rng(rn,0,1,.98,.86),"Color":c}).outputs[0]
    m.set(Base_Color=tn,Roughness=.5,Specular_IOR_Level=.3,Sheen_Weight=.12,Normal=m.bump(ve,.012,.5)); tr=m.add("BsdfTranslucent",{0:tn}); mx=m.add("MixShader",{0:.42,1:m.b.outputs[0],2:tr.outputs[0]}); t.links.new(mx.outputs[0],[n for n in t.nodes if n.type=="OUTPUT_MATERIAL"][0].inputs[0]); return m.m

for o in list(bpy.data.objects):
    if o==TAB: bpy.data.objects.remove(o)
kn.matrix_world=Matrix.Identity(4); bpy.context.view_layer.update(); print([ (o.name,o.type,o.parent.name if o.parent else None) for o in bpy.data.objects]); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT))
