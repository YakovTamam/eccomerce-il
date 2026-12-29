# Parts every room of the house shares. The sea lies beyond x=0..; outside() can be turned to any side.
from kit import *
def grid(m,x0,x1,y0,y1,z,sx,sy,g=.003,th=.06,off=True,r=.0025):
    f=None; k=0; x=x0
    while x<x1-1e-6:
        y=y0-(sy*.5 if off and k%2 else 0)
        while y<y1-1e-6:
            if y+sy>y1+1e-6: box(sx-g,y1-y-g,th,m,T3(x+sx/2,(y+y1)/2,z-th/2),r)
            else: t=T3(x+sx/2,y+sy/2,z-th/2); f=box(sx-g,sy-g,th,m,t,r) if f is None else inst(f,t)
            y+=sy
        x+=sx; k+=1
FZ0=.52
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
def shell(x0,x1,y0,y1,ex=0,axis=1):       # floor and boarded ceiling; ex: how far they run outside on the left
    grid("lime",x0-ex-1.2,x1+.6,y0,y1,0,1.2,2.4); box(x1-x0+ex+3,y1-y0+1,.05,"soot",T3((x0+x1-ex)/2,(y0+y1)/2,-.09),.002)
    grid("nutc",x0-ex,x1+.2,y0,y1,CEIL+.03,.225,3.2,.006,.03); box(x1-x0+ex+1,y1-y0+1,.05,"soot",T3((x0+x1-ex)/2,(y0+y1)/2,CEIL+.09),.002)
def pane(P):
    m=bpy.data.materials.new("pane"); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); M["pane"]=m; a,b,f,mx,o=(t.nodes.new(k) for k in ("ShaderNodeBsdfTransparent","ShaderNodeBsdfGlossy","ShaderNodeFresnel","ShaderNodeMixShader","ShaderNodeOutputMaterial")); a.inputs[0].default_value=(.90,.93,.92,1); b.inputs["Roughness"].default_value=.0; f.inputs[0].default_value=1.38; L=t.links.new; L(f.outputs[0],mx.inputs[0]); L(a.outputs[0],mx.inputs[1]); L(b.outputs[0],mx.inputs[2]); L(mx.outputs[0],o.inputs[0]); mesh("pane",P,[(0,1,2,3)],"pane")
def leftglass(x,y0,y1,ms):       # a glass wall on the left
    [box(.09,.045,CEIL,"bronzed",T3(x,y,CEIL/2),.003) for y in ms]; box(.09,y1-y0,.035,"bronzed",T3(x,(y0+y1)/2,.012),.003); box(.09,y1-y0,.05,"bronzed",T3(x,(y0+y1)/2,CEIL-.02),.003); pane([(x,y0,0),(x,y1,0),(x,y1,CEIL),(x,y0,CEIL)])
