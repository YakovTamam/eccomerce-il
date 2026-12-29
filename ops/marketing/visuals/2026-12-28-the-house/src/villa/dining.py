from house import *
X0,X1=-3.7,3.5; shell(X0,X1,-9.6,.3,3.0); turnout(X0); leftglass(X0,-9.6,0,(-7.4,-4.9,-2.45,-.03)); sheerL=lambda y0,y1,wl,sd: group(curtain,T3(X0+.22,0,0,pi/2),y0,y1,0,CEIL-.03,"sheerm",.05,wl,sd); sheerL(-1.15,-.12,.105,4)
box(.05,9.6,CEIL,"nutw",T3(X1,-4.8,CEIL/2),.002); [box(.03,.025,CEIL,"bronze",T3(X1-.03,y,CEIL/2),.002) for y in (-7.2,-4.8,-2.4)]
# the wine wall: bronze bays, bottles lying nose out, light behind; a marble niche in the middle
principled("bottle",**{"Base Color":(.010,.012,.009,1),"Roughness":.07,"Coat Weight":1.}); principled("foilr",**{"Base Color":(.055,.011,.015,1),"Metallic":.6,"Roughness":.32}); principled("foilg",**{"Base Color":(.36,.27,.15,1),"Metallic":1.,"Roughness":.3}); principled("foilk",**{"Base Color":(.02,.018,.016,1),"Metallic":.5,"Roughness":.35})
emis("wineled",(1,.62,.30),5.5); box(X1-X0+1,.05,CEIL+.1,"nutw",T3((X0+X1)/2,.55,CEIL/2),.002)
R=np.random.default_rng(4); BT={}
def bottle(mt,f):
    if f in BT: [inst(o,mt) for o in BT[f]]; return
    BT[f]=[lathe("bt",[(.0005,-.14),(.034,-.14),(.0375,-.135),(.0375,.05),(.030,.085),(.0145,.11),(.0140,.125)],"bottle",n=28,mat=mt,smooth=50),lathe("fo",[(.0150,.105),(.0150,.158),(.0165,.160),(.0165,.170),(.0145,.173),(.0005,.173)],f,n=24,mat=mt)]
def bay(x0,x1):
    w=x1-x0; c=(x0+x1)/2; box(w,.03,CEIL-.36,"nutw",T3(c,.50,.18+(CEIL-.36)/2),.002); nz=17; dz=(CEIL-.42)/nz; n=int((w-.10)/.112)
    for s_ in (x0,x1): box(.022,.46,CEIL-.30,"bronzed",T3(s_,.28,.16+(CEIL-.30)/2),.002)
    for z in (.16,CEIL-.14): box(w,.46,.022,"bronzed",T3(c,.28,z),.002)
    for sx in (x0+.018,x1-.018): box(.006,.012,CEIL-.40,"wineled",T3(sx,.44,CEIL/2),.001); area(.02,CEIL-.5,(sx,.10,CEIL/2),(c,.30,CEIL/2),14,(1,.66,.36));
    for _ in (0,): area(w-.06,.03,(c,-.10,CEIL-.03),(c,.22,.6),95,(1,.70,.42)); area(w-.06,.03,(c,-.06,.03),(c,.22,1.6),45,(1,.62,.34))
    for k in range(nz):
        z=.20+dz*(k+.5)
        for q in (.16,.36): rod((x0,q,z-.040),(x1,q,z-.040),.0035,"bronze")
        for i in range(n):
            if R.random()<.07: continue
            bottle(T3(x0+.05+(i+.5)*(w-.10)/n,.26+R.uniform(-.006,.006),z,0,pi/2)@Matrix.Rotation(R.uniform(0,6),4,"Z"),["foilr","foilr","foilk","foilg"][int(R.integers(0,4))])
