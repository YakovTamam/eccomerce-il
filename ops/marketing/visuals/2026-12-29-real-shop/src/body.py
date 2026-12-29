# Clothed upper bodies, hands and sneakers. Body frame: neck base at 0, faces -y, z up, x = the person's left.
from person import *
def nrm(a): a=np.asarray(a,float); return a/np.linalg.norm(a)
def ik(S,W,l1,l2,pole):
    S,W=np.array(S,float),np.array(W,float); d=W-S; L=min(np.linalg.norm(d),(l1+l2)*.995); u=nrm(d); a=(l1*l1-l2*l2+L*L)/(2*L); h=np.sqrt(max(l1*l1-a*a,0)); p=np.array(pole,float); p=nrm(p-(p@u)*u); return S+u*a+p*h,S+u*L
def cloth(f,amp,sc,seed,joints=()):
    def g(p):
        d=f(p); q=p*V(1,1,1.0); w=np.full(len(p),.35,f32)
        for c,r in joints: w=np.maximum(w,np.exp(-(((p-V(*c))/r)**2).sum(1)))
        n=noise(np.c_[q[:,0]+.35*q[:,2],q[:,1]-.2*q[:,2],q[:,2]*1.7].astype(f32),sc,seed,2); return d+amp*w*(np.abs(n)*1.6-.6)
    return g
def torso(fat=1.): return su(.06,ell((0,.01,-.20),(.175*fat,.112*fat,.20)),ell((0,.012,-.44),(.155*fat,.108*fat,.22)),cone((-.150,.012,-.085),(.150,.012,-.085),.060,.060),cone((0,.02,-.05),(0,.02,.02),.075,.062))
def arms(o,T):
    out=[];J=[]
    for s,w,pole in T:
        S=(s*.175,.012,-.095); E,Wp=ik(S,w,.275,.255,pole); out.append((s,S,E,Wp)); J+=[(E,.075),((s*.15,-.02,-.16),.09)]
    return out,J
def hand(curl,spread=1.,thumb=0.,s=1):
    """wrist at 0, fingers +z, palm faces -y, thumb towards s*x"""
    P=[su(.018,box((0,0,.052),(.037,.0125,.040),.012),cone((0,0,-.02),(0,0,.02),.0265,.0275),ell((s*.024,-.008,.035),(.018,.015,.030)))]; F=[]
    for i,(x,L,r) in enumerate([(.028,.074,.0092),(.0095,.082,.0095),(-.0095,.077,.0092),(-.0275,.060,.0082)]):
        c=curl[i] if hasattr(curl,"__len__") else curl; a=np.radians(-x*230*spread); p=V(s*x,0,.088-.006*(i==3)); d=V(-s*np.sin(a),0,np.cos(a)); b=0; pts=[p-d*.02,p]
        for k,(fr,cc) in enumerate(((.46,.9),(.30,1.1),(.24,.8))): b+=c*cc; dd=d*np.cos(b)+V(0,-1,0)*np.sin(b); pts.append(pts[-1]+dd*L*fr)
        F.append(chain(pts,[r*1.12,r*1.10,r*1.03,r*.95,r*.84]))
    t=np.radians(48-30*thumb); d=V(s*np.sin(t),-.25-.5*thumb,np.cos(t)); d/=np.linalg.norm(d); p0=V(s*.026,-.006,.022); p1=p0+d*.036; d2=nrm(d+V(-s*.25,-.15*thumb,.35)).astype(f32); F.append(chain([p0,p1,p1+d2*.029,p1+d2*.052],[.0145,.0118,.0108,.0092]))
    f=su(.007,P[0],un(*F)); return f
def hand_obj(tag,W,R,skin_c,**k):
    v,f=mesh(hand(**k),(-.10,-.10,-.03),(.10,.05,.20),.0021); n=noise(v.astype(f32),120,4,2); tip=np.clip((v[:,2]-.10)/.08,0,1)*.35+.12; c=np.array(skin_c)*(1+(np.array([1.1,.74,.68])-1)*tip[:,None])*(1+.05*n[:,None]); return obj(tag,v@np.asarray(R).T+np.array(W),f,bpy.data.materials["skin"],c,attr={"lip":np.zeros(len(v))})
def frame(z,y):
    """hand axes: fingers along z, back of the hand along y"""
    z=nrm(z); y=np.array(y,float); y=nrm(y-(y@z)*z); return np.stack([np.cross(y,z),y,z],1)
