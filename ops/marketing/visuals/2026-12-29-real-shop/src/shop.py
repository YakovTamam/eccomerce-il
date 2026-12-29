# "If your website were a real shop": opening frame. Usage: shop.py out.png W H samples
from body import *
import time; T0=time.time(); from mathutils import Matrix
OUT,W,Hh,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); reset(); s=bpy.context.scene; w=bpy.data.worlds.new("w"); s.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.10,.14,.26,1); w.node_tree.nodes["Background"].inputs[1].default_value=.35
def cube(n,c,h,m,b=.004,rz=0):
    bpy.ops.mesh.primitive_cube_add(size=2,location=c,rotation=(0,0,np.radians(rz))); o=bpy.context.object; o.name=n; o.scale=h; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    if b: q=o.modifiers.new("b","BEVEL"); q.width=b; q.segments=3
    return o
def wood(n,a,b,sc=3.,r=.45,ax=(1,9,9)):
    m=Mt(n); tc=m.n("TexCoord"); mp=m.n("Mapping"); mp.inputs["Scale"].default_value=ax; m.L.new(tc.outputs["Object"],mp.inputs[0]); z=m.n("TexNoise"); z.inputs["Scale"].default_value=sc; z.inputs["Detail"].default_value=8; z.inputs["Distortion"].default_value=1.2; m.L.new(mp.outputs[0],z.inputs["Vector"]); x=m.n("Mix",data_type="RGBA"); x.inputs[6].default_value=(*a,1); x.inputs[7].default_value=(*b,1); r1=m.n("MapRange"); r1.inputs[1].default_value=.3; r1.inputs[2].default_value=.7; m.L.new(z.outputs[0],r1.inputs[0]); m.L.new(r1.outputs[0],x.inputs[0]); m.set(Base_Color=x.outputs[2],Roughness=r); return m.bump(z.outputs[0],.12,.002).m
def emit(n,c,e): m=Mt(n); m.set(Base_Color=(0,0,0),Emission_Color=c,Emission_Strength=e); return m.m
oak=wood("oak",(.30,.155,.065),(.42,.235,.11)); dark=wood("dark",(.10,.045,.02),(.17,.08,.035)); wall=plain("wall",(.045,.115,.105),.85); warm=emit("warm",(1,.62,.30),9.); white=plain("white",(.82,.80,.76),.35,Coat_Weight=.4)
# room: back wall, shelves with shoes and boxes, side window to the night
cube("floor",(0,1,-.02),(3,3,.02),wood("floor",(.16,.085,.04),(.25,.14,.07),2.),0); cube("back",(0,2.05,1.6),(3,.05,1.7),wall,0); cube("ceil",(0,.5,3.05),(3,2.5,.03),plain("ceil",(.05,.05,.05),.9),0); cube("lw",(-1.9,.6,1.6),(.05,2,1.7),wall,0)
rng=np.random.default_rng(4); PAL=[dict(A=(.80,.78,.74),B=(.75,.72,.66),C=(.75,.13,.04),S=(.85,.83,.78),L=(.85,.84,.80)),dict(A=(.03,.08,.20),B=(.02,.05,.13),C=(.80,.45,.05),S=(.85,.83,.78),L=(.8,.8,.8)),dict(A=(.05,.05,.05),B=(.03,.03,.03),C=(.7,.7,.68),S=(.8,.78,.74),L=(.05,.05,.05)),dict(A=(.55,.10,.05),B=(.40,.06,.03),C=(.85,.8,.7),S=(.85,.83,.78),L=(.85,.8,.7)),dict(A=(.16,.27,.16),B=(.10,.18,.10),C=(.85,.8,.7),S=(.55,.30,.12),L=(.85,.8,.7)),dict(A=(.72,.50,.24),B=(.5,.3,.12),C=(.12,.06,.03),S=(.85,.83,.78),L=(.8,.7,.5))]
BX=[plain("bx%d"%i,c,.6) for i,c in enumerate([(.62,.12,.04),(.72,.66,.54),(.05,.13,.20),(.70,.42,.07)])]
for bay in(-1.27,-.0,1.27):
    for x in(-.61,.61): cube("post",(bay+x,1.80,1.45),(.018,.17,1.45),oak)
    for j,z in enumerate((.35,.78,1.21,1.64,2.07,2.50)):
        cube("sh",(bay,1.80,z),(.60,.17,.014),oak); cube("led",(bay,1.665,z-.021),(.57,.006,.005),warm,0)
        if j==5: continue
        if (j+int(bay>0)+int(bay>-.5))%3==2:
            for q in range(3):
                for k in range(2+int(rng.random()<.4)): cube("bx",(bay-.38+q*.38+rng.normal()*.008,1.80,z+.014+.058+k*.117),(.165,.115,.057),BX[rng.integers(4)],.003,rng.normal()*2.5)
        else:
            for q in range(4): pal=PAL[rng.integers(6)]; a=rng.normal()*5-62+(q%2)*0; shoe(rot("z",a),(bay-.43+q*.285,1.78,z+.014),pal); shoe(rot("z",a),(bay-.43+q*.285+.105,1.80,z+.014),pal,1,-1)