bay(X0+.12,-2.42); bay(-2.38,-1.12); bay(1.12,2.38); bay(2.42,X1-.06)
box(2.2,.05,CEIL+.1,"viola",T3(0,.20,CEIL/2),.002); [box(.05,.40,CEIL+.1,"viola",T3(q*1.09,.24,CEIL/2),.002) for q in (-1,1)]; area(2.0,.05,(0,.02,CEIL-.02),(0,.18,0),20,(1,.68,.40)); emis("cove",(1,.64,.35),4); box(2.1,.02,.012,"cove",T3(0,.10,CEIL+.02),.001)
box(2.2,.42,.10,"violat",T3(0,.0,.86),.004); box(2.1,.36,.80,"nutw",T3(0,.02,.41),.003)
vase("u","cer",T3(-.55,-.02,.91)); branch(T3(-.55,-.02,1.25),31,9,.85); lathe("bowl",[(.0005,.0),(.07,.0),(.085,.012),(.165,.075),(.185,.10),(.178,.10),(.155,.075),(.07,.022),(.0005,.018)],"bronze",mat=T3(.55,-.02,.91),n=96,smooth=60)
# table and chairs: any table with any chairs. VAR=<table><chairs>, each 1..3
VAR=os.environ.get("VAR","11"); TB,CH=int(VAR[0]),int(VAR[1]); ROUND=TB==2; OVAL=TB==4; TY=-3.35
if TB==1:      # a long walnut blade on two marble drums
    planks("nutt",(.115,.052,.026),(.034,.015,.008),1,.2,.26,.30); T=slab(1.16,3.6,.715,.755,"nutt",4.2,T3(0,TY),.018); [slab(.62,.50,0,.715,"violat",2.6,T3(0,TY+q),.012) for q in (-1.0,1.0)]
elif TB==2:    # a round marble top on a reeded walnut drum with bronze rings
    planks("nutv",(.122,.066,.037),(.034,.0165,.009),2,.2,.30,.25); lathe("top",[(.0005,.713),(1.0,.713),(1.035,.719),(1.05,.734),(1.035,.749),(1.0,.755),(.0005,.755)],"violat",n=200,mat=T3(0,TY),smooth=60)
    A=np.linspace(0,2*pi,48*12,endpoint=False); r=.47+.016*np.abs(np.cos(A*24)); loft("reed",[np.stack([r*k*np.cos(A),r*k*np.sin(A),np.full(len(A),z)],1) for k,z in ((1,.03),(1,.69))],"nutv",smooth=50,mat=T3(0,TY)); cyl(.50,0,.032,"bronze",T3(0,TY),n=120); cyl(.50,.688,.714,"bronze",T3(0,TY),n=120)
elif TB==3:    # smoked glass on two open bronze shells
    m=bpy.data.materials.new("smoke"); m.use_nodes=True; M["smoke"]=m; t=m.node_tree; t.nodes.clear(); N,L=t.nodes.new,t.links.new; q,g_,f_,mx,o=(N(k) for k in ("ShaderNodeBsdfTransparent","ShaderNodeBsdfGlossy","ShaderNodeFresnel","ShaderNodeMixShader","ShaderNodeOutputMaterial")); q.inputs[0].default_value=(.74,.68,.62,1); g_.inputs["Roughness"].default_value=.015; f_.inputs[0].default_value=1.5; L(f_.outputs[0],mx.inputs[0]); L(q.outputs[0],mx.inputs[1]); L(g_.outputs[0],mx.inputs[2]); L(mx.outputs[0],o.inputs[0])
    slab(1.14,3.5,.733,.755,"smoke",9,T3(0,TY),.006)
    def shell_():
        rr=[]
        for q in np.linspace(-2.0,2.0,90):
            ring=[]
            for dr,z in ((0,.0),(0,.733),(.026,.733),(.026,.0)): k=.29+dr+.07*(z/.733-.5)**2*4*.6; ring.append((k*math.sin(q),k*math.cos(q),z))
            rr.append(ring)
        loft("shell3",[[(p[0],p[1],p[2]) for p in r_] for r_ in rr],"bronze",caps=True,smooth=30)
        P=[(.316*math.sin(q),.316*math.cos(q)) for q in np.linspace(-2,2,60)]
    group(shell_,T3(0,TY-1.02,0,0)); group(shell_,T3(0,TY+1.02,0,pi))
