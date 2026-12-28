from core import *
import bpy
MIR=np.array([1,-1,1.])
def side_mat(m,s):
    k=m+"_"+s
    if k not in MATS: q=MATS[m].copy(); q.name=k; q.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value+=.004 if s=='DL' else .008; MATS[k]=q   # a hair apart, so packing never merges them
    return k
def door_obj(name,V,F,m):       # the same panel on both sides, as two objects that can move on their own
    V=np.asarray(V,float); obj(name,V,F,side_mat(m,"DR")); obj(name,V*MIR,F,side_mat(m,"DL"),flip=True)
def disc(name,c,n,r,d,m,k=28,**kw):      # short round button facing n
    c,n=np.array(c,float),np.array(n,float); n/=np.linalg.norm(n); u=np.cross(n,[0,1,0]); u/=np.linalg.norm(u); v=np.cross(n,u); a=np.linspace(0,2*np.pi,k,endpoint=False); R=lambda q,h: c+n*h+q*(np.cos(a)[:,None]*u+np.sin(a)[:,None]*v)
    return loft(name,[R(r,0),R(r,d*.75),R(r*.86,d)],m,**kw)
def seat(y0,x0=0,harness=True):
    P0=np.array([(-.60,.335,.180),(-.46,.285,.195),(-.30,.255,.20),(-.14,.265,.20),(-.045,.345,.20),(.01,.46,.205),(.055,.59,.205),(.085,.70,.185),(.105,.77,.13),(.120,.83,.105),(.130,.88,.085)])
    t=np.linspace(0,1,44); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P0[:,:2],axis=0),axis=1))]; s/=s[-1]; x,z,w=(pchip(s,P0[:,i],t) for i in range(3)); x=x+x0; T=np.gradient(np.stack([x,z],1),axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.stack([-T[:,1],T[:,0]],1)
    def strip(name,prof,m,a=0,b=1,lift=0):
        out=[]
        for i in range(len(t)):
            if a<=t[i]<=b: out.append([(x[i]+N[i,0]*(h*bo[i]+lift),y0+w[i]*q,z[i]+N[i,1]*(h*bo[i]+lift)) for q,h in prof])
        return loft(name,out,m,smooth_ang=48)
    bo=np.interp(t,[0,.12,.45,.72,.84,1],[.45,.8,1,.9,.35,.25])
    strip("seat_shell",[(-1.07,.085),(-1.06,-.02),(-.8,-.05),(0,-.055),(.8,-.05),(1.06,-.02),(1.07,.085),(1.0,.08),(.8,-.02),(0,-.03),(-.8,-.02),(-1.0,.08)],"cabin")
    strip("seat_pad",[(-1.03,.088),(-.97,.112),(-.86,.105),(-.70,.045),(-.52,.018),(0,.012),(.52,.018),(.70,.045),(.86,.105),(.97,.112),(1.03,.088),(.8,-.02),(0,-.03),(-.8,-.02)],"alc")
    strip("seat_mid",[(-.50,.020),(-.46,.032),(0,.028),(.46,.032),(.50,.020),(0,.005)],"alcb",.03,.76)
    for q in (-.5,.5): tube("stitch",[(x[i]+N[i,0]*.031*bo[i],y0+w[i]*q,z[i]+N[i,1]*.031*bo[i]) for i in range(1,34)],.0022,"stitch",n=6)
    for q in (.35,.55,.68):
        i=int(q*43); tube("quilt",[(x[i]+N[i,0]*(.031*bo[i]),y0+w[i]*v,z[i]+N[i,1]*(.031*bo[i])) for v in np.linspace(-.46,.46,9)],.0018,"stitch",n=6)
    if not harness:         # lounge seat: cushion roll, headrest, one lap belt over the shoulder
        for q in np.linspace(.12,.70,9):
            i=int(q*43); tube('pleat',[(x[i]+N[i,0]*(.032*bo[i]),y0+w[i]*v,z[i]+N[i,1]*(.032*bo[i])) for v in np.linspace(-.46,.46,9)],.0028,'alc',n=8)
        i=39; loft('headrest',[[(x[i]+N[i,0]*.03+.034*math.cos(a),y,z[i]+.045*math.sin(a)) for a in np.linspace(0,2*np.pi,20,endpoint=False)] for y in np.linspace(y0-.10,y0+.10,7)],'alc',smooth_ang=60); return
    for g in (-1,1):        # harness, shoulder to buckle
        S=[]
        for q in np.linspace(.74,.27,22):
            i=q*43; f=lambda A: np.interp(i,range(44),A); yy=y0+g*np.interp(q,[.27,.45,.74],[.012,.07,.085]); h=.040*f(bo)+.012; c=np.array([f(x)+f(N[:,0])*h,yy,f(z)+f(N[:,1])*h]); n=np.array([f(N[:,0]),0,f(N[:,1])]); S.append([c+[0,-.024,0],c+[0,.024,0],c+[0,.024,0]+n*.004,c+[0,-.024,0]+n*.004])
        loft("belt",S,"alcb"); i=11; 
        for e in (-.019,.019): tube("belt_e",[np.array(s[0])+[0,.024+e,0]+(np.array(s[3])-np.array(s[0]))*1.05 for s in S],.0017,"stitch",n=6)
    i=int(.27*43); disc("buckle",(x[i]+N[i,0]*.05,y0,z[i]+N[i,1]*.05),(N[i,0],0,N[i,1]),.030,.014,"metal"); disc("buckle2",(x[i]+N[i,0]*.062,y0,z[i]+N[i,1]*.062),(N[i,0],0,N[i,1]),.012,.005,"red")
P_=.0086
TOP=lambda pts: np.array([((a-671)*P_,b*P_) for a,b in pts])
def build(top=TOP,seam=None,TREE=None,wheel='yoke',cy=-.27,seats=(-.275,.275),console=True,sill=.80,jz=.47,bx=0,cage=True,style='race',pano=False,pw=.44,ph=.742):
    lux,gt=style=='lux',style=='gt'; SIDE='alc' if lux or gt else 'alcb'; LOW='veneer' if lux else 'alc' if gt else 'cabin'; CON='veneer' if lux else 'cabin'; cage=cage and not lux
    prism("cab_floor",top([(520,-60),(716,-60),(716,60),(520,60)]),2,.10,.16,'alcb' if lux or gt else "cabin"); prism("tub_f",top([(478,-45),(520,-58),(520,58),(478,45)]),2,.10,.44,"black"); prism("tub_r",top([(718,-80),(790,-80),(900,-50),(900,50),(790,80),(718,80)]),2,.10,.42,"black")
    prism("jamb_f",[(-1.30,.525),(-.42,.525),(-.42,sill),(-1.30,sill-.05)],2,.10,jz,SIDE,mirror=True,bevel=.03); prism("sill_in",[(-.44,.525),(.42+bx,.525),(.42+bx,sill),(-.44,sill)],2,.10,.355,SIDE if lux or gt else "cabin",mirror=True,bevel=.012)
    prism("jamb_r",[(.40+bx,.04-sill),(.43+bx,.04-sill),(.43+bx,sill-.04),(.40+bx,sill-.04)],2,.10,.55,"black")
    if cage:
        prism("bulk",[(-.53,.16),(.53,.16),(.53,.66),(.46,.80),(.30,.87),(-.30,.87),(-.46,.80),(-.53,.66)],0,.29+bx,.31+bx,"alcb")
        for q in (-.36,-.18,0,.18,.36): tube("bulk_s",[(.286+bx,q,.40),(.286+bx,q,.84)],.002,"stitch",n=6)
        for s in (-1,1): bar3("cage",[(.27+bx,s*.47,.30),(.27+bx,s*.47,.66),(.265+bx,s*.42,.77),(.26+bx,s*.30,.845),(.26+bx,0,.875)],.019,"cabin")
    # dash
    ys=np.linspace(-.525,.525,41); dz=lambda y: -.055*(abs(y)/.525)**2.2; hood=lambda y,c: .012*math.exp(-((y-c)/.13)**4)
    loft("dash_top",[[(-1.02,y,.655+dz(y)),(-.90,y,.660+dz(y)+hood(y,cy)),(-.855,y,.652+dz(y)+hood(y,cy)),(-.838,y,.636+dz(y)),(-.85,y,.616+dz(y)),(-1.0,y,.60+dz(y))] for y in ys],"alcb",smooth_ang=60)
    tube("dash_line",[(-.8365,y,.633+dz(y)) for y in ys],.0022,"stitch",n=6)
    loft("dash_low",[[(-.88,y,.622+dz(y)),(-.862,y,.610+dz(y)),(-.868,y,.545+dz(y)*.6),(-.93,y,.50),(-1.02,y,.50),(-1.02,y,.62+dz(y))] for y in ys],LOW,smooth_ang=40)
    for y in (-.45,-.09,.09,.45):
        a=np.linspace(0,2*np.pi,40,endpoint=False); C=lambda r,x: np.stack([np.full(40,x),y+r*np.cos(a),.574+dz(y)*.8+r*np.sin(a)],1); loft("vent_r",[C(.036,-.87),C(.036,-.850),C(.031,-.848),C(.029,-.866)],"metal",caps=False); prism("vent_b",np.stack([y+.030*np.cos(a),.574+dz(y)*.8+.030*np.sin(a)],1),0,-.868,-.862,"black")
        for h in (-.012,0,.012): bar3("vent_s",[(-.856,y-.027,.574+dz(y)*.8+h),(-.856,y+.027,.574+dz(y)*.8+h)],.0022,"rim")
    if console:
        # centre console
        cp=[(-.885,.575,.060),(-.80,.50,.058),(-.68,.42,.055),(-.50,.365,.052),(-.28,.345,.050),(-.02,.345,.048)]; loft("console",[[(x,-w,z-.10),(x,-w,z-.012),(x,-w+.012,z),(x,w-.012,z),(x,w,z-.012),(x,w,z-.10)] for x,z,w in ((float(np.interp(t,range(6),[c[0] for c in cp])),float(pchip(range(6),[c[1] for c in cp],np.array([t]))[0]),float(np.interp(t,range(6),[c[2] for c in cp]))) for t in np.linspace(0,5,30))],CON,smooth_ang=50)
        for s in (-1,1): tube("console_l",[(c[0],s*(c[2]-.006),c[1]+.0015) for c in cp],.0025,"metal",n=8)
        up=lambda t: float(pchip([c[0] for c in cp],[c[1] for c in cp],np.array([t]))[0])
        if lux:
            z=up(-.60); disc('dial_r',(-.60,0,z-.003),(.2,0,1),.034,.010,'metal'); disc('dial',(-.598,0,z+.006),(.2,0,1),.026,.018,'metal'); disc('dial_t',(-.594,0,z+.023),(.2,0,1),.020,.003,'piano'); loft('armrest',[[(x_,-.046,up(x_)-.01),(x_,-.050,up(x_)+.018),(x_,-.034,up(x_)+.034),(x_,.034,up(x_)+.034),(x_,.050,up(x_)+.018),(x_,.046,up(x_)-.01)] for x_ in np.linspace(-.46,-.05,12)],'alc',smooth_ang=60)
        else:
            n=(.55,0,.83); disc("start_r",(-.745,0,up(-.745)),n,.026,.008,"metal"); disc("start",(-.742,0,up(-.742)+.004),n,.020,.012,"red")
            for i,y in enumerate((-.032,-.011,.011,.032)): z=up(-.66); tube("toggle",[(-.66,y,z-.004),(-.652,y,z+.030)],[.0042,.0062],"metal",n=12); disc("toggle_b",(-.66,y,z-.002),n,.0085,.005,"rim")
            for y,m in ((-.022,"stitch"),(.022,"metal")): z=up(-.58); disc("knob",(-.58,y,z-.004),(.2,0,1),.017,.024,"rim"); disc("knob_t",(-.576,y,z+.018),(.2,0,1),.013,.004,m)
    # steering wheel, squared off, with an X of spokes
    c=np.array([-.585,cy,.605]); U=np.array([0,1.,0]); W=np.array([-.36,0,.933]); N=np.array([.933,0,.36]); at=lambda u,w,h=0: c+U*u+W*w+N*h
    rim=np.array([(.150,-.035),(.158,.030),(.142,.082),(.100,.098),(0,.100),(-.100,.098),(-.142,.082),(-.158,.030),(-.150,-.035),(-.128,-.085),(-.085,-.103),(0,-.100),(.085,-.103),(.128,-.085)])
    if wheel=='round': g=np.linspace(0,2*np.pi,14,endpoint=False)+np.radians(-14); rim=np.stack([.172*np.cos(g),.172*np.sin(g)],1)
    q=np.r_[rim[-3:],rim,rim[:4]]; t=np.linspace(0,14,85); k=np.arange(len(q))-3; ru,rw=smooth(k,q[:,0],t),smooth(k,q[:,1],t); th=np.where((np.abs(ru)>.115),.0175,.0125) if not lux else np.full(len(ru),.0118)
    tube("rim_w",[at(a,b) for a,b in zip(ru,rw)],th,"alc" if lux else "alcb",n=16); tube("rim_st",[at(a*.93,b*.93,.008) for a,b in zip(ru,rw)],.0014,"stitch",n=6); lux or gt or tube("rim_mark",[at(a,.0995 if wheel!='round' else .172,.0) for a in np.linspace(-.012,.012,4)],.0135,"stitch",n=16)
    def plate(name,pts,h0,h1,m,**kw): loft(name,[[at(a,b,h0) for a,b in pts],[at(a,b,h1) for a,b in pts]],m,**kw)
    if lux:
        for su in (-1,1): plate('spoke_l',[(su*.04,-.020),(su*.04,.012),(su*.168,.006),(su*.168,-.012)],-.006,.004,'metal',bevel=.003)
        plate('spoke_l2',[(-.016,-.04),(.016,-.04),(.024,-.166 if wheel=='round' else -.098),(-.024,-.166 if wheel=='round' else -.098)],-.006,.004,'metal',bevel=.003)
        disc('hub_l',at(0,0,-.022),N,.062,.034,'alc',k=48); disc('hub_ring',at(0,0,.0105),N,.026,.0035,'metal',k=40); disc('hub_c',at(0,0,.0125),N,.022,.003,'piano',k=40); tube('column',[at(0,0,-.02),at(0,0,-.30)],.022,'rim')
        # instruments stand on the dash, behind the wheel or right across the car
        ys2=np.linspace(-pw,pw,45) if pano else np.linspace(cy-.15,cy+.15,21); bow=lambda y: -.835-.055*(y/.44)**2 if pano else -.822; h1=ph if pano else .748
        loft('panel_b',[[(bow(y)-.018,y,.64),(bow(y)-.030,y,h1),(bow(y)-.024,y,h1+.005),(bow(y)+.002-.026,y,h1),(bow(y)+.004,y,.64)] for y in ys2],'metal',smooth_ang=30); loft('panel_g',[[(bow(y)+.0055,y,.646),(bow(y)-.0215,y,h1-.004),(bow(y)-.0235,y,h1-.004),(bow(y)+.0035,y,.646)] for y in ys2],'piano',smooth_ang=30)
    else:
        for su in (-1,1):
            if wheel=='round': plate('spoke_r',[(su*.05,-.022),(su*.05,.022),(su*.172,.012),(su*.172,-.012)],-.008,.004,'metal',bevel=.003); plate('spoke_b',[(su*.012,-.05),(su*.034,-.05),(su*.050,-.160),(su*.030,-.168)],-.008,.004,'metal',bevel=.003)
            else: plate("spoke_u",[(su*.040,.022),(su*.040,.046),(su*.132,.086),(su*.142,.066)],-.008,.004,"cabin",bevel=.003); plate("spoke_d",[(su*.040,-.022),(su*.040,-.048),(su*.112,-.092),(su*.130,-.074)],-.008,.004,"cabin",bevel=.003)
            plate("paddle",[(su*.060,.010),(su*.066,.060),(su*.150,.052),(su*.146,-.016)],-.052,-.046,"metal",bevel=.002)
            for b,m in ((.030,"red" if su<0 else "stitch"),(-.002,"metal"),(-.032,"metal")): disc("btn",at(su*.076,b*.9,-.004),N,.0085,.013,m)
            plate("btn_b",[(su*.050,.040),(su*.050,-.044),(su*.092,-.052),(su*.092,.050)],-.012,.0,"rim",bevel=.003)
        plate("hub",[(-.060,-.050),(.060,-.050),(.066,.050),(-.066,.050)],-.022,.006,"cabin",bevel=.005); plate("scr_f",[(-.052,-.026),(.052,-.026),(.052,.040),(-.052,.040)],.004,.009,"piano",bevel=.002)
        plate("scr",[(-.048,-.022),(.048,-.022),(.048,.036),(-.048,.036)],.0092,.0096,"screen"); disc("hub_b",at(0,-.040,.004),N,.007,.004,"red"); tube("column",[at(0,0,-.02),at(0,0,-.30)],.026,"rim"); 0 and print("SCREEN",at(0,.007,.0105),W,N)
    for y in (cy-.06,cy+.06): bar3("pedal_a",[(-1.02,y,.42),(-1.0,y,.26)],.008,"metal"); prism("pedal",[(y-.032,.20),(y+.032,.20),(y+.032,.30),(y-.032,.30)],0,-1.0,-.99,"metal",bevel=.003)
    for y in seats: seat(*(y if isinstance(y,tuple) else (y,)),harness=not lux)
    # door cards, which move with the doors
    card=rounded([(-.335,.372),(.375,.385),(.375,.60),(.30,.655),(-.27,.635),(-.335,.56)],.03,6); n0=len(card)
    def slab(name,pts,a,b,m): n0=len(pts); f=lambda y: np.insert(np.asarray(pts,float),1,y,1); door_obj(name,np.vstack([f(a),f(b)]),tri(n0),m)
    slab("card",card,.528,.550,CON if lux else "cabin"); m=card.mean(0); slab("card_pad",m+(card-m)*[.86,.74],.518,.534,"alc")
    slab("strap",[(-.12,.520),(.14,.530),(.14,.560),(-.12,.550)],.505,.512,"stitch"); slab("arm",rounded([(-.20,.445),(.22,.455),(.22,.480),(-.20,.470)],.008,4),.485,.522,"alcb")
    if seam: seam("apillar","can","top",top([(627.5,24),(627.5,50),(624,66),(617,74)]),"carbon",r=.011,lift=-.012)
def tri(n): return np.array([(0,i+1,i) for i in range(1,n-1)]+[(n,n+i,n+i+1) for i in range(1,n-1)]+[t for i in range(n) for t in ((i,(i+1)%n,n+(i+1)%n),(i,n+(i+1)%n,n+i))])
def bar3(name,p,r,m): return tube(name,p,r,m,n=14)

