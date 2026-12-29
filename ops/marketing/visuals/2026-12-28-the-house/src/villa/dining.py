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
# table: a long walnut blade on two marble drums
TY=-3.35; box(4.6,.0,.0,"soot",T3(0,0,-5),.0) if 0 else None
planks("nutt",(.115,.052,.026),(.034,.015,.008),1,.2,.26,.30); T=slab(1.16,3.6,.715,.755,"nutt",4.2,T3(0,TY),.018); [slab(.62,.50,0,.715,"violat",2.6,T3(0,TY+q),.012) for q in (-1.0,1.0)]
def seat2(m="mohair"):      # an embracing back on four bronze legs
    A=np.linspace(-1.75,1.75,70); rr=[]
    for q in A:
        e=abs(q)/1.75; top=.80-.13*e**2.4; bot=.40+.0*e; th=.034; R0=.255; ring=[]
        for b in np.linspace(0,2*pi,30,endpoint=False): cb,sb=math.cos(b),math.sin(b); x=np.sign(cb)*abs(cb)**.8*th; z=(top+bot)/2+np.sign(sb)*abs(sb)**.6*(top-bot)/2; r=R0+x+.10*(z-.45); ring.append((r*math.sin(q),r*math.cos(q),z))
        rr.append(ring)
    loft("bk",rr,m,caps=True,smooth=180); lathe("st",[(.0005,.385),(.22,.385),(.248,.40),(.258,.43),(.250,.465),(.20,.485),(.0005,.492)],m,n=80,smooth=180)
    [rod((q*.17,p*.17,.40),(q*.215,p*.225,0),.013,"bronze",.008) for q in (-1,1) for p in (-1,1)]
for i in range(4):
    for q in (-1,1): group(seat2,T3(q*.83,TY-1.29+i*.86,0,-q*pi/2+[.03,-.05,.02,-.02][i]*q))
group(seat2,T3(.02,TY+2.18,0,.0))
# on the table: a bronze trough of candles and settings
slab(.24,1.5,.757,.780,"bronze",5,T3(0,TY),.006); [taper([-.075,.05,-.01,.078,-.06,.02,-.08,.07,.0][i],TY-.62+i*.155,.780,[.24,.17,.29,.20,.32,.19,.27,.15,.23][i]) for i in range(9)]
principled("wineg",**{"Base Color":(1,1,1,1),"Roughness":.0,"Transmission Weight":1.,"IOR":1.45})
gl=None; pl=None
for i in range(4):
    for q in (-1,1):
        mt=T3(q*.40,TY-1.29+i*.86,.757)
        if pl is None: pl=[lathe("pl",[(.0005,.004),(.10,.004),(.142,.014),(.143,.018),(.10,.010),(.0005,.009)],"cer",n=80,mat=mt),lathe("p2",[(.0005,.010),(.07,.010),(.100,.020),(.101,.023),(.07,.015),(.0005,.014)],"ivory",n=80,mat=mt)]
        else: [inst(o,mt) for o in pl]
        t=T3(q*.23,TY-1.29+i*.86+.20,.757)
        if gl is None: gl=lathe("gl",[(.0005,.0),(.036,.001),(.036,.003),(.005,.008),(.0036,.05),(.0040,.098),(.020,.112),(.041,.145),(.043,.175),(.034,.232),(.0332,.232),(.042,.175),(.040,.146),(.019,.1135),(.0005,.106)],"wineg",n=48,mat=t,smooth=60)
        else: inst(gl,t)
# the light over it: one long bronze blade
emis("bar2",(1,.68,.38),11); th=np.linspace(0,2*pi,220,endpoint=False); OV=[(.46*np.sign(math.cos(a))*abs(math.cos(a))**.8,TY+1.35*np.sign(math.sin(a))*abs(math.sin(a))**.8,1.98) for a in th]
loft("ring",[[(p[0]*(1+dx/.46),TY+(p[1]-TY)*(1+dx/1.35),1.98+dz) for dx,dz in ((0,0),(.012,0),(.012,.055),(0,.055))] for p in OV],"bronze",loop=True,smooth=30); loft("ringl",[[(p[0]*(1+dx/.46),TY+(p[1]-TY)*(1+dx/1.35),1.98+dz) for dx,dz in ((-.001,.006),(-.001,.050),(-.007,.050),(-.007,.006))] for p in OV],"bar2",loop=True,smooth=30); [rod((k_*.44,TY+q,2.03),(k_*.44,TY+q,CEIL),.0018,"bronze") for q in (-.7,.7) for k_ in (-1,1)]; [area(.03,.9,(0,TY+q,1.97),(0,TY+q,0),24,(1,.72,.44)) for q in (-.95,0,.95)]
woolrug(-1.65,1.65,-5.75,-.95)
for p,q,e,z in (((-2.2,-3.4,CEIL),(-1.0,-3.3,.5),90,60),((2.2,-3.4,CEIL),(1.0,-3.3,.5),90,60),((-1.6,-6.2,CEIL),(-.6,-4.6,.5),100,56),((1.6,-6.2,CEIL),(.6,-4.6,.5),100,56),((-1.8,-1.3,CEIL),(-1.9,.2,1.2),50,70),((1.8,-1.3,CEIL),(1.9,.2,1.2),50,70)): spot(tuple(np.array(p)-(0,0,.02)),q,e,z,.7); cyl(.035,CEIL-.012,CEIL+.01,"bronzed",T3(p[0],p[1]),e=.003,n=32)
LG('out',area(6,2.4,(X0+.4,-4,1.7),(0,-3.4,.6),55,(.74,.80,1))); area(5,1.4,(0,-9,2.6),(0,-3,.6),42,(1,.80,.62)); finish()
CAMS=dict(
 main=dict(wide=((.0,-8.6,1.42),(-.10,0,1.12),30,0,0,3.2,5.0),tall=((.0,-8.8,1.45),(-.05,0,1.20),30,0,-.05,3.2,5.0)),
 dtable=dict(wide=((-1.55,-6.75,1.35),(.05,-2.9,.66),40,.13,0,2.2,3.2),tall=((-1.15,-7.0,1.45),(.05,-2.9,.66),40,0,-.16,2.2,3.4)),
 dchair=dict(wide=((-2.75,-5.95,1.02),(-.62,-4.10,.55),44,.13,0,2.0,2.4),tall=((-2.65,-6.2,1.05),(-.66,-4.10,.52),44,0,-.16,2.0,2.5)),
 pend=dict(wide=((-1.9,-6.3,1.18),(0,-2.7,1.55),34,.13,0,2.2,3.6),tall=((-1.5,-6.7,1.18),(0,-2.7,1.45),36,0,-.14,2.2,3.8)),
 wine=dict(wide=((.55,-2.9,1.55),(-1.95,.3,1.42),36,.13,0,2.4,3.6),tall=((-.35,-3.2,1.55),(-1.45,.3,1.35),36,0,-.14,2.4,3.4)))
FAB=dict(mohair=3); DOTS=dict(dtable=(0,-4.95,.76),dchair=(-.80,-4.64,.74),pend=(-.40,-4.2,2.0),wine=(-1.75,.14,1.55))
import shoot; shoot.go("dining",CAMS,FAB,DOTS)
