from core import *
from mathutils.bvhtree import BVHTree
import os, cabin, json
RES=float(os.environ.get("RES","1")); TREE={}
def cv(q):
    if isinstance(q,(int,float)): return lambda x: np.full(np.shape(x),float(q))
    a,b=zip(*q); return lambda x: pchip(a,b,x)
def soft(V,sx,sy):
    for ax,sg in ((0,max(2,round(sx*RES))),(1,max(1,round(sy*RES)))):
        k=np.exp(-.5*(np.arange(-3*sg,3*sg+1)/sg)**2); k/=k.sum(); n=3*sg; pad=[(0,0)]*3; pad[ax]=(n,n); W=np.pad(V,pad,mode='reflect',reflect_type='odd'); V=np.apply_along_axis(lambda a: np.convolve(a,k,'valid'),ax,W)
    return V
def R(proj,poly,r=.02,ymin=None,ymax=None,xmin=None,xmax=None,zmin=None,zmax=None):
    f=poly_sd(rounded(poly,r) if r else poly); i={"top":[0,1],"side":[0,2],"front":[1,2]}[proj]
    def g(V):
        d=f(V[:,i])
        for ax,lo,hi in ((0,xmin,xmax),(1,ymin,ymax),(2,zmin,zmax)):
            if lo is not None: d=np.maximum(d,lo-V[:,ax])
            if hi is not None: d=np.maximum(d,V[:,ax]-hi)
        return d
    return g
def ell(proj,c,a,b,n=36,**k): t=np.linspace(0,2*np.pi,n,endpoint=False); return R(proj,np.stack([c[0]+a*np.cos(t),c[1]+b*np.sin(t)],1),0,**k)
def take(V,F,f): V,a,b=cut(V,F,f); return V,b,a
def sink(V,f,d,vec,edge): s=np.clip(-f(V)/edge,0,1); s=s*s*(3-2*s)*d; return V+s[:,None]*np.asarray(vec,float)
RAY={"top":(lambda a,b:(a,b,3),(0,0,-1)),"side":(lambda a,b:(a,3,b),(0,-1,0)),"front":(lambda a,b:(-5,a,b),(1,0,0)),"back":(lambda a,b:(5,a,b),(-1,0,0))}
def hit(on,proj,a,b):
    o,v=RAY[proj]; h=TREE[on].ray_cast(Vector(o(float(a),float(b))),Vector(v)); return (np.array(h[0]),np.array(h[1])*(1 if h[1].dot(Vector(v))<0 else -1)) if h[0] is not None else None