def fabric(n,c,sc=900,st=.25,rough=.85,sheen=.3):
    a=Mt(n); tc=a.n("TexCoord"); w=[]
    for ax in("X","Z"): q=a.n("TexWave",bands_direction=ax); q.inputs["Scale"].default_value=sc; q.inputs["Distortion"].default_value=.6; a.L.new(tc.outputs["Object"],q.inputs["Vector"]); w.append(q)
    m=a.n("Math",operation="MULTIPLY"); a.L.new(w[0].outputs["Fac"],m.inputs[0]); a.L.new(w[1].outputs["Fac"],m.inputs[1]); nz=a.n("TexNoise"); nz.inputs["Scale"].default_value=14; a.L.new(tc.outputs["Object"],nz.inputs["Vector"]); x=a.n("Mix",data_type="RGBA"); x.inputs[6].default_value=(*[q*.80 for q in c],1); x.inputs[7].default_value=(*[min(q*1.15,1) for q in c],1); a.L.new(nz.outputs[0],x.inputs[0]); a.set(Base_Color=x.outputs[2],Roughness=rough,Sheen_Weight=sheen,Sheen_Roughness=.4); return a.bump(m.outputs[0],st,.0015).m
def put(objs,R,t):
    from mathutils import Matrix
    e=link(bpy.data.objects.new("P",None)); M=np.eye(4); M[:3,:3]=R; M[:3,3]=t
    for o in objs: o.parent=e
    e.matrix_world=Matrix(M.tolist()); return e
LO,HI=(-.62,-.62,-.75),(.62,.32,.42)
def person(o,tag,R,t,T,hands,wear,h=.0045,hh=.0025,hairn=20000,headrot=np.eye(3)):
    if not bpy.data.materials.get("skin"): skin()
    A,J=arms(o,T); tor=torso(o.get("fat",1.)); top=[]; objs=[]
    sl=[]
    for (s,S,E,W) in A:
        d=nrm(np.array(W)-np.array(E)); end=np.array(W)-d*wear["cuff"]; S=np.array(S)
        if wear["cuff"]>.2: end=E-nrm(E-S)*.05; f=su(.03,cone(S,S+(end-S)*.6,.060,.053),cone(S+(end-S)*.6,end,.053,.056)); f=inter(f,plane(end,nrm(E-S)),.004); f=sub(f,cone(end-nrm(E-S)*.03,end+nrm(E-S)*.05,.049,.054),.003); a=su(.02,cone(S,E,.047,.041),chain([E,E+(np.array(W)-E)*.35,W],[.041,.041,.0275])); vv,ff=mesh(a,LO,HI,.004); c=np.repeat(np.array(o["skin"])[None],len(vv),0)*(1+.05*noise(vv.astype(f32),60,3,2))[:,None]; objs.append(obj(tag+"arm",vv,ff,bpy.data.materials["skin"],c,attr={"lip":np.zeros(len(vv))}))
        else: f=su(.03,cone(S,E,.060,.049),cone(E,end,.049,.038)); f=su(.006,f,cone(end-d*.045,end-d*.005,.040,.039)); f=inter(f,plane(end,d),.006); f=sub(f,cone(end-d*.03,end+d*.03,.033,.033),.003)
        sl.append(f)
    f=su(.045,tor,*sl); f=cloth(f,wear["fold"],wear["fs"],7,[(e,r) for e,r in J]+[((0,-.06,-.50),.16)]); f=wear["cut"](f) if "cut" in wear else f; v,fc=mesh(f,LO,HI,h); objs.append(obj(tag+"top",v,fc,wear["mat"]))
    for n,g,m,hx in wear.get("extra",lambda t:[])(f): v,fc=mesh(g,LO,HI,hx); objs.append(obj(tag+n,v,fc,m))
    for (s,S,E,W),(z,y,k) in zip(A,hands): objs.append(hand_obj(tag+"hand%d"%s,W,frame(z,y),o["skin"],s=k.pop("s",s),**k))
    put(objs,R,t); hc=np.array([0,-.034,.205]); build_head(o,np.asarray(R)@headrot*1.14,tuple(np.asarray(R)@hc+np.array(t)),hh,tag,hairn); return A
