# The-Velvet jewellery kit. 1 unit = 1 cm. Everything is modelled here, nothing bought or generated.
import bpy, numpy as np, math
from mathutils import Matrix, Vector
from scipy.spatial import HalfspaceIntersection, ConvexHull
pi=math.pi; M={}
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True); M.clear()
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mesh(name,V,F,m,smooth=None,mat=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(map(int,f)) for f in F]); me.materials.append(M[m]); me.validate(); o=link(bpy.data.objects.new(name,me))
    if smooth is not None:
        me.polygons.foreach_set("use_smooth",[True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(smooth))
    if mat is not None: o.matrix_world=mat
    return o
def inst(o,mat): q=link(bpy.data.objects.new(o.name,o.data)); q.matrix_world=mat; return q
def loft(name,rings,m,closed=True,caps=False,loop=False,smooth=40,mat=None):
    n=len(rings[0]); V=[p for r in rings for p in r]; F=[]; k=len(rings)
    for i in range(k if loop else k-1):
        a,b=i*n,((i+1)%k)*n
        for j in range(n if closed else n-1): F.append((a+j,a+(j+1)%n,b+(j+1)%n,b+j))
    if caps: F+= [tuple(range(n))[::-1],tuple(range((k-1)*n,k*n))]
    return mesh(name,V,F,m,smooth,mat)
def frames(P,loop=False,up=(0,0,1)):
    P=np.asarray(P,float); T=(np.roll(P,-1,0)-np.roll(P,1,0)) if loop else np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    U=np.cross(np.tile(np.array(up,float),(len(P),1)),T); L=np.linalg.norm(U,axis=1); U[L<1e-4]=(1,0,0); U/=np.linalg.norm(U,axis=1)[:,None]; return P,T,U,np.cross(T,U)
def tube(name,P,r,m,n=14,loop=False,caps=True,up=(0,0,1),mat=None):
    P,T,U,W=frames(P,loop,up); r=np.broadcast_to(r,len(P)); a=np.linspace(0,2*pi,n,endpoint=False)
    return loft(name,[p+q*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*w) for p,u,w,q in zip(P,U,W,r)],m,caps=caps and not loop,loop=loop,mat=mat)
