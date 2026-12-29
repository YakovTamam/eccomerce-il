# scene helpers + material setup
import bpy,sys,os,numpy as np
from sdf import *
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def link(o): bpy.context.scene.collection.objects.link(o); return o
def obj(name,v,f,mat=None,col=None,smooth=True,parent=None,attr=None):
    m=bpy.data.meshes.new(name); m.vertices.add(len(v)); m.vertices.foreach_set("co",np.asarray(v,f32).ravel()); f=np.asarray(f); k=f.shape[1]; m.loops.add(f.size); m.loops.foreach_set("vertex_index",f.ravel().astype(np.int32)); m.polygons.add(len(f)); m.polygons.foreach_set("loop_start",np.arange(len(f),dtype=np.int32)*k); m.update(calc_edges=True); m.validate()
    if smooth: m.polygons.foreach_set("use_smooth",np.ones(len(m.polygons),bool))
    if col is not None: a=m.color_attributes.new("col","FLOAT_COLOR","POINT"); a.data.foreach_set("color",np.c_[col,np.ones(len(col))].astype(f32).ravel())
    for n,x in (attr or {}).items(): a=m.attributes.new(n,"FLOAT","POINT"); a.data.foreach_set("value",np.asarray(x,f32))
    o=link(bpy.data.objects.new(name,m))
    if mat: m.materials.append(mat)
    return o
class Mt:
    def __init__(s,n): s.m=bpy.data.materials.new(n); s.m.use_nodes=True; s.N=s.m.node_tree.nodes; s.L=s.m.node_tree.links; s.b=s.N["Principled BSDF"]
    def set(s,**k):
        for a,v in k.items():
            i=s.b.inputs[a.replace("_"," ")]
            if hasattr(v,"links"): s.L.new(v,i)
            else: i.default_value=(*v,1) if isinstance(v,(tuple,list)) and len(v)==3 and i.type=="RGBA" else v
        return s
    def n(s,t,**k):
        x=s.N.new("ShaderNode"+t)
        for a,v in k.items():
            if hasattr(x,a) and a not in("Scale",): setattr(x,a,v)
            else:
                i=x.inputs[a.replace("_"," ")] if isinstance(a,str) else x.inputs[a]
                s.L.new(v,i) if hasattr(v,"links") else setattr(i,"default_value",v)
        return x
    def bump(s,h,st,d): x=s.n("Bump"); s.L.new(h,x.inputs["Height"]); x.inputs["Strength"].default_value=st; x.inputs["Distance"].default_value=d; s.L.new(x.outputs[0],s.b.inputs["Normal"]); return s
def plain(n,c,r=.5,**k): return Mt(n).set(Base_Color=c,Roughness=r,**k).m
def skin():
    a=Mt("skin"); at=a.n("Attribute",attribute_name="col"); lp=a.n("Attribute",attribute_name="lip"); a.set(Base_Color=at.outputs[0],Subsurface_Weight=.22,Subsurface_Radius=(.9,.32,.18),Subsurface_Scale=.012,Specular_IOR_Level=.45)
    nz=a.n("TexNoise"); nz.inputs["Scale"].default_value=900; nz.inputs["Detail"].default_value=2; tc=a.n("TexCoord"); a.L.new(tc.outputs["Object"],nz.inputs["Vector"]); a.bump(nz.outputs[0],.10,.0012)
    r=a.n("MapRange"); a.L.new(lp.outputs["Fac"],r.inputs[0]); r.inputs[3].default_value=.46; r.inputs[4].default_value=.30; a.L.new(r.outputs[0],a.b.inputs["Roughness"]); return a.m
def eye(iris=(.10,.05,.02)):
    a=Mt("eye"); tc=a.n("TexCoord"); sp=a.n("SeparateXYZ"); a.L.new(tc.outputs["Object"],sp.inputs[0]); v=a.n("VectorMath",operation="LENGTH"); cb=a.n("CombineXYZ"); a.L.new(sp.outputs[0],cb.inputs[0]); a.L.new(sp.outputs[2],cb.inputs[1]); a.L.new(cb.outputs[0],v.inputs[0])
    r=a.n("ValToRGB"); e=r.color_ramp.elements; e[0].position=0; e[0].color=(.004,.004,.004,1); e[1].position=1; e[1].color=(.80,.76,.72,1)
    d=a.n("MapRange"); a.L.new(v.outputs["Value"],d.inputs[0]); d.inputs[2].default_value=.0232
    I=np.array(iris)
    for p,c in((.235,(.004,.004,.004)),(.265,tuple(I*1.9)),(.47,tuple(I*1.2)),(.55,tuple(I*.25)),(.595,(.72,.68,.64)),(.80,(.80,.70,.66))): q=e.new(p); q.color=(*c,1)
    a.L.new(d.outputs[0],r.inputs[0]); a.set(Base_Color=r.outputs[0],Roughness=.08,Coat_Weight=1.,Coat_Roughness=.02,Subsurface_Weight=.05,Subsurface_Scale=.003); return a.m
def hairmat(n,c,rough=.32):
    m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; N.clear(); h=N.new("ShaderNodeBsdfHairPrincipled"); h.parametrization="COLOR"; h.inputs["Color"].default_value=(*c,1); h.inputs["Roughness"].default_value=rough; h.inputs["Radial Roughness"].default_value=.45; h.inputs["Random Roughness"].default_value=.3; o=N.new("ShaderNodeOutputMaterial"); L.new(h.outputs[0],o.inputs[0]); return m
def strands(name,P,r0,r1,mat):
    """P: (curves, points, 3)"""
    n,k,_=P.shape; c=bpy.data.hair_curves.new(name); c.add_curves([k]*n); c.attributes["position"].data.foreach_set("vector",P.astype(f32).ravel()); R=np.tile(np.linspace(r0,r1,k),n).astype(f32); a=c.attributes.get("radius") or c.attributes.new("radius","FLOAT","POINT"); a.data.foreach_set("value",R); c.materials.append(mat); return link(bpy.data.objects.new(name,c))
def area(n,loc,at,size,e,col=(1,1,1),sy=None):
    from mathutils import Vector
    l=bpy.data.lights.new(n,"AREA"); l.energy=e; l.color=col; l.size=size; l.shape="RECTANGLE"; l.size_y=sy or size; o=link(bpy.data.objects.new(n,l)); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); return o
def camera(loc,at,lens=50,fs=None,focus=None):
    from mathutils import Vector
    c=bpy.data.cameras.new("cam"); c.lens=lens; o=link(bpy.data.objects.new("cam",c)); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); bpy.context.scene.camera=o; c.clip_start=.01
    if fs: c.dof.use_dof=True; c.dof.aperture_fstop=fs; c.dof.focus_distance=(Vector(focus or at)-Vector(loc)).length
    return o
def render(path,w,h,spp,look="AgX - Medium High Contrast",exp=0.,th=None):
    s=bpy.context.scene; s.render.engine="CYCLES"; c=s.cycles; c.device="CPU"; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"; c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=6; c.transparent_max_bounces=12; c.sample_clamp_indirect=4; c.caustics_reflective=c.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform="AgX"; s.view_settings.look=look; s.view_settings.exposure=exp; s.render.filepath=os.path.abspath(path); s.render.image_settings.file_format="PNG"
    if th: s.render.threads_mode="FIXED"; s.render.threads=th
    bpy.ops.render.render(write_still=True)
