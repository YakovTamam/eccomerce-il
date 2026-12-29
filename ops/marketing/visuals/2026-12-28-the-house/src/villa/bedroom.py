from house import *
X0,X1=-3.9,3.6; shell(X0,X1,-9.6,.3,3.0); turnout(X0); leftglass(X0,-9.6,0,(-7.4,-4.9,-2.45,-.03)); [group(curtain,T3(X0+.22,0,0,pi/2),a,b,0,CEIL-.03,"sheerm",.05,.105,sd) for a,b,sd in ((-1.35,-.12,4),(-7.9,-6.6,7))]
box(.05,9.6,CEIL,"nutw",T3(X1,-4.8,CEIL/2),.002)
# headboard wall: walnut boards above, a long padded headboard, a marble shelf
bd=None
for i in range(int((X1-X0)/.21)+1): t=T3(X0+.105+i*.21,.03,CEIL/2+.05); bd=box(.204,.03,CEIL+.1,"nutw",t,.002) if bd is None else inst(bd,t)
box(X1-X0,.05,CEIL+.1,"soot",T3((X0+X1)/2,.08,CEIL/2),.002)
CX=.15; HB=4.3; n=18; fl=None
for i in range(n): t=T3(CX-HB/2+(i+.5)*HB/n,-.075,.62); fl=cushion(HB/n+.004,.15,1.02,"sofa",t,.010,.055,.0006,pipe=False) if fl is None else inst(fl,t)
box(HB+.04,.03,1.06,"bronzed",T3(CX,.0,.62),.003); box(HB+.10,.20,.035,"violat",T3(CX,-.075,1.155),.004); emis("cove",(1,.64,.35),4); box(HB,.012,.010,"cove",T3(CX,.008,1.178),.001); area(HB,.03,(CX,-.03,1.19),(CX,.0,3),18,(1,.68,.40))
for q in (-1,1):       # floating marble nightstands
    x=CX+q*1.58; box(.86,.44,.045,"violat",T3(x,-.38,.50),.004); box(.82,.42,.17,"nutw",T3(x,-.38,.392),.003); box(.80,.004,.004,"bronze",T3(x,-.592,.392),.001)
def bedframe():
    box(1.86,2.10,.10,"bronzed",T3(0,-1.22,.08),.004); cushion(1.95,2.08,.24,"sofa",T3(0,-1.22,.24),.006,.05,.001,pipe=False); cushion(1.90,2.06,.26,"sheet",T3(0,-1.18,.46),.010,.07,.001,pipe=False)
linen("sheet",(.76,.71,.63),420,.2); group(bedframe,T3(CX,0))
def puff(o,t): q=o.modifiers.new("t","SOLIDIFY"); q.thickness=t; q.offset=1; return o
puff(soft("dduvet","sheet",T3(CX,0,.012)),.030); soft("fold","flax",T3(CX,-.86,.655),(.96,1,.42))
for q in (-1,1):
    soft("back1" if q<0 else "back3","sheet",T3(CX+q*.49,-.33,  .82,q*.03,pi/2-.36),(.80,.92,.62)); soft("back2","flax",T3(CX+q*.47,-.55,.77,-q*.05,pi/2-.50),(.74,.80,.55))
soft("pc","wine",T3(CX,-.79,.75,.04,pi/2-.62),(1.0,.92,.9))
puff(soft("drun","mohair",T3(CX,0,.036)),.012)
# bench at the foot
slab(1.55,.46,.30,.43,"mohair",3.4,T3(CX,-2.86),.05); [slab(.30,.36,0,.30,"violat",2.6,T3(CX+q*.50,-2.86),.01) for q in (-1,1)]
# lamps: blown glass globes on bronze lines, one each side
emis("globe",(1,.68,.40),3.2); M["globe"].name="globe"
for q in (-1,1):
    x=CX+q*1.66
    for k,(dx,z,r) in enumerate(((0,1.62,.105),(.17*q,1.98,.075),(-.13*q,2.26,.058))):
        ball("glb",r,"globe",T3(x+dx,-.42,z),n=48)["lg"]="fire"; lathe("cap",[(.0005,.0),(.026,.0),(.026,.05),(.0005,.052)],"bronze",n=32,mat=T3(x+dx,-.42,z+r-.012)); rod((x+dx,-.42,z+r+.03),(x+dx,-.42,CEIL),.0018,"bronze"); point((x+dx,-.42,z-r-.03),[13,7,4][k],(1,.62,.34),r*.8,"fire")
