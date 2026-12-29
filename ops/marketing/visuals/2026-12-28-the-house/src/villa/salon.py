from kit import *
# ---------- shell
def grid(m,x0,x1,y0,y1,z,sx,sy,g=.003,th=.06,off=True,r=.0025):
    f=None; k=0; x=x0
    while x<x1-1e-6:
        y=y0-(sy*.5 if off and k%2 else 0)
        while y<y1-1e-6:
            if y+sy>y1+1e-6: box(sx-g,y1-y-g,th,m,T3(x+sx/2,(y+y1)/2,z-th/2),r)
            else: t=T3(x+sx/2,y+sy/2,z-th/2); f=box(sx-g,sy-g,th,m,t,r) if f is None else inst(f,t)
            y+=sy
        x+=sx; k+=1
grid("lime",-7.2,6,-9.6,2.4,0,1.2,2.4); box(14,13,.05,"soot",T3(-.5,-3.5,-.09),.002)
grid("nutc",-7.2,5.4,-9.6,2.2,CEIL+.03,.225,3.2,.006,.03); box(13,12.4,.05,"soot",T3(-.9,-3.7,CEIL+.09),.002)       # boards run outside as an eave
box(13,.10,.16,"bronzed",T3(-.9,2.25,CEIL+.05),.004)
# marble wall with one long opening for the fire
FX0,FX1,FZ0,FZ1=1.86,3.86,.52,1.02; WY=-.55; X1=5.4
def slabx(x0,x1,z0,z1): box(x1-x0-.002,.05,z1-z0-.002,"viola",T3((x0+x1)/2,WY+.025,(z0+z1)/2),.0015)
slabx(WX,2.86,FZ1,CEIL+.2); slabx(2.86,4.47,FZ1,CEIL+.2); slabx(WX,FX0,0,FZ1); slabx(FX0,FX1,0,FZ0); slabx(FX1,4.47,0,FZ1); slabx(4.47,X1,0,CEIL+.2)
box(.05,.9,CEIL+.2,"viola",T3(WX+.025,WY+.45,CEIL/2),.0015); box(5,.05,CEIL+.2,"soot",T3(3.6,WY+.9,CEIL/2),.002)
for a in ((FX1-FX0,.02,FZ1-FZ0,(FX0+FX1)/2,WY+.46,(FZ0+FZ1)/2),(FX1-FX0,.46,.02,(FX0+FX1)/2,WY+.25,FZ0-.01),(FX1-FX0,.46,.02,(FX0+FX1)/2,WY+.25,FZ1+.01),(.02,.46,FZ1-FZ0,FX0-.01,WY+.25,(FZ0+FZ1)/2),(.02,.46,FZ1-FZ0,FX1+.01,WY+.25,(FZ0+FZ1)/2)): box(a[0],a[1],a[2],"soot",T3(*a[3:]),.002)
[box(*q[:3],"bronze",T3(*q[3:]),.002) for q in ((FX1-FX0+.03,.03,.015,(FX0+FX1)/2,WY-.002,FZ0),(FX1-FX0+.03,.03,.015,(FX0+FX1)/2,WY-.002,FZ1),(.015,.03,FZ1-FZ0,FX0,WY-.002,(FZ0+FZ1)/2),(.015,.03,FZ1-FZ0,FX1,WY-.002,(FZ0+FZ1)/2))]
box(X1-WX,.52,.11,"violat",T3((WX+X1)/2,WY-.26,.315),.004); box(X1-WX-.1,.40,.20,"soot",T3((WX+X1)/2+.05,WY-.18,.10),.002); emis("led",(1,.60,.30),7); box(X1-WX,.012,.008,"led",T3((WX+X1)/2,WY-.40,.255),.001)       # floating bench, lit from below
box(.05,9,CEIL,"nutw",T3(X1,-5,CEIL/2),.002)
# fire: licking sheets over dark pebbles
def flame(x,y,h,w,seed):
    n=f"fl{seed}"; m=bpy.data.materials.new(n); m.use_nodes=True; M[n]=m; t=m.node_tree; t.nodes.clear(); N,L=t.nodes.new,t.links.new; uv=N("ShaderNodeTexCoord"); q=N("ShaderNodeSeparateXYZ"); L(uv.outputs["Generated"],q.inputs[0]); e=N("ShaderNodeEmission"); r=ramp(N,[(0,(.10,.16,.9)),(.10,(1,.30,.05)),(.40,(1,.42,.09)),(1,(1,.17,.02))]); L(q.outputs[2],r.inputs[0]); L(r.outputs[0],e.inputs[0]); e.inputs[1].default_value=7
    sd=mathn(N,L,"SUBTRACT",1.,mathn(N,L,"POWER",mathn(N,L,"ABSOLUTE",mathn(N,L,"MULTIPLY",mathn(N,L,"SUBTRACT",q.outputs[0],.5),2.)),1.6)); al=mathn(N,L,"MULTIPLY",sd,mathn(N,L,"POWER",mathn(N,L,"SUBTRACT",1.,q.outputs[2]),.8)); al=mathn(N,L,"MULTIPLY",al,.30); tr=N("ShaderNodeBsdfTransparent"); mx=N("ShaderNodeMixShader"); L(al,mx.inputs[0]); L(tr.outputs[0],mx.inputs[1]); L(e.outputs[0],mx.inputs[2]); o=N("ShaderNodeOutputMaterial"); L(mx.outputs[0],o.inputs[0])
    R=np.random.default_rng(seed); a=R.uniform(0,6,3); V=[];F=[]
    for i in range(24):
        z=i/23; c=.05*z*math.sin(5*z+a[0])+.02*math.sin(11*z+a[1])*z; ww=w*(math.sin(pi*min(1,z*.8+.22))**.9)*(1-z**3)
        for j in range(9): u=j/8-.5; V.append((x+c+u*ww,y+.03*math.sin(u*4+a[2]+z*3),FZ0+.035+z*h))
    for i in range(23):
        for j in range(8): F.append((i*9+j,i*9+j+1,(i+1)*9+j+1,(i+1)*9+j))
    o=mesh("flame",V,F,n,180); o.visible_shadow=False