from scipy.interpolate import PchipInterpolator as _P
_W=_P([-.150,-.140,-.128,-.10,-.05,-.02,.03,.075,.105,.125,.138,.150],[.0,.018,.0275,.0335,.0335,.034,.042,.0465,.042,.032,.020,.0])
_H=_P([-.16,-.14,-.115,-.075,-.02,.02,.06,.10,.142,.16],[.085,.092,.099,.081,.092,.082,.064,.050,.034,.03])
def sneaker():
    """toe +x, heel -x, sole at z=0; returns parts (name, sdf)"""
    def outline(p,g=0.): x=p[:,0]; w=_W(np.clip(x,-.15,.15)).astype(f32); c=.004*np.sin((x+.03)*18); return np.maximum(np.abs(p[:,1]-c)-w-g,np.maximum(x-.142-g,-.140-x-g))*.8
    def slab(z0,z1,g,k=.008): return lambda p: -smin(-outline(p,g),-np.maximum(p[:,2]-z1-np.clip(p[:,0]-.09,0,1)*.15,z0+np.clip(p[:,0]-.08,0,1)**2*4.-p[:,2]),k)
    H=lambda x:_H(np.clip(x,-.16,.16)).astype(f32)
    def up(p): z=p[:,2]; t=np.clip((z-.025)/.07,0,1); g=-.004-.020*t**1.4; return -smin(-outline(p,g),-(z-H(p[:,0]))*.75,.022)
    up_=inter(up,lambda p:.022-p[:,2],.002); mouth=su(.01,ell((-.070,0,.110),(.052,.0215,.058)),ell((-.02,0,.108),(.03,.014,.03)))
    body=sub(up_,mouth,.006); tongue=inter(su(.01,box((.018,0,.088),(.040,.017,.005),.005,rot("y",26)),box((-.016,0,.106),(.012,.018,.005),.005,rot("y",40))),lambda p:.03-p[:,2],.002)
    sole=slab(.0,.030,.003); foam=sub(slab(.006,.026,.0055),slab(-.1,.1,.0015),.001)
    ov=lambda fn,t=.0016: inter(off(body,t),fn,.0015)
    toe=ov(lambda p:.096+np.abs(p[:,1])*-.35-p[:,0]); heel=ov(lambda p:p[:,0]+.100+.25*(p[:,2]-.05)); band=ov(lambda p:np.abs((p[:,0]-.028)*.85+(p[:,2]-.05)*.55)-.0085,.0022); band2=ov(lambda p:np.abs((p[:,0]-.000)*.85+(p[:,2]-.05)*.55)-.0085,.0022); eye=ov(lambda p:np.maximum(np.maximum(p[:,0]-.068,-.012-p[:,0]),.062-p[:,2]-(p[:,0])*-.25),.0020)
    lace=[]
    for x in(.004,.018,.032,.046,.060):
        z=np.interp(x,[-.02,.02,.06],[.103,.0915,.073]); lace.append(chain([(x,-.026,z-.012),(x,-.013,z+.0005),(x+.004,0,z+.0025),(x,.013,z+.0005),(x,.026,z-.012)],[.0026]*5))
    return [("body",body,"A"),("tongue",tongue,"A"),("sole",un(sole,foam),"S"),("toe",toe,"B"),("heel",heel,"C"),("b1",band,"C"),("b2",band2,"C"),("eye",eye,"B"),("lace",un(*lace),"L")]
SNK=None
def sneaker_mesh(h=.0022):
    global SNK
    if SNK is None: SNK=[(n,*mesh(f,(-.16,-.07,-.01),(.16,.07,.135),h),k) for n,f,k in sneaker()]
    return SNK
_c={}
def shoe(R,t,cols,s=1.,mirror=1,me={}):
    from mathutils import Matrix
    key=str(cols)
    if key not in _c:
        L=[]
        for n,v,f,k in sneaker_mesh():
            c=cols[k]; m=bpy.data.materials.get("shoe%s"%(c,)) or fabric("shoe%s"%(c,),c,1600,.10,.55,.05); o=obj("sh"+n,v,f,m); bpy.context.scene.collection.objects.unlink(o); L.append(o.data)
        _c[key]=L
    M=np.eye(4); M[:3,:3]=np.asarray(R)@np.diag([s,s*mirror,s]); M[:3,3]=t; e=link(bpy.data.objects.new("shoe",None))
    for d in _c[key]: q=link(bpy.data.objects.new("s",d)); q.parent=e
    e.matrix_world=Matrix(M.tolist()); return e
