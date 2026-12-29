from house import *
import house
X0,X1=-3.6,3.9; shell(X0,X1,-9.6,.35,0); grid("nutc",X1,X1+2.6,-9.6,.35,CEIL+.03,.225,3.2,.006,.03); box(3,10.5,.05,"soot",T3(X1+1.5,-4.8,CEIL+.09),.002); grid("lime",X1,X1+3.6,-9.6,.35,0,1.2,2.4); group(outside,T3(X1,0,0,-pi/2)); leftglass(X1,-9.6,0,(-7.4,-4.9,-2.45,-.03)); [group(curtain,T3(X1-.22,0,0,pi/2),a,b,0,CEIL-.03,"sheerm",.05,.105,sd) for a,b,sd in ((-1.30,-.45,4),(-8.2,-7.0,7))]
box(.05,9.6,CEIL,"nutw",T3(X0,-4.8,CEIL/2),.002); box(X1-X0+.6,.04,CEIL+.1,"nutw",T3((X0+X1)/2,.33,CEIL/2),.002)
# chimney breast: one marble block, a tall square fire
CX=.05; BW=1.90; D=-.10; FX0,FX1,FZ0,FZ1=CX-.52,CX+.52,.42,1.16; house.FZ0=FZ0; WY=D
def sl(x0,x1,z0,z1): box(x1-x0-.002,.05,z1-z0-.002,"viola",T3((x0+x1)/2,WY+.025,(z0+z1)/2),.0015)
sl(CX-BW/2,CX+BW/2,FZ1,CEIL+.1); sl(CX-BW/2,FX0,0,FZ1); sl(FX1,CX+BW/2,0,FZ1); sl(FX0,FX1,0,FZ0); [box(.05,.45,CEIL+.1,"viola",T3(CX+q*(BW/2-.025),WY+.25,CEIL/2),.0015) for q in (-1,1)]
for a in ((1.04,.02,.74,CX,WY+.42,.79),(1.04,.42,.02,CX,WY+.23,FZ0-.01),(1.04,.42,.02,CX,WY+.23,FZ1+.01),(.02,.42,.74,FX0-.01,WY+.23,.79),(.02,.42,.74,FX1+.01,WY+.23,.79)): box(*a[:3],"soot",T3(*a[3:]),.002)
[box(*q[:3],"bronze",T3(*q[3:]),.002) for q in ((1.07,.03,.016,CX,WY-.002,FZ0),(1.07,.03,.016,CX,WY-.002,FZ1),(.016,.03,.74,FX0,WY-.002,.79),(.016,.03,.74,FX1,WY-.002,.79))]; box(BW+.10,.46,.09,"violat",T3(CX,WY-.22,.045),.004)
R=np.random.default_rng(8); i=0
for x in np.arange(FX0+.14,FX1-.12,.026): i+=1; k=1-abs((x-CX)/.52)**2; flame(x+R.uniform(-.02,.02),WY+.21+R.uniform(-.09,.09),R.uniform(.16,.46)*(.45+.65*k),R.uniform(.05,.12),i)
lg=None
for k,(x,y,z,a,b_) in enumerate(((CX-.05,.05,.05,.12,0),(CX+.08,.13,.055,-.2,.0),(CX,.09,.13,.55,.06))): cyl(.045,-.34,.34,"bark",T3(x,WY+.06+y,FZ0+z,a,pi/2+b_,0)@Matrix.Rotation(pi/2,4,"Y"),.040,.006)
for x in (CX-.3,CX,CX+.3): LG('fire',area(.30,.36,(x,WY+.10,FZ0+.28),(x,WY-2,FZ0-.05),9,(1,.42,.13)))
emis("cove",(1,.64,.35),4); box(BW-.1,.02,.012,"cove",T3(CX,WY-.08,CEIL+.02),.001); area(BW-.1,.05,(CX,WY-.10,CEIL-.01),(CX,WY,0),11,(1,.68,.40))
# shelves: bronze uprights, walnut boards, a line of light under each
emis("sled",(1,.66,.36),5); Z=[.42,.80,1.18,1.56,1.94,2.32,2.70]
cols=((.13,.030,.032),(.055,.045,.038),(.30,.23,.15),(.52,.45,.35),(.09,.10,.065),(.045,.05,.06),(.24,.12,.055),(.42,.36,.28))
for k,c in enumerate(cols): m,b=principled(f"bk{k}",**{"Base Color":(*c,1),"Roughness":.62,"Specular IOR Level":.3})
BK={}
def book(t,h,d,c,mt):
    k=(round(t,3),round(h,2),c)
    if k in BK: inst(BK[k],mt)
    else: BK[k]=box(k[0],d,k[1],f"bk{c}",mt,.003)
    if k[0]>.024 and R.random()<.5:
        for z in (.30,.36): 
            if ("b",k[0]) in BK: inst(BK["b",k[0]],mt@T3(0,-d/2-.0004,k[1]*z))
            else: BK["b",k[0]]=box(k[0]*.96,.0012,.004,"bronze",mt@T3(0,-d/2-.0004,k[1]*z),.0003)