R=np.random.default_rng(5); i=0
for x in np.arange(FX0+.16,FX1-.12,.030): i+=1; flame(x+R.uniform(-.02,.02),WY+.22+R.uniform(-.09,.09),R.uniform(.12,.34)*(1+.35*math.sin(x*5)),R.uniform(.04,.10),i)
pb=None
for k in range(230):
    t=T3(R.uniform(FX0+.04,FX1-.04),WY+R.uniform(.06,.42),FZ0+.012,R.uniform(0,6),R.uniform(-.4,.4))@Matrix.Diagonal((R.uniform(.7,1.4),R.uniform(.7,1.2),.65,1)); pb=ball("peb",.024,"cer",t,n=16) if pb is None else inst(pb,t)
for x in (2.25,2.86,3.47): LG('fire',area(.55,.22,(x,WY+.12,FZ0+.20),(x,WY-2,FZ0-.1),10,(1,.42,.13)))
# ---------- glass front
for x in (-6.35,-3.8,WX-.03): box(.045,.09,CEIL,"bronzed",T3(x,0,CEIL/2),.003)
box(9,.09,.035,"bronzed",T3(-3.2,0,.012),.003); box(9,.09,.05,"bronzed",T3(-3.2,0,CEIL-.02),.003)
m=bpy.data.materials.new("pane"); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); M["pane"]=m; a,b,f,mx,o=(t.nodes.new(k) for k in ("ShaderNodeBsdfTransparent","ShaderNodeBsdfGlossy","ShaderNodeFresnel","ShaderNodeMixShader","ShaderNodeOutputMaterial")); a.inputs[0].default_value=(.90,.93,.92,1); b.inputs["Roughness"].default_value=.0; f.inputs[0].default_value=1.38; L=t.links.new; L(f.outputs[0],mx.inputs[0]); L(a.outputs[0],mx.inputs[1]); L(b.outputs[0],mx.inputs[2]); L(mx.outputs[0],o.inputs[0]); mesh("pane",[(-7,0,0),(WX,0,0),(WX,0,CEIL),(-7,0,CEIL)],[(0,1,2,3)],"pane")
# ---------- outside: terrace, pool, sea, sky
grid("lime",-9.6,9.6,2.4,4.0,-.02,1.2,.8,off=False)
def water(n,c,sc,h,e=0,rough=.02):
    m,b=principled(n,**{"Base Color":(*c,1),"Roughness":rough,"Specular IOR Level":.5}); N,L,b=nodes(m); g=N("ShaderNodeNewGeometry"); mp=N("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(1,.45,1); L(g.outputs["Position"],mp.inputs["Vector"]); q=noise(N,L,mp.outputs[0],sc,4); bump(N,L,b,q.outputs[0],.35,h)
    if e: b.inputs["Emission Color"].default_value=(*c,1); b.inputs["Emission Strength"].default_value=e
water("pool",(.006,.060,.072),1.3,.05,.42); water("sea",(.010,.020,.030),.35,.35,0,.10); mesh("pool",[(-30,4,-.07),(30,4,-.07),(30,26,-.07),(-30,26,-.07)],[(0,1,2,3)],"pool"); mesh("sea",[(-4000,26.02,-14),(4000,26.02,-14),(4000,9000,-14),(-4000,9000,-14)],[(0,1,2,3)],"sea")
Rg=np.random.default_rng(3); X=np.linspace(-2600,500,240); prof=np.clip(gf(Rg.normal(0,1,240),16)*330+95*np.exp(-((X+1500)/800)**2)+12,0,None)*np.clip((420-X)/900,0,1); principled("hill",**{"Base Color":(.018,.022,.030,1),"Roughness":1.}); mesh("hill",[(x,3600,-14) for x in X]+[(x,3600,-14+z) for x,z in zip(X,prof)],[(i,i+1,241+i,240+i) for i in range(239)],"hill"); emis("town",(1,.62,.30),30); d=None
for k in range(60):
    x=Rg.uniform(-2500,150); z=np.interp(x,X,prof); t=T3(x,3590,-14+abs(Rg.normal(0,.22))*z+3); q=Rg.uniform(.7,1.5); d=ball("town",1.,"town",t@Matrix.Scale(q,4),n=8) if d is None else inst(d,t@Matrix.Scale(q,4))
w=bpy.data.worlds.new("w"); s.world=w; w.use_nodes=True; t=w.node_tree; N,L=t.nodes.new,t.links.new; bg=t.nodes["Background"]; tc=N("ShaderNodeTexCoord"); q=N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"],q.inputs[0]); r=ramp(N,[(0,(.05,.05,.06)),(.495,(.10,.08,.08)),(.502,(.95,.40,.17)),(.518,(.72,.36,.24)),(.545,(.36,.29,.32)),(.60,(.135,.180,.285)),(1,(.022,.045,.105))]); L(mathn(N,L,"ADD",mathn(N,L,"MULTIPLY",q.outputs[2],.5),.5),r.inputs[0]); L(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.62
def olive(x,y,h,seed):          # a small tree in a round pot, lit from its foot
    cyl(.34,0,.55,"cer",T3(x,y),.40,.02); P=curve_even([(x,y,.5),(x+.06,y,.95),(x-.05,y+.04,1.35),(x+.05,y,1.7)],.05); tube("trunk",P,np.linspace(.055,.030,len(P)),"bark",n=12,up=(.3,.9,.1))
    for k in range(5): branch(T3(x+.02*k,y,1.15+.13*k)@Matrix.Scale(1.55,4),seed+k,7,.62)
    l=bpy.data.lights.new("u","SPOT"); l.energy=70; l.spot_size=1.5; l.spot_blend=.8; l.color=(1,.66,.36); l.shadow_soft_size=.05; o=LG("room",link(bpy.data.objects.new("u",l))); o.location=(x+.5,y-.45,.05); o.rotation_euler=(Vector((x,y,1.9))-o.location).to_track_quat("-Z","Y").to_euler()
olive(-4.35,2.5,2,20)
def sheer(x0,x1,y,wl,seed):
    curtain(x0,x1,y,CEIL-.03,"sheerm",.05,wl,seed)
b=M["sheerm"].node_tree.nodes["Principled BSDF"]; b.inputs["Transmission Weight"].default_value=.0; t=M["sheerm"].node_tree; N,L=t.nodes.new,t.links.new; o=[q for q in t.nodes if q.type=="OUTPUT_MATERIAL"][0]; tl=N("ShaderNodeBsdfTranslucent"); tl.inputs[0].default_value=(.74,.68,.58,1); tr=N("ShaderNodeBsdfTransparent"); m1,m2=N("ShaderNodeMixShader"),N("ShaderNodeMixShader"); m1.inputs[0].default_value=.45; m2.inputs[0].default_value=.22; L(b.outputs[0],m1.inputs[1]); L(tl.outputs[0],m1.inputs[2]); L(m1.outputs[0],m2.inputs[1]); L(tr.outputs[0],m2.inputs[2]); L(m2.outputs[0],o.inputs[0])
sheer(-5.2,-3.35,-.22,.115,4); sheer(.80,1.22,-.22,.085,6)
# ---------- soft goods
def soft(n,m,mt,sc=(1,1,1),sub=1):
    d=np.load(f"sim/{n}.npz"); o=mesh(n,[tuple(v) for v in d["V"]*np.array(sc)],[tuple(f) for f in d["F"]],m,180,mt); q=o.modifiers.new("s","SUBSURF"); q.levels=q.render_levels=sub; return o
def welt(w,d,z,r,m,mt): P=[(sx*(w/2-r)+r*math.cos(t),sy*(d/2-r)+r*math.sin(t),z) for sx,sy,t0 in ((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)) for t in np.linspace(t0,t0+pi/2,8)]; tube("welt",curve_even(P,.02,True),.0045,m,n=8,loop=True,mat=mt)
def bigsofa():       # low, deep, three bays; the left bay runs forward as a chaise. origin: centre of the back at the floor
    U=1.10; Wd=3*U
    box(Wd-.10,1.02,.09,"bronzed",T3(0,.52-1.10,.055),.004); box(U-.10,.78,.09,"bronzed",T3(-U,-1.40,.055),.004)
    cushion(Wd,1.10,.17,"sofa",T3(0,-.55,.185),.006,.045,.001,pipe=False); cushion(U,.78,.17,"sofa",T3(-U,-1.45,.185),.006,.045,.001,pipe=False)
    cushion(Wd+.04,.24,.50,"sofa",T3(0,-.10,.42),.012,.085,.002,pipe=False); cushion(.26,1.12,.36,"sofa",T3(Wd/2+.11,-.54,.35),.012,.085,.002,pipe=False)
    for k,(n,x,y,ln) in enumerate((("chaise",-U,-1.04,1.62),("seat",0,-.65,.86),("seat2",U,-.65,.86))): soft(n,"sofa",T3(x,y,.375),(.955,.985,.62))
    for k,(n,x) in enumerate((("back1",-U),("back2",0),("back3",U))): soft(n,"sofa",T3(x,-.335,.70,[.02,-.015,.02][k],pi/2-.22),(.95,.98,.70))
SX_,SY_=-1.12,-.95
def S(x,y,z,rz=0,rx=0,ry=0): return T3(SX_,SY_)@T3(x,y,z,rz,rx,ry)
group(bigsofa,T3(SX_,SY_))
soft("pa","flax",S(-1.36,-.58,.70,.22,pi/2-.42)); soft("pb","wine",S(-.97,-.70,.675,-.14,pi/2-.52)); soft("pa","oat2",S(1.36,-.60,.70,-.26,pi/2-.42)); soft("pc","umber",S(.98,-.74,.615,.10,pi/2-.55))
def throwover():        # folded wool over the chaise end: lies flat, turns the edge, hangs in soft folds
    nx,ny=90,150; w=.50; V=[];F=[]; top=.535; edge=-1.905; r=.055
    for j in range(ny+1):
        s_=j/ny*1.12
        for i in range(nx+1):
            u=(i/nx-.5); f=math.sin(u*21+.6*math.sin(s_*5))*.5+.35*math.sin(u*9+1.3)
            if s_<.62: y,z,nk=edge+r+(.62-s_),top,0
            elif s_<.62+r*pi/2: a=(s_-.62)/r; y,z,nk=edge+r-r*math.sin(a),top-r+r*math.cos(a),a/(pi/2)*.35
            else: d=s_-.62-r*pi/2; y,z,nk=edge,top-r-d,.35+d*1.7
            lift=.016+.011*math.sin(u*19+s_*4)+.006*math.sin(s_*17+u*6); V.append((-1.18+u*w*(1-.10*max(0,nk-.3))+.012*math.sin(s_*4),y-(nk>0)*(.012+max(0,f)*.055*nk)-(0),z+(lift if nk==0 else lift*(1-min(1,nk)))))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; F.append((a,a+1,a+nx+2,a+nx+1))
    o=mesh("throw",V,F,"wine",180,S(0,0,0)); q=o.modifiers.new("s","SOLIDIFY"); q.thickness=.009; k=None; R2=random.Random(4)
    for i in range(0,nx+1): t=S(0,0,0)@Matrix.Translation(V[ny*(nx+1)+i])@Matrix.Rotation(R2.uniform(-.2,.2),4,"Y"); k=tube("fr",[(0,0,.004),(.002,-.003,-.03),(0,0,-.065)],.0026,"wine",n=6,up=(1,0,0),mat=t) if k is None else inst(k,t)
throwover()
def barrel(m="mohair"):       # a low swivel chair: one curved back that melts into the arms
    A=np.linspace(-2.18,2.18,90); rr=[]
    for q in A:
        e=abs(q)/2.18; top=.70-.17*e**2.2; th=.085*(1-max(0,e-.93)*4); R0=.40; ring=[]
        for b in np.linspace(0,2*pi,34,endpoint=False):
            cb,sb=math.cos(b),math.sin(b); x=np.sign(cb)*abs(cb)**.75*th; z=(top+.12)/2+np.sign(sb)*abs(sb)**.55*(top-.12)/2; rad=R0+x+.05*(z-.4); ring.append((rad*math.sin(q),rad*math.cos(q)*1.02,z))
        rr.append(ring)
    loft("shell",rr,m,caps=True,smooth=180); cyl(.27,.0,.03,"bronzed",e=.006); cyl(.36,.03,.13,m,e=.03)
    lathe("seat",[(.0005,.14),(.30,.14),(.335,.17),(.345,.27),(.335,.36),(.30,.405),(.20,.425),(.0005,.432)],m,n=96,smooth=180); tube("w",[(.337*math.cos(a),.337*math.sin(a),.352) for a in np.linspace(0,2*pi,80,endpoint=False)],.0045,m,n=8,loop=True)
group(barrel,T3(2.10,-3.05,.02,-2.15+pi-.35)); soft("pc","flax",T3(2.26,-2.86,.63,-.95,pi/2-.40),(.70,.80,.85))
# ---------- tables and objects
slab(1.30,.86,.05,.33,"violat",3.2,T3(-.10,-2.92,.02),.012); box(1.05,.62,.05,"soot",T3(-.10,-2.92,.045),.004)
cyl(.27,0,.45,"bronze",T3(.78,-2.42,.02),e=.012,n=96)
for k,(w_,d_,h_,c) in enumerate(((.36,.27,.038,"cer"),(.33,.25,.030,"ivory"),(.29,.22,.034,"wine"))): box(w_,d_,h_,c,T3(-.38,-2.90,.352+[.019,.053,.085][k],[.12,.06,.16][k]),.003); box(w_-.012,d_-.008,h_-.010,"ivory",T3(-.378+.006,-2.90,.352+[.019,.053,.085][k],[.12,.06,.16][k]),.001)
lathe("bowl",[(.0005,.0),(.07,.0),(.085,.012),(.165,.075),(.185,.10),(.178,.10),(.155,.075),(.07,.022),(.0005,.018)],"cer",mat=T3(.16,-3.0,.35),n=96,smooth=60)
vase("a","cer",T3(.78,-2.42,.47),1.05); branch(T3(.78,-2.42,.74),14,5,.62)
emis("wick",(1,.55,.20),40)
for x,y,z,h in ((1.52,WY-.27,.37,.17),(1.63,WY-.20,.37,.11),(4.32,WY-.25,.37,.14)): cyl(.036,0,h,"ivory",T3(x,y,z),e=.006); ball("fl",.007,"wick",T3(x,y,z+h+.022)@Matrix.Diagonal((1,1,2.4,1)),n=16)
vase("u","cer",T3(4.05,WY-.27,.37))
def reading(x,y):      # a hair-thin bronze stem with one bar of light
    cyl(.13,0,.018,"bronze",T3(x,y),e=.004); rod((x,y,.01),(x,y,1.62),.007,"bronze"); rod((x-.02,y,1.60),(x+.52,y-.22,1.60),.009,"bronze"); emis("bar",(1,.66,.36),26); rod((x+.20,y-.095,1.588),(x+.50,y-.213,1.588),.0055,"bar").visible_glossy=False; area(.30,.03,(x+.35,y-.15,1.575),(x+.35,y-.15,0),7,(1,.68,.38))
reading(-3.18,-1.25)
# rug: real wool pile
fabric("rugbase",(.56,.48,.38),"rug",(.40,.33,.25)); linen("wool",(.74,.66,.55),300,.3); RG=mesh("rugp",[(x,y,.018) for y in np.linspace(-3.85,-1.35,33) for x in np.linspace(-2.75,1.45,46)],[(j*46+i,j*46+i+1,(j+1)*46+i+1,(j+1)*46+i) for j in range(32) for i in range(45)],"rugbase"); box(4.2,2.5,.016,"rugbase",T3(-.65,-2.6,.009),.005)
if "nohair" not in OPT:
    RG.data.materials.append(M["wool"]); pm=RG.modifiers.new("h","PARTICLE_SYSTEM"); st=pm.particle_system.settings; st.type="HAIR"; st.count=26000; st.hair_length=.020; st.child_type="SIMPLE"; st.rendered_child_count=26; st.child_radius=.030; st.child_roundness=.6; st.material=2; st.root_radius=.9; st.tip_radius=.45; st.radius_scale=.0016; st.roughness_1=.006; st.roughness_2=.010; st.roughness_endpoint=.006; st.clump_factor=.55; st.hair_step=2; st.render_step=2
# ---------- light
def spot(p,to,e,size,bl,c=(1,.80,.58),r=.03): l=bpy.data.lights.new("s","SPOT"); l.energy=e; l.spot_size=math.radians(size); l.spot_blend=bl; l.color=c; l.shadow_soft_size=r; o=link(bpy.data.objects.new("s",l)); o.location=p; o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat("-Z","Y").to_euler(); return o
emis("cove",(1,.64,.35),4); box(X1-WX,.02,.012,"cove",T3((WX+X1)/2,WY-.10,CEIL+.11),.001); area(X1-WX,.05,((WX+X1)/2,WY-.10,CEIL-.01),((WX+X1)/2,WY-.02,0),20,(1,.68,.40))
for p,q,e,z in (((-1.1,-3.4,CEIL),(-1.1,-1.5,.5),210,54),((-2.9,-2.9,CEIL),(-2.2,-2.0,.4),130,48),((.15,-3.9,CEIL),(-.05,-2.9,.3),120,40),((2.3,-4.1,CEIL),(2.1,-3.0,.4),170,42),((.4,-2.6,CEIL),(.4,-1.5,.5),110,46)): spot(tuple(np.array(p)-(0,0,.02)),q,e,z,.7); cyl(.035,CEIL-.012,CEIL+.01,"bronzed",T3(p[0],p[1]),e=.003,n=32)
spot((-3.9,-1.9,CEIL-.05),(-4.1,-.2,1.2),60,60,.8); LG('out',area(6,2.4,(-2.6,.6,1.7),(-1.5,-4,.6),60,(.74,.80,1))); area(5,1.4,(.5,-8.6,2.6),(0,-2,.6),75,(1,.80,.62))
for o in s.objects:
    if o.type=="LIGHT" and o.data.type=="AREA": o.visible_glossy=False

CAMS=dict(
 main=dict(wide=((.15,-7.05,1.34),(.05,0,1.14),30,0,0,3.2,4.9),tall=((.50,-7.2,1.34),(.55,0,1.30),34,0,-.05,3.2,4.9)),
 sofa=dict(wide=((1.05,-4.55,1.12),(-1.35,-1.25,.60),36,.13,0,2.2,3.8),tall=((.55,-4.55,1.15),(-1.05,-1.2,.62),38,0,-.16,2.2,3.7)),
 chair=dict(wide=((.35,-5.55,1.02),(2.12,-2.9,.50),42,.13,0,2.0,3.0),tall=((.55,-5.75,1.02),(2.12,-2.9,.50),42,0,-.16,2.0,3.1)),
 table=dict(wide=((-1.55,-5.0,1.18),(.12,-2.80,.28),40,.13,0,2.0,2.7),tall=((-1.25,-5.2,1.22),(.12,-2.80,.28),40,0,-.16,2.0,2.8)),
 lamp=dict(wide=((-1.75,-3.55,1.42),(-3.05,-1.2,1.22),36,.13,0,2.0,2.7),tall=((-1.75,-3.9,1.42),(-3.02,-1.2,1.15),38,0,-.16,2.0,3.0)))
FAB=dict(sofa=1,mohair=2)
DOTS=dict(sofa=(-1.10,-1.55,.52),chair=(1.98,-3.25,.46),table=(-.10,-3.05,.36),lamp=(-3.0,-1.33,1.60),side=(.78,-2.55,.42))
import shoot; shoot.go("salon",CAMS,FAB,DOTS)
