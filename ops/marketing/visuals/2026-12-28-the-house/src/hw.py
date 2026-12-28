# The-House furniture kit. 1 unit = 1 m, z up, pieces face -y, origin on the floor at the piece's centre.
from st import *
import random
def nodes(m): return m.node_tree.nodes.new,m.node_tree.links.new,m.node_tree.nodes["Principled BSDF"]
def ramp(N,cs):
    r=N("ShaderNodeValToRGB"); e=r.color_ramp; e.elements[0].position,e.elements[0].color=cs[0][0],(*cs[0][1],1); e.elements[1].position,e.elements[1].color=cs[-1][0],(*cs[-1][1],1)
    for p,c in cs[1:-1]: q=e.elements.new(p); q.color=(*c,1)
    return r
def coords(N,L,sc=(1,1,1),rnd=True):
    tc=N("ShaderNodeTexCoord"); mp=N("ShaderNodeMapping"); mp.inputs["Scale"].default_value=sc; L(tc.outputs["Object"],mp.inputs["Vector"])
    if rnd: oi=N("ShaderNodeObjectInfo"); mu=N("ShaderNodeMath"); mu.operation="MULTIPLY"; mu.inputs[1].default_value=37; L(oi.outputs["Random"],mu.inputs[0]); L(mu.outputs[0],mp.inputs["Location"])
    return mp
def bump(N,L,b,h,s,d,prev=None):
    q=N("ShaderNodeBump"); q.inputs["Strength"].default_value=s; q.inputs["Distance"].default_value=d; L(h,q.inputs["Height"])
    if prev: L(prev.outputs[0],q.inputs["Normal"])
    L(q.outputs[0],b.inputs["Normal"]); return q
def wood(n,a,b_,axis=0,rough=.42):
    m,b=principled(n,**{"Roughness":rough,"Specular IOR Level":.35}); N,L,b=nodes(m); s=[14,14,14]; s[axis]=.9; mp=coords(N,L,s); t=N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=1.6; t.inputs["Detail"].default_value=7; t.inputs["Distortion"].default_value=.7; L(mp.outputs[0],t.inputs["Vector"])
    r=ramp(N,[(.30,b_),(.5,[(x+y)/2 for x,y in zip(a,b_)]),(.68,a)]); L(t.outputs[0],r.inputs[0]); oi=N("ShaderNodeObjectInfo"); h=N("ShaderNodeHueSaturation"); mr=N("ShaderNodeMapRange"); mr.inputs["To Min"].default_value=.78; mr.inputs["To Max"].default_value=1.16; L(oi.outputs["Random"],mr.inputs["Value"]); L(mr.outputs[0],h.inputs["Value"]); L(r.outputs[0],h.inputs["Color"]); L(h.outputs[0],b.inputs["Base Color"]); bump(N,L,b,t.outputs[0],.15,.002)
def fabric(n,c,kind="weave",c2=None):
    m,b=principled(n,**{"Roughness":.92,"Specular IOR Level":.12,"Sheen Weight":.35,"Sheen Roughness":.5}); N,L,b=nodes(m); mp=coords(N,L); t=N("ShaderNodeTexNoise"); t.inputs["Detail"].default_value=3; t.inputs["Scale"].default_value={"boucle":95,"weave":240,"velvet":300,"rug":130}[kind]; L(mp.outputs[0],t.inputs["Vector"])
    big=N("ShaderNodeTexNoise"); big.inputs["Scale"].default_value=5; big.inputs["Detail"].default_value=4; L(mp.outputs[0],big.inputs["Vector"]); d=c2 or [q*.62 for q in c]; r=ramp(N,[(.32,d),(.62,c)]); L(t.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs["Base Color"])
    p=bump(N,L,b,big.outputs[0],.35,.02); bump(N,L,b,t.outputs[0],{"boucle":.9,"weave":.4,"velvet":.15,"rug":1.}[kind],{"boucle":.007,"weave":.0015,"velvet":.001,"rug":.01}[kind],p)
def plaster(n,c,v=.12,s=1.):
    m,b=principled(n,**{"Roughness":.93,"Specular IOR Level":.1}); N,L,b=nodes(m); mp=coords(N,L,rnd=False); t=N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=1.7*s; t.inputs["Detail"].default_value=9; t.inputs["Roughness"].default_value=.62; L(mp.outputs[0],t.inputs["Vector"]); r=ramp(N,[(.3,[q*(1-v) for q in c]),(.7,[min(1,q*(1+v)) for q in c])]); L(t.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs["Base Color"]); bump(N,L,b,t.outputs[0],.25,.012)
