import sys; from hw import *
mode,SP,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); foc="focus" in mode; dim=.10 if foc else 1
reset(); mats(); fabric("rugb",(.30,.13,.07),"rug",(.17,.07,.04))
def stone_wall(n,c,d,rough,sz):          # large sawn slabs with thin joints
    m,b=principled(n,**{"Roughness":rough,"Specular IOR Level":.45}); N,L,b=nodes(m); mp=coords(N,L,(.35,.35,2.6)); t=N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=1.5; t.inputs["Detail"].default_value=9; t.inputs["Distortion"].default_value=.6; L(mp.outputs[0],t.inputs["Vector"]); r=ramp(N,[(.3,d),(.7,c)]); L(t.outputs[0],r.inputs[0]); oi=N("ShaderNodeObjectInfo"); h=N("ShaderNodeHueSaturation"); q=N("ShaderNodeMapRange"); q.inputs["To Min"].default_value=.86; q.inputs["To Max"].default_value=1.1; L(oi.outputs["Random"],q.inputs["Value"]); L(q.outputs[0],h.inputs["Value"]); L(r.outputs[0],h.inputs["Color"]); L(h.outputs[0],b.inputs["Base Color"]); bump(N,L,b,t.outputs[0],.12,.004)
stone_wall("slab",(.56,.45,.33),(.40,.30,.205),.62,1); stone_wall("floorst",(.30,.235,.17),(.20,.15,.105),.13,1); stone_wall("stage",(.62,.52,.40),(.47,.37,.27),.5,1)
HW,HH_,Y0,Y1=7.2,7.4,4.0,-22.0       # half width, height, end wall, behind the camera
def tiles(m,o,u,v,nu,nv,su,sv,nrm):  # wall or floor of separate slabs
    f=None; o,u,v,nrm=(np.array(q,float) for q in (o,u,v,nrm))
    for i in range(nu):
        for j in range(nv):
            c=o+u*(i+.5)*su+v*(j+.5)*sv-nrm*.06; R=Matrix([[u[k],v[k],nrm[k],c[k]] for k in range(3)]+[[0,0,0,1]]); f=box(su-.006,sv-.006,.12,m,R,.004) if f is None else inst(f,R)
tiles("floorst",(-HW,Y1,0),(1,0,0),(0,1,0),9,17,1.6,1.6,(0,0,1))
NY=[(-15.6,-11.8),(-10.0,-6.2),(-4.4,-.6)]; NH=5.0; C=dict(L=[(.09,.115,.055),(.05,.085,.125),(.11,.125,.055)],R=[(.075,.13,.115),(.25,.065,.035),(.40,.205,.05)])
for s,k in ((-1,"L"),(1,"R")):
    X=s*HW; u=(0,1,0) if s<0 else (0,-1,0)
    ys=[Y1]+[q for p in NY for q in p]+[Y0]
    for a,b in zip(ys[::2],ys[1::2]):
        n=max(1,round((b-a)/1.8)); tiles("slab",(X,a if s<0 else b,0),u,(0,0,1),n,6,(b-a)/n,HH_/6,(-s,0,0)); box(.9,b-a,HH_,"slab",T3(X+s*.58,(a+b)/2,HH_/2),.005)
    for (a,b),c in zip(NY,C[k]):
        n=f"n{k}{a}"; plaster(n,c,.14,.9); m=(a+b)/2; D=3.0
        tiles("slab",(X,a if s<0 else b,NH),u,(0,0,1),2,2,(b-a)/2,(HH_-NH)/2,(-s,0,0)); box(.9,b-a,HH_-NH,"slab",T3(X+s*.58,m,(HH_+NH)/2),.005)
        box(.1,b-a+.4,NH,n,T3(X+s*D,m,NH/2),.002); [box(D,.1,NH,n,T3(X+s*D/2,y,NH/2),.002) for y in (a-.02,b+.02)]; box(D,b-a,.1,n,T3(X+s*D/2,m,NH+.02),.002)
        box(4.0,b-a-.5,.22,"stage",T3(X+s*.9,m,.11),.01)
        area(.5,b-a-.6,(X+s*.55,m,NH-.08),(X+s*1.3,m,.6),330*dim,(1,.84,.66)); area(.9,.9,(X-s*2.4,m-1.2,6.6),(X+s*.4,m,.6),95*dim,(1,.88,.74))