# counter in front
cube("ctop",(0,-.42,.985),(1.4,.20,.022),dark,.008); cube("cfr",(0,-.38,.48),(1.35,.16,.48),plain("cfr",(.035,.09,.082),.6),.006)
# people
apron=fabric("apron",(.42,.13,.035),1100,.35,.85,.2); shirt=fabric("shirt",(.72,.70,.65),1500,.18,.8,.2); hood=fabric("hood",(.030,.075,.17),700,.35,.95,.6); tee=fabric("tee",(.75,.73,.68),1400,.15); strap=plain("strap",(.10,.045,.02),.5); metal=plain("metal",(.8,.62,.3),.25,Metallic=1.)
def ap(f):
    bib=lambda p: np.maximum(np.maximum(p[:,1]-.03,p[:,2]+np.where(np.abs(p[:,0])>.105,.16+np.clip((np.abs(p[:,0])-.105)*3.2,0,.25),.135)),np.abs(p[:,0])-.30)
    t=torso(); a=inter(inter(off(su(.02,t,off(t,.004)),.0085),bib,.004),lambda p:-(t(p)-.001),.001); st=[]
    for s_ in(-1,1): pts=[]; 
    def sg(p): x=np.abs(p[:,0]); return np.maximum(np.maximum(np.abs(x-.088-.25*np.clip(p[:,2]+.13,0,.2)*0)-.012,np.abs(t(p)-.0065)-.0028),np.maximum(-.165-p[:,2],p[:,1]-.12))
    th=np.linspace(0,2*np.pi,25); coll=chain([(.0625*np.sin(q),.016-.062*np.cos(q),-.022-.020*np.cos(q)) for q in th],[.0085]*25)
    pk=inter(off(t,.0125),box((0,-.12,-.42),(.085,.08,.065),.012),.003); return [("apron",a,apron,.004),("strap",sg,strap,.0025),("collar",coll,shirt,.0025),("pocket",pk,apron,.003)]
def seller_cut(f): return sub(f,ell((0,-.010,.02),(.066,.074,.060)),.004)
def hd(f):
    hoodb=su(.03,*[chain([(s_*.030,-.088,-.075),(s_*.078,-.040,-.012),(s_*.080,.040,.022),(0,.105,.012)],[.017,.026,.034,.042]) for s_ in(-1,1)]); hoodb=cloth(hoodb,.004,26,5,[((0,.05,.0),.2)])
    cords=un(*[su(.002,chain([(s_*.030,-.112,-.085),(s_*.036,-.122,-.13),(s_*.034,-.124,-.18)],[.0032]*3),cone((s_*.034,-.124,-.18),(s_*.034,-.124,-.196),.0042,.0042)) for s_ in(-1,1)]); return [("hoodb",hoodb,hood,.0035),("cords",cords,tee,.0018),("tee",inter(off(torso(),.0055),su(.01,ell((0,-.04,-.05),(.075,.10,.085))),.002),tee,.003)]
sel=dict(SELL,open=(30,-18),brow=.010,smile=1.,mouth=.0075,look=(10,0)); cus=dict(CUST,open=(28,-14),brow=.011,brow_tilt=-.4,stubble=.6,look=(-6,0),mouth=.0)
# seller greets with a raised open hand and a frozen smile; the customer waves in front of the face and holds a sneaker
person(sel,"a",rot("z",20),(-.285,.12,1.40),[(1,(.13,-.36,-.372),(.9,.3,-.3)),(-1,(-.13,-.37,-.372),(-.9,.3,-.3))],[((-.45,-.80,-.16),(0,.1,1),dict(curl=.30,spread=.8)),((.35,-.85,-.16),(0,.1,1),dict(curl=.32,spread=.8))],dict(cuff=.012,mat=shirt,fold=.0045,fs=13,extra=ap,cut=seller_cut),headrot=rot("z",6))
person(cus,"b",rot("z",-46),(.285,.02,1.385),[(-1,(-.235,-.20,.115),(-.6,.5,-1)),(1,(.10,-.30,-.24),(.9,.4,-.5))],[((-.16,-.06,1),(-.42,.90,0),dict(curl=.10,spread=1.4)),((-.62,-.62,.10),(.2,-.25,-1),dict(curl=[.62,.6,.6,.6],spread=.6,thumb=.4))],dict(cuff=.012,mat=hood,fold=.0065,fs=11,extra=hd),headrot=rot("z",-14))
Rb=rot("z",-46); shoe(Rb@rot("z",200)@rot("y",-14),tuple(Rb@np.array([.0,-.385,-.262])+np.array([.285,.02,1.385])),PAL[0])
# typing bubble above the seller
b=su(.02,box((0,0,0),(.115,.030,.058),.030),cone((.045,0,-.045),(.075,0,-.088),.018,.004)); v,f=mesh(b,(-.14,-.05,-.11),(.14,.05,.08),.0025); e=obj("bub",v,f,white); e.location=(-.30,-.02,1.985); e.rotation_euler=(0,0,np.radians(8))
for i in(-1,0,1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.0165); q=bpy.context.object; [setattr(p,"use_smooth",True) for p in q.data.polygons]; q.scale=(1,.5,1); q.location=(i*.055,-.031,.0+(.012 if i==0 else 0)); q.parent=e; q.data.materials.append(plain("dot%d"%i,(.10,.10,.12) if i else (.03,.03,.035),.3))
print("built",time.time()-T0,flush=True)
area("key",(-1.3,-1.9,2.7),(0,0,1.5),.8,74,(1,.84,.66)); area("fill",(1.8,-2.2,1.5),(0,0,1.45),1.6,10,(.66,.78,1)); area("rimR",(1.5,1.1,2.4),(.25,0,1.55),.5,46,(.55,.72,1)); area("rimL",(-1.4,1.0,2.5),(-.27,.1,1.55),.5,34,(1,.70,.42)); area("shelf",(0,.9,2.9),(0,1.8,1.2),1.8,40,(1,.78,.55),.3)
camera((0,-3.05,1.64),(0,0,1.60),63,2.4,(0,-.10,1.6)); render(OUT,W,Hh,SPP,th=int(os.environ.get("TH","2"))); print(time.time()-T0)