def travertine(n):
    m,b=principled(n,**{"Roughness":.42,"Specular IOR Level":.4}); N,L,b=nodes(m); mp=coords(N,L,(1.2,1.2,9)); t=N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=2.2; t.inputs["Detail"].default_value=9; t.inputs["Distortion"].default_value=.9; L(mp.outputs[0],t.inputs["Vector"]); r=ramp(N,[(.28,(.36,.26,.17)),(.45,(.58,.47,.35)),(.7,(.74,.65,.52))]); L(t.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs["Base Color"])
    mp2=coords(N,L,(14,14,60)); v=N("ShaderNodeTexNoise"); v.inputs["Scale"].default_value=1.4; L(mp2.outputs[0],v.inputs["Vector"]); r2=ramp(N,[(.30,(0,0,0)),(.36,(1,1,1))]); L(v.outputs[0],r2.inputs[0]); bump(N,L,b,r2.outputs[0],.5,.003)
def glow(n,c,e,tr=.0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value=(*c,1); b.inputs["Roughness"].default_value=.9; b.inputs["Emission Color"].default_value=(*c,1); b.inputs["Emission Strength"].default_value=e; M[n]=m
def mats():
    setup(); wood("oak",(.50,.31,.165),(.30,.165,.08)); wood("oakz",(.50,.31,.165),(.30,.165,.08),2); wood("oaky",(.50,.31,.165),(.30,.165,.08),1); wood("floor",(.36,.215,.115),(.215,.12,.06),0,.36); wood("walnutw",(.17,.085,.045),(.075,.036,.02)); wood("walnutz",(.17,.085,.045),(.075,.036,.02),2)
    fabric("rust",(.40,.115,.045),"velvet"); fabric("cream",(.72,.64,.53),"boucle",(.50,.42,.33)); fabric("linen",(.66,.60,.50)); fabric("olive",(.115,.125,.052)); fabric("ink",(.045,.075,.115)); fabric("ochre",(.52,.27,.06)); fabric("rug",(.60,.54,.44),"rug",(.40,.34,.26)); fabric("white",(.80,.78,.74)); fabric("cord",(.50,.36,.20),"boucle",(.30,.19,.09))
    travertine("trav"); plaster("clay",(.42,.17,.09),.2,4); plaster("bone",(.70,.64,.55),.1,4); plaster("charcoal",(.035,.034,.032),.2,4)
    principled("brassm",**{"Base Color":(.62,.42,.19,1),"Metallic":1.,"Roughness":.28}); principled("black",**{"Base Color":(.012,.012,.012,1),"Roughness":.45}); principled("leaf",**{"Base Color":(.10,.14,.065,1),"Roughness":.55}); principled("bark",**{"Base Color":(.10,.065,.04,1),"Roughness":.8})
    for i,c in enumerate(((.42,.12,.05),(.62,.55,.44),(.05,.09,.13),(.13,.15,.07),(.55,.32,.09),(.75,.72,.66))): principled(f"book{i}",**{"Base Color":(*c,1),"Roughness":.7})
T3=lambda x=0,y=0,z=0,rz=0,rx=0,ry=0: Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,"Z")@Matrix.Rotation(rx,4,"X")@Matrix.Rotation(ry,4,"Y")
# a soft or hard box with round edges; puff swells it, sag lets the middle of the top sink
_s=[0]
def box(w,d,h,m,mt=None,r=.02,puff=0,n=None,wr=0,sag=0):
    n=n or (30 if puff or wr else 6); g=np.linspace(-1,1,n); V=[];F=[]; idx={}; H=np.array([w,d,h])/2; r=min(r,H.min()*.999)
    if not puff and not wr: e=1-2*r/np.array([w,d,h]); 
    _s[0]+=1; R=np.random.default_rng(_s[0]); W=[(R.normal(0,1,3)*R.uniform(5,14),R.uniform(0,6)) for _ in range(5)]
    gs=[np.sign(g)*np.abs(g)**.75]*3 if puff or wr else [np.r_[-1,np.linspace(-1,-1+2*r/q,5)[1:],np.linspace(1-2*r/q,1,5)] for q in (w,d,h)]
    def vid(p):
        k=tuple(np.round(p,5))
        if k not in idx:
            q=np.array(p)*H; c=np.clip(q,-(H-r),H-r); v=q-c; l=np.linalg.norm(v); q=c+(v/l*r if l>1e-9 else 0); a=np.array(p)
            if puff: q=q+np.array([a[0]*(1-a[1]**2)*(1-a[2]**2),a[1]*(1-a[0]**2)*(1-a[2]**2),a[2]*(1-a[0]**4)*(1-a[1]**4)])*puff*np.array([.5,.5,1])
            if sag and a[2]>0: q[2]-=sag*(1-a[0]**2)*(1-a[1]**2)
            if wr: q=q+(v/l if l>1e-9 else np.zeros(3))*wr*sum(math.sin(f@q+b) for f,b in W)
            idx[k]=len(V); V.append(q)
        return idx[k]
    for ax in range(3):
        u,v=(ax+1)%3,(ax+2)%3
        for s in (-1,1):
            for i in range(len(gs[u])-1):
                for j in range(len(gs[v])-1):
                    f=[]
                    for di,dj in ((0,0),(1,0),(1,1),(0,1)): p=[0,0,0]; p[ax]=s; p[u]=gs[u][i+di]; p[v]=gs[v][j+dj]; f.append(vid(p))
                    f=f if s>0 else f[::-1]
                    if len(set(f))==4: F.append(f)
    return mesh("box",V,F,m,60 if not puff else 180,mt)
