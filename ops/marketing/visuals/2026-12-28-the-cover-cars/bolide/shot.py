import sys; sys.path.insert(0,"."); import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from core import *; view,out,W,H,SP=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]); clay="clay" in sys.argv
for n,a in dict(alc=dict(c=(.012,.10,.33),r=.95),alcb=dict(c=(.012,.012,.014),r=.95),stitch=dict(c=(.02,.30,.75),r=.5),cabin=dict(c=(.02,.02,.02),r=.38,coat=.4,carbon=True),screen=dict(c=(.05,.3,.6),emit=.6),piano=dict(c=(.004,.004,.005),r=.06,coat=1),matte=dict(c=(.02,.02,.02),r=.42,coat=.25,carbon=True),darkm=dict(c=(.05,.05,.055),m=.9,r=.25),blue2=dict(c=(.01,.04,.35),r=.3),paint=dict(c=(.0,.215,.68),m=.1,r=.3,coat=1),carbon=dict(c=(.02,.02,.02),r=.3,coat=1,carbon=True),black=dict(c=(.006,.006,.007),r=.6),gloss=dict(c=(.005,.005,.006),r=.08,coat=1),glass=dict(c=(.003,.004,.006),r=.03,coat=1),tire=dict(c=(.014,.014,.014),r=.75),rim=dict(c=(.07,.07,.075),m=.9,r=.28),metal=dict(c=(.45,.45,.47),m=1,r=.28),titan=dict(c=(.5,.43,.36),m=1,r=.25),disc=dict(c=(.12,.12,.125),m=.7,r=.4),lamp=dict(c=(1,.97,.92),emit=5),tail=dict(c=(1,0,0),emit=.75),red=dict(c=(.5,.01,.012),r=.3,coat=.6),white=dict(c=(.8,.8,.8),r=.3),blue=dict(c=(.01,.05,.4),r=.3),seat=dict(c=(.03,.12,.35),r=.8)).items(): mat(n,**a)
MATS["black"].node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value=.05
MATS["glass"].node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value=.55
import car; car.build()
sc=bpy.context.scene; sc.render.engine="CYCLES"; sc.cycles.samples=SP; sc.cycles.use_denoising=True; sc.render.resolution_x,sc.render.resolution_y=W,H; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; sc.cycles.max_bounces=8; sc.render.threads_mode="FIXED"; sc.render.threads=2; sc.render.use_persistent_data=False
def area(sx,sy,loc,to,p,c=(1,.96,.9)):
    l=bpy.data.lights.new("a","AREA"); l.shape="RECTANGLE"; l.size,l.size_y=sx,sy; l.energy=p; l.color=c; o=bpy.data.objects.new("a",l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler()
def plane(sx,sy,loc,rot,m): prism("floor",[(-sx,-sy),(sx,-sy),(sx,sy),(-sx,sy)],2,-.02,0,m)
mat("floor",(.03,.029,.029),r=.22); plane(30,30,0,0,"floor")
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.5,.55,.62,1); w.node_tree.nodes["Background"].inputs[1].default_value=.10
for y in (-1.5,0,1.5): area(6.5,.3,(0,y,3.4),(0,y*.6,0),105)
area(5,1.6,(0,-6,2.2),(0,0,.5),190,(.9,.95,1)); area(5,1.6,(0,6,2.2),(0,0,.5),190,(.9,.95,1)); area(3,1.2,(-7,0,1.8),(0,0,.5),110); area(3,1.2,(7,0,1.8),(0,0,.5),110)
l=bpy.data.lights.new('cabin','POINT'); l.energy=9; l.shadow_soft_size=.15; o=bpy.data.objects.new('cabin',l); sc.collection.objects.link(o); o.location=(-.45,0,.88)
cam={"I":((-.10,-.27,.80),(-.9,-.22,.60),17),"J":((-1.0,.10,.86),(.05,0,.45),17),"C":((-9,0,.95),(0,0,.52),88),"D":((4.6,-6.2,1.35),(.1,0,.5),62),"E":((-6.2,-3.9,1.35),(-.1,0,.45),68),"A":((-4.7,-2.75,1.75),(-.55,-.12,.42),42),"B":((6.9,0,2.3),(1.0,0,.36),62),"q":((-6.3,-5.0,1.35),(-.1,0,.45),62),"r":((6.3,-5.0,1.75),(.1,0,.5),62),"s":((0,-30,.52),(0,0,.52),5.2),"t":((0,0,30),(0,0,0),5.2),"f":((-30,0,.52),(0,0,.52),2.6),"b":((30,0,.52),(0,0,.52),2.6),"n":((-4.2,-1.6,.9),(-1.6,-.2,.42),55),"g":((-2.4,-4.6,1.0),(-.3,-.6,.6),50),"u":((3.9,-1.5,1.0),(1.9,-.1,.5),50)}[view]
cd=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cd); sc.collection.objects.link(co); co.location=cam[0]
if view in "stfb": cd.type="ORTHO"; cd.ortho_scale=cam[2]; w.node_tree.nodes["Background"].inputs[1].default_value=.5
else: cd.lens=cam[2]; cd.clip_start=.02
co.rotation_euler=(0,0,-math.pi/2*0) if view=="t" else (Vector(cam[1])-Vector(cam[0])).to_track_quat("-Z","Y").to_euler(); sc.camera=co; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