def lathe(name,prof,m,n=96,mat=None,smooth=40): a=np.linspace(0,2*pi,n,endpoint=False); return loft(name,[np.stack([r*np.cos(a),r*np.sin(a),np.full(n,z)],1) for r,z in prof],m,smooth=smooth,mat=mat)
def ball(name,r,m,mat=None,n=48): t=np.linspace(-pi/2+.001,pi/2-.001,n//2+1); return lathe(name,[(r*math.cos(q),r*math.sin(q)) for q in t],m,n=n,mat=mat,smooth=90)
def place(p,z=(0,0,1),x=(1,0,0),s=1.):
    z=np.array(z,float); z/=np.linalg.norm(z); x=np.array(x,float); x=x-z*x.dot(z); x=x/np.linalg.norm(x) if np.linalg.norm(x)>1e-5 else np.array([0,1.,0]); y=np.cross(z,x); s=np.broadcast_to(s,3)
    return Matrix([[x[i]*s[0],y[i]*s[1],z[i]*s[2],p[i]] for i in range(3)]+[[0,0,0,1]])
# --- stones: flat planes, cut like the real thing. Unit diameter, girdle at z=0
def solid(planes):
    H=HalfspaceIntersection(np.array([list(n)+[-d] for n,d in planes],float),np.array([0,0,-.02])); P=np.unique(np.round(H.intersections,7),axis=0); hull=ConvexHull(P); F={}
    for s,e in zip(hull.simplices,hull.equations): F.setdefault(tuple(np.round(e,4)),set()).update(s)
    out=[]
    for e,s in F.items():
        n=np.array(e[:3]); s=list(s); c=P[s].mean(0); u=P[s[0]]-c; u/=np.linalg.norm(u); w=np.cross(n,u); s.sort(key=lambda i:math.atan2((P[i]-c)@w,(P[i]-c)@u)); out.append(s)
    return P,out
def pl3(a,b,c): a,b,c=(np.array(q,float) for q in (a,b,c)); n=np.cross(b-a,c-a); n/=np.linalg.norm(n); d=n@a; return (n,d) if d>0 else (-n,-d)
def polar(r,az,z): return np.array([r*math.cos(az),r*math.sin(az),z])
def brilliant(table=.56,crown=34.6,pav=40.9,g=.012,low=.23):
    R=.5; tc,tp=math.tan(math.radians(crown)),math.tan(math.radians(pav)); rt=R*table; h=g+(R-rt)*tc; P=[((0,0,1),h)]; e=pi/8
    main=lambda az,t,z0,s: (np.array([math.cos(az)*t,math.sin(az)*t,s])/math.hypot(t,1),(R*t+z0)/math.hypot(t,1))
    star=math.tan(math.radians(21.5)); ap=rt*math.cos(e)
    for k in range(8):
        a=k*pi/4; P+=[main(a,tc,g,1),main(a,tp,g,-1),(np.array([math.cos(a+e)*star,math.sin(a+e)*star,1])/math.hypot(star,1),(ap*star+h)/math.hypot(star,1))]
        # star tip: where the star meets the ridge between two mains
        r=(g+R*tc-h-ap*star)/(tc*math.cos(e)-star); zt=h+(ap-r)*star; rl=low*R; zl=-g-(R-rl*math.cos(e))*tp
        for s in (-1,1): P+=[pl3(polar(R,a,g),polar(R,a+s*e,g),polar(r,a+s*e,zt)),pl3(polar(R,a,-g),polar(R,a+s*e,-g),polar(rl,a+s*e,zl))]
    for k in range(64): a=2*pi*(k+.5)/64; P.append(((math.cos(a),math.sin(a),0),R*math.cos(pi/64)))
    return solid(P)
def step(w=.72,corner=.13):          # emerald cut, 1 long
    P=[((0,0,1),.145)]; X,Y=.5,w/2; C=(X+Y-corner)/math.sqrt(2)
    for n,d in [((1,0),X),((-1,0),X),((0,1),Y),((0,-1),Y)]+[((a/math.sqrt(2),b/math.sqrt(2)),C) for a in (1,-1) for b in (1,-1)]:
        P.append(((n[0],n[1],0),d))
        for ang,ins,z in ((48,0,.014),(38,.045,.064),(28,.095,.103)): t=math.tan(math.radians(ang)); L=math.hypot(t,1); P.append((np.array([n[0]*t,n[1]*t,1])/L,((d-ins)*t+z)/L))
        k=d/Y
        for ang,ins,z in ((52,0,.014),(44,.06,.09),(36,.135,.162)): t=math.tan(math.radians(ang)); L=math.hypot(t,1); P.append((np.array([n[0]*t,n[1]*t,-1])/L,((d-ins)*t+z)/L))
    return solid(P)
ST={}
def stone(kind,mat,m="diamond"):
    k=(kind,m)
    if k not in ST or ST[k].name not in bpy.data.objects: V,F=brilliant() if kind=="round" else step(); ST[k]=mesh("st_"+kind+m,V,F,m); ST[k].matrix_world=mat; return ST[k]
    return inst(ST[k],mat)
# --- materials
def principled(n,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    for a,v in k.items(): b.inputs[a].default_value=v
    M[n]=m; return m,b
def gem(n,ior,disp,tint=(1,1,1),depth=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); out=t.nodes.new("ShaderNodeOutputMaterial"); prev=None
    for i,c in enumerate(((1,0,0),(0,1,0),(0,0,1))):
        g=t.nodes.new("ShaderNodeBsdfGlass"); g.inputs["Color"].default_value=(*[a*b for a,b in zip(c,tint)],1); g.inputs["IOR"].default_value=ior+(i-1)*disp; g.inputs["Roughness"].default_value=0
        if prev: a=t.nodes.new("ShaderNodeAddShader"); t.links.new(prev.outputs[0],a.inputs[0]); t.links.new(g.outputs[0],a.inputs[1]); prev=a
        else: prev=g
    t.links.new(prev.outputs[0],out.inputs[0]); M[n]=m
def velvet(n,c,sheen=None,s=1):
    m,b=principled(n,**{"Base Color":(*c,1),"Roughness":.95,"Specular IOR Level":.08,"Sheen Weight":1.,"Sheen Roughness":.38,"Sheen Tint":(*(sheen or [min(1,q*5+.05) for q in c]),1)}); t=m.node_tree
    tc=t.nodes.new("ShaderNodeTexCoord"); a=t.nodes.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value=1.1*s; a.inputs["Detail"].default_value=5; f=t.nodes.new("ShaderNodeTexNoise"); f.inputs["Scale"].default_value=150*s; f.inputs["Detail"].default_value=2
    b1=t.nodes.new("ShaderNodeBump"); b1.inputs["Strength"].default_value=.35; b1.inputs["Distance"].default_value=.07; b2=t.nodes.new("ShaderNodeBump"); b2.inputs["Strength"].default_value=.5; b2.inputs["Distance"].default_value=.012
    for q in (a,f): t.links.new(tc.outputs["Object"],q.inputs["Vector"])
    t.links.new(a.outputs[0],b1.inputs["Height"]); t.links.new(f.outputs[0],b2.inputs["Height"]); t.links.new(b1.outputs[0],b2.inputs["Normal"]); t.links.new(b2.outputs[0],b.inputs["Normal"])
def setup():
    gem("diamond",2.418,.008); gem("emerald",1.58,.008,(.02,.62,.26)); gem("sapphire",1.77,.009,(.05,.14,.85)); gem("ruby",1.77,.009,(.74,.006,.05))
    for n,c in (("white",(.87,.87,.88)),("gold",(.95,.60,.235)),("rose",(.92,.52,.38))): principled(n,**{"Base Color":(*c,1),"Metallic":1.,"Roughness":.09})
    principled("onyx",**{"Base Color":(.004,.004,.005,1),"Roughness":.08}); principled("lacquer",**{"Base Color":(.006,.05,.03,1),"Roughness":.08,"Coat Weight":1.})
    m,b=principled("pearl",**{"Base Color":(.82,.70,.60,1),"Roughness":.30,"Coat Weight":1.,"Coat Roughness":.05,"Sheen Weight":.35,"Sheen Tint":(1,.80,.82,1),"Subsurface Weight":.15}); b.inputs["Thin Film Thickness"].default_value=380; b.inputs["Thin Film IOR"].default_value=1.4
    principled("walnut",**{"Base Color":(.035,.016,.009,1),"Roughness":.28,"Coat Weight":.7,"Coat Roughness":.08}); principled("brass",**{"Base Color":(.80,.58,.30,1),"Metallic":1.,"Roughness":.22})
# --- pieces
def claw(p0,p1,p2,r,m): t=np.linspace(0,1,12)[:,None]; p0,p1,p2=map(lambda q:np.array(q,float),(p0,p1,p2)); P=(1-t)**2*p0+2*t*(1-t)*p1+t*t*p2; tube("claw",P,np.r_[np.linspace(r*1.05,r,9),r*1.0,r*.8,r*.35],m,n=12)
def head(c,z,x,d,m,kind="round",n=6,s=(1,1),gm="diamond",h=.62,r=.045,a0=0.):   # stone in a claw setting; c is the girdle centre
    B=np.array(place(c,z,x)); w=lambda p:(B@np.array([*p,1]))[:3]; stone(kind,place(c,z,x,(d*s[0],d*s[1],d)),gm)
    ds=[2*pi*(k+.5)/n+a0 for k in range(n)] if kind=="round" else [math.atan2(b*.30,a*.45) for a,b in ((1,1),(-1,1),(-1,-1),(1,-1))]
    for a in ds:
        if kind=="round": e=np.array([math.cos(a)*s[0]*d/2,math.sin(a)*s[1]*d/2]); 
        else: e=np.array([np.sign(math.cos(a))*.452*d*s[0],np.sign(math.sin(a))*.312*d*s[1]])
        o=e/np.linalg.norm(e); f=e+o*r*.6; claw(w((*(e*.30),-h*d)),w((*(f*1.06),-.18*d)),w((*(e-o*r*.9),.075*d+r*.35)),r,m)
    for q,zz in ((.62,-.30),(.42,-.50)): a=np.linspace(0,2*pi,72,endpoint=False); tube("gallery",[w((math.cos(b)*d/2*q*s[0],math.sin(b)*d/2*q*s[1]*(1 if kind=="round" else .72),zz*d)) for b in a],r*.62,m,loop=True,n=10,up=z)
def pave(P,N,X,d,m,gm="diamond"):           # a row of small stones with beads between them
    for i,(p,n,x) in enumerate(zip(P,N,X)):
        p,n,x=(np.array(q,float) for q in (p,n,x)); stone("round",place(p+n*d*.10,n,x,d),gm); y=np.cross(n,x)
        for s in (-1,1): ball("bead",d*.13,m,place(p+x*d*.5+y*s*d*.40+n*d*.14,n,x),n=14)
def band(m,R=.86,w=.20,t=.17,taper=.62,dome=.5,gap=0):
    rings=[]
    for a in np.linspace(0,2*pi,180,endpoint=False):
        k=.5+.5*math.cos(a); ww=w*(taper+(1-taper)*(1-k)) if taper<=1 else w*(1+(taper-1)*k); q=np.linspace(0,2*pi,28,endpoint=False); y=ww/2*np.sign(np.cos(q))*np.abs(np.cos(q))**.55; z=t/2*np.sign(np.sin(q))*np.abs(np.sin(q))**.8; r=R+t/2+z; rings.append(np.stack([r*math.sin(a),y,r*math.cos(a)],1))
    return loft("band",rings,m,loop=True)
def shift(before,mat):       # everything built since `before` moves together
    bpy.context.view_layer.update()
    for o in bpy.context.scene.objects:
        if o not in before: o.matrix_world=mat@o.matrix_world
def ring_solitaire(m="white",d=.78,pav=True):
    band(m,w=.20,t=.16,taper=.85); R=.86+.16
    if pav:
        for s in (-1,1): A=[s*(.40+i*.098) for i in range(11)]; N=[(math.sin(a),0,math.cos(a)) for a in A]; pave([np.array(n)*(R-.005) for n in N],N,[(math.cos(a),0,-math.sin(a)) for a in A],.092,m)
    head((0,0,R+.40),(0,0,1),(1,0,0),d,m,n=6,r=.040,h=.60)
def ring_deco(m="white"):
    band(m,w=.40,t=.20,taper=1.25); R=1.03; head((0,0,R+.30),(0,0,1),(0,1,0),1.02,m,kind="step",r=.042,h=.40)
    for s in (-1,1):
        for i,(a,h,mm) in enumerate(((.46,.10,"lacquer"),(.62,.07,"diamond"),(.78,.05,"lacquer"),(.92,.03,"diamond"))):
            n=np.array([math.sin(s*a),0,math.cos(s*a)]); x=np.array([math.cos(a),0,-s*math.sin(a)])
            if mm=="diamond": stone("step",place(n*(R+.005),n,(0,1,0),(.36-.045*i,.13,.13)),"diamond")
            else:
                B=np.array(place(n*(R-.045),n,(0,1,0))); L,W=.38-.045*i,.12; q=[(-L/2,-W/2),(L/2,-W/2),(L/2,W/2),(-L/2,W/2)]; loft("lac",[[(B@np.array([a_*k,b_*k,z,1]))[:3] for a_,b_ in q] for k,z in ((1,-.05),(1,.06),(.86,.09))],"lacquer",caps=True,smooth=20)
def ring_ruby(m="gold"):
    band(m,w=.24,t=.18,taper=.8); c=(0,0,1.04+.40); head(c,(0,0,1),(0,1,0),.80,m,s=(1.28,1),gm="ruby",n=4,r=.042,h=.55); A=np.linspace(0,2*pi,24,endpoint=False); P=[(math.sin(a)*.485,math.cos(a)*.60,c[2]-.05) for a in A]; X=[(math.cos(a)*.485,-math.sin(a)*.60,0) for a in A]; X=[np.array(x)/np.linalg.norm(x) for x in X]
    tube("halo",[(p[0],p[1],p[2]-.05) for p in P for _ in (0,)],.075,m,loop=True); pave(P,[(0,0,1)]*24,X,.128,m)
def curve_even(P,step,loop=False):
    P=np.asarray(P,float); Q=np.vstack([P,P[:1]]) if loop else P; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; n=max(2,round(s[-1]/step)); t=np.linspace(0,s[-1],n,endpoint=not loop); return np.stack([np.interp(t,s,Q[:,i]) for i in range(3)],1)
def tennis(P,d,m="white",loop=True,gm="diamond",grade=None):
    Q=curve_even(P,d*1.10,loop); Q,T,U,W=frames(Q,loop)
    for i,(p,t) in enumerate(zip(Q,T)):
        k=1 if grade is None else grade(i/len(Q)); n=np.array([0,0,1.]); c=p+n*d*.45; stone("round",place(c,n,t,d*k),gm); u=np.cross(n,t); lathe("cup",[(d*.24*k,-.40*d),(d*.40*k,-.24*d),(d*.47*k,-.05*d),(d*.42*k,-.06*d),(d*.20*k,-.34*d)],m,n=24,mat=place(c,n,t))
        for a,b in ((1,1),(1,-1),(-1,1),(-1,-1)): q=(t*a+u*b)*.352*d*k; claw(c+q*.75-n*.38*d,c+q*1.12-n*.1*d,c+q*.90+n*.095*d,d*.075,m)
        ball("lk",d*.12,m,place(c+t*d*.55*1.0-n*.28*d),n=12)
def chain(P,m,L=.20,r=.022,w=.11,loop=False):
    Q=curve_even(P,L*.78,loop); Q,T,U,W=frames(Q,loop); a=np.linspace(0,2*pi,40,endpoint=False); o=None
    for i,(p,t,u,n) in enumerate(zip(Q,T,U,W)):
        z,x=(n,t) if i%2 else (u,t); mt=place(p,z,x)
        if o is None: ca,sa=np.cos(a),np.sin(a); o=tube("link",np.stack([np.sign(ca)*(L-w)/2*np.minimum(1,np.abs(ca)*2.2)+ca*w/2,sa*w/2,0*a],1),r,m,loop=True,n=10); o.matrix_world=mt
        else: inst(o,mt)

def halo(c,ax,ay,m,d=.12,n=None,z=(0,0,1)):     # flat ring of small stones, facing up
    n=n or round(pi*(ax+ay)/(d*1.12)); A=np.linspace(0,2*pi,n,endpoint=False); P=[(c[0]+math.cos(a)*ax,c[1]+math.sin(a)*ay,c[2]) for a in A]; X=[np.array((-math.sin(a)*ax,math.cos(a)*ay,0)) for a in A]; X=[x/np.linalg.norm(x) for x in X]
    B=np.linspace(0,2*pi,96,endpoint=False); tube("halo",[(c[0]+math.cos(a)*ax,c[1]+math.sin(a)*ay,c[2]-.045) for a in B],d*.52,m,loop=True); pave(P,[(0,0,1)]*n,X,d,m)
def earrings(m="white",gap=1.15,y=0,z=.0):
    for s in (-1,1):
        x=s*gap; head((x,y+.95,z+.34),(0,0,1),(1,0,0),.50,m,n=4,r=.032,h=.55,a0=pi/4*0); halo((x,y+.95,z+.27),.345,.345,m,.105); chain([(x,y+.58,z+.20),(x,y+.05,z+.18)],m,L=.13,w=.075,r=.015); ball("j",.05,m,place((x,y+.62,z+.22)))
        head((x,y-.52,z+.34),(0,0,1),(0,1,0),.62,m,s=(1.42,1),n=4,r=.034,h=.50); halo((x,y-.52,z+.26),.42,.555,m,.11)
def necklace(m="white",w=5.2,h=7.,z=.05,y=0,gm="diamond"):
    t=np.linspace(0,2*pi,260,endpoint=False); q=(1-np.cos(t))/2; P=np.stack([w/2*np.sin(t)*(.35+.65*q**.35),y+h*q**.92,np.full(260,z+.06)],1); chain(P,m,L=.15,w=.085,r=.017,loop=True)
    head((0,y-.52,z+.42),(0,0,1),(1,0,0),.72,m,n=4,r=.036,h=.55); halo((0,y-.52,z+.33),.475,.475,m,.12); ball("bail",.075,m,place((0,y+.06,z+.14)))
def oval(a,b,n=200,c=(0,0),z=0): t=np.linspace(0,2*pi,n,endpoint=False); return np.stack([c[0]+a*np.cos(t),c[1]+b*np.sin(t),np.full(n,z)],1)
def bracelet(m="white",a=2.75,b=2.25,c=(0,0),d=.34,z=.16): tennis(oval(a,b,c=c,z=z),d,m)
def hoops(m="gold"):             # a softly swelling hoop, standing
    for s,x,ry in ((-1,-1.12,.62),(1,1.12,.34)):
        a=np.linspace(-pi*.48,pi*1.40,150); P=np.stack([1.0*np.cos(a),0*a,1.0*np.sin(a)],1); r=.075+.13*np.sin(np.clip((a+pi*.48)/(pi*1.88),0,1)*pi)**1.3; B=set(bpy.context.scene.objects); tube("hoop",P,r,m,n=40,up=(0,1,0)); tube("post",[P[-1],P[0]],.03,m); shift(B,Matrix.Translation((x,s*.35,1.02))@Matrix.Rotation(ry,4,"Z")@Matrix.Rotation(-pi*.96,4,"Y"))
def pearls(m="gold",d=.62):
    for k,(a,b,c) in enumerate(((2.9,2.4,(0,0)),(2.0,1.55,(.1,-.35)))):
        Q=curve_even(oval(a,b,c=c),d*1.02*(1-.12*k),True)
        for i,p in enumerate(Q):
            if k==0 and i==len(Q)*3//4: 
                B=set(bpy.context.scene.objects); ball("clasp",d*.56,m,place((p[0],p[1],d/2))); halo((p[0],p[1],d*.98),.16,.16,m,.09); continue
            ball("pearl",d*(1-.12*k)/2,"pearl",place((p[0],p[1],d*(1-.12*k)/2)),n=40)
def curb(m="gold",a=2.75,b=2.1):   # heavy sculpted links
    Q=curve_even(oval(a,b),.74,True); Q,T,U,W=frames(Q,True); n=48; g=np.linspace(0,2*pi,72,endpoint=False)
    for i,(p,t,u) in enumerate(zip(Q,T,U)):
        k=1 if i%2 else -1; z=np.array([0,0,1.]); z=z*math.cos(.62*k)+u*math.sin(.62*k); P=np.stack([.60*np.sign(np.cos(g))*np.abs(np.cos(g))**.8,.40*np.sign(np.sin(g))*np.abs(np.sin(g))**.8,0*g],1); tube("link",P,.155,m,n=28,loop=True,mat=place(p+np.array([0,0,.42]),z,t))
