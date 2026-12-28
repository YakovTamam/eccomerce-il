import bpy, json, sys, time, math, numpy as np, re
C="/tmp/claude-0/s/083722314910/scratchpad/cars/raw/"; car,out,W,H,S=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine="CYCLES"; sc.cycles.samples=S; sc.cycles.use_denoising=True; sc.render.resolution_x,sc.render.resolution_y=W,H; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; sc.cycles.max_bounces=8
def mat(n,c,m,r,coat=0,trans=0,emit=0):
    k=bpy.data.materials.new(n); k.use_nodes=True; b=k.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value=(*c,1); b.inputs["Metallic"].default_value=m; b.inputs["Roughness"].default_value=r; b.inputs["Coat Weight"].default_value=coat; b.inputs["Coat Roughness"].default_value=.02; b.inputs["Transmission Weight"].default_value=trans
    if emit: b.inputs["Emission Color"].default_value=(1,.9,.75,1); b.inputs["Emission Strength"].default_value=emit
    return k
M={"paint":mat("p",(.012,.03,.09),.75,.28,1),"gloss":mat("g",(.004,.004,.005),.1,.05,1),"glass":mat("gl",(.02,.022,.025),0,.0,0,.7),"cover":mat("c",(.9,.9,.9),0,0,0,1),"redcover":mat("rc",(.25,.005,.005),0,.05,0,.6),"chrome":mat("ch",(.8,.8,.82),1,.08),"metal":mat("me",(.35,.35,.37),1,.3),"rim":mat("ri",(.03,.03,.033),.9,.25),"tire":mat("t",(.012,.012,.012),0,.7),"caliper":mat("ca",(.5,.16,.02),.5,.3),"lamp":mat("l",(.9,.9,.9),.2,.1,0,0,5),"tail":mat("ta",(.3,.01,.01),.2,.2),"black":mat("b",(.008,.008,.009),0,.55)}
roles={"lahav":dict(paint="^body_color",gloss="^plasticShiny",cover="^headlightCovers",redcover="^taillight_cover",lamp="^light$",tail="^taillights$",chrome="^chrome",rim="^rims",metal="^metal_1",caliper="^brakeC",tire="^(rubber|tireP)"),"zerem":dict(paint="^silver",gloss="^(glass)",lamp="^(turnlights|chrome$)",redcover="^taillights_cover",tail="^taillights_chrome",chrome=r"^chrome\.001",rim="^rims",tire="^(rubber|tire_p)")}[car]
A=np.fromfile(C+car+".bin",dtype=np.float32); root=bpy.data.objects.new("car",None); sc.collection.objects.link(root)
for m in json.load(open(C+car+".json"))["meta"]:
    part,name=m["key"].split("|")[:2]; role=next((k for k,v in roles.items() if re.search(v,name)),"black"); a=A[m["at"]:m["at"]+m["n"]*6].reshape(-1,6); v=a[:,[0,2,1]].copy(); v[:,1]*=-1; nn=a[:,[3,5,4]].copy(); nn[:,1]*=-1
    me=bpy.data.meshes.new(m["key"]); n=len(v); me.vertices.add(n); me.vertices.foreach_set("co",v.ravel()); me.loops.add(n); me.loops.foreach_set("vertex_index",np.arange(n)); me.polygons.add(n//3); me.polygons.foreach_set("loop_start",np.arange(0,n,3)); me.polygons.foreach_set("use_smooth",np.ones(n//3,bool)); me.update(); me.normals_split_custom_set(nn.tolist()); me.materials.append(M[role]); o=bpy.data.objects.new(m["key"],me); o.parent=root; sc.collection.objects.link(o)
root.rotation_euler[2]=math.radians(-52)
def plane(sx,sy,loc,rot,k):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=(sx,sy,1); o.data.materials.append(k); return o
fl=mat("fl",(.022,.021,.021),0,.16); n=fl.node_tree; t=n.nodes.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=1.3; t.inputs["Detail"].default_value=9; r=n.nodes.new("ShaderNodeMapRange"); r.inputs[3].default_value=.08; r.inputs[4].default_value=.3; n.links.new(t.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],n.nodes["Principled BSDF"].inputs["Roughness"])
plane(40,40,(0,0,0),(0,0,0),fl); plane(40,8,(0,7,4),(math.pi/2,0,0),mat("w",(.035,.033,.032),0,.75))
def area(sx,sy,loc,to,p,c=(1,.95,.88)):
    l=bpy.data.lights.new("a","AREA"); l.shape="RECTANGLE"; l.size,l.size_y=sx,sy; l.energy=p; l.color=c; o=bpy.data.objects.new("a",l); sc.collection.objects.link(o); o.location=loc; from mathutils import Vector; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); return o
area(7,.35,(0,-.9,3.6),(0,0,0),260); area(7,.35,(0,1.1,3.6),(0,0,0),260); area(.4,3,(-5.5,-2,1.8),(0,0,.6),160,(.8,.88,1)); area(9,.2,(0,6.7,.12),(0,7,3),220,(1,.72,.42)); area(3,1.4,(5,-5,2.6),(0,0,.5),70)
w=bpy.data.worlds.new("w"); sc.world=w; w.color=(.002,.002,.002)
cd=bpy.data.cameras.new("c"); cd.lens=58; cd.dof.use_dof=True; cd.dof.focus_distance=8.1; cd.dof.aperture_fstop=2.8; co=bpy.data.objects.new("c",cd); sc.collection.objects.link(co); co.location=(.3,-9.4,1.05); from mathutils import Vector; co.rotation_euler=(Vector((0,0,.72))-co.location).to_track_quat("-Z","Y").to_euler(); sc.camera=co
sc.render.filepath=out; t0=time.time(); bpy.ops.render.render(write_still=True); print("SECONDS",round(time.time()-t0,1))
