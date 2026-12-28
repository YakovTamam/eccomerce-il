import sys,json; from hw import *; from bpy_extras.object_utils import world_to_camera_view as wc
mode,SP,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); reset(); mats(); fabric("rugb",(.11,.13,.15),"rug",(.05,.065,.08)); alt="alt" in sys.argv; plaster("wall",(.47,.24,.15) if alt else (.33,.36,.27),.09,.8); plaster("ceil",(.62,.59,.52),.05); principled("trim",**{"Base Color":(.018,.018,.016,1),"Roughness":.4})
HT=3.05; XL,XR=-3.5,3.9; Y1=-7.6; WY0,WY1,WH=-3.55,-.75,2.62        # the terrace doors are in the left wall
q=lambda n,V,m: mesh(n,V,[(0,1,2,3)],m)
box(XR-XL+.4,.2,HT,"wall",T3((XL+XR)/2,.1,HT/2),.002); box(.2,-Y1,HT,"wall",T3(XR+.1,Y1/2,HT/2),.002); box(XR-XL+.4,-Y1+.4,.2,"ceil",T3((XL+XR)/2,Y1/2,HT+.1),.002)
box(.24,-WY1+.0,HT,"wall",T3(XL-.12,WY1/2,HT/2),.002); box(.24,WY0-Y1,HT,"wall",T3(XL-.12,(WY0+Y1)/2,HT/2),.002); box(.24,WY1-WY0,HT-WH,"wall",T3(XL-.12,(WY0+WY1)/2,(HT+WH)/2),.002); box(XR-XL,.016,.09,"wall",T3((XL+XR)/2,-.008,.045),.003)
for i in range(5): y=WY0+(WY1-WY0)*i/4; box(.05,.045,WH,"trim",T3(XL-.10,y,WH/2),.004)
for z in (.03,.62,WH-.03): box(.05,WY1-WY0,.045,"trim",T3(XL-.10,(WY0+WY1)/2,z),.004)
# dusk over the sea
m=bpy.data.materials.new("sky"); m.use_nodes=True; t=m.node_tree; N=t.nodes.new; L=t.links.new; t.nodes.clear(); tc=N("ShaderNodeTexCoord"); s=N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"],s.inputs[0]); r=ramp(N,[(0,(.012,.022,.035)),(.30,(.03,.055,.08)),(.302,(.95,.42,.17)),(.36,(.80,.45,.27)),(.50,(.30,.33,.42)),(1,(.07,.12,.24))]); L(s.outputs[2],r.inputs[0]); e=N("ShaderNodeEmission"); e.inputs[1].default_value=2.4; L(r.outputs[0],e.inputs[0]); o=N("ShaderNodeOutputMaterial"); L(e.outputs[0],o.inputs[0]); M["sky"]=m; q("sky",[(-14,-22,-4),(-14,26,-4),(-14,26,14),(-14,-22,14)],"sky")
box(1.6,5,.1,"ceil",T3(XL-1.05,-2.1,-.06),.01); [box(.03,5,.03,"trim",T3(XL-1.8,-2.1,z),.004) for z in (1.0,)]; [rod((XL-1.8,-4.4+i*.14,0),(XL-1.8,-4.4+i*.14,1.0),.006,"trim") for i in range(34)]
# herringbone floor
pl,pw=.60,.12; o=None; R=random.Random(2)
for i in range(-60,130):
    for j in range(-16,16):
        for k in (0,1):
            # classic 45° herringbone lattice
            u=np.array([1,1])/math.sqrt(2); v=np.array([-1,1])/math.sqrt(2); a=i*pw; b=j*2*pl
            p=(u*(a+pl/2)+v*(a+b+pw/2)) if k==0 else (u*(a-pw/2+0)+v*(a+b+pl/2+0)); p=p+np.array([0,-8.0])
            if not(XL-.6<p[0]<XR+.6 and Y1-.6<p[1]<.6): continue
            mt=T3(p[0],p[1],-.01+R.uniform(0,.0006),(pi/4 if k==0 else 3*pi/4)); o=box(pl-.0015,pw-.0015,.02,"floor",mt,.0015) if o is None else inst(o,mt)
P={}; G=lambda n,fn,x,y,rz=0,h=.6,*a,**k: (group(fn,T3(x,y,.02 if n in("sofa","coffee","armchair") else 0,rz),*a,**k),P.__setitem__(n,(x,y,h)))
group(rug,T3(-.15,-2.05,0),3.5,2.5,"rugb" if alt else "rug"); G("sofa",sofa,-.35,-.86,0,.46,"cream" if alt else "rust"); None if alt else group(throw,T3(1.0-.125,-.92,.02),x=0,z=.645,w=.46)
G("coffee",coffee,-.30,-2.15,.06,.37); z=books(-.62,-2.12,.38,3,7,True); vase("c","charcoal",T3(-.02,-2.2,.38),.85); vase("b","trav",T3(-.22,-1.98,.38),.32)
G("armchair",armchair,*((1.62,-2.40) if mode=="wide" else (9,-2.4)),-1.02,.55,*(("ink","walnutw") if alt else ("cream","oak"))); G("sideboard",sideboard,2.62,-.26,0,.42,1.9); vase("a","clay",T3(2.0,-.25,.80),1.15); branch(T3(2.0,-.25,1.16),9,5,.68); books(2.75,-.25,.80,3,3,True); vase("c","bone",T3(3.22,-.27,.80),.8)
G("lamp",lamp,1.33,-.42,0,1.62,1.,1.70); art(1.25,1.0,T3(-.62,-.02,1.72))
curtain(XL+.12,XL+.12+.001,0,0) if 0 else None
def cu(y0,y1,sd): b=set(bpy.context.scene.objects); curtain(0,y1-y0,0,WH+.18,"linen",.045,.125,sd); shift(b,Matrix.Translation((XL+.12,y0,.01))@Matrix.Rotation(pi/2,4,"Z"))
cu(-1.05,-.12,1); cu(-4.6,-3.35,2); rod((XL+.12,-4.7,WH+.19),(XL+.12,-.08,WH+.19),.012,"brassm")
X=-2.55 if mode=="wide" else -2.25; vase("b","charcoal",T3(X,-.5,0),1.35); branch(T3(X,-.5,.46),21,9,1.15)
# light: dusk from the doors, lamps inside, a soft fill nobody sees
area(2.7,2.4,(XL-.5,-2.15,1.5),(1,-2,.7),230,(.55,.70,1.)); area(3.5,2.5,(.5,-6.6,2.6),(0,-1,.7),34,(1,.80,.60)); area(3,.6,(.4,-.9,3.0),(.4,0,1.2),17,(1,.66,.38))
l=bpy.data.lights.new("p","POINT"); l.energy=15; l.color=(1,.66,.38); l.shadow_soft_size=.24; o=link(bpy.data.objects.new("p",l)); o.location=(-.25,-2.05,1.98)
if mode=="wide": scene(W,H,SP,(1.75,-7.30,1.45),(-.02,0,1.10),25)
else: scene(W,H,SP,(.55,-7.4,1.95),(-.38,0,1.12),33)
s=bpy.context.scene; s.cycles.diffuse_bounces=5; s.cycles.max_bounces=10; s.view_settings.exposure=.35; bpy.context.view_layer.update(); json.dump({k:[round(wc(s,s.camera,Vector(v))[0]*100,2),round(100-wc(s,s.camera,Vector(v))[1]*100,2)] for k,v in P.items()},open(f"out/dots_{mode}{"_alt" if alt else ""}.json","w")); shoot(f"out/room_{mode}{"_alt" if alt else ""}.png")