def case(x0,x1,seed):
    w=x1-x0; c=(x0+x1)/2; n=3; b=w/n; box(w,.44,.36,"nutw",T3(c,.10,.20),.003); [box(b-.006,.012,.33,"nutw",T3(x0+(i+.5)*b,-.126,.20),.002) for i in range(n)]
    [box(.018,.36,CEIL-.38,"bronzed",T3(x0+i*b,.14,.38+(CEIL-.38)/2),.002) for i in range(n+1)]
    for z in Z: box(w,.36,.030,"nutc",T3(c,.14,z-.015),.003); box(w-.02,.008,.005,"sled",T3(c,.29,z-.034),.001) if z>.5 else None
    for z in Z[1:]+[CEIL]: area(w-.05,.03,(c,.02,z-.040),(c,.22,z-.5),2.6,(1,.70,.42))
    for i in range(n):
        for z in Z:
            x=x0+i*b+.016; e=x0+(i+1)*b-.016; k=R.random(); H=.30 if z<2.6 else .24
            if k<.16: vase("a" if k<.08 else "b",["cer","bronze","ivory"][int(R.integers(0,3))],T3((x+e)/2,.10,z),.68); continue
            if k<.26: [box(R.uniform(.22,.28),.20,.034,f"bk{int(R.integers(0,8))}",T3((x+e)/2-.05,.10,z+.017+.035*q,R.uniform(-.06,.06)),.003) for q in range(4)]; continue
            end=e-(R.uniform(.05,.22) if R.random()<.6 else 0); g_=int(R.integers(0,8))
            while x<end-.045:
                if R.random()<.28: g_=int(R.integers(0,8))
                t=float(R.choice([.018,.022,.027,.032,.038])); h=float(R.choice([.20,.22,.24,.26])); book(t,min(h,H),.17,g_,T3(x+t/2,.09,z+min(h,H)/2,0,0,0)); x+=t+.0012
            if end<e-.04: t=.028; mt=T3(x+.035,.09,z+.118)@Matrix.Rotation(-.18,4,"Y"); book(t,.24,.17,g_,mt)
case(X0+.05,CX-BW/2-.02,1); case(CX+BW/2+.02,X1-.42,2)
rod((X0+.05,-.10,2.52),(CX-BW/2,-.10,2.52),.010,"bronze"); LX=-2.55       # ladder on a bronze rail
for q in (-.21,.21): rod((LX+q,-.12,2.56),(LX+q,-.78,.02),.014,"nutw"); ball("wh",.028,"bronze",T3(LX+q,-.78,.028),n=20)
for k in range(8): t=(k+.7)/8.4; z=2.56-2.54*t; y=-.12-.66*t; box(.42,.075,.022,"nutc",T3(LX,y,z),.003)
def lounge(m="mohair"):       # walnut shell, loose feather cushions
    for q in (-1,1):
        P=[(q*.43,y,z) for y,z in ((-.44,.10),(-.46,.30),(-.43,.50),(-.36,.555),(.10,.60),(.36,.70),(.43,.72),(.44,.50),(.40,.12))]; V=[]
        o=mesh("side",[(x-q*.0,y,z) for x,y,z in P]+[(x-q*.045,y,z) for x,y,z in P],[tuple(range(9)),tuple(range(17,8,-1))]+[(i,(i+1)%9,9+(i+1)%9,9+i) for i in range(9)],"nutc",30); bv=o.modifiers.new("b","BEVEL"); bv.width=.008; bv.segments=3; bv.limit_method="ANGLE"
        [box(.05,.05,.10,"bronze",T3(q*.41,y,.05),.004) for y in (-.36,.36)]
    box(.78,.80,.05,"nutc",T3(0,-.02,.20),.006); box(.78,.045,.50,"nutc",T3(0,.38,.46,0,-.14),.006)
    soft("seat",m,T3(0,-.06,.335),(.70,.93,.62)); soft("back1",m,T3(0,.20,.61,0,pi/2-.26),(.74,.80,.62)); soft("pc","flax",T3(.02,.06,.555,.05,pi/2-.45),(.72,.70,.8))