def seam(name,on,proj,pts,m="black",r=.0022,n=60,lift=0,mirror=True,curve=False):
    pts=np.asarray(pts,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; t=np.linspace(0,d[-1],n); g=smooth if curve else np.interp
    q=np.stack([(smooth(d,pts[:,k],t) if curve else np.interp(t,d,pts[:,k])) for k in (0,1)],1); out=[]
    for a,b in q:
        h=hit(on,proj,max(a,1e-4) if proj in("front","back") else a,max(b,1e-4) if proj=="top" else b)
        if h: out.append(h[0]+lift*h[1])
    return tube(name,out,r,m,n=8,mirror=mirror) if len(out)>3 else print("NO HIT",name)
def text(name,body,size,loc,rot,m,ex=.001,sx=1):
    tc=bpy.data.curves.new(name,"FONT"); tc.body=body; tc.size=size; tc.extrude=ex; tc.align_x="CENTER"; tc.align_y="CENTER"; to=bpy.data.objects.new(name,tc); bpy.context.scene.collection.objects.link(to); tc.materials.append(MATS[m]); to.location=loc; to.rotation_euler=rot; to.scale=(sx,1,1)
def both(name,body,size,x,y,z,m,**k): text(name,body,size,(x,-y,z),(math.pi/2,0,0),m,**k); text(name,body,size,(x,y,z),(math.pi/2,0,math.pi),m,**k)
def rear(body,size,z,m,x=None,**k): h=hit("body","back",0,z); text("rear_t",body,size,((h[0][0] if x is None else x)+.004,0,z),(math.pi/2,0,math.pi/2),m,**k)
def bar(name,a,b,w,h,m,up=(0,0,1),**k):
    a,b=map(lambda v:np.array(v,float),(a,b)); t=(b-a)/np.linalg.norm(b-a); u=np.cross(t,up); u/=np.linalg.norm(u); v=np.cross(u,t); q=[-u*w/2-v*h/2,u*w/2-v*h/2,u*w/2+v*h/2,-u*w/2+v*h/2]; return loft(name,[[a+c for c in q],[b+c for c in q]],m,mirror=k.pop("mirror",True),bevel=k.pop("bevel",min(w,h)*.3),**k)
def blob(name,c,rx,ry,rz,m,n=18,mirror=True):       # rounded pod: mirrors, lamps, caps
    a=np.linspace(0,2*np.pi,24,endpoint=False); return loft(name,[[(c[0]+rx*math.cos(t),c[1]+ry*math.sin(t)*math.cos(b),c[2]+rz*math.sin(t)*math.sin(b)) for b in a] for t in np.linspace(.03,math.pi-.03,n)],m,mirror=mirror,smooth_ang=60)
def slab(name,pts,z0,z1,m,**k): return prism(name,pts,2,z0,z1,m,bevel=k.pop("bevel",.006),**k)
def full(half): h=[tuple(p) for p in half]; return h+[(x,-y) for x,y in h[::-1]]     # half plan outline -> whole
def wheel(x,w,out,Rt,r,style="spokes",n=10,m="rim",w0=.022,w1=.030,concave=.05,twin=0,twist=0,caliper="red",lip="rim",accent=None):
    c=(x,0,Rt); y0,y1=out-w,out; L=lambda nm,p,mm,k=96,**q: lathe(nm,p,c,mm,n=k,mirror=True,**q)
    L("tire",[(r-.004,y0+.02),(r+.03,y0+.004),(Rt-.03,y0),(Rt-.008,y0+.012),(Rt,y0+.04),(Rt,y1-.04),(Rt-.008,y1-.012),(Rt-.03,y1),(r+.03,y1-.004),(r-.004,y1-.02)],"tire",smooth_ang=50)
    L("rim_b",[(r-.012,y0+.02),(r-.025,y0+.05),(r-.03,y1-.07),(r-.016,y1-.022),(r-.012,y1-.008)],"rim"); L("rim_l",[(r-.018,y1-.016),(r-.014,y1-.005),(r-.002,y1-.003),(r+.002,y1-.012)],lip,smooth_ang=60)
    if style!="disc":
        L("rotor",[(.07,y1-.13),(r*.80,y1-.13),(r*.80,y1-.155),(.07,y1-.155)],"disc",72); a=np.linspace(-.5,.55,12)+(0 if x<0 else math.pi); ro,ri=r*.86,r*.52
        prism("caliper",[(x-ro*math.cos(q)*-1,Rt+ro*math.sin(q)) for q in a]+[(x+ri*math.cos(q),Rt+ri*math.sin(q)) for q in a[::-1]],1,out-.175,out-.105,caliper,bevel=.008,mirror=True)
        L("back",[(0,y1-.16),(r-.03,y1-.16)],"black",48)
    T=lambda th,a,b,y: (x+a*math.cos(th)-b*math.sin(th),y,Rt+a*math.sin(th)+b*math.cos(th))
    if style=="spokes":
        for i in range(n):
            for g in ((-1,1) if twin else (0,)):
                S=[]
                for t in np.linspace(0,1,9):
                    a=.035+(r-.045)*t; th=2*math.pi*i/n+math.pi/2+g*twin*t**.8+twist*t*t; h=(w0+(w1-w0)*t)/2; y=y1-.014-concave*(1-t)**1.6
                    S.append([T(th,a,-h,y-.022),T(th,a,-h*.8,y),T(th,a,h*.8,y),T(th,a,h,y-.022)])
                loft("spoke",S,m,mirror=True,smooth_ang=40)
                if accent: loft("spoke_a",[[T(2*math.pi*i/n+math.pi/2+g*twin*t**.8+twist*t*t,.035+(r-.045)*t,q,y1-.0125-concave*(1-t)**1.6+z) for q,z in ((-.003,0),(-.003,.002),(.003,.002),(.003,0))] for t in np.linspace(.35,1,7)],accent,mirror=True)
    else:
        L("face",[(r-.018,y1-.012),(r*.72,y1-.010-concave*.2),(r*.38,y1-.012-concave*.6),(.05,y1-.014-concave),(0,y1-.014-concave)],m,120,smooth_ang=60)
        for i in range(n):
            S=[]
            for t in np.linspace(.22,1,9): a=(r-.02)*t; y=y1-.0095-concave*np.interp(t,[0,.38,.72,1],[1,.6,.2,0]); th=2*math.pi*i/n+twist*t; S.append([T(th,a,q*w0*(.5+.5*t),y+z) for q,z in ((-.5,-.004),(-.5,.001),(.5,.001),(.5,-.004))])
            loft("rib",S,accent or "rim",mirror=True)
    hy=y1-.012-(concave if style!="x" else 0); L("hub",[(0,hy+.012),(.024,hy+.010),(.030,hy+.002),(.046,hy-.004),(.050,hy-.03)],"rim",48,smooth_ang=50); L("cap",[(0,hy+.0135),(.019,hy+.0125),(.021,hy+.009)],"metal",40)
class Car:
    def __init__(s,x0,x1,xf,xr,Rf,Rr,zc,zcr,yc,W,zs,tuck,zw,bowl=.3,nose=(.5,2.2,.42,.25,2.2),tail=(.25,3.5,.6,.1,2.4),bot=.115,rise=.20,sil=.07,rnd=.3,sx=9,sy=3,ym=.5):
        s.x0,s.x1,s.xf,s.xr,s.Rf,s.Rr=x0,x1,xf,xr,Rf,Rr; nx=int(760*RES); u=np.linspace(0,1,nx); xs=x0+(x1-x0)*(u-.72*np.sin(2*np.pi*u)/(2*np.pi)); s.xr=xr; b0=bot; bot=bot+rise*np.clip((xs-(xr+.30))/(x1-xr-.30),0,1)**1.25; ZC,ZR,YC,WW,ZS,TK,ZW,BW,YM=[cv(q)(xs) for q in (zc,zcr,yc,W,zs,tuck,zw,bowl,ym)]; o=np.ones(nx)
        Y=[-YM*YC,0*o,YM*YC,YC,YC+(WW-YC)*.7,WW,WW-TK,WW-TK*.7-.01,WW-.14,0*o]; z1=ZC+(ZR-ZC)*BW; Zz=[z1,ZC,z1,ZR,ZR-(ZR-ZS)*rnd,ZS,ZW,(bot+sil)*o,bot*o,bot*o]; Zz[6]=np.maximum(Zz[6],bot+sil+.03)
        k=np.arange(-1,9); ns=max(5,int(17*RES)); v=np.linspace(0,8,8*ns+1); V=np.zeros((nx,len(v),3)); V[:,:,0]=xs[:,None]
        for i in range(nx): V[i,:,1]=smooth(k,[a[i] for a in Y],v); V[i,:,2]=np.maximum(smooth(k,[a[i] for a in Zz],v),bot[i]-.002)
        V=soft(V,sx,sy); wm=WW.max()
        for (ln,ex,zn,bow,p),x_,sg in ((nose,x0,1),(tail,x1,-1)):
            d=(V[:,:,0]-x_)*sg; t=np.clip(d/ln,0,1); q=(1-(1-t)**ex)**(1/ex); V[:,:,2]=zn+(V[:,:,2]-zn)*q; V[:,:,1]*=1-(1-q)*.08
            reach=abs((xf if sg>0 else xr)-x_)*1.25; f=np.clip(1-d/reach,0,1); V[:,:,0]+=sg*bow*(np.abs(V[:,:,1])/wm)**p*f*f*(3-2*f)
        V[:,0,1]=0; V[:,-1,1]=0; s.S={"body":grid(V)}; s.dm=None; TREE["body"]=BVHTree.FromPolygons(*[q.tolist() for q in s.S["body"]]); s.over={}; s.meta={}
    def canopy(s,xa,xb,T,Wb,B,k=.6,kz=.6,e=1.5,sx=6,sy=3,tailk=None):
        nx=int(480*RES); na=int(120*RES); xs=xa+(xb-xa)*np.linspace(0,1,nx)**e; a=np.linspace(np.pi/2,0,na); w,t,b,kk,kzz=[cv(q)(xs)[:,None] for q in (Wb,T,B,k,kz)]
        V=np.zeros((nx,na,3)); V[:,:,0]=xs[:,None]; V[:,:,1]=w*np.clip(np.cos(a),0,1)[None]**kk; V[:,:,2]=b+(t-b)*np.clip(np.sin(a),0,1)[None]**kzz; V=soft(V,sx,sy); V[:,0,1]=0
        s.S["can"]=grid(V); TREE["can"]=BVHTree.FromPolygons(*[q.tolist() for q in s.S["can"]])
    def emit(s,name,V,F,m):
        if s.dm:
            V,F,k=take(V,F,s.dm)
            if len(k): cabin.door_obj(name+"_door",V,k,m)
        obj(name,V,F,m,mirror=True)
    def part(s,name,f,m,on="body",lift=None):
        V,F=s.S[on]; V,F,k=take(V,F,f); s.S[on]=(V,F); s.emit(name,V if lift is None else V+np.array(lift),k,m)
    def hole(s,name,f,d,vec,m="black",edge=.03,on="body"):
        V,F=s.S[on]; V,F,k=take(V,F,f); s.S[on]=(V,F); s.emit(name,sink(V,f,d,vec,edge),k,m)
    def gone(s,f,on="body"): V,F=s.S[on]; V,F,_=take(V,F,f); s.S[on]=(V,F)
    def arches(s,gap=.035,y=.62,lip=None):
        for x,Rt in ((s.xf,s.Rf),(s.xr,s.Rr)):
            r=Rt+gap; s.gone(lambda V: np.maximum(np.hypot(V[:,0]-x,V[:,2]-Rt)-r,y-V[:,1])); a=np.linspace(-.35,math.pi+.35,40)
            ext=lambda q,yy: (x+(r+.004)*math.cos(q),yy,max(.10,Rt+(r+.004)*math.sin(q))); yo=[]
            for q in a: h=hit("body","side",*ext(q,0)[::2]); yo.append((h[0][1] if h else .9)-.004)
            def low(p): h=hit("body","top",p[0],p[1]); return (p[0],p[1],min(p[2],h[0][2]-.015)) if h else p     # keep the liner under the skin
            ys=[.52,.60,.68,.76]; rows=[[low(ext(q,min(yy,y1))) for q,y1 in zip(a,yo)] for yy in ys]+[[low(ext(q,y1-.03)) for q,y1 in zip(a,yo)],[ext(q,y1) for q,y1 in zip(a,yo)]]; obj("liner",sum(rows,[]),[[r_*40+i,r_*40+i+1,r_*40+41+i,r_*40+40+i] for r_ in range(5) for i in range(39)],"black",mirror=True)
            0 and obj("liner",[ext(q,.52) for q in a]+[ext(q,y1) for q,y1 in zip(a,yo)],[[i,i+1,41+i,40+i] for i in range(39)],"black",mirror=True); prism("liner_in",[low(ext(q,.52))[::2] for q in a],1,.50,.52,"black",mirror=True)
            if lip: tube("arch_lip",[ext(q,yy+.002) for q,yy in zip(a,yo)],.006,lip,n=8,mirror=True)
    def door(s,poly,ymin=.22,r=.03): f=R("side",poly,r); s.dm=lambda V: np.maximum(f(V),ymin-V[:,1])
    def cabin(s,dx=0,dz=0,sy=1,open_=None,liner=None,bulk=True,roof=.035,**k):
        a,b,yy=open_ or (-.90+dx,.37+dx,.52*sy); s.gone(R("top",[(a,-1),(b,-1),(b,yy),(a,yy)],.004,zmin=.35)); before=set(bpy.context.scene.objects)
        if liner is not None: V,F=s.S["can"]; q=V.copy(); q[:,1]*=.96; q[:,2]-=roof; q,F,_=cut(q,F,R("top",liner,.02)); q[np.abs(q[:,1])<1e-6,1]=0; obj("headliner",q,F,"alcb",mirror=True); before=set(bpy.context.scene.objects)
        cabin.build(**k); new=[o for o in bpy.context.scene.objects if o not in before]; bad={}
        for o in new:
            o.location=(dx,0,dz); o.scale=(1,sy,1)
            for v in o.data.vertices:
                p=Vector((v.co.x+dx,abs(v.co.y)*sy+1e-4,v.co.z+dz)); up=[t.ray_cast(p,Vector((0,0,1)))[0] for t in TREE.values()]
                if not any(up): bad[o.name]=bad.get(o.name,0)+1
        if bad: print("OUTSIDE",bad)
        if bulk:
            x=.36+dx+k.get("bx",0); e=[]; trees=[TREE["body"]] if bulk=="body" else list(TREE.values())
            for y in np.linspace(0,.80*sy,33):
                z=[t.ray_cast(Vector((x,float(y)+1e-4,2)),Vector((0,0,-1)))[0] for t in trees]; z=[q.z for q in z if q]
                if z: e.append((y,max(z)-.014))
            prism("bulk_c",[(-y,z) for y,z in e[::-1]]+e[1:]+[(e[-1][0],.2),(-e[-1][0],.2)],0,x,x+.01,"alcb",smooth_ang=1)
        s.meta["cab"]=[dx,dz,sy,k.get("cy",-.27)]; s.meta["style"]=k.get("style","race")
    def done(s,body="paint",roof="paint"):
        s.emit("body",*s.S["body"],body)
        if "can" in s.S: s.emit("canopy",*s.S["can"],roof)
    def floor(s,half,z0=.085,z1=.12,m="black"): half=[(min(x,s.xr+.40),y) for x,y in half]; slab("floor",full(half),z0,z1,m)

def pipe(x,y,z,r,d=.16,m="titan",mirror=True):    # exhaust, facing back
    a=np.linspace(0,2*np.pi,36,endpoint=False); C=lambda q,xx: np.stack([np.full(36,xx),y+q*np.cos(a),z+q*np.sin(a)],1); loft("pipe",[C(r,x-d),C(r,x),C(r*.93,x+.004),C(r*.88,x),C(r*.85,x-d*.8)],m,caps=False,mirror=mirror); prism("pipe_b",C(r*.86,0)[:,1:],0,x-d*.8,x-d*.78,"black",mirror=mirror)
def lens(on,y,z,r,m="lamp",bez="metal",d=.0,mirror=True):     # round lamp set on the skin
    h=hit("body",on,y,z)
    if not h: return print("NO HIT lens",y,z)
    sg=-1 if on=="front" else 1; x=h[0][0]+d*sg; a=np.linspace(0,2*np.pi,36,endpoint=False); C=lambda q,xx: np.stack([np.full(36,xx),y+q*np.cos(a),z+q*np.sin(a)],1)
    loft("bez",[C(r,x-.05*sg),C(r,x+.006*sg),C(r*.86,x+.008*sg),C(r*.80,x-.004*sg)],bez,caps=False,mirror=mirror); loft("lens",[C(r*.80,x-.004*sg),C(r*.5,x+.004*sg),C(r*.05,x+.006*sg)],m,mirror=mirror)
def mirrors(x,y,z,m="paint",base=None,rx=.045,ry=.095,rz=.052):
    blob("mirror",(x,y,z),rx,ry,rz,m); blob("mirror_g",(x+rx*.55,y,z),rx*.6,ry*.86,rz*.84,"metal")
    b=base or (x+.03,y-.18,z-.10); tube("mirror_s",[b,(x+.01,(y+b[1])/2,(z+b[2])/2+.012),(x,y-ry*.5,z-rz*.4)],[.014,.011,.010],"trim",mirror=True)
def shield(on,z,m="red",r=.03,x=None):
    h=hit("body",on,0,z)
    if h: sg=-1 if on=="front" else 1; xx=h[0][0] if x is None else x; a=np.linspace(0,2*np.pi,5,endpoint=False); prism("shield",[(-r*.8,z+r),(r*.8,z+r),(r*.8,z-r*.1),(0,z-r*1.25),(-r*.8,z-r*.1)],0,*sorted((xx-.01*sg,xx+.008*sg)),m,bevel=.003)
def fins(x0,x1,ys,z0,z1,m="trim"):
    for y in ys: prism("diff",[(x0,.155),(x1,.25),(x1-.02,z1+.02),(x0+.12,z1)],1,y-.005,y+.005,m,mirror=True)
# Tail and nose shaping, one smooth bend for everything that sits there: (tail drop, undercut, plan taper, nose drop)
SHAPE=dict(one11=(.06,.10,.05,0),terzo=(.13,.24,.10,.10),sp3=(.09,.16,.05,.06),missionx=(.13,.20,.08,.06),speedtail=(.16,.22,.14,.08),maybach6=(.05,.08,.06,0),boattail=(.04,.10,.08,0),jesko=(.10,.18,.07,.08),huayra=(.12,.17,.13,.05),valkyrie=(.14,.26,.17,.08))
WHEEL=("tire","rim","rotor","caliper","back","spoke","face","rib","hub","cap","liner")
def shape(c,name):
    a,r,b,n=SHAPE[name]; dg=bpy.context.evaluated_depsgraph_get(); xr,xf=c.xr+.16,c.xf-.10
    for o in list(bpy.context.scene.objects):
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); nm=o.name; bpy.data.objects.remove(o); q=bpy.data.objects.new(nm,me); bpy.context.scene.collection.objects.link(q)
        if nm.split(".")[0].startswith(WHEEL) and not nm.startswith(("capot",)): continue
        V=np.empty(len(me.vertices)*3); me.vertices.foreach_get("co",V); V=V.reshape(-1,3); x,y,z=V.T.copy()
        t=np.clip((x-xr)/(c.x1-xr),0,1.1); t=t**1.5; s=np.clip((xf-x)/(xf-c.x0),0,1.1)**1.5
        z=np.where(z>.34,.34+(z-.34)*(1-a/.55*t),z); z=z+r*t*np.clip((.60-z)/.48,0,1); z=np.where(z>.2,.2+(z-.2)*(1-n/.35*s),z); y=y*(1-b*t*(1-.35*np.clip((z-.5)/.4,0,1)))
        if (t.max()>0 or s.max()>0): me.vertices.foreach_set("co",np.stack([x,y,z],1).ravel())
        if (t.max()>0 or s.max()>0): me.update()
