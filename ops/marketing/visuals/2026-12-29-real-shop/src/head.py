# A sculpted head: skin mesh with painted colour, eyes, hair strands. Local frame: eye line at 0, face looks to -y, x is the person's left.
import numpy as np
from sdf import *
ER=.0232; EC=(.0375,-.0635,0.)      # eyeball
SELLER=dict(w=1.,jaw=1.0,nose=1.0,noseL=1.,open=(17,-9),smile=.45,mouth=0.,brow=.004,brow_tilt=0.,look=(0,0),age=.35,chin=1.)
def proj(f,x,z,d=0.):
    """the point of the face surface straight ahead of (x,z)"""
    x=np.atleast_1d(np.asarray(x,f32)); z=np.broadcast_to(np.asarray(z,f32),x.shape); y=np.full(x.shape,-.17,f32)
    for _ in range(50): y=y+np.clip(f(np.c_[x,y,z].astype(f32)),-.01,.05)*.8
    return np.c_[x,y+d,z]
def shape(o):
    w=o["w"]; j=o["jaw"]; ns=o["nose"]; X=lambda s,x:s*x*w
    parts=[ell((0,.016,.046),(.092*w,.108,.098)),ell((0,-.020,-.042),(.072*w,.070,.076)),su(.03,*[cone((X(s,.058),.008,-.052),(X(s,.020),-.060,-.098),.021*j,.017*j) for s in(-1,1)]),ell((0,-.072,-.103),(.021*o["chin"],.016,.016))]
    parts+=[ell((X(s,.047),-.060,-.036),(.025,.021,.021)) for s in(-1,1)]
    f=su(.045,*parts)
    f=su(.022,f,*[chain([(s*.014,-.087,.030),(s*.037,-.084,.037),(s*.062,-.060,.028)],[.006,.008,.006]) for s in(-1,1)])
    for s in(-1,1): f=sub(f,ell((s*EC[0]*.98,-.107,.001),(.026,.0175,.017)),.022)
    L=o["noseL"]
    nose=su(.012,chain([(0,-.082,.016),(0,-.099,-.010*L),(0,-.113,-.030*L)],[.0062*ns,.0072*ns,.0100*ns]),ell((0,-.1150,-.0340*L),(.0135*ns,.0125*ns,.0115*ns)),*[ell((s*.0140*ns,-.1005,-.0380*L),(.0084*ns,.0105*ns,.0080*ns)) for s in(-1,1)])
    f=su(.016,f,nose)
    for s in(-1,1): f=sub(f,ell((s*.0070*ns,-.1075,-.0475*L),(.0042,.0062,.0044)),.004)
    # mouth
    sm=o["smile"]; mw=o.get("mw",.028)+.008*sm; zc=-.072; m=o["mouth"]; T=np.linspace(-1,1,11); Z=lambda t:zc+sm*.0085*t*t
    f=su(.026,f,ell((0,-.070,-.071),(.034,.024,.026)))
    for s in(-1,1):
        C=proj(f,[s*.0205,s*(.0315+.006*sm),s*(.0385+.007*sm)],[-.040,-.052,-.068+.006*sm],-.0002); f=sub(f,chain(C,[.0006,.0010,.0004]),.0065*(.25+.75*max(sm,o["age"])))
    f=sub(f,chain(proj(f,[0,0],[-.052,-.0605]),[.0008,.0014]),.006)
    a=1-T*T; cup=.0016*np.exp(-((np.abs(T)-.22)/.16)**2)-.0010*np.exp(-(T/.10)**2)
    P=proj(f,T*mw,Z(T)); up=chain(P+np.c_[0*T,.0002+.0012*T*T,.0044*a**.6+cup+m*.35*a],.0018+.0036*a**.6); lo=chain(P+np.c_[0*T,.0006+.0012*T*T,-.0056*a**.6-m*.65*a],.0018+.0049*a**.6)
    f=su(.0055,f,up,lo)
    if m>.001: f=sub(f,ell((0,-.095,zc-m*.15),(mw*.86,.030,m*.62)),.003)
    Q=proj(f,T*mw*1.06,Z(T)+.0004,-.0004); f=sub(f,chain(Q,np.full(11,.0011)),.0022)
    for s in(-1,1): f=sub(f,sph(proj(f,[s*mw*1.05],Z(1.))[0],.0014),.005)
    # lids
    au,al=o["open"]; a=np.radians(au); b=np.radians(al); R=ER+.0013
    for s in(-1,1):
        cc=V(s*EC[0],EC[1],EC[2])
        def lid(p,cc=cc,s=s):
            q=p-cc; t=q[:,0]*s/ER; bu=.010*np.clip(t*t,0,1.2)+.0012*t; bl=.0085*np.clip(t*t,0,1.2)
            u=-(q[:,1]*np.sin(a)+q[:,2]*np.cos(a))-bu; l=(q[:,1]*np.sin(b)+q[:,2]*np.cos(b))-bl
            return np.maximum(np.abs(np.linalg.norm(q,axis=1)-R)-.0012,np.minimum(u,l))-.0005
        f=su(.0100,f,lid)
        cr=[(s*EC[0]+s*t*ER*1.02,0,EC[2]+.0125+.0035*(1-t*t)+np.sin(a)*.004) for t in(-.75,-.3,.2,.7)]; f=sub(f,chain(proj(f,[q[0] for q in cr],[q[2] for q in cr]),[.0004,.0008,.0008,.0003]),.0035)
        f=sub(f,lambda p,cc=cc:np.linalg.norm(p-cc,axis=1)-ER+.0001,.0005)
    # ears
    for s in(-1,1):
        Rr=rot("z",s*-24)@rot("x",-8); e=ell((0,0,0),(.0085,.0200,.0320)); lobe=ell((0,-.004,-.027),(.0065,.0095,.0110)); g=su(.012,e,lobe); g=sub(g,ell((s*.0095,-.001,.003),(.0080,.0122,.0212)),.004); g=su(.003,g,chain([(s*.0035,.004,.017),(s*.0045,.008,.003),(s*.0035,.003,-.010)],[.0024]*3)); f=su(.012,f,tf(g,Rr,(s*.0915*w,.018,-.012)))
    return su(.045,f,cone((0,.032,-.070),(0,.047,-.200),.049*o.get("neck",1),.055*o.get("neck",1)))
