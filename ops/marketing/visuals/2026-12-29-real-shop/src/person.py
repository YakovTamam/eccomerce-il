from look import *
import head as H
def scalp_hair(shapef,o,M,n=26000,k=7,seed=3):
    """short styled hair: roots on the skull, each strand leaves along the surface in the comb direction"""
    rng=np.random.default_rng(seed); st=o["hair"]; d=rng.normal(size=(n*3,3)); d[:,2]=np.abs(d[:,2])*np.where(rng.random(len(d))<.75,1,-1); d/=np.linalg.norm(d,axis=1)[:,None]; c=V(0,.016,.040); lo=np.zeros(len(d)); hi=np.full(len(d),.2)
    for _ in range(14): mid=(lo+hi)/2; ins=shapef((c+d*mid[:,None]).astype(f32))<0; lo=np.where(ins,mid,lo); hi=np.where(ins,hi,mid)
    p=c+d*lo[:,None]; p=p[(H.hairline(p,st)>0)&~((np.abs(p[:,0])>.080)&(p[:,2]<.024)&(p[:,1]>-.012)&(p[:,1]<.044))][:n]; e=.0015
    base=shapef(p.astype(f32)); N=np.stack([shapef((p+V(*(e*(i==j) for j in range(3)))).astype(f32))-base for i in range(3)],1); N/=np.linalg.norm(N,axis=1)[:,None]
    top=np.clip((p[:,2]-.050)/.045,0,1); L=(st["side"]+(st["top"]-st["side"])*top)*rng.uniform(.75,1.1,len(p)); edge=np.clip(H.hairline(p,st)/.02,0,1); L*=.45+.55*edge; comb=st["comb"](p); comb/=np.linalg.norm(comb,axis=1)[:,None]
    cl=np.stack([noise(p.astype(f32),st.get("clump",45),11+i,2) for i in range(3)],1); comb=comb+cl*st.get("wave",.35)+rng.normal(size=p.shape)*.05; t=comb-(comb*N).sum(1)[:,None]*N; t/=np.linalg.norm(t,axis=1)[:,None]
    out=[p]; q=p.copy(); lift=st["lift"]*(.35+.65*top)*(1+.25*cl[:,0]); r0=np.linalg.norm((p-c)/V(.092,.108,.098),axis=1); curl=st.get("curl",0); ph=noise(p.astype(f32),st.get("clump",45),21)*9
    for i in range(1,k):
        s=i/(k-1); dirn=t*(1-lift*(1-s))[:,None]+N*(lift*(1-s)+.03)[:,None]+V(0,0,-.30)*(s*s)*(1-top*.6)[:,None]
        if curl: b=np.cross(N,t); dirn=dirn+curl*(t*np.cos(ph+s*11)[:,None]+b*np.sin(ph+s*11)[:,None])
        dirn/=np.linalg.norm(dirn,axis=1)[:,None]; q=q+dirn*(L/(k-1))[:,None]; rr=np.linalg.norm((q-c)/V(.092,.108,.098),axis=1); mn=r0+.012; q=np.where((rr<mn)[:,None],c+(q-c)*(mn/np.maximum(rr,1e-5))[:,None],q); out.append(q.copy())
    return np.stack(out,1)
def brows(shapef,o,seed=1):
    rng=np.random.default_rng(seed); n=420; out=[]
    for s in(-1,1):
        t=rng.uniform(0,1,n); x=s*(.015+.046*t); z=.0285+o["brow"]+.0085*np.sin(np.pi*(t*.72+.05))-o["brow_tilt"]*(1-t)*.010+rng.normal(size=n)*.0021*(1-.55*t); y=np.full(n,-.13)
        for _ in range(60): dd=shapef(np.c_[x,y,z].astype(f32)); y=y+np.clip(dd,0,1)*.7
        p=np.c_[x,y,z]; d=np.c_[s*(.35+.75*t),.45*t,.75-1.0*t]+rng.normal(size=(n,3))*.12; d/=np.linalg.norm(d,axis=1)[:,None]; L=.0095*(1-.3*t); out.append(np.stack([p+d*(L*i/4)[:,None]+V(0,-.0012*np.sin(i/4*3.1),0) for i in range(5)],1))
    return np.concatenate(out)