def cushion(w,d,h,m,mt=None,puff=.03,r=.05,wr=.0025,sag=.0,pipe=True):
    o=box(w,d,h,m,mt,r,puff,wr=wr,sag=sag)
    if pipe:
        for z in (h/2-r*.30,-h/2+r*.30): q=.30*r; P=[(sx*(w/2-r)+(r-q*.55)*math.cos(t),sy*(d/2-r)+(r-q*.55)*math.sin(t),z) for sx,sy,t0 in ((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)) for t in np.linspace(t0,t0+pi/2,8)]; tube("pipe",curve_even(P,.03,True),.0035,m,n=8,loop=True,mat=mt)
    return o
def pillow(s,m,mt,t=.17,h=None):       # thrown pillow with pinched corners
    h=h or s; n=34; g=np.linspace(-1,1,n); V=[];F=[]; k=_s[0]=_s[0]+1; R=np.random.default_rng(k); a=R.uniform(0,6,4)
    for sd in (1,-1):
        for x in g:
            for y in g: e=max(0,(1-x**2)*(1-y**2)); pin=1-.09*(1-(x*y)**2)*max(abs(x),abs(y))**6; z=sd*t/2*e**.42+.008*math.sin(7*x+a[0])*math.sin(5*y+a[1])*e; V.append((x*s/2*pin,y*h/2*pin,z))
        b=0 if sd>0 else n*n
        for i in range(n-1):
            for j in range(n-1): q=(b+i*n+j,b+(i+1)*n+j,b+(i+1)*n+j+1,b+i*n+j+1); F.append(q if sd>0 else q[::-1])
    return mesh("pillow",V,F,m,180,mt)
def cyl(r,z0,z1,m,mt=None,r2=None,e=.006,n=48): r2=r2 or r; return lathe("cyl",[(.0005,z0),(r-e,z0),(r,z0+e),(r2,z1-e),(r2-e,z1),(.0005,z1)],m,n=n,mat=mt)
def rod(a,b,r,m,r2=None): return tube("rod",[tuple(a),tuple((np.array(a)+np.array(b))/2),tuple(b)],np.array([r,(r+(r2 or r))/2,r2 or r]),m,n=20,up=(.31,.9,.2))
def group(fn,mt,*a,**k): b=set(bpy.context.scene.objects); fn(*a,**k); shift(b,mt)
def slab(w,d,z0,z1,m,p=2.6,mt=None,r=.02):
    t=np.linspace(0,2*pi,140,endpoint=False); X=np.sign(np.cos(t))*np.abs(np.cos(t))**(2/p); Y=np.sign(np.sin(t))*np.abs(np.sin(t))**(2/p); R=[]
    for k,z in [(.001,z0)]+[(1,z0+r*(1-math.cos(a))) if 0 else (1-(r*(1-math.sin(a)))/(w/2),z0+r*(1-math.cos(a))) for a in np.linspace(0,pi/2,6)]+[(1-(r*(1-math.cos(a)))/(w/2),z1-r*(1-math.sin(a))) for a in np.linspace(0,pi/2,6)]+[(.001,z1)]: R.append(np.stack([X*w/2*k,Y*d/2*k,np.full(140,z)],1))
    return loft("slab",R,m,smooth=35,mat=mt)