if TB>3:      # sintered stone: pale with soft clouds and hair veins, or charcoal
    def stone_(n,cs,vein,rough):
        m,b=principled(n,**{"Specular IOR Level":.5,"Roughness":rough}); N,L,b=nodes(m); g=N("ShaderNodeNewGeometry"); v=warp(N,L,g.outputs["Position"],.9,.9,7); c=noise(N,L,v,.75,9,.9); r=ramp(N,cs); L(c.outputs[0],r.inputs[0]); q=noise(N,L,v,1.35,12,1.6); k=ramp(N,[(.485,(0,0,0)),(.500,(.75,.75,.75)),(.515,(0,0,0))]); L(q.outputs[0],k.inputs[0]); L(mix(N,L,k.outputs[0],r.outputs[0],vein),b.inputs["Base Color"])
    stone_("pale",[(.35,(.60,.55,.49)),(.50,(.78,.75,.71)),(.65,(.85,.83,.80))],(.50,.40,.29),.10); principled("coalm",**{"Base Color":(.060,.054,.049,1),"Metallic":.5,"Roughness":.42}); stone_("coal",[(.35,(.018,.016,.015)),(.50,(.034,.030,.028)),(.68,(.075,.066,.060))],(.062,.052,.044),.34)
    m,b=principled("brush",**{"Base Color":(.43,.285,.165,1),"Metallic":1.,"Roughness":.30}); N,L,b=nodes(m); mp=coords(N,L,(3,3,140)); q=noise(N,L,mp.outputs[0],3,6); r=ramp(N,[(.3,(.24,)*3),(.7,(.40,)*3)]); L(q.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs["Roughness"])
def plate(n,P,t,m,mt=None):      # flat polygon folded along shared edges, given a thickness
    V,F=P; o=mesh(n,V,F,m,None,mt); q=o.modifiers.new("s","SOLIDIFY"); q.thickness=t; q.offset=0; w=o.modifiers.new("b","BEVEL"); w.width=.0025; w.segments=2; w.limit_method="ANGLE"; return o
if TB==4:     # an oval top carried by one leaning bronze column, cut open where it meets the top
    th=np.linspace(0,2*pi,240,endpoint=False); ov=lambda k,z: np.stack([.64*np.cos(th)-(1-k)*np.cos(th),1.76*np.sin(th)-(1-k)*np.sin(th),np.full(240,z)],1)
    def disc(n,z0,z1,m,e): loft(n,[ov(.02,z0)*[.02,.02,1],ov(1-e,z0),ov(1,z0+e*.5),ov(1,z1-e*.5),ov(1-e,z1),ov(.02,z1)*[.02,.02,1]],m,smooth=50,mat=T3(0,TY))
    disc("top",.738,.755,"pale",.004); disc("under",.724,.738,"soot",.012)
    def lean():      # built with its foot towards +y; the upper end sweeps back along the top
        rr=[]; n=160; A=np.linspace(0,2*pi,n,endpoint=False)
        for t in np.linspace(0,1,40):
            cy=.36-.80*t; ry=.40+.03*math.sin(pi*t); rx=.255+.045*t; rr.append(np.stack([rx*np.cos(A),cy+ry*np.sin(A),np.full(n,.004+.720*t)],1))
        loft("column",rr,"brush",smooth=60)
        W=[(y,z) for y,z in ([(-.03,.722),(.52,.722),(.52,.702)]+[(.36-.19*math.sin(a)*1.0-.02,.512+.19*math.cos(a)) for a in np.linspace(0,1.95,24)])]      # the web between column and top
        V=[(x,y,z) for x in (-.030,.030) for y,z in W]; k=len(W); mesh("web",V,[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],"brush",30)
    group(lean,T3(0,TY,0,pi))
