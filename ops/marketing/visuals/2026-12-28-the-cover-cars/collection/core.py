import bpy, numpy as np, math
from mathutils import Vector
P=0.0086
def X(p): return (np.asarray(p,float)-671)*P
def pchip(xs,ys,x):
    xs=np.asarray(xs,float); ys=np.asarray(ys,float); h=np.diff(xs); d=np.diff(ys)/h; m=np.zeros_like(ys)
    for i in range(1,len(xs)-1):
        if d[i-1]*d[i]>0: w1=2*h[i]+h[i-1]; w2=h[i]+2*h[i-1]; m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])
    m[0]=d[0]; m[-1]=d[-1]; x=np.clip(x,xs[0],xs[-1]); i=np.clip(np.searchsorted(xs,x)-1,0,len(xs)-2); t=(x-xs[i])/h[i]
    return (2*t**3-3*t**2+1)*ys[i]+(t**3-2*t**2+t)*h[i]*m[i]+(-2*t**3+3*t**2)*ys[i+1]+(t**3-t**2)*h[i]*m[i+1]
def smooth(xs,ys,x):   # C2-ish spline: catmull-rom with real spacing
    xs=np.asarray(xs,float); ys=np.asarray(ys,float); m=np.gradient(ys,xs); h=np.diff(xs); x=np.clip(x,xs[0],xs[-1]); i=np.clip(np.searchsorted(xs,x)-1,0,len(xs)-2); t=(x-xs[i])/h[i]
    return (2*t**3-3*t**2+1)*ys[i]+(t**3-2*t**2+t)*h[i]*m[i]+(-2*t**3+3*t**2)*ys[i+1]+(t**3-t**2)*h[i]*m[i+1]
def grid(V):  # V: r,c,3 -> verts, tris
    r,c,_=V.shape; a=np.arange(r*c).reshape(r,c); q=np.stack([a[:-1,:-1],a[:-1,1:],a[1:,1:],a[1:,:-1]],-1).reshape(-1,4); return V.reshape(-1,3),np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
def cut(V,F,f,inside_first=True):
    """split triangles along f=0. returns V, Fneg, Fpos"""
    s=f(V); s=np.where(np.abs(s)<1e-7,1e-7,s); sg=s[F]>0; n=sg.sum(1); neg=[F[n==0]]; pos=[F[n==3]]; cache={}; VV=[*V]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in cache: t=s[a]/(s[a]-s[b]); VV.append(V[a]+(V[b]-V[a])*t); cache[k]=len(VV)-1
        return cache[k]
    an=[];ap=[]
    for tri,g,c in zip(F[(n==1)|(n==2)],sg[(n==1)|(n==2)],n[(n==1)|(n==2)]):
        lone=int(np.argmax(g) if c==1 else np.argmin(g)); a,b,d=tri[lone],tri[(lone+1)%3],tri[(lone+2)%3]; p,q=mid(a,b),mid(a,d); one=[(a,p,q)]; two=[(p,b,d),(p,d,q)]
        (ap if c==1 else an).extend(one); (an if c==1 else ap).extend(two)
    j=lambda l,e: np.concatenate([l[0],np.array(e,int).reshape(-1,3)]); return np.array(VV),j(neg,an),j(pos,ap)
def poly_sd(pts):   # signed distance to polygon (neg inside) for 2D points
    A=np.asarray(pts,float); B=np.roll(A,-1,0)
    def f(p):
        d=np.full(len(p),1e9); ins=np.zeros(len(p),bool)
        for a,b in zip(A,B):
            e=b-a; w=p-a; t=np.clip((w@e)/(e@e),0,1); d=np.minimum(d,np.linalg.norm(w-t[:,None]*e,axis=1)); c=((a[1]>p[:,1])!=(b[1]>p[:,1])); 
            with np.errstate(divide="ignore",invalid="ignore"): ins^= c&(p[:,0]<(b[0]-a[0])*(p[:,1]-a[1])/(b[1]-a[1])+a[0])
        return np.where(ins,-d,d)
    return f
def rounded(pts,r=.03,n=6):
    A=np.asarray(pts,float); out=[]
    for i in range(len(A)):
        p,a,b=A[i],A[i-1],A[(i+1)%len(A)]; u=a-p; v=b-p; lu,lv=np.linalg.norm(u),np.linalg.norm(v); k=min(r,lu*.45,lv*.45); s=p+u/lu*k; e=p+v/lv*k
        for t in np.linspace(0,1,n): out.append((1-t)**2*s+2*t*(1-t)*p+t*t*e)
    return np.array(out)