# --- furniture
def sofa(m="rust",w=2.7,extras=True):
    D=1.02; box(w-.06,D-.1,.17,m,T3(0,.0,.225),.05)
    for x in (-w/2+.14,w/2-.14):
        for y in (-.38,.38): cyl(.026,0,.15,"walnutw",T3(x,y),.032)
        cushion(.25,D,.50,m,T3(math.copysign(w/2-.125,x),0,.38),.018,.10,.0015)
    cushion(w-.44,.26,.66,m,T3(0,.38,.46),.015,.10,.0015,pipe=False); sw=(w-.50)/2
    for i in range(2): x=(i-.5)*(sw+.004); cushion(sw,.80,.19,m,T3(x,-.10,.40),.028,.065,.003,.012); cushion(sw-.03,.22,.50,m,T3(x,.17,.69,0,-.17),.03,.08,.004)
    if extras:
        pillow(.52,"cream",T3(-w/2+.50,-.02,.74,.25,pi/2-.42)); pillow(.46,"ochre",T3(-w/2+.80,-.10,.71,-.12,pi/2-.50)); pillow(.52,"linen",T3(w/2-.52,-.02,.74,-.28,pi/2-.42))
def throw(m="cream",x=0,y=0,z=.64,w=.5,l1=.45,l2=.36,hw=.14):     # a blanket over an arm
    s=np.linspace(0,1,70); P=[]
    for q in s: L=l1+l2+pi*.10+2*(hw-.10); d=q*L; P.append((-hw,z-.1-(l1-d)) if d<l1 else ((-hw+.10-.10*math.cos((d-l1)/.10),z-.1+.10*math.sin((d-l1)/.10)) if d<l1+pi*.05 else ((-hw+.10+(d-l1-pi*.05),z) if d<l1+pi*.05+2*(hw-.10) else ((hw-.10+.10*math.sin((d-l1-pi*.05-2*(hw-.10))/.10),z-.1+.10*math.cos((d-l1-pi*.05-2*(hw-.10))/.10)) if d<l1+pi*.10+2*(hw-.10) else (hw,z-.1-(d-l1-pi*.10-2*(hw-.10)))))))
    V=[];F=[];n=40
    for i,(a,b) in enumerate(P):
        f=max(0,(abs(i/69-.5)*2-.25)); 
        for j in range(n): u=j/(n-1); V.append((x+a+math.copysign(1,a)*(.012+.018*f*(1+math.sin(u*17+2))),y+(u-.5)*w*(1-.06*f)+.01*math.sin(i*.2),b+.012))
    for i in range(69):
        for j in range(n-1): F.append((i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1))
    o=mesh("throw",V,F,m,180); q=o.modifiers.new("s","SOLIDIFY"); q.thickness=.010
def armchair(m="cream",wd="oak"):
    wz="oakz" if wd=="oak" else "walnutz"; W=.70
    for s in (-1,1):
        x=s*W/2; rod((x,-.36,0),(x,-.33,.56),.017,wz,.022); rod((x,.40,0),(x,.30,.60),.017,wz,.022); P=np.array([(x,-.42,.565),(x,-.30,.585),(x,0,.590),(x,.22,.598),(x,.40,.615)]); t=np.linspace(0,4,40); Q=np.stack([np.interp(t,range(5),P[:,i]) for i in range(3)],1)
        loft("arm",[[(p[0]+.036*k*math.cos(a),p[1],p[2]+.014*math.sin(a)) for a in np.linspace(0,2*pi,20,endpoint=False)] for p,k in zip(Q,np.interp(t,[0,.3,2,4],[.72,1,1.05,.7]))],"oaky" if wd=="oak" else wd,caps=True); rod((x,-.345,.27),(x,.35,.21),.015,wz)
    for y,z in ((-.345,.27),(.35,.21)): rod((-W/2,y,z),(W/2,y,z),.017,wd)
    for i in range(7): x=(i-3)*.085; rod((x,.27,.27),(x,.47,.90),.009,wz)
    rod((-W/2+.04,.475,.91),(W/2-.04,.475,.91),.020,wd); cushion(W-.09,.70,.15,m,T3(0,-.03,.365,0,.085),.03,.06,.003,.01); cushion(W-.11,.15,.60,m,T3(0,.275,.68,0,-.30),.04,.065,.004)