def hairline(p,st):
    x,y,z=p.T; ax=np.abs(x); line=st["front"]-.016*np.clip((ax-.02)/.05,0,1)**2+.006*np.clip((ax-.030)/.012,0,1)*np.clip((.062-ax)/.01,0,1)+.003*noise(p.astype(f32),70,5)
    a=np.where(y<-.022,z-line,z-np.interp(y,[-.022,-.008,.010,.030,.06,.12],[.034,.000,.030,-.040,-.072,-.076])); return a
def paint(v,n,o):
    base=np.array(o["skin"],f32); c=np.repeat(base[None],len(v),0); red=np.array([1.10,.72,.66],f32); E=EC
    def spot(p,r,k): return np.exp(-(((v-V(*p))/V(*r))**2).sum(1))*k
    r=sum(spot((s*.052,-.075,-.038),(.020,.03,.018),.55)+spot((s*.094,.018,-.012),(.03,.03,.04),.55)+spot((s*E[0],-.09,-.022),(.018,.02,.005),.30)+spot((s*E[0],-.09,.016),(.020,.02,.007),.25) for s in(-1,1))+spot((0,-.115,-.036),(.017,.02,.014),.55)+spot((0,-.09,-.103),(.02,.03,.012),.2)
    c*=1+(red-1)*np.clip(r,0,1)[:,None]; c*=(1+.05*noise(v,90,1,3)+.03*noise(v,400,2))[:,None]
    sm=o["smile"]; mw=o.get("mw",.028)+.008*sm; t=np.clip(v[:,0]/mw,-1.3,1.3); zc=-.072+sm*.0085*t*t; m=o["mouth"]; H=np.clip(1-t*t,0,1); cup=.0016*np.exp(-((np.abs(t)-.22)/.16)**2)-.0010*np.exp(-(t/.10)**2)
    up=zc+.0078*H**.6+cup+m*.35*H; lo=zc-.0098*H**.6-m*.65*H
    k=np.clip(np.minimum(up-v[:,2],v[:,2]-lo)/.0012,0,1)*(np.abs(t)<1.)*(v[:,1]<-.070); lip=np.array(o.get("lip",(.42,.15,.12)),f32); c=c*(1-.70*k[:,None])+lip*.70*k[:,None]
    crease=np.exp(-((v[:,2]-zc-.0004)/.0011)**2)*(np.abs(t)<1.03)*(v[:,1]<-.07); c*=1-.65*crease[:,None]
    st=o["hair"]; und=np.clip(hairline(v,st)/.010+.2,0,1)*(np.abs(v[:,0])<.0935*o["w"])*st.get("under",.93); c=c*(1-und[:,None])+np.array(st["color"],f32)*1.3*und[:,None]
    if o.get("stubble"):
        b=np.clip((-.050-v[:,2]-.35*np.maximum(v[:,1]+.075,0))/.014,0,1)*np.clip((v[:,2]+.155)/.03,0,1)*np.clip((.012-v[:,1])/.02,0,1)*(1-k); must=np.exp(-((v[:,0]/.032)**4+((v[:,2]+.055)/.0075)**2))*(v[:,1]<-.07)
        b=np.clip(b+must,0,1)*o["stubble"]; c*=1-b[:,None]*np.array([.50,.42,.34],f32)
    return np.clip(c,0,1),k