def lashes(o):
    out=[]; rng=np.random.default_rng(2)
    for s in(-1,1):
        c=V(s*H.EC[0],H.EC[1],0); a=np.radians(o["open"][0]); n=80; t=np.linspace(-1,1,n)
        x=t*.0200; R=H.ER+.0030; z=np.sin(a)*R-.0095*t*t-.0004; y=-np.sqrt(np.maximum(R*R-x*x-z*z,1e-6)); p=c+np.c_[x,y,z]; d=np.c_[t*.5,-np.ones(n),.35+0*t]; d/=np.linalg.norm(d,axis=1)[:,None]; out.append(np.stack([p+d*.0058*i/3+V(0,0,.0012)*(i/3)**2 for i in range(4)],1))
    return np.concatenate(out)
def build_head(o,R,t,h=.0019,tag="p",hairn=26000):
    f=H.shape(o); v,fc=mesh(f,(-.125,-.140,-.185),(.125,.140,.150),h); keep=v[:,2]>-.175; c,lip=H.paint(v.astype(f32),None,o); W=lambda q:(q@np.asarray(R).T+V(*t))
    obs=[obj(tag+"head",v,fc,bpy.data.materials.get("skin") or skin(),c,attr={"lip":lip})]
    for s in(-1,1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=H.ER); e=bpy.context.object; e.data.materials.append(eye(o["iris"])); [setattr(p,"use_smooth",True) for p in e.data.polygons]; yaw,pit=o["look"]; e.rotation_euler=(np.radians(pit),0,np.radians(yaw)); e.location=(s*H.EC[0],H.EC[1],0); obs.append(e)
    hm=hairmat(tag+"hair",o["hair"]["color"]); obs.append(strands(tag+"hair",scalp_hair(f,o,None,hairn),.00019,.00006,hm)); obs.append(strands(tag+"brow",brows(f,o),.00016,.00004,hm)); obs.append(strands(tag+"lash",lashes(o),.00013,.00003,hairmat(tag+"lash",(.01,.008,.006))))
    if o["mouth"]>.001: obs.append(obj(tag+"teeth",*mesh(lambda p:np.maximum(np.maximum(np.linalg.norm((p[:,:2]-V(0,-.064))/V(.030,.0315),axis=1)*.030-.030,.0),np.abs(p[:,2]+.0682-6.*p[:,0]**2)-.0070)-.0008,(-.035,-.105,-.085),(.035,-.02,-.045),.001),plain("teeth",(.75,.70,.62),.2)))
    from mathutils import Matrix
    e=link(bpy.data.objects.new(tag+"H",None)); M=np.eye(4); M[:3,:3]=R; M[:3,3]=t
    for x in obs: x.parent=e
    e.matrix_world=Matrix(M.tolist()); return e
def back(p): return np.c_[p[:,0]*1.5+.35*np.sign(p[:,0]+.02)*0+.25,np.ones(len(p))*.8,-.25*np.ones(len(p))]
SELL=dict(H.SELLER,skin=(.62,.36,.25),iris=(.13,.065,.025),smile=.75,open=(24,-14),hair=dict(front=.090,top=.052,side=.012,lift=.75,comb=lambda p:np.c_[np.full(len(p),-.9),np.full(len(p),.55),np.full(len(p),.1)],color=(.014,.0055,.0025)))
CUST=dict(H.SELLER,w=.96,jaw=.9,nose=1.08,noseL=1.1,chin=.95,skin=(.50,.27,.17),iris=(.05,.03,.015),smile=.0,open=(20,-10),brow=.003,brow_tilt=.8,stubble=.75,hair=dict(front=.084,top=.030,side=.016,lift=1.1,wave=1.5,clump=110,comb=lambda p:np.c_[p[:,0]*8,p[:,1]*4,np.ones(len(p))*.3],color=(.006,.004,.003),curl=1.3))
