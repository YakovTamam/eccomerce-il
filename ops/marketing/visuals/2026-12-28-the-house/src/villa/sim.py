# Cloth-simulated soft goods, saved as npz: pillows (two sheets sewn and inflated), sofa cushions, a draped throw.
import bpy,numpy as np,math,sys
def run(name,V,F,pres,shrink,bend,frames,grav=0,pins=None,colliders=(),stiff=25,mass=.25,air=1):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.gravity=(0,0,-9.81*grav); s.frame_end=frames
    for (c,h,r) in colliders:
        bpy.ops.mesh.primitive_cube_add(size=1,location=c); o=bpy.context.object; o.scale=h; bpy.ops.object.transform_apply(location=False,scale=True)
        b=o.modifiers.new("b","BEVEL"); b.width=r; b.segments=6; b.limit_method="NONE"; k=o.modifiers.new("c","COLLISION"); o.collision.thickness_outer=.008; o.collision.cloth_friction=25
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in V],[],F); o=bpy.data.objects.new(name,m); s.collection.objects.link(o); c=o.modifiers.new("cl","CLOTH"); q=c.settings
    q.quality=7; q.mass=mass; q.tension_stiffness=q.compression_stiffness=stiff; q.shear_stiffness=stiff*.4; q.bending_stiffness=bend; q.air_damping=air; q.tension_damping=q.compression_damping=8
    if pres: q.use_pressure=True; q.uniform_pressure_force=pres
    q.shrink_min=shrink; c.collision_settings.use_self_collision=False; c.collision_settings.distance_min=.006; c.collision_settings.collision_quality=4
    if pins is not None: g=o.vertex_groups.new(name="p"); g.add(pins,1,"REPLACE"); q.vertex_group_mass="p"
    c.point_cache.frame_end=frames
    for f in range(1,frames+1): s.frame_set(f)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; W=np.array([v.co[:] for v in e.vertices]); np.savez(f"sim/{name}.npz",V=W,F=np.array(F)); print(name,W.min(0).round(3),W.max(0).round(3),flush=True)
def sheets(w,h,n,seed):       # two layers sharing their edge; a little noise so the folds differ
    R=np.random.default_rng(seed); nx,ny=n,max(8,round(n*h/w)); idx={}; V=[];F=[]
    def v(i,j,s):
        e=i in(0,nx) or j in(0,ny); k=(i,j,0 if e else s)
        if k not in idx: idx[k]=len(V); V.append(((i/nx-.5)*w,(j/ny-.5)*h,0 if e else s*.012+R.normal(0,.0012)))
        return idx[k]
    for s in (1,-1):
        for i in range(nx):
            for j in range(ny): q=[v(i,j,s),v(i+1,j,s),v(i+1,j+1,s),v(i,j+1,s)]; F.append(q if s>0 else q[::-1])
    return V,F
def block(w,d,h,st,seed,r=.05):   # a closed box grid
    R=np.random.default_rng(seed); N=[max(3,round(q/st)) for q in (w,d,h)]; idx={}; V=[];F=[]; H=np.array([w,d,h])/2
    def v(p):
        if p not in idx: a=np.array([2*p[k]/N[k]-1 for k in range(3)])*H; c=np.clip(a,-(H-r),H-r); u=a-c; l=np.linalg.norm(u); a=c+(u/l*r if l>1e-9 else 0); idx[p]=len(V); V.append(tuple(a+R.normal(0,.0012,3)))
        return idx[p]
    for ax in range(3):
        u,w_=(ax+1)%3,(ax+2)%3
        for s in (0,N[ax]):
            for i in range(N[u]):
                for j in range(N[w_]):
                    f=[]
                    for di,dj in ((0,0),(1,0),(1,1),(0,1)): p=[0,0,0]; p[ax]=s; p[u]=i+di; p[w_]=j+dj; f.append(v(tuple(p)))
                    F.append(f if s else f[::-1])
    return V,F
J=dict(
 pa=lambda n: run(n,*sheets(.60,.60,70,1),9,.0,.06,45), pb=lambda n: run(n,*sheets(.58,.58,70,2),7,.0,.05,45), pc=lambda n: run(n,*sheets(.74,.40,76,3),8,.0,.05,45),
 back1=lambda n: run(n,*block(1.08,.58,.20,.020,4,.07),1.0,-.02,.22,26,stiff=22), back2=lambda n: run(n,*block(1.08,.58,.20,.020,5,.07),0.9,-.02,.22,26,stiff=22), back3=lambda n: run(n,*block(1.08,.58,.20,.020,6,.07),1.1,-.02,.22,26,stiff=22),
 seat=lambda n: run(n,*block(1.09,.86,.20,.022,7),.45,-.05,.5,22,stiff=30), seat2=lambda n: run(n,*block(1.09,.86,.20,.022,8),.40,-.055,.5,22,stiff=30), chaise=lambda n: run(n,*block(1.09,1.62,.20,.024,9),.35,-.05,.5,22,stiff=30))
def drape(n):    # a throw falling over the chaise end: cushion top at z 0, front face at y 0 (outwards is -y)
    R=np.random.default_rng(12); nx,ny=64,110; w,l=.62,1.35; V=[((i/nx-.5)*w+R.normal(0,.0015),-.50+l*j/ny,.03+.02*math.sin(i*.35)*math.sin(j*.05)+R.normal(0,.002)) for j in range(ny+1) for i in range(nx+1)]; F=[[j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i] for j in range(ny) for i in range(nx)]
    run(n,V,F,0,-.02,.05,75,grav=1,colliders=[((0,.8,-.21),(1.09,1.6,.42),.07)],stiff=12,mass=.35)
J["throw"]=drape
J["duvet"]=lambda n: run(n,*block(2.14,1.92,.16,.032,21,.06),.55,-.05,.10,24,stiff=16)
J["fold"]=lambda n: run(n,*block(2.16,.42,.10,.026,22,.045),.5,-.04,.08,24,stiff=16)
for n in sys.argv[1:]: J[n](n)
