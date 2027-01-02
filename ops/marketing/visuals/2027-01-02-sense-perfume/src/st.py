from jw import *
def area(sx,sy,loc,to,p,c=(1,1,1),cam=False):
    l=bpy.data.lights.new("a","AREA"); l.shape="RECTANGLE"; l.size,l.size_y=sx,sy; l.energy=p; l.color=c; o=link(bpy.data.objects.new("a",l)); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); o.visible_camera=cam; return o
def scene(W,H,SP,cam,to,lens,fstop=0,focus=None,dn=True):
    s=bpy.context.scene; s.render.engine="CYCLES"; c=s.cycles; c.samples=SP; c.use_denoising=dn; c.max_bounces=22; c.transmission_bounces=20; c.glossy_bounces=8; c.diffuse_bounces=2; c.caustics_refractive=False; c.caustics_reflective=False; c.sample_clamp_indirect=6; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; s.render.resolution_x,s.render.resolution_y=W,H; s.view_settings.view_transform="AgX"; s.view_settings.look="AgX - Medium High Contrast"
    s.render.threads_mode="FIXED"; s.render.threads=2; cd=bpy.data.cameras.new("c"); cd.lens=lens; o=link(bpy.data.objects.new("c",cd)); o.location=cam; o.rotation_euler=(Vector(to)-Vector(cam)).to_track_quat("-Z","Y").to_euler(); s.camera=o
    if fstop: cd.dof.use_dof=True; cd.dof.aperture_fstop=fstop; cd.dof.focus_distance=(Vector(focus or to)-Vector(cam)).length
    w=bpy.data.worlds.new("w"); s.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.5,.55,.62,1); w.node_tree.nodes["Background"].inputs[1].default_value=.05
def lights(k=1,c=(0,0,0),s=1):
    L=lambda sx,sy,p,e,col=(1,1,1): area(sx*s,sy*s,tuple(a*s+b for a,b in zip(p,c)),c,e*k*s*s,col)
    L(7,7,(-7,4,10),420,(1,.95,.88)); L(1.2,8,(8,1,6),260,(.86,.93,1)); L(8,.8,(0,-8,7),150,(1,.97,.93))
    for x,y,z in ((-2.5,-3,9),(3,2,10),(.5,5,8.5),(5,-4,8),(-5,-1,8)): L(.35,.35,(x,y,z),60)
def cloth(m,S=30,amp=.10,z=0,seed=1,hole=None):
    n=260; g=np.linspace(-S/2,S/2,n); X,Y=np.meshgrid(g,g,indexing="ij"); r=np.random.default_rng(seed); Z=np.zeros_like(X)
    for i in range(9): a=r.uniform(0,pi); f=r.uniform(.12,.45); Z+=np.sin((X*math.cos(a)+Y*math.sin(a))*f*2+r.uniform(0,6))/(1+f*5)
    Z=Z*amp*np.clip(np.hypot(X,Y)/5,.12,1)+z
    if hole: Z=hole(X,Y,Z)
    F=[(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(n-1) for j in range(n-1)]; return mesh("cloth",np.stack([X,Y,Z],2).reshape(-1,3),F,m,smooth=180)
def shoot(f): bpy.context.scene.render.filepath=f; bpy.ops.render.render(write_still=True)
def studio(k=1.,warm=.0,seed=0,sc=3.4):       # what only metal and stones see: many separate panels, bright and dark
    w=bpy.context.scene.world; t=w.node_tree; N=t.nodes.new; L=t.links.new; out=t.nodes["World Output"]; bg=t.nodes["Background"]
    tc=N("ShaderNodeTexCoord"); mp=N("ShaderNodeMapping"); mp.inputs["Rotation"].default_value=(.4,.3,.7+seed); L(tc.outputs["Generated"],mp.inputs["Vector"]); v=N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value=sc; v.distance="CHEBYCHEV"; L(mp.outputs[0],v.inputs["Vector"])
    s=N("ShaderNodeSeparateColor"); L(v.outputs["Color"],s.inputs[0]); r=N("ShaderNodeValToRGB"); e=r.color_ramp; e.elements[0].position=.34; e.elements[0].color=(.015,.017,.02,1); e.elements[1].position=1.; e.elements[1].color=(1,.97,.93,1); q=e.elements.new(.46); q.color=(.10,.105,.115,1); q=e.elements.new(.68); q.color=(.42,.42,.43,1); L(s.outputs[0],r.inputs[0])
    b2=N("ShaderNodeBackground"); b2.inputs[1].default_value=4.2*k; L(r.outputs[0],b2.inputs[0]); lp=N("ShaderNodeLightPath"); a=N("ShaderNodeMath"); a.operation="MAXIMUM"; L(lp.outputs["Is Glossy Ray"],a.inputs[0]); L(lp.outputs["Is Transmission Ray"],a.inputs[1]); mx=N("ShaderNodeMixShader"); L(a.outputs[0],mx.inputs[0]); L(bg.outputs[0],mx.inputs[1]); L(b2.outputs[0],mx.inputs[2]); L(mx.outputs[0],out.inputs[0])