[box(HW-2.4,.3,HH_,"slab",T3(s*(HW+2.4)/2,Y0+.32,HH_/2),.002) for s in (-1,1)]; box(5,.3,1.1,"slab",T3(0,Y0+.32,6.85),.002); box(2*HW,.3,3,"slab",T3(0,Y0+.6,-1.6),.002)
# the end wall: one tall opening with evening sky
tiles("slab",(-HW,Y0,0),(1,0,0),(0,0,1),3,6,(HW-2.3)/3,HH_/6,(0,-1,0)); tiles("slab",(2.3,Y0,0),(1,0,0),(0,0,1),3,6,(HW-2.3)/3,HH_/6,(0,-1,0)); tiles("slab",(-2.3,Y0,6.17),(1,0,0),(0,0,1),3,1,4.6/3,1.23,(0,-1,0)); [box(.05,.9,6.17,"stage",T3(s*2.3,Y0+.45,3.08),.004) for s in (-1,1)]
def grad(n,cs,e):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); N,L=t.nodes.new,t.links.new; tc=N("ShaderNodeTexCoord"); s=N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"],s.inputs[0]); r=ramp(N,cs); L(s.outputs[2],r.inputs[0]); q=N("ShaderNodeEmission"); q.inputs[1].default_value=e; L(r.outputs[0],q.inputs[0]); o=N("ShaderNodeOutputMaterial"); L(q.outputs[0],o.inputs[0]); M[n]=m
grad("sky",[(0,(.02,.035,.05)),(.235,(.035,.06,.085)),(.24,(.95,.40,.15)),(.36,(.75,.42,.28)),(.6,(.26,.31,.43)),(1,(.07,.12,.24))],(1.5 if not foc else .28)); mesh("sky",[(-9,Y0+7,-1.6),(9,Y0+7,-1.6),(9,Y0+7,9),(-9,Y0+7,9)],[(0,1,2,3)],"sky"); box(4.6,3,.12,"stage",T3(0,Y0+1.5,-.06),.01)
# ceiling with one long slit of daylight
[box(HW-.75+.2,Y0-Y1+.4,.5,"slab",T3(s*(HW+.75)/2+s*.1,(Y0+Y1)/2,HH_+.25),.004) for s in (-1,1)]; glow("daysky",(.55,.66,.85),1.7 if not foc else .12); box(2.2,Y0-Y1,.05,"daysky",T3(0,(Y0+Y1)/2,HH_+1.1),.002); [box(.12,Y0-Y1,.7,"slab",T3(s*.80,(Y0+Y1)/2,HH_+.6),.004) for s in (-1,1)]
# centre stage: two round steps
CY=-8.3; cyl(3.25,0,.16,"stage",T3(0,CY),e=.012,n=160); cyl(2.85,.16,.32,"stage",T3(0,CY),e=.012,n=160); lathe("rug",[(.001,.32),(2.45,.32),(2.46,.332),(2.45,.342),(.001,.342)],"rugb",n=160,mat=T3(0,CY))
Z=.342; G=lambda fn,x,y,rz=0,z=.22,*a,**k: group(fn,T3(x,y,z,rz),*a,**k)
G(sofa,-.25,CY+.95,.0,Z,"rust"); group(throw,T3(1.35-.125-.25,CY+.89,Z),x=0,z=.625,w=.46); G(coffee,-.25,CY-.45,.06,Z); books(-.55,CY-.42,Z+.36,3,7,True); vase("c","charcoal",T3(.05,CY-.5,Z+.36),.85); G(armchair,1.62,CY-.35,-1.05,Z); G(lamp,-1.98,CY+.62,0,Z,1. if not foc else .8,1.62)
# side stages
a=lambda i:sum(NY[i])/2
G(dtable,-6.5,a(0),0); [G(dchair,-6.5+1.02*math.cos(t),a(0)+1.02*math.sin(t),t-pi/2) for t in (.2,1.75,3.3,4.7)]; vase("b","bone",T3(-6.5,a(0),.966),.6); branch(T3(-6.5,a(0),1.15),5,4,.5)
G(sideboard,-7.5,a(1)+.25,pi/2-.25); vase("a","clay",T3(-7.45,a(1)-.35,1.02),1.15); branch(T3(-7.45,a(1)-.35,1.38),9,5,.7); G(armchair,-6.0,a(1)-1.0,1.35,.22,"ochre","walnutw")
G(sofa,-7.0,a(2)+.2,pi/2-.35,.22,"cream"); G(lamp,-7.2,a(2)-1.45,0,.22,.8,1.62)
G(bed,7.25,a(0)+.1,-pi/2+.18)
G(armchair,6.6,a(1)+.75,-1.15,.22,"cream","walnutw"); G(armchair,6.6,a(1)-.85,-1.75,.22,"ink","walnutw"); G(coffee,5.75,a(1)-.05,pi/2)
G(shelf,8.0,a(2)+.75,-pi/2+.3); G(shelf,7.75,a(2)-.70,-pi/2+.3)
def spot(p,to,e,size,bl,c=(1,.87,.70),r=.12): l=bpy.data.lights.new("s","SPOT"); l.energy=e; l.spot_size=math.radians(size); l.spot_blend=bl; l.color=c; l.shadow_soft_size=r; o=link(bpy.data.objects.new("s",l)); o.location=p; o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat("-Z","Y").to_euler(); o.visible_camera=False
spot((-1.6,CY-3.6,7.2),(0,CY+.3,.5),2100,46,.35); spot((2.4,CY-1.5,7.2),(.2,CY,.5),900,48,.6,(1,.80,.60)); area(1.2,20,(0,-9,7.3),(0,-9,0),260*dim,(.72,.82,1)); area(8,2,(0,-20,5),(0,-9,1.5),65*dim,(1,.86,.72))
for o in bpy.context.scene.objects:
    if o.type=="LIGHT" and o.data.type=="AREA": o.visible_glossy=False
cam={"wide":((0,-19.6,1.85),(0,0,2.30),25.5),"tall":((0,-20.4,1.75),(0,0,2.30),33),"focus":((1.75,-14.6,1.50),(.62,CY,1.22),33),"focustall":((.9,-15.6,1.6),(-.12,CY,1.30),37)}[mode]
scene(W,H,SP,*cam); import json; from bpy_extras.object_utils import world_to_camera_view as wc
s=bpy.context.scene; s.cycles.diffuse_bounces=4; s.cycles.max_bounces=8; s.view_settings.exposure=.08; bpy.context.view_layer.update()
D={k:wc(s,s.camera,Vector(v)) for k,v in dict(center=(-.25,CY+.6,1.35),read=(-6.0,a(1)-1.0,1.35),sofa2=(-7.0,a(2)+.2,1.25),talk=(6.6,a(1)-.1,1.4),shelf=(7.9,a(2),2.35)).items()}; json.dump({k:[round(p[0]*100,2),round(100-p[1]*100,2)] for k,p in D.items()},open(f"out/hd_{mode}.json","w")); shoot(f"out/hall_{mode}.png")
