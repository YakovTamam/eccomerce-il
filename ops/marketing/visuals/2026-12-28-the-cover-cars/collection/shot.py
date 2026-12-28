import sys; sys.path.insert(0,"."); import bpy, importlib; bpy.ops.wm.read_factory_settings(use_empty=True)
from core import *; import mats; name,views,W,H,SP=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]); mod=importlib.import_module(name); mats.setup(getattr(mod,"OVER",{})); car=mod.build(); import kit; kit.shape(car,name); K=max(1,(car.x1-car.x0)/4.72)
sc=bpy.context.scene; sc.render.engine="CYCLES"; sc.cycles.samples=SP; sc.cycles.use_denoising=True; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; sc.cycles.max_bounces=6; sc.render.threads_mode="FIXED"; sc.render.threads=2; sc.render.use_persistent_data=True
def area(sx,sy,loc,to,p,c=(1,.96,.9)):
    l=bpy.data.lights.new("a","AREA"); l.shape="RECTANGLE"; l.size,l.size_y=sx,sy; l.energy=p; l.color=c; o=bpy.data.objects.new("a",l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler()
mat("floor",(.05,.049,.049),r=.3); prism("gf",[(-30,-30),(30,-30),(30,30),(-30,30)],2,-.02,0,"floor")
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; B=w.node_tree.nodes["Background"]; B.inputs[0].default_value=(.5,.55,.62,1); B.inputs[1].default_value=.16
for y in (-1.5,0,1.5): area(6.5,.3,(0,y,3.4),(0,y*.6,0),115)
area(5,1.6,(0,-6,2.2),(0,0,.5),230,(.9,.95,1)); area(5,1.6,(0,6,2.2),(0,0,.5),230,(.9,.95,1)); area(3,1.2,(-7,0,1.8),(0,0,.5),150); area(3,1.2,(7,0,1.8),(0,0,.5),150)
l=bpy.data.lights.new('cabin','POINT'); l.energy=7; l.shadow_soft_size=.15; o=bpy.data.objects.new('cabin',l); sc.collection.objects.link(o); o.location=(-.3,0,.98)
CAM={"A":((-6.0,-4.2,1.5),(-.12,0,.48),58),"B":((6.2,-4.0,1.9),(.1,0,.5),56),"s":((0,-30,.6),(0,0,.6),6.0),"C":((-8.5,0,1.0),(0,0,.52),84),"D":((8.5,0,1.2),(0,0,.52),84),"n":((-4.4,-1.9,1.0),(-1.5,-.3,.5),55),"t":((0,0,30),(0,0,0),6.0),"H":((-5.2,-3.4,3.0),(-.1,0,.4),46)}
cd=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cd); sc.collection.objects.link(co); sc.camera=co
for v in views:
    a,b,f=CAM[v]; a=tuple(q*(K if v not in 'st' else 1) for q in a); co.location=a; sc.render.resolution_x,sc.render.resolution_y=W,H; B.inputs[1].default_value=.5 if v in "st" else .16
    if v in "st": cd.type="ORTHO"; cd.ortho_scale=f
    else: cd.type="PERSP"; cd.lens=f
    co.rotation_euler=(0,0,0) if v=="t" else (Vector(b)-Vector(a)).to_track_quat("-Z","Y").to_euler(); sc.render.filepath=f"out/{name}_{v}.png"; bpy.ops.render.render(write_still=True)
