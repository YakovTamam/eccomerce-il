# Duvet and throw falling over the bed. Bed block: x +-1.0, y -2.32..-.12, top z .59
import bpy,numpy as np,math,sys
def cloth(name,w,l,cx,cy,z,step,cols,frames,bend,mass,seed,wav=.0):
    s=bpy.context.scene; s.frame_end=frames; R=np.random.default_rng(seed); nx,ny=round(w/step),round(l/step); V=[(cx+(i/nx-.5)*w,cy+(j/ny-.5)*l,z+R.normal(0,.002)+wav*math.sin(i*step*9+math.sin(j*step*3)*2)*math.sin(j*step*7+1)) for j in range(ny+1) for i in range(nx+1)]; F=[[j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i] for j in range(ny) for i in range(nx)]
    m=bpy.data.meshes.new(name); m.from_pydata(V,[],F); o=bpy.data.objects.new(name,m); s.collection.objects.link(o); c=o.modifiers.new("cl","CLOTH"); q=c.settings; q.quality=6; q.mass=mass; q.tension_stiffness=q.compression_stiffness=18; q.shear_stiffness=6; q.bending_stiffness=bend; q.air_damping=2; q.tension_damping=q.compression_damping=10
    k=c.collision_settings; k.use_collision=True; k.collision_quality=3; k.distance_min=.012; k.use_self_collision=name=='duvet'; k.self_distance_min=.008; c.point_cache.frame_start=1; c.point_cache.frame_end=frames; return o,F
def ball_(V,F,name,th=.015):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in V],[],[tuple(f) for f in F]); o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); o.modifiers.new("Collision","COLLISION"); o.collision.use=True; o.collision.thickness_outer=th; o.collision.cloth_friction=15; o.collision.damping=.6; return o
def blk(x0,x1,y0,y1,z0,z1,r,st):
    import importlib; H=np.array([x1-x0,y1-y0,z1-z0])/2; C=np.array([x0+x1,y0+y1,z0+z1])/2; N=[max(3,round(2*h/st)) for h in H]; idx={}; V=[];F=[]
    def v(p):
        if p not in idx: a=np.array([2*p[k]/N[k]-1 for k in range(3)])*H; c=np.clip(a,-(H-r),H-r); u=a-c; l=np.linalg.norm(u); a=c+(u/l*r if l>1e-9 else 0); idx[p]=len(V); V.append(a+C)
        return idx[p]
    for ax in range(3):
        u,w=(ax+1)%3,(ax+2)%3
        for s in (0,N[ax]):
            for i in range(N[u]):
                for j in range(N[w]):
                    f=[]
                    for di,dj in ((0,0),(1,0),(1,1),(0,1)): p=[0,0,0]; p[ax]=s; p[u]=i+di; p[w]=j+dj; f.append(v(tuple(p)))
                    F.append(f if s else f[::-1])
    return V,F
def go(name,o,F,frames):
    s=bpy.context.scene
    for f in range(1,frames+1): s.frame_set(f)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; W=np.array([v.co[:] for v in e.vertices]); np.savez(f"sim/{name}.npz",V=W,F=np.array(F)); print(name,W.min(0).round(3),W.max(0).round(3),flush=True); return W
def soften(o,cx,cy,w,l,r):      # round the corners of the cloth, so they hang free of the floor
    for v in o.data.vertices:
        x,y=v.co.x-cx,v.co.y-cy; a=(abs(x)-(w/2-r))/r; b=(abs(y)-(l/2-r))/r
        if a>0 and b>0: v.co.x=cx+math.copysign(w/2-r+r*a*math.sqrt(1-b*b/2),x); v.co.y=cy+math.copysign(l/2-r+r*b*math.sqrt(1-a*a/2),y)
bpy.ops.wm.read_factory_settings(use_empty=True); K=sys.argv[1]
V,F=blk(-1.0,1.0,-2.32,-.12,.12,.59,.07,.06); ball_(V,F,"bed"); fl=ball_([(-3,-5,.0),(3,-5,.0),(3,1,.0),(-3,1,.0)],[(0,1,2,3)],"floor")
if K=="c": V,F=blk(-1.28,1.28,-2.62,0,.0,.31,.12,.06); ball_(V,F,"base")
if K=="d":      # laid inside a frame
    V,F=blk(-1.13,1.13,-2.46,0,.05,.40,.04,.05); ball_(V,F,"base")
w,l,cy=(2.36,2.02,-1.645) if K=="d" else (2.74,1.92,-1.66) if K=="a" else (2.52,1.84,-1.62)
o,F1=cloth("duvet",w,l,0,cy,.66,.030,None,60,1.2,.5,3,.012); soften(o,0,cy,w,l,.42); W=go("dduvet"+K,o,F1,60)
bpy.data.objects.remove(o); ball_(W+np.array([0,0,.022]),F1,"dv",.014)
w=2.9 if K=="a" else 2.26 if K=="d" else 2.6
o,F2=cloth("run",w,.64,0,-1.90,.76,.022,None,60,.12,.3,5,.006); go("drun"+K,o,F2,60)
