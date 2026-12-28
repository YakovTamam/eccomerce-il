import sys; sys.path.insert(0,"."); import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from core import *; 
for n,a in dict(paint=dict(c=(.006,.075,.34),m=.3,r=.3,coat=1),carbon=dict(c=(.02,.02,.02),r=.32,coat=.8,carbon=True),black=dict(c=(.006,.006,.007),r=.6),gloss=dict(c=(.005,.005,.006),r=.08,coat=1),glass=dict(c=(.55,.57,.6),r=0,trans=1),tire=dict(c=(.014,.014,.014),r=.75),rim=dict(c=(.07,.07,.075),m=.9,r=.28),metal=dict(c=(.45,.45,.47),m=1,r=.28),titan=dict(c=(.5,.43,.36),m=1,r=.25),disc=dict(c=(.12,.12,.125),m=.7,r=.4),lamp=dict(c=(1,.97,.92),emit=5),tail=dict(c=(1,.004,.004),emit=1.6),red=dict(c=(.5,.01,.012),r=.3,coat=.6),white=dict(c=(.8,.8,.8),r=.3),blue=dict(c=(.01,.05,.4),r=.3),seat=dict(c=(.03,.12,.35),r=.8)).items(): mat(n,**a)
import car; car.build()

# one mesh per material keeps the page light
dg=bpy.context.evaluated_depsgraph_get(); n=0
for o in list(bpy.context.scene.objects):
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n+=sum(len(p.vertices)-2 for p in me.polygons); q=bpy.data.objects.new(o.name,me); q.matrix_world=o.matrix_world; bpy.data.objects.remove(o); bpy.context.scene.collection.objects.link(q)
print("TRIS",n); bpy.ops.export_scene.gltf(filepath="bolide.glb",export_format="GLB",export_yup=True,export_texcoords=False,export_apply=True)
