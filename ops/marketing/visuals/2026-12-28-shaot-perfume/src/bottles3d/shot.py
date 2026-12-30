# shot.py <0..4> <mode: shade|final> <scale> <spp> [x0,y0,x1,y1] [tag]
import sys,time; from lib import *; import lib,bottles
k,mode,sc,spp=int(sys.argv[1]),sys.argv[2],float(sys.argv[3]),int(sys.argv[4]); bd=[int(x) for x in sys.argv[5].split(",")] if len(sys.argv)>5 and sys.argv[5]!="-" else [330,880,970,1900]; tag=sys.argv[6] if len(sys.argv)>6 else mode; T=time.time()
reset(); name,fn=bottles.B[k]; plate=np.load(f"{HERE}/plate{k}.npy")
if mode=="final" and os.path.exists(f"{HERE}/out/{k}_ratio.npy"): rt=np.load(f"{HERE}/out/{k}_ratio.npy"); pt=plate*np.maximum(rt,.55); w_=[0,.72,0,.45,.75][k]; lu=pt@np.array([.3,.55,.15],"f4"); pt=pt*(1-w_)+w_*lu[...,None]*np.array([1.05,1.0,.93] if k==1 else [.80,.95,1.22] if k==3 else [.95,1.,1.05],"f4"); plate=plate*rt
FACE=[1700,5200,1500,6000,5200]
os.makedirs(f"{HERE}/out",exist_ok=True); L=plate[700:1000,500:800].mean((0,1)); hue=L/L.max(); mixc=lambda a: tuple(float(v) for v in hue*a+(1-a))
if mode=="final":
    niche(plate,*{0:(2.4,1),1:(2.9,1),2:(1.5,1),3:(5.0,1),4:(2.3,1)}[k],pt=pt,soft=[6,15,6,8,8][k])
    before={o.name for o in lib.S.collection.objects}; s,top=fn(); scale_all(before,s)
    card("top",(0,-.5,21),(0,0,0),3.,3.,[26,26,9,14,20][k],mixc(.45))
    wL,pL,wR,pR,pB=[(4,3.,2.2,4,1.8),(4,3.,2,4.,.30),(1.6,6.,1.0,7,.9),(2.2,3.,1.5,3,.12),(3,3.5,1.8,4,.20)][k]
    card("L",(-22,-13,9) if k==3 else (-13,-22,9),(0,0,7),wL,24,pL,mixc(.15),True); card("R",(15,-17,9),(0,0,7),wR,24,pR,mixc(.25),True); card("F",(0,-34,30),(0,0,6),16,5,.9,mixc(.2),True)
    card("B",(-5,-56,13),(0,0,7),46,34,pB,(1,.965,.91),True)   # the bright room behind the camera: what flat metal looks at
    l=bpy.data.lights.new("face","AREA"); l.size=9; l.energy=FACE[k]; l.color=mixc(.35); o=bpy.data.objects.new("face",l); lib.S.collection.objects.link(o); o.location=(-5,-26,15); o.rotation_euler=(Vector((0,0,6))-Vector(o.location)).to_track_quat("-Z","Y").to_euler(); o.visible_glossy=False; o.visible_transmission=False; o.visible_camera=False
    hw,tp=[(3.7,8),(3.6,10),(0,0),(2.8,10),(3.55,11)][k]
    if hw:
        for sg in(-1,1): flag("fl",*sorted((sg*(hw+.55),sg*(hw+1.25))),.3,tp,2.6)
    if k==1:
        flag("ft",-2.0,2.0,12.42,12.62,1.7,.05); flag("fb",-2.0,2.0,10.32,10.5,1.7,.10); [flag("fs",*sorted((sg*1.70,sg*1.86)),10.5,12.42,1.7,.07) for sg in(-1,1)]
    for sg in(-1,1):
        o=card("edge",(sg*5.2,-1.7-.5*(k==3),8),(0,-1.7,8),[.8,1.5,1.5,1.5,1.5][k],15.6,[3.2,7,9,9,8][k]*(1 if sg<0 else .13 if k==3 else .6),mixc(.3),True,True); o.visible_transmission=o.visible_diffuse=False
    camera(bd,sc); cycles(spp)
else:   # light that reaches the stone with the bottle, against without it
    q=N("white"); d=q.add("BsdfDiffuse"); I(d,"Color",(.7,.7,.7)); q.ln(d.outputs[0],q.o.inputs[0]); mesh("ledge",[(-7,-3.7,0),(7,-3.7,0),(7,5,0),(-7,5,0)],[(0,1,2,3)],q.m,0); mesh("back",[(-7,5,0),(7,5,0),(7,5,24),(-7,5,24)],[(0,1,2,3)],q.m,0)
    before={o.name for o in lib.S.collection.objects}
    if tag!="empty":
        s,top=fn(); scale_all(before,s)
        for o in lib.S.collection.objects:
            if o.name not in before: o.visible_camera=False
    def lamp(loc,size,p):
        l=bpy.data.lights.new("l","AREA"); l.size=size; l.shape="DISK"; l.energy=p; o=bpy.data.objects.new("l",l); lib.S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector((0,.5,0))-Vector(loc)).to_track_quat("-Z","Y").to_euler()
    lamp((0,-.8,21),2.6,6000); lamp((-2,-26,24),12,3500)
    camera((0,900,W,1960),sc); cycles(spp); lib.S.world.node_tree.nodes["Background"].inputs[0].default_value=(.16,.16,.16,1)
print("BUILD",round(time.time()-T,1)); lib.S.render.filepath=f"{HERE}/out/{k}_{tag}.exr"; bpy.ops.render.render(write_still=True); print("DONE",round(time.time()-T,1))
