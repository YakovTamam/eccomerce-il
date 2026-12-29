# Small signed-distance sculpting kit: shapes are functions of points (N,3); meshed with marching cubes.
import numpy as np
from skimage.measure import marching_cubes
f32=np.float32
def V(*a): return np.array(a,f32)
def sph(c,r): c=V(*c); return lambda p: np.linalg.norm(p-c,axis=1)-r
def ell(c,r,R=None):
    c=V(*c); r=V(*r)
    def f(p):
        q=p-c
        if R is not None: q=q@R
        k0=np.linalg.norm(q/r,axis=1); k1=np.linalg.norm(q/(r*r),axis=1)
        return k0*(k0-1)/np.maximum(k1,1e-6)
    return f
def cone(a,b,ra,rb):
    a=V(*a); b=V(*b); d=b-a; L=float(d@d)+1e-12
    def f(p):
        t=np.clip((p-a)@d/L,0,1); return np.linalg.norm(p-a-t[:,None]*d,axis=1)-(ra+(rb-ra)*t)
    return f
def chain(pts,rs): return un(*[cone(pts[i],pts[i+1],rs[i],rs[i+1]) for i in range(len(pts)-1)])
def box(c,h,r=0.,R=None):
    c=V(*c); h=V(*h)-r
    def f(p):
        q=p-c
        if R is not None: q=q@R
        q=np.abs(q)-h; return np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)-r
    return f
def un(*fs): return lambda p: np.minimum.reduce([f(p) for f in fs])
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def su(k,*fs):
    def f(p):
        d=fs[0](p)
        for g in fs[1:]: d=smin(d,g(p),k)
        return d
    return f
def sub(a,b,k=.002): return lambda p: -smin(-a(p),b(p),k)
def inter(a,b,k=.002): return lambda p: -smin(-a(p),-b(p),k)
def plane(c,n):  # inside = below the plane along n
    c=V(*c); n=V(*n); n=n/np.linalg.norm(n); return lambda p:(p-c)@n
def off(a,d): return lambda p:a(p)-d
def shell(a,t): return lambda p: np.abs(a(p))-t
def tf(f,R,t):
    """local shape placed in the world: x = R@l + t"""
    R=np.asarray(R,f32); t=V(*t); return lambda p: f((p-t)@R)
def rot(ax,deg):
    a=np.radians(deg); c,s=np.cos(a),np.sin(a)
    return np.array({"x":[[1,0,0],[0,c,-s],[0,s,c]],"y":[[c,0,s],[0,1,0],[-s,0,c]],"z":[[c,-s,0],[s,c,0],[0,0,1]]}[ax],f32)
def mesh(f,lo,hi,h):
    """coarse pass finds the surface band, the fine grid is evaluated only there"""
    lo=V(*lo); hi=V(*hi); n=np.ceil((hi-lo)/h).astype(int)+1; B=8; nb=(n+B-1)//B
    ax=[lo[i]+h*(np.arange(nb[i])*B+B/2) for i in range(3)]; g=np.stack(np.meshgrid(*ax,indexing="ij"),-1).reshape(-1,3).astype(f32)
    near=np.abs(np.concatenate([f(g[i:i+400000]) for i in range(0,len(g),400000)]))<h*B*1.6; sgn=np.concatenate([f(g[i:i+400000]) for i in range(0,len(g),400000)])
    D=np.repeat(np.repeat(np.repeat(np.sign(sgn).reshape(nb),B,0),B,1),B,2).astype(f32)*h*B
    ids=np.argwhere(near.reshape(nb)); o=np.stack(np.meshgrid(*[np.arange(B)]*3,indexing="ij"),-1).reshape(-1,3)
    idx=(ids[:,None]*B+o[None]).reshape(-1,3); out=np.empty(len(idx),f32)
    for i in range(0,len(idx),400000): out[i:i+400000]=f((lo+idx[i:i+400000]*h).astype(f32))
    D[idx[:,0],idx[:,1],idx[:,2]]=out
    v,fc,nr,_=marching_cubes(D,0.); return v*h+lo,fc[:,::-1]
def noise(p,s,seed=0,oct=1):
    """smooth value noise in -1..1"""
    rng=np.random.default_rng(seed); T=rng.uniform(-1,1,(32,32,32)).astype(f32); o=0; a=1
    for k in range(oct):
        q=p*s*2**k+100; i=np.floor(q).astype(int); t=q-i; t=t*t*(3-2*t); r=0
        for d in range(8):
            e=[(d>>j)&1 for j in range(3)]; w=np.prod([t[:,j] if e[j] else 1-t[:,j] for j in range(3)],axis=0); r=r+w*T[(i[:,0]+e[0])%32,(i[:,1]+e[1])%32,(i[:,2]+e[2])%32]
        o=o+a*r; a*=.5
    return o
