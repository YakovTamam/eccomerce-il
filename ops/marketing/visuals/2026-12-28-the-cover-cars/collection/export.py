import sys; sys.path.insert(0,"."); import bpy, importlib, json; bpy.ops.wm.read_factory_settings(use_empty=True)
from core import *; import mats; name=sys.argv[1]; mod=importlib.import_module(name); mats.setup(getattr(mod,"OVER",{})); c=mod.build(); import kit; kit.shape(c,name); dg=bpy.context.evaluated_depsgraph_get(); n=0
for o in list(bpy.context.scene.objects):
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n+=sum(len(p.vertices)-2 for p in me.polygons); q=bpy.data.objects.new(o.name,me); q.matrix_world=o.matrix_world; bpy.data.objects.remove(o); bpy.context.scene.collection.objects.link(q)
bpy.ops.export_scene.gltf(filepath=f"glb/{name}.raw.glb",export_format="GLB",export_yup=True,export_texcoords=False,export_apply=True)
json.dump(dict(id=name,name=mod.NAME,tris=n,cab=c.meta["cab"],style=c.meta["style"],door=c.meta["door"],mats={k:v for k,v in mod.OVER.items() if isinstance(v,dict)},axles=[c.xf,c.xr],via=c.meta.get("via"),len=round(c.x1-c.x0,2)),open(f"glb/{name}.json","w")); print("TRIS",name,n)