if TB==5:     # an extending pale top over two folded bronze blades that cross
    for z0,z1,l,m in ((.744,.755,3.5,"pale"),(.739,.744,3.5,"soot"),(.727,.735,3.5,"soot"),(.735,.739,3.3,"soot")): box(1.12,l,z1-z0,m,T3(0,TY,(z0+z1)/2),.0015)
    box(.62,2.3,.075,"brush",T3(0,TY,.688),.004)
    for q in (-1,1):
        def blade():     # wide and folded at the foot, narrow where the two meet, wide again under the top
            V=[(-.42,-.86,.0),(.0,-1.02,.20),(.40,-.80,.0),(-.17,-.03,.33),(.0,-.02,.43),(.19,-.03,.33),(-.36,.78,.655),(.02,.92,.50),(.36,.74,.655)]
            plate("blade",(V,[(0,1,4,3),(1,2,5,4),(3,4,7,6),(4,5,8,7)]),.012,"brush")
        group(blade,T3(0,TY,0,.40 if q<0 else pi-.40))
if TB==6:     # charcoal stone on two faceted feet
    box(1.14,3.4,.012,"coal",T3(0,TY,.749),.002); box(1.06,3.2,.052,"coal",T3(0,TY,.717),.004)
    def gem_(s):      # eight-sided, widest low down, the facets turning on the way up
        Z=[(0,.285,.325,0),(.16,.325,.365,0),(.46,.300,.330,pi/8),(.692,.240,.265,pi/8)]; V=[]; F=[]
        for z,rx,ry,o in Z: V+= [(rx*1.08*math.cos(o+i*pi/4+.2),ry*1.08*math.sin(o+i*pi/4+.2),z) for i in range(8)]
        for k in range(3):
            for i in range(8):
                a,b_,c,d=k*8+i,k*8+(i+1)%8,(k+1)*8+(i+1)%8,(k+1)*8+i; F+= [(a,b_,d),(b_,c,d)] if k==1 else [(a,b_,c,d)]
        F+=[tuple(range(24,32))]; o_=mesh("gemfoot",V,F,"coalm",None); w=o_.modifiers.new("b","BEVEL"); w.width=.003; w.segments=2; w.limit_method="ANGLE"
    for q in (-1,1): group(gem_,T3(0,TY+q*.93,0,.0 if q<0 else pi/8),q)
def seat2(m="mohair"):      # an embracing back on four bronze legs
    A=np.linspace(-1.75,1.75,70); rr=[]
    for q in A:
        e=abs(q)/1.75; top=.80-.13*e**2.4; bot=.40+.0*e; th=.034; R0=.255; ring=[]
        for b in np.linspace(0,2*pi,30,endpoint=False): cb,sb=math.cos(b),math.sin(b); x=np.sign(cb)*abs(cb)**.8*th; z=(top+bot)/2+np.sign(sb)*abs(sb)**.6*(top-bot)/2; r=R0+x+.10*(z-.45); ring.append((r*math.sin(q),r*math.cos(q),z))
        rr.append(ring)
    loft("bk",rr,m,caps=True,smooth=180); lathe("st",[(.0005,.385),(.22,.385),(.248,.40),(.258,.43),(.250,.465),(.20,.485),(.0005,.492)],m,n=80,smooth=180)
    [rod((q*.17,p*.17,.40),(q*.215,p*.225,0),.013,"bronze",.008) for q in (-1,1) for p in (-1,1)]