def coffee(m="trav"): slab(1.25,.78,.30,.36,m,2.7); [cyl(.15,0,.30,m,T3(x,y),e=.01) for x,y in ((-.33,.07),(.30,-.05))]
def sideboard(w=1.9,d=.44,h=.66):
    z=.14; box(w,d,.03,"oak",T3(0,0,z+h-.015),.006); box(w,d,.03,"oak",T3(0,0,z+.015),.006); [box(.03,d,h-.06,"oakz",T3(s*(w/2-.015),0,z+h/2),.005) for s in (-1,1)]; box(w-.06,.02,h-.06,"walnutw",T3(0,d/2-.03,z+h/2),.004); box(.02,d-.05,h-.06,"oakz",T3(0,.01,z+h/2),.004); n=round((w-.07)/.0265); o=None
    for i in range(n):
        x=-(w-.07)/2+(i+.5)*(w-.07)/n
        if abs(x)<.012: continue
        mt=T3(x,-d/2+.035,z+.032); o=lathe("slat",[(.0005,0),(.0125,.0),(.0125,h-.064),(.0005,h-.064)],"oakz",n=18,mat=mt) if o is None else inst(o,mt)
    [cyl(.017,0,z,"brassm",T3(x,y)) for x in (-w/2+.14,w/2-.14) for y in (-.14,.14)]; [cyl(.012,0,.022,"brassm",T3(x,-d/2+.022,z+h/2,0,pi/2)) for x in (-.05,.05)]
def lamp(on=1.,h=1.55):
    cyl(.15,0,.03,"trav",e=.008); P=[(0,0,.02),(0,0,h*.55),(0,0,h)]; tube("pole",P,.009,"brassm",up=(1,0,0)); glow("shade"+str(on),(1.,.66,.36),2.2*on+.03); t=np.linspace(0,pi/2,24); lathe("dome",[(.235*math.cos(a)+.001,h-.02+.17*math.sin(a)) for a in t],"shade"+str(on),n=72,smooth=80); lathe("rim",[(.235,h-.02),(.238,h-.02),(.238,h-.012),(.235,h-.012)],"brassm",n=72); ball("fin",.013,"brassm",T3(0,0,h+.158),n=20)
    if on: l=bpy.data.lights.new("b","POINT"); l.energy=26*on; l.color=(1,.62,.32); l.shadow_soft_size=.09; o=link(bpy.data.objects.new("b",l)); o.location=(0,0,h-.10); shift(set(bpy.context.scene.objects)-{o},Matrix.Identity(4))
def dtable(R=.68):
    lathe("top",[(.0005,.70),(R-.05,.70),(R,.725),(R,.738),(R-.008,.746),(.0005,.746)],"oak",n=120); cyl(.24,0,.03,"oak",e=.01,n=80); a=np.linspace(0,2*pi,36,endpoint=False); o=None
    for q in a: mt=T3(.205*math.cos(q),.205*math.sin(q),.02); o=lathe("fl",[(.0185,0),(.0185,.69)],"oakz",n=16,mat=mt) if o is None else inst(o,mt)
def dchair(wd="walnutw",seat="cord"):
    wz="walnutz"; [rod((s*.215,-.21,0),(s*.205,-.20,.45),.013,wz,.018) for s in (-1,1)]; [tube("bl",curve_even([(s*.20,.27,0),(s*.205,.215,.25),(s*.21,.205,.45),(s*.225,.25,.72)],.03),.016,wz,up=(1,0,0)) for s in (-1,1)]
    for z in (.43,): rod((-.205,-.20,z),(.205,-.20,z),.016,wd); rod((-.21,.205,z),(.21,.205,z),.016,wd); [rod((s*.205,-.20,z),(s*.21,.205,z),.016,wd) for s in (-1,1)]
    [rod((s*.21,-.205,.22),(s*.205,.215,.24),.010,wd) for s in (-1,1)]; rod((-.208,0,.23),(.208,0,.23),.010,wd); box(.44,.44,.035,seat,T3(0,0,.447),.016,.008,wr=.001)
    a=np.linspace(-1.05,1.05,50); loft("rest",[[(.262*math.sin(q)+ .010*math.cos(b)*math.sin(q),.142+.235*math.cos(q)+.010*math.cos(b)*math.cos(q),.735+(.052-.026*abs(q/1.05)**2)*math.sin(b)) for b in np.linspace(0,2*pi,20,endpoint=False)] for q in a],wd,caps=True)
