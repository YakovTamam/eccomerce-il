# Renders a room from its cameras as separate lights. Usage: <room>.py wide|tall|both cams|all samples scale [masks]
# new/<room>_<cam>_<fmt>_{out,room,fire}.exr light layers (linear, denoised) and _mask.png: R cloth coverage, G cloth number/12, B effect (fire 1, water .5); _z.npy depth
import sys,os,json,time; from hw import *; from bpy_extras.object_utils import world_to_camera_view as wc
ND=os.environ.get("NEW","new")
OUTM=("pool","sea","town","u"); FIREM=("fl",)
def cam_set(s,cam,C):
    p,t,l,sx,sy,f,fd=C; cam.location=p; cam.rotation_euler=(Vector(t)-Vector(p)).to_track_quat("-Z","Y").to_euler(); d=cam.data; d.lens=l; d.shift_x=sx; d.shift_y=sy; d.dof.use_dof=True; d.dof.aperture_fstop=f; d.dof.focus_distance=fd
SUF=os.environ.get("SUF","")
def go(room,CAMS,FAB,DOTS,hide=()):
    fmts=("wide","tall") if sys.argv[1]=="both" else (sys.argv[1],); names=list(CAMS) if sys.argv[2]=="all" else sys.argv[2].split(","); SPP=int(sys.argv[3]); K=float(sys.argv[4]);
    if (SPP,K)==(44,.84): SPP,K=26,.8
    s=bpy.context.scene; os.makedirs(ND,exist_ok=True)
    s.render.engine="CYCLES"; c=s.cycles; c.samples=SPP; c.max_bounces=9; c.diffuse_bounces=4; c.glossy_bounces=4; c.transmission_bounces=4; c.transparent_max_bounces=40; c.sample_clamp_indirect=5; c.use_adaptive_sampling=True; c.adaptive_threshold=.03 if SPP>20 else .06; c.caustics_reflective=c.caustics_refractive=False; c.use_denoising=False
    s.render.compositor_device="CPU"; s.render.use_compositing=True; s.render.threads_mode="FIXED"; s.render.threads=int(os.environ.get("TH","4")); s.render.use_persistent_data=True; cd=bpy.data.cameras.new("c"); cd.clip_end=20000; cam=link(bpy.data.objects.new("c",cd)); s.camera=cam; s.view_settings.view_transform="Raw"; s.view_settings.look="None"
    V=s.view_layers[0]; [V.lightgroups.add(name=n) for n in ("out","room","fire")]; V.cycles.denoising_store_passes=True; s.world.lightgroup="out"
    for o in s.objects:
        n=(o.data.materials[0].name if o.type=="MESH" and o.data.materials and o.data.materials[0] else ""); g=o.get("lg")
        o.lightgroup=g or ("out" if n in ("pool","sea","town") else "fire" if n[:2]=="fl" and n[2:].isdigit() else "room")
    t=bpy.data.node_groups.new("c","CompositorNodeTree"); s.compositing_node_group=t; R=t.nodes.new("CompositorNodeRLayers"); O=t.nodes.new("CompositorNodeOutputFile"); O.format.media_type="IMAGE"; O.format.file_format="OPEN_EXR"; O.format.color_depth="16"
    bpy.context.view_layer.update(); print([o.name for o in R.outputs if o.enabled],flush=True)
    for n in ("out","room","fire"):
        O.file_output_items.new("RGBA",n); d=t.nodes.new("CompositorNodeDenoise"); src=[q for q in R.outputs if q.name.lower().endswith(n) and "ombined" in q.name][0]
        t.links.new(src,d.inputs["Image"]); t.links.new(R.outputs["Denoising Albedo"],d.inputs["Albedo"]); t.links.new(R.outputs["Denoising Normal"],d.inputs["Normal"]); t.links.new(d.outputs[0],O.inputs[n])
    size=lambda n,f: [int(q*K)//4*4 for q in ((1920,1080) if f=="wide" else (1000,2000))]
    J=[(n,f) for n in names for f in fmts]; pts={}
    if "masks" not in sys.argv:
        for n,f in J:
            b=f"{room}_{n}{SUF}_{f}"
            if os.path.exists(f"{ND}/{b}_fire.exr") and "force" not in sys.argv: continue
            cam_set(s,cam,CAMS[n][f]); s.render.resolution_x,s.render.resolution_y=size(n,f); O.directory=os.path.abspath(ND)+"/"; O.file_name=b+"_"; t0=time.time(); bpy.ops.render.render(); print("FR",b,round(time.time()-t0),time.strftime("%T"),flush=True)
    # masks and depth: flat emission, no blur
    s.compositing_node_group=None; s.render.use_persistent_data=False
    for o in s.objects:
        if o.type=="LIGHT" or any(q in o.name for q in ("pane",)): o.hide_render=True
    for m in bpy.data.materials:
        if not m.users or m.name in ("sheerm",): pass
        g=FAB.get(m.name,0); e=(1,g/12,0,1) if g else (0,0,1,1) if m.name[:2]=="fl" and m.name[2:].isdigit() else (0,0,.5,1) if m.name in ("pool","sea") else (0,0,0,1); m.use_nodes=True; q=m.node_tree; q.nodes.clear(); E=q.nodes.new("ShaderNodeEmission"); E.inputs[0].default_value=e; q.links.new((q.nodes.new("ShaderNodeBsdfTransparent") if m.name in ("smoke","wineg") else E).outputs[0],q.nodes.new("ShaderNodeOutputMaterial").inputs[0])
    s.world.node_tree.nodes["Background"].inputs[1].default_value=0; V.use_pass_z=True; c.samples=16; c.max_bounces=0; c.use_adaptive_sampling=False; t=bpy.data.node_groups.new("m","CompositorNodeTree"); s.compositing_node_group=t; R=t.nodes.new("CompositorNodeRLayers"); O=t.nodes.new("CompositorNodeOutputFile"); O.format.media_type="IMAGE"; O.format.file_format="OPEN_EXR"; O.format.color_depth="32"; O.directory=os.path.abspath(ND)+"/"
    bpy.context.view_layer.update()
    O.file_output_items.new("RGBA","a"); lk=None
    for n,f in J:
        for a,src in (("mask","Image"),("z","Depth")):      # cloth keeps the lens blur of the picture; depth is sharp and half size
            if lk: t.links.remove(lk)
            lk=t.links.new(R.outputs[src],O.inputs[0]); cam_set(s,cam,CAMS[n][f]); cam.data.dof.use_dof=a=="mask"; c.samples=32 if a=="mask" else 4; s.render.resolution_x,s.render.resolution_y=[q//(1 if a=="mask" else 2) for q in size(n,f)]; bpy.context.view_layer.update(); O.file_name=f"{room}_{n}{SUF}_{f}_{a}_"; bpy.ops.render.render()
        pts[f"{n}{SUF}_{f}"]={a:[round(q[0],4),round(1-q[1],4)] for a,q in ((a,wc(s,cam,Vector(p))) for a,p in DOTS.items())}
    P=f"{ND}/{room}_pts.json"; old=json.load(open(P)) if os.path.exists(P) else {}; old.update(pts); json.dump(old,open(P,"w"))