for k,(w_,d_,h_,c) in enumerate(((.24,.17,.030,"wine"),(.21,.15,.024,"ivory"))): box(w_,d_,h_,c,T3(CX-1.72,-.40,.523+[.015,.042][k],[.2,.1][k]),.002)
vase("a","cer",T3(CX+1.78,-.36,.523),.72); branch(T3(CX+1.78,-.36,.72),41,4,.42); vase("c","bronze",T3(CX+1.45,-.44,.523),.6)
# a chair by the sea
group(barrel,T3(-2.72,-3.35,0,2.35)); soft("pc","flax",T3(-2.80,-3.24,.62,.85,pi/2-.40),(.70,.80,.85)); reading(-3.35,-2.55)
woolrug(CX-2.05,CX+2.15,-4.05,-.75)
for p,q,e,z in (((CX-.9,-3.2,CEIL),(CX-.3,-1.5,.6),120,58),((CX+.9,-3.2,CEIL),(CX+.3,-1.5,.6),120,58),((CX,-4.6,CEIL),(CX,-2.9,.4),70,46),((-2.4,-4.6,CEIL),(-2.7,-3.3,.5),85,46)): spot(tuple(np.array(p)-(0,0,.02)),q,e,z,.7); cyl(.035,CEIL-.012,CEIL+.01,"bronzed",T3(p[0],p[1]),e=.003,n=32)
LG('out',area(6,2.4,(X0+.4,-4,1.7),(0,-3.0,.6),55,(.74,.80,1))); area(5,1.4,(0,-9,2.6),(0,-3,.6),34,(1,.80,.62)); finish()
CAMS=dict(
 main=dict(wide=((2.15,-6.75,1.46),(-1.02,-.4,.98),27,0,0,3.2,5.4),tall=((2.0,-6.9,1.46),(-.42,-.4,1.15),29,0,-.05,3.2,5.6)),
 bed=dict(wide=((-1.75,-4.55,1.28),(CX+.15,-.8,.72),38,.13,0,2.2,3.4),tall=((-1.35,-4.9,1.35),(CX+.05,-.8,.75),38,0,-.16,2.2,3.7)),
 bench=dict(wide=((1.95,-4.95,1.05),(CX,-2.6,.38),42,.13,0,2.0,2.6),tall=((1.75,-5.2,1.10),(CX,-2.6,.38),42,0,-.16,2.0,2.8)),
 globes=dict(wide=((.55,-2.75,1.40),(CX+1.60,-.35,1.42),34,.13,0,2.0,2.5),tall=((.75,-3.1,1.40),(CX+1.60,-.35,1.38),36,0,-.16,2.0,2.8)),
 seachair=dict(wide=((-.95,-5.45,1.02),(-2.62,-3.2,.56),40,.13,0,2.0,2.6),tall=((-1.05,-5.8,1.05),(-2.68,-3.2,.56),40,0,-.16,2.0,2.9)))
FAB=dict(sofa=4,mohair=5); DOTS=dict(bed=(CX-.35,-1.75,.80),bench=(CX,-3.08,.40),globes=(CX+1.66,-.52,1.62),chair=(-2.62,-3.62,.46),night=(CX-1.58,-.60,.46))
import shoot; shoot.go("bedroom",CAMS,FAB,DOTS)