def bed(w=1.6,l=2.0):
    cushion(w+.36,.14,.98,"olive",T3(0,l/2+.05,.55),.02,.065,.0015); [box(.006,.004,.86,"olive",T3(x,l/2-.022,.55),.002) for x in (-.62,-.21,.21,.62)]; cushion(w+.06,l+.04,.24,"olive",T3(0,-.02,.23),.008,.05,.001,pipe=False); [cyl(.03,0,.12,"walnutw",T3(x,y)) for x in (-w/2+.15,w/2-.15) for y in (-l/2+.15,l/2-.15)]
    cushion(w,l,.20,"white",T3(0,0,.44),.012,.06,.001); cushion(w+.12,l*.70,.13,"linen",T3(0,-l*.17,.55),.045,.06,.005,pipe=False); cushion(w+.13,.34,.05,"white",T3(0,l*.17,.625),.03,.024,.006,pipe=False); cushion(w+.16,.62,.05,"rust",T3(0,-l*.33,.635),.03,.024,.006,pipe=False)
    for s in (-1,1): pillow(.74,"white",T3(s*.41,l/2-.19,.72,0,pi/2-.62),.2,.48); pillow(.66,"linen",T3(s*.39,l/2-.36,.71,s*.05,pi/2-.75),.18,.42)
def books(x,y,z,n,seed=1,flat=False):
    R=random.Random(seed)
    if flat:
        for i in range(n): h=R.uniform(.022,.04); box(R.uniform(.26,.30),R.uniform(.19,.22),h,f"book{R.randrange(6)}",T3(x,y,z+h/2,R.uniform(-.2,.2)),.003); z+=h
        return z
    for i in range(n): t=R.uniform(.018,.042); h=R.uniform(.19,.27); box(t,R.uniform(.15,.19),h,f"book{R.randrange(6)}",T3(x+t/2,y,z+h/2),.003); x+=t+.001
VS=dict(a=[(.0005,0),(.05,0),(.085,.06),(.10,.14),(.075,.22),(.035,.27),(.032,.31),(.042,.33),(.036,.325),(.028,.30)],b=[(.0005,0),(.06,0),(.075,.02),(.072,.18),(.075,.36),(.068,.36),(.064,.18)],c=[(.0005,0),(.05,0),(.13,.05),(.17,.10),(.162,.10),(.12,.055),(.0005,.02)])
def vase(k,m,mt,s=1): P=np.array(VS[k])*s; t=np.linspace(0,len(P)-1,60); from scipy.interpolate import PchipInterpolator as I; f=I(range(len(P)),P); return lathe("vase",[tuple(q) for q in f(t)],m,n=64,mat=mt,smooth=60)
def branch(mt,seed=3,n=4,h=.75):
    b=set(bpy.context.scene.objects); R=np.random.default_rng(seed); lf=None
    for k in range(n):
        a=R.uniform(0,6.28); p=np.array([0,0,0.]); d=np.array([math.cos(a)*.35,math.sin(a)*.35,1.]); P=[p]
        for i in range(26): d=d+R.normal(0,.09,3)+np.array([math.cos(a),math.sin(a),-.25])*.035; d/=np.linalg.norm(d); p=p+d*h/26; P.append(p)
        tube("stem",P,np.linspace(.0045,.0012,27),"bark",n=8,up=(.4,.2,.1))
        for i in range(8,27):
            for s in (-1,1):
                z=R.normal(0,1,3); x=np.cross(d,z)*s+d*.7+R.normal(0,.2,3); mt2=place(P[i],z,x,R.uniform(.75,1.2))
                if lf is None: t=np.linspace(0,1,9); w=.0075*np.sin(t*pi)**.8; V=[(q*.055,s2*ww,.004*math.sin(q*3)) for q,ww in zip(t,w) for s2 in (-1,1)]; lf=mesh("leaf",V,[(2*i_,2*i_+2,2*i_+3,2*i_+1) for i_ in range(8)],"leaf",180); lf.matrix_world=mt2
                else: inst(lf,mt2)
    shift(b,mt)