def water(n,c,sc,h,e=0,rough=.02):
    m,b=principled(n,**{"Base Color":(*c,1),"Roughness":rough,"Specular IOR Level":.5}); N,L,b=nodes(m); g=N("ShaderNodeNewGeometry"); mp=N("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(1,.45,1); L(g.outputs["Position"],mp.inputs["Vector"]); q=noise(N,L,mp.outputs[0],sc,4); bump(N,L,b,q.outputs[0],.35,h)
    if e: b.inputs["Emission Color"].default_value=(*c,1); b.inputs["Emission Strength"].default_value=e
def outside():
    grid("lime",-9.6,9.6,2.4,4.0,-.02,1.2,.8,off=False)
    water("pool",(.006,.060,.072),1.3,.05,.42); water("sea",(.010,.020,.030),.35,.35,0,.10); mesh("pool",[(-30,4,-.07),(30,4,-.07),(30,26,-.07),(-30,26,-.07)],[(0,1,2,3)],"pool"); mesh("sea",[(-4000,26.02,-14),(4000,26.02,-14),(4000,9000,-14),(-4000,9000,-14)],[(0,1,2,3)],"sea")
    Rg=np.random.default_rng(3); X=np.linspace(-2600,500,240); prof=np.clip(gf(Rg.normal(0,1,240),16)*330+95*np.exp(-((X+1500)/800)**2)+12,0,None)*np.clip((420-X)/900,0,1); principled("hill",**{"Base Color":(.018,.022,.030,1),"Roughness":1.}); mesh("hill",[(x,3600,-14) for x in X]+[(x,3600,-14+z) for x,z in zip(X,prof)],[(i,i+1,241+i,240+i) for i in range(239)],"hill"); emis("town",(1,.62,.30),30); d=None
    for k in range(60):
        x=Rg.uniform(-2500,150); z=np.interp(x,X,prof); t=T3(x,3590,-14+abs(Rg.normal(0,.22))*z+3); q=Rg.uniform(.7,1.5); d=ball("town",1.,"town",t@Matrix.Scale(q,4),n=8) if d is None else inst(d,t@Matrix.Scale(q,4))
    w=bpy.data.worlds.new("w"); bpy.context.scene.world=w; w.use_nodes=True; t=w.node_tree; N,L=t.nodes.new,t.links.new; bg=t.nodes["Background"]; tc=N("ShaderNodeTexCoord"); q=N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"],q.inputs[0]); r=ramp(N,[(0,(.05,.05,.06)),(.495,(.10,.08,.08)),(.502,(.95,.40,.17)),(.518,(.72,.36,.24)),(.545,(.36,.29,.32)),(.60,(.135,.180,.285)),(1,(.022,.045,.105))]); L(mathn(N,L,"ADD",mathn(N,L,"MULTIPLY",q.outputs[2],.5),.5),r.inputs[0]); L(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.62
def olive(x,y,h,seed):          # a small tree in a round pot, lit from its foot
    cyl(.34,0,.55,"cer",T3(x,y),.40,.02); P=curve_even([(x,y,.5),(x+.06,y,.95),(x-.05,y+.04,1.35),(x+.05,y,1.7)],.05); tube("trunk",P,np.linspace(.055,.030,len(P)),"bark",n=12,up=(.3,.9,.1))
    for k in range(5): branch(T3(x+.02*k,y,1.15+.13*k)@Matrix.Scale(1.55,4),seed+k,7,.62)
    l=bpy.data.lights.new("u","SPOT"); l.energy=70; l.spot_size=1.5; l.spot_blend=.8; l.color=(1,.66,.36); l.shadow_soft_size=.05; o=LG("room",link(bpy.data.objects.new("u",l))); o.location=(x+.5,y-.45,.05); o.rotation_euler=(Vector((x,y,1.9))-o.location).to_track_quat("-Z","Y").to_euler()
def sheer(x0,x1,y,wl,seed):
    curtain(x0,x1,y,CEIL-.03,"sheerm",.05,wl,seed)
b=M["sheerm"].node_tree.nodes["Principled BSDF"]; b.inputs["Transmission Weight"].default_value=.0; t=M["sheerm"].node_tree; N,L=t.nodes.new,t.links.new; o=[q for q in t.nodes if q.type=="OUTPUT_MATERIAL"][0]; tl=N("ShaderNodeBsdfTranslucent"); tl.inputs[0].default_value=(.74,.68,.58,1); tr=N("ShaderNodeBsdfTransparent"); m1,m2=N("ShaderNodeMixShader"),N("ShaderNodeMixShader"); m1.inputs[0].default_value=.45; m2.inputs[0].default_value=.22; L(b.outputs[0],m1.inputs[1]); L(tl.outputs[0],m1.inputs[2]); L(m1.outputs[0],m2.inputs[1]); L(tr.outputs[0],m2.inputs[2]); L(m2.outputs[0],o.inputs[0])
def soft(n,m,mt,sc=(1,1,1),sub=1):
    d=np.load(f"sim/{n}.npz"); o=mesh(n,[tuple(v) for v in d["V"]*np.array(sc)],[tuple(f) for f in d["F"]],m,180,mt); q=o.modifiers.new("s","SUBSURF"); q.levels=q.render_levels=sub; return o
def welt(w,d,z,r,m,mt): P=[(sx*(w/2-r)+r*math.cos(t),sy*(d/2-r)+r*math.sin(t),z) for sx,sy,t0 in ((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)) for t in np.linspace(t0,t0+pi/2,8)]; tube("welt",curve_even(P,.02,True),.0045,m,n=8,loop=True,mat=mt)
def barrel(m="mohair"):       # a low swivel chair: one curved back that melts into the arms
    A=np.linspace(-2.18,2.18,90); rr=[]
    for q in A:
        e=abs(q)/2.18; top=.70-.17*e**2.2; th=.085*(1-max(0,e-.93)*4); R0=.40; ring=[]
        for b in np.linspace(0,2*pi,34,endpoint=False):
            cb,sb=math.cos(b),math.sin(b); x=np.sign(cb)*abs(cb)**.75*th; z=(top+.12)/2+np.sign(sb)*abs(sb)**.55*(top-.12)/2; rad=R0+x+.05*(z-.4); ring.append((rad*math.sin(q),rad*math.cos(q)*1.02,z))
        rr.append(ring)
    loft("shell",rr,m,caps=True,smooth=180); cyl(.27,.0,.03,"bronzed",e=.006); cyl(.36,.03,.13,m,e=.03)
    lathe("seat",[(.0005,.14),(.30,.14),(.335,.17),(.345,.27),(.335,.36),(.30,.405),(.20,.425),(.0005,.432)],m,n=96,smooth=180); tube("w",[(.337*math.cos(a),.337*math.sin(a),.352) for a in np.linspace(0,2*pi,80,endpoint=False)],.0045,m,n=8,loop=True)
def reading(x,y):      # a hair-thin bronze stem with one bar of light
    cyl(.13,0,.018,"bronze",T3(x,y),e=.004); rod((x,y,.01),(x,y,1.62),.007,"bronze"); rod((x-.02,y,1.60),(x+.52,y-.22,1.60),.009,"bronze"); emis("bar",(1,.66,.36),26); rod((x+.20,y-.095,1.588),(x+.50,y-.213,1.588),.0055,"bar").visible_glossy=False; area(.30,.03,(x+.35,y-.15,1.575),(x+.35,y-.15,0),7,(1,.68,.38))
def spot(p,to,e,size,bl,c=(1,.80,.58),r=.03): l=bpy.data.lights.new("s","SPOT"); l.energy=e; l.spot_size=math.radians(size); l.spot_blend=bl; l.color=c; l.shadow_soft_size=r; o=link(bpy.data.objects.new("s",l)); o.location=p; o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat("-Z","Y").to_euler(); return o
def woolrug(x0,x1,y0,y1):
    fabric("rugbase",(.56,.48,.38),"rug",(.40,.33,.25)); linen("wool",(.74,.66,.55),300,.3); RG=mesh("rugp",[(x,y,.018) for y in np.linspace(y0,y1,33) for x in np.linspace(x0,x1,46)],[(j*46+i,j*46+i+1,(j+1)*46+i+1,(j+1)*46+i) for j in range(32) for i in range(45)],"rugbase"); box(x1-x0,y1-y0,.016,"rugbase",T3((x0+x1)/2,(y0+y1)/2,.009),.005)
    RG.data.materials.append(M["wool"]); pm=RG.modifiers.new("h","PARTICLE_SYSTEM"); st=pm.particle_system.settings; st.type="HAIR"; st.count=int(2476*(x1-x0)*(y1-y0)); st.hair_length=.020; st.child_type="SIMPLE"; st.rendered_child_count=26; st.child_radius=.030; st.child_roundness=.6; st.material=2; st.root_radius=.9; st.tip_radius=.45; st.radius_scale=.0016; st.roughness_1=.006; st.roughness_2=.010; st.roughness_endpoint=.006; st.clump_factor=.55; st.hair_step=2; st.render_step=2
emis("wick",(1,.55,.20),40)
def finish():
    for o in s.objects:
        if o.type=="LIGHT" and o.data.type=="AREA": o.visible_glossy=False
def turnout(x=0): group(outside,T3(x,0,0,pi/2))      # sea on the left
def point(p,e,c=(1,.52,.20),r=.02,g=None):
    l=bpy.data.lights.new("p","POINT"); l.energy=e; l.color=c; l.shadow_soft_size=r; o=link(bpy.data.objects.new("p",l)); o.location=p; o.visible_glossy=False
    return LG(g,o) if g else o
def taper(x,y,z,h):       # a slim candle with a real flame
    lathe("taper",[(.0005,0),(.0105,0),(.0088,h),(.004,h+.004),(.0005,h+.004)],"ivory",n=20,mat=T3(x,y,z)); rod((x,y,z+h),(x,y,z+h+.012),.0011,"soot")
    n="fl0"
    if n not in M: emis(n,(1,.50,.15),26)
    o=lathe("cf",[(.0005,0),(.0045,.006),(.0066,.016),(.0050,.030),(.0022,.043),(.0005,.052)],n,n=18,mat=T3(x,y,z+h+.008)); o.visible_shadow=False; point((x,y,z+h+.03),1.5,g="fire")