def cloud():      # a round looped-wool seat inside a walnut frame that carries a thick curved bolster
    A=np.linspace(-1.62,1.62,90); rr=[]
    for q in A:
        e=abs(q)/1.62; k=(1-max(0,e-.90)/.10*.999)**.5 if e>.9 else 1; ring=[]
        for b in np.linspace(0,2*pi,30,endpoint=False): r=.276+.052*k*math.cos(b); z=.715-.045*e**2+.088*k*math.sin(b)*(1-.25*e); ring.append((r*math.sin(q),r*math.cos(q),z))
        rr.append(ring)
    loft("bol",rr,"boucd",caps=True,smooth=180); lathe("st",[(.0005,.375),(.205,.375),(.238,.395),(.250,.435),(.238,.478),(.195,.502),(.0005,.512)],"boucd",n=90,smooth=180); cyl(.235,.335,.380,"nutl",n=80)
    for a in (-1.40,-.52,.52,1.40):
        s_,c_=math.sin(a),math.cos(a); P=[(.300*s_,.300*c_,0),(.272*s_,.272*c_,.22),(.272*s_,.272*c_,.45),(.276*s_,.276*c_,.70)]; tube("leg",curve_even(P,.03),.0165,"nutl",n=18,up=(.3,.9,.1)); rod((.272*s_,.272*c_,.357),(.18*s_,.18*c_,.357),.014,"nutl")
def cantil():     # saddle leather on one bent line of bronze
    P=[(-.225,.20,.405),(-.225,-.215,.405),(-.225,-.245,.375),(-.225,-.245,.045),(-.225,-.215,.012),(-.225,.215,.012),(-.225,.240,.012),(-.20,.245,.012),(.20,.245,.012),(.225,.240,.012),(.225,.215,.012),(.225,-.215,.012),(.225,-.245,.045),(.225,-.245,.375),(.225,-.215,.405),(.225,.20,.405)]
    def arc(P,r=.045):      # rounded corners
        C=[np.array(p,float) for p in ((-.225,.23,.405),(-.225,-.245,.405),(-.225,-.245,.012),(-.225,.245,.012),(.225,.245,.012),(.225,-.245,.012),(.225,-.245,.405),(.225,.23,.405))]; O=[C[0]]
        for i in range(1,7):
            u=(C[i-1]-C[i]); v=(C[i+1]-C[i]); u/=np.linalg.norm(u); v/=np.linalg.norm(v); a_,b_=C[i]+u*r,C[i]+v*r
            for t in np.linspace(0,1,9): O.append((1-t)**2*a_+2*t*(1-t)*C[i]+t*t*b_)
        O.append(C[-1]); return O
    tube("frame",curve_even(arc(P),.012),.0115,"bronze",n=16,up=(.31,.2,.9))
    cushion(.47,.49,.075,"hide",T3(0,-.005,.452),.012,.026,.001,pipe=False)
    B=T3(0,.235,.70,0,pi/2-.13)
    for i in range(5): cushion(.094,.50,.058,"hide",B@T3(-.188+i*.094,0,0),.006,.020,.0006,pipe=False)
    [rod((q*.225,.23,.405),(q*.225,.262,.62),.0115,"bronze") for q in (-1,1)]; rod((-.225,.262,.62),(.225,.262,.62),.0115,"bronze")
if CH==2: boucle("boucd",(.80,.80,.80),(.46,.46,.46),190); planks("nutl",(.122,.066,.037),(.034,.0165,.009),2,.2,.34,.2)
if CH==3:
    m,b=principled("hide",**{"Base Color":(.36,.36,.36,1),"Roughness":.42,"Specular IOR Level":.45,"Coat Weight":.12,"Coat Roughness":.3}); N,L,b=nodes(m); mp=coords(N,L); a_=noise(N,L,mp.outputs[0],170,4); g_=noise(N,L,mp.outputs[0],7,5); r_=ramp(N,[(.3,(.30,)*3),(.7,(.40,)*3)]); L(g_.outputs[0],r_.inputs[0]); L(r_.outputs[0],b.inputs["Base Color"]); bump(N,L,b,a_.outputs[0],.22,.0008)