def ottoman(m="mohair"): soft("seat2",m,T3(0,0,.315),(.58,.58,.62)); box(.60,.46,.05,"nutc",T3(0,0,.20),.006); [box(.045,.045,.18,"bronze",T3(q*.25,p*.18,.09),.004) for q in (-1,1) for p in (-1,1)]
group(lounge,T3(-1.35,-2.75,.02,1.02)); group(lounge,T3(1.50,-2.60,.02,-.98)); group(ottoman,T3(-.52,-3.22,.02,1.02))
cyl(.24,0,.46,"violat",T3(-1.72,-1.80,.02),e=.012,n=96); cyl(.24,0,.46,"violat",T3(1.80,-1.70,.02),e=.012,n=96); reading(2.35,-1.85)
for k,(w_,d_,h_,c) in enumerate(((.24,.17,.030,"bk0"),(.21,.15,.024,"ivory"))): box(w_,d_,h_,c,T3(-1.72,-1.82,.485+[.015,.042][k],[.5,.3][k]),.002)
principled("whisky",**{"Base Color":(.75,.26,.04,1),"Roughness":.0,"Transmission Weight":1.,"IOR":1.36}); principled("crystal",**{"Base Color":(1,1,1,1),"Roughness":.0,"Transmission Weight":1.,"IOR":1.5}); lathe("tum",[(.0005,0),(.034,.0),(.038,.01),(.041,.092),(.0385,.092),(.0355,.016),(.0005,.014)],"crystal",n=48,mat=T3(1.72,-1.80,.485),smooth=40); cyl(.0350,.0165,.045,"whisky",T3(1.72,-1.80,.485),.0365,.001)
woolrug(-2.45,2.55,-4.15,-.95)
for p,q,e,z in (((-1.9,-4.6,CEIL),(-1.2,-2.8,.5),120,46),((1.9,-4.6,CEIL),(1.4,-2.7,.5),120,46),((-2.2,-2.0,CEIL),(-2.3,.1,1.3),70,80),((2.0,-2.0,CEIL),(2.1,.1,1.3),70,80),((0,-4.2,CEIL),(-.4,-3.0,.3),50,44)): spot(tuple(np.array(p)-(0,0,.02)),q,e,z,.7); cyl(.035,CEIL-.012,CEIL+.01,"bronzed",T3(p[0],p[1]),e=.003,n=32)
LG('out',area(6,2.4,(X1-.4,-4,1.7),(0,-3.0,.6),55,(.74,.80,1))); area(5,1.4,(0,-9,2.6),(0,-3,.6),38,(1,.80,.62)); finish()
CAMS=dict(
 main=dict(wide=((-1.35,-7.15,1.40),(.62,0,1.22),28,0,0,3.2,4.9),tall=((-.30,-7.7,1.42),(-.10,0,1.30),31,0,-.05,3.2,5.2)),
 lounge=dict(wide=((.75,-5.15,1.08),(-1.32,-2.60,.52),44,.13,0,2.0,3.2),tall=((.70,-5.45,1.10),(-1.22,-2.60,.50),42,0,-.16,2.0,3.4)),
 shelf=dict(wide=((.05,-3.55,1.55),(-2.25,.2,1.50),34,.13,0,2.4,4.0),tall=((-.85,-3.75,1.55),(-2.25,.2,1.50),36,0,-.14,2.4,4.0)),
 drum=dict(wide=((-3.05,-3.35,1.10),(-1.66,-1.72,.46),40,.13,0,2.0,2.2),tall=((-3.0,-3.55,1.12),(-1.70,-1.74,.44),40,0,-.16,2.0,2.4)))
FAB=dict(mohair=6); DOTS=dict(lounge=(-1.28,-2.98,.50),ottoman=(-.50,-3.40,.38),shelf=(-2.0,-.12,1.62),drum=(-1.72,-1.98,.44),lamp=(2.55,-1.95,1.60))
import shoot; shoot.go("library",CAMS,FAB,DOTS)