MATS={}
def mat(n,c,m=0,r=.4,coat=0,trans=0,emit=0,carbon=False):
    k=bpy.data.materials.new(n); k.use_nodes=True; b=k.node_tree.nodes["Principled BSDF"]; I=b.inputs; I["Base Color"].default_value=(*c,1); I["Metallic"].default_value=m; I["Roughness"].default_value=r; I["Coat Weight"].default_value=coat; I["Coat Roughness"].default_value=.03; I["Transmission Weight"].default_value=trans; I["IOR"].default_value=1.45
    if emit: I["Emission Color"].default_value=(*c,1); I["Emission Strength"].default_value=emit
    if carbon:
        t=k.node_tree; g=t.nodes.new("ShaderNodeTexCoord"); mp=t.nodes.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value=(.6,.3,.785); ch=t.nodes.new("ShaderNodeTexChecker"); ch.inputs["Scale"].default_value=160; ch.inputs[1].default_value=(.011,.011,.012,1); ch.inputs[2].default_value=(.028,.028,.03,1); t.links.new(g.outputs["Object"],mp.inputs[0]); t.links.new(mp.outputs[0],ch.inputs[0]); t.links.new(ch.outputs[0],I["Base Color"])
    MATS[n]=k
def obj(name,V,F,m,solid=0,mirror=False,smooth_ang=35,bevel=0,seg=2,flip=False):
    V=np.asarray(V,float); used=np.unique(np.concatenate([np.ravel(f) for f in F])) if len(F) else []
    if not len(used): return None
    mp=-np.ones(len(V),int); mp[used]=np.arange(len(used)); me=bpy.data.meshes.new(name); me.from_pydata(V[used].tolist(),[],[[int(mp[i]) for i in (f[::-1] if flip else f)] for f in F]); me.update(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); me.materials.append(MATS[m]); me.polygons.foreach_set("use_smooth",np.ones(len(me.polygons),bool))
    if mirror: q=o.modifiers.new("m","MIRROR"); q.use_axis=(False,True,False); q.merge_threshold=.0008; q.use_clip=False
    if solid: q=o.modifiers.new("s","SOLIDIFY"); q.thickness=solid; q.offset=-1
    if bevel: q=o.modifiers.new("b","BEVEL"); q.width=bevel; q.segments=seg; q.limit_method="ANGLE"; q.angle_limit=.6
    if smooth_ang:
        with bpy.context.temp_override(object=o,active_object=o,selected_objects=[o],selected_editable_objects=[o]): me.set_sharp_from_angle(angle=math.radians(smooth_ang))
    return o
def prism(name,pts,axis,a,b,m,**k):   # polygon in the two other axes, extruded a..b along axis
    pts=np.asarray(pts,float); n=len(pts); f=lambda t: np.insert(pts,axis,t,1); return obj(name,np.vstack([f(a),f(b)]),[list(range(n))[::-1],list(range(n,2*n))]+[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],m,**k)
def loft(name,secs,m,close=True,caps=True,**k):   # list of equal-length loops
    S=np.asarray(secs,float); r,c,_=S.shape; F=[[i*c+j,i*c+(j+1)%c,(i+1)*c+(j+1)%c,(i+1)*c+j] for i in range(r-1) for j in range(c if close else c-1)]
    if caps and close: F+=[list(range(c))[::-1],[(r-1)*c+j for j in range(c)]]
    return obj(name,S.reshape(-1,3),F,m,**k)
def tube(name,path,r,m,n=12,**k):
    Q=np.asarray(path,float); T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; S=[]; a=np.linspace(0,2*np.pi,n,endpoint=False); rr=np.broadcast_to(r,len(Q))
    for q,t,ra in zip(Q,T,rr): u=np.cross(t,[0,0,1] if abs(t[2])<.9 else [1,0,0]); u/=np.linalg.norm(u); v=np.cross(t,u); S.append(q+ra*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*v))
    return loft(name,S,m,**k)
def lathe(name,prof,c,m,n=72,**k):   # profile (r, y) round the Y axis
    a=np.linspace(0,2*np.pi,n,endpoint=False); return loft(name,[np.stack([c[0]+r*np.cos(a),np.full(n,c[1]+y),c[2]+r*np.sin(a)],1) for r,y in prof],m,caps=False,**k)