NOCH=os.environ.get('NOCH')
if NOCH: seat2=cloud=cantil=lambda: rod((0,0,-3),(0,0,-2.9),.01,'bronze')
chair={1:seat2,2:cloud,3:cantil}[CH]
if ROUND: PL=[(-pi/2+(i+.5)*pi/4) for i in range(8)]; [group(chair,T3(1.30*math.cos(a),TY+1.30*math.sin(a),0,a-pi/2+[.03,-.05,.02,-.02][i%4])) for i,a in enumerate(PL)]
elif OVAL:      # everyone faces the edge of the oval
    OS=[(q,y,.64*math.sqrt(1-(y/1.76)**2),math.atan2(y/1.76**2,.64*math.sqrt(1-(y/1.76)**2)/.64**2)) for y in (-1.27,-.43,.43,1.27) for q in (-1,1)]
    OP=lambda q,y,x,a,d: (q*(x+d*math.cos(a)),TY+y+d*math.sin(a))
    [group(chair,T3(*OP(q,y,x,a,.24),0,(a-pi/2 if q>0 else pi/2-a)+[.03,-.04,.02,-.02][i%4])) for i,(q,y,x,a) in enumerate(OS)]; group(chair,T3(.0,TY+2.05,0,.0))
else:
    for i in range(4):
        for q in (-1,1): group(chair,T3(q*.83,TY-1.29+i*.86,0,-q*pi/2+[.03,-.05,.02,-.02][i]*q))
    group(chair,T3(.02,TY+2.18,0,.0))
# on the table: bronze with candles, and settings
if ROUND:
    cyl(.25,.757,.780,"bronze",T3(0,TY),n=100); [taper(.17*math.cos(a)*k,TY+.17*math.sin(a)*k,.780,h) for a,k,h in zip(np.arange(9)*2.4,(.2,1,.75,1,.9,1,.6,1,.95),(.32,.20,.27,.17,.24,.29,.21,.15,.25))]
else: slab(.24,1.5,.757,.780,"bronze",5,T3(0,TY),.006); [taper([-.075,.05,-.01,.078,-.06,.02,-.08,.07,.0][i],TY-.62+i*.155,.780,[.24,.17,.29,.20,.32,.19,.27,.15,.23][i]) for i in range(9)]
principled("wineg",**{"Base Color":(1,1,1,1),"Roughness":.0,"Transmission Weight":1.,"IOR":1.45})
gl=None; pl=None
SET=[((.79*math.cos(a),TY+.79*math.sin(a)),(.60*math.cos(a+.30),TY+.60*math.sin(a+.30))) for a in PL] if ROUND else [(OP(q,y,x,a,-.19),OP(q,y+(.17 if y<1 else -.17),.64*math.sqrt(1-((y+(.17 if y<1 else -.17))/1.76)**2),a,-.36)) for q,y,x,a in OS] if OVAL else [((q*.40,TY-1.29+i*.86),(q*.23,TY-1.29+i*.86+.20)) for i in range(4) for q in (-1,1)]
for P_,G_ in SET:
        mt=T3(*P_,.757)
        if pl is None: pl=[lathe("pl",[(.0005,.004),(.10,.004),(.142,.014),(.143,.018),(.10,.010),(.0005,.009)],"cer",n=80,mat=mt),lathe("p2",[(.0005,.010),(.07,.010),(.100,.020),(.101,.023),(.07,.015),(.0005,.014)],"ivory",n=80,mat=mt)]
        else: [inst(o,mt) for o in pl]
        t=T3(*G_,.757)
        if gl is None: gl=lathe("gl",[(.0005,.0),(.036,.001),(.036,.003),(.005,.008),(.0036,.05),(.0040,.098),(.020,.112),(.041,.145),(.043,.175),(.034,.232),(.0332,.232),(.042,.175),(.040,.146),(.019,.1135),(.0005,.106)],"wineg",n=48,mat=t,smooth=60)
        else: inst(gl,t)