def shelf(w=1.3,h=1.95,d=.34):
    [box(.032,d,h,"walnutz",T3(x,0,h/2),.005) for x in (-w/2,0,w/2)]; Z=[.10,.50,.88,1.26,1.60,1.93]; [box(w,d-.004,.028,"walnutw",T3(0,0,z),.005) for z in Z]; box(w,.012,h-.1,"walnutw",T3(0,d/2-.01,h/2+.04),.003)
    books(-w/2+.03,-.02,.90,11,2); books(.03,-.02,1.28,9,5); books(-w/2+.05,-.02,1.62,6,8); vase("a","clay",T3(.33,0,.895)); vase("c","bone",T3(-.33,0,1.275)); books(.32,0,.515,4,4,True); vase("b","charcoal",T3(-.40,0,.515),.8); vase("a","bone",T3(.40,0,1.615),.75); books(-.2,0,.515,3,9,True); vase("b","trav",T3(.2,0,.895),.6)
def rug(w,d,m="rug"):
    box(w,d,.018,m,T3(0,0,.010),.008); o=None; R=random.Random(1)
    for s in (-1,1):
        for i in range(int(w/.014)): x=-w/2+.007+i*.014; mt=T3(x,s*d/2,.008,R.uniform(-.25,.25)+(0 if s>0 else pi)); o=tube("fr",[(0,0,0),(0,.03,.002),(0,.062,-.004)],.0028,"linen",n=6,up=(1,0,0),mat=mt) if o is None else inst(o,mt)

def curtain(x0,x1,y,h,m="linen",amp=.045,wl=.13,seed=1):
    R=np.random.default_rng(seed); u=np.linspace(0,1,int(abs(x1-x0)/.008)); ph=2*pi*(u*abs(x1-x0)/wl)+np.cumsum(R.normal(0,.05,len(u))); rows=[[(x0+(x1-x0)*a+.012*math.sin(p*2+1)*k,y+amp*(.55+.45*k)*math.sin(p)+.010*k*math.sin(p*.37+3),z) for a,p in zip(u,ph)] for z,k in [(h*(1-t),t) for t in np.linspace(0,1,24)]]
    o=loft("curtain",rows,m,closed=False,smooth=180); q=o.modifiers.new("s","SOLIDIFY"); q.thickness=.003
def art(w,h,mt,k=0):
    b=set(bpy.context.scene.objects); principled("paper",**{"Base Color":(.74,.68,.57,1),"Roughness":.9}); box(w,.02,h,"paper",T3(),.001); [box(*a) for a in ((w+.04,.04,.018,"oak",T3(0,-.002,h/2+.009),.003),(w+.04,.04,.018,"oak",T3(0,-.002,-h/2-.009),.003),(.018,.04,h,"oakz",T3(w/2+.009,-.002),.003),(.018,.04,h,"oakz",T3(-w/2-.009,-.002),.003))]
    # a thick-paint sea: two rough fields and one warm line
    plaster("sea",(.030,.060,.085),.55,3); plaster("sky2",(.42,.40,.33),.22,3); plaster("line",(.52,.17,.05),.3,6); R=np.random.default_rng(8); X=np.linspace(-.5,.5,90); e=lambda z,a: [(x*w,z*h+a*float(q)) for x,q in zip(X,np.convolve(R.normal(0,1,94),np.ones(5)/5,"valid"))]
    A=e(-.08,.007); B=e(-.045,.006); up=[(x*w,h/2) for x in X]; dn=[(x*w,-h/2) for x in X]
    for lo,hi,m,y in ((dn,A,"sea",-.012),(A,B,"line",-.0135),(B,up,"sky2",-.012)): mesh("pt",[(x,y,z) for x,z in lo]+[(x,y,z) for x,z in hi],[(i,i+1,91+i,90+i) for i in range(89)],m)
    shift(b,mt)
def pendant(x,y,z,H):
    glow("paperglow",(1.,.72,.45),1.6); lathe("lantern",[(.27*math.cos(a)*(1+.012*math.cos(a*44)),.20*math.sin(a)) for a in np.linspace(-1.35,1.35,160)],"paperglow",mat=T3(x,y,z),n=72,smooth=80); rod((x,y,z+.19),(x,y,H),.003,"black")