# the light over it: one bronze line, long over a long table, round over a round one
AX,AY,PW=(.72,.72,1.) if ROUND else (.46,1.35,.8)
emis("bar2",(1,.68,.38),11); th=np.linspace(0,2*pi,220,endpoint=False); OV=[(AX*np.sign(math.cos(a))*abs(math.cos(a))**PW,TY+AY*np.sign(math.sin(a))*abs(math.sin(a))**PW,1.98) for a in th]
ringl=lambda n,C,m: loft(n,[[(p[0]*(1+dx/AX),TY+(p[1]-TY)*(1+dx/AY),1.98+dz) for dx,dz in C] for p in OV],m,loop=True,smooth=30); ringl("ring",((0,0),(.012,0),(.012,.055),(0,.055)),"bronze"); ringl("ringl",((-.001,.006),(-.001,.050),(-.007,.050),(-.007,.006)),"bar2")
[rod((k_*AX*(.72 if ROUND else .957),TY+q,2.03),(k_*AX*(.72 if ROUND else .957),TY+q,CEIL),.0018,"bronze") for q in ((-.5,.5) if ROUND else (-.7,.7)) for k_ in (-1,1)]
[area(.03,.9 if not ROUND else .5,(x,TY+q,1.97),(x,TY+q,0),24,(1,.72,.44)) for x,q in (((-.6,0),(.6,0),(0,-.6)) if ROUND else ((0,-.95),(0,0),(0,.95)))]
woolrug(-1.65,1.65,-5.75,-.95)
for p,q,e,z in (((-2.2,-3.4,CEIL),(-1.0,-3.3,.5),90,60),((2.2,-3.4,CEIL),(1.0,-3.3,.5),90,60),((-1.6,-6.2,CEIL),(-.6,-4.6,.5),100,56),((1.6,-6.2,CEIL),(.6,-4.6,.5),100,56),((-1.8,-1.3,CEIL),(-1.9,.2,1.2),50,70),((1.8,-1.3,CEIL),(1.9,.2,1.2),50,70)): spot(tuple(np.array(p)-(0,0,.02)),q,e,z,.7); cyl(.035,CEIL-.012,CEIL+.01,"bronzed",T3(p[0],p[1]),e=.003,n=32)
LG('out',area(6,2.4,(X0+.4,-4,1.7),(0,-3.4,.6),55,(.74,.80,1))); area(5,1.4,(0,-9,2.6),(0,-3,.6),42,(1,.80,.62)); finish()
CAMS=dict(
 main=dict(wide=((.0,-8.6,1.42),(-.10,0,1.12),30,0,0,3.2,5.0),tall=((.0,-8.8,1.45),(-.05,0,1.20),30,0,-.05,3.2,5.0)),
 dtable=dict(wide=((-1.55,-6.75,1.35),(.05,-2.9,.66),40,.13,0,2.2,3.2),tall=((-1.15,-7.0,1.45),(.05,-2.9,.66),40,0,-.16,2.2,3.4)),
 dchair=dict(wide=((-2.75,-6.45,1.05),(-.62,-4.20,.58),44,.13,0,2.2,2.6),tall=((-2.20,-6.95,1.08),(-.66,-4.45,.55),43,0,-.16,2.2,2.6)),
 pend=dict(wide=((-1.9,-6.3,1.18),(0,-2.7,2.36),34,.13,0,2.2,3.6),tall=((-1.5,-6.7,1.18),(0,-2.7,1.95),36,0,-.16,2.2,3.8)),
 wine=dict(wide=((.55,-2.9,1.55),(-1.95,.3,1.42),36,.13,0,2.4,3.6),tall=((-.35,-3.2,1.55),(-1.45,.3,1.35),36,0,-.14,2.4,3.4)))
FAB=dict(mohair=3,boucd=7,hide=8); DOTS=dict(dtable=(0,-4.95 if not ROUND else -4.2,.76),dchair=(-.80,-4.64,.74) if not ROUND else (-1.20,-3.85,.74),pend=(-.40,-4.2,2.0),wine=(-1.75,.14,1.55))
if NOCH: CAMS=dict(study=dict(wide=((-4.2,-5.6,1.02),(0,-3.35,.50),38,0,0,8,4.6),tall=((-4.2,-5.6,1.02),(0,-3.35,.50),38,0,0,8,4.6)))
import shoot; shoot.go("dining",CAMS,FAB,DOTS)
