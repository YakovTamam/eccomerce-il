from house import *
X0,X1=-3.9,3.6; shell(X0,X1,-9.6,.3,3.0); turnout(X0); leftglass(X0,-9.6,0,(-7.4,-4.9,-2.45,-.03)); [group(curtain,T3(X0+.22,0,0,pi/2),a,b,0,CEIL-.03,"sheerm",.05,.105,sd) for a,b,sd in ((-1.35,-.12,4),(-7.9,-6.6,7))]
box(.05,9.6,CEIL,"nutw",T3(X1,-4.8,CEIL/2),.002)
BD=int(os.environ.get("VAR","1")); DX={2:.09,3:.16,5:.14}.get(BD,0)     # which bed; how far the nightstands move out
# headboard wall: walnut boards, and the head of the chosen bed
bd=None
for i in range(int((X1-X0)/.21)+1): t=T3(X0+.105+i*.21,.03,CEIL/2+.05); bd=box(.204,.03,CEIL+.1,"nutw",t,.002) if bd is None else inst(bd,t)
box(X1-X0,.05,CEIL+.1,"soot",T3((X0+X1)/2,.08,CEIL/2),.002)
CX=.15; HB=4.3; n=18; fl=None
if BD==1:
  for i in range(n): t=T3(CX-HB/2+(i+.5)*HB/n,-.075,.62); fl=cushion(HB/n+.004,.15,1.02,"sofa",t,.010,.055,.0006,pipe=False) if fl is None else inst(fl,t);
  box(HB+.04,.03,1.06,"bronzed",T3(CX,.0,.62),.003); box(HB+.10,.20,.035,"violat",T3(CX,-.075,1.155),.004); emis("cove",(1,.64,.35),4); box(HB,.012,.010,"cove",T3(CX,.008,1.178),.001); area(HB,.03,(CX,-.03,1.19),(CX,.0,3),18,(1,.68,.40))
if BD==2:      # four slim walnut posts with bronze feet, a bronze-edged frame, and a sheer falling at each post
    planks("nutp",(.122,.066,.037),(.034,.0165,.009),2,.2,.30,.25); planks("nutq",(.122,.066,.037),(.034,.0165,.009),0,.2,.30,.25); PX,Y0,Y1,PZ=1.17,-.085,-2.53,2.42
    for q in (-1,1):
        for y in (Y0,Y1): box(.062,.062,PZ,"nutp",T3(CX+q*PX,y,PZ/2),.004); box(.066,.066,.10,"bronze",T3(CX+q*PX,y,.05),.002); box(.066,.066,.018,"bronze",T3(CX+q*PX,y,PZ-.075),.001)
        box(.050,Y0-Y1,.062,"nutp",T3(CX+q*PX,(Y0+Y1)/2,PZ-.031),.004); rod((CX+q*(PX-.045),Y0,PZ-.055),(CX+q*(PX-.045),Y1,PZ-.055),.006,"bronze")
    for y in (Y0,Y1): box(2*PX,.050,.062,"nutq",T3(CX,y,PZ-.031),.004); rod((CX-PX,y+(.045 if y==Y1 else -.045),PZ-.055),(CX+PX,y+(.045 if y==Y1 else -.045),PZ-.055),.006,"bronze")
    [box(.046,Y0-Y1,.15,"nutp",T3(CX+q*PX,(Y0+Y1)/2,.225),.004) for q in (-1,1)]; box(2*PX,.046,.15,"nutq",T3(CX,Y1,.225),.004)
    for q in (-1,1):       # gathered lengths: on the sides at the head and at the foot
        for y,l,sd in ((Y0-.05,-.40,11),(Y1+.05,.30,12)): group(curtain,T3(CX+q*(PX-.045),y,0,pi/2 if l>0 else -pi/2),.0,abs(l),0,PZ-.065,"sheerm",.032,.066,sd+q)
    for q in (-.5,.5): cushion(1.06,.115,.80,"sofa",T3(CX+q*1.075,-.085,.86),.022,.055,.001,pipe=False)       # two deep pads
    box(2.24,.035,.98,"nutq",T3(CX,-.018,.80),.004); box(2.24,.05,.022,"bronze",T3(CX,-.03,1.292),.002)
    area(4.6,.04,(CX,-.16,CEIL-.02),(CX,.02,.9),62,(1,.68,.40))
if BD==3:      # one deep curve of looped wool that wraps the bed, on a wide soft base
    A=np.linspace(-1,1,120); rr=[]
    for q in A:
        e=abs(q); W_=1.58; x=W_*np.sign(q)*(1-(1-min(1,e*1.02))**1.0)*.985; y=-.17-.52*max(0,(e-.52)/.48)**2.3; h=1.06-.30*max(0,(e-.45)/.55)**2; k=(1-max(0,(e-.93)/.07)**2*.999)**.5; ring=[]
        dy=-.52*2.3*max(0,(e-.52)/.48)**1.3/.48/W_; nx,ny=(-dy*np.sign(q),1.); nn=math.hypot(nx,ny); nx/=nn; ny/=nn
        for b in np.linspace(0,2*pi,36,endpoint=False): cb,sb=math.cos(b),math.sin(b); t=.135*k*np.sign(cb)*abs(cb)**.8; ring.append((CX+x+nx*t,y+ny*t,(h+.05)/2+np.sign(sb)*abs(sb)**.62*(h-.05)/2*(.35+.65*k)))
        rr.append(ring)
    loft("head3",rr,"sofa",caps=True,smooth=180); slab(2.56,2.56,.045,.31,"sofa",5.5,T3(CX,-1.36),.10); slab(2.30,2.30,0,.05,"bronzed",5.5,T3(CX,-1.34),.004)
    area(3.0,.03,(CX,-.03,.95),(CX,.02,3),20,(1,.68,.40)); area(4.6,.04,(CX,-.16,CEIL-.02),(CX,.02,.9),30,(1,.68,.40))
if BD==4:      # from the catalogue: linen pads on a taller saddle-leather back, straps over the top, slim black legs
    m,b=principled("tan",**{"Base Color":(.19,.115,.070,1),"Roughness":.45,"Specular IOR Level":.45,"Coat Weight":.12,"Coat Roughness":.3}); N,L,b=nodes(m); mp=coords(N,L); bump(N,L,b,noise(N,L,mp.outputs[0],170,4).outputs[0],.22,.0008)
    linen("frame4",(.80,.80,.80),300,.35)
    for q in (-1,1):
        slab(1.11,.98,0,.085,"tan",11,T3(CX+q*.557,-.012,.70,0,pi/2),.022)
        cushion(1.005,.15,.435,"frame4",T3(CX+q*.507,-.165,.885),.022,.045,.001,pipe=False); cushion(1.005,.14,.23,"frame4",T3(CX+q*.507,-.162,.555),.012,.040,.001,pipe=False)
        for x in (.22,.80): box(.045,.105,.012,"tan",T3(CX+q*x,-.055,1.192),.004); box(.045,.010,.11,"tan",T3(CX+q*x,-.104,1.145),.003)
        cushion(.085,2.42,.225,"frame4",T3(CX+q*1.085,-1.26,.285),.006,.030,.0008,pipe=False)
        for y in (-.25,-2.38): box(.16,.030,.022,"soot",T3(CX+q*1.02,y,.165),.004); rod((CX+q*1.085,y,.17),(CX+q*1.095,y-.01,0),.013,"soot",.008)
    cushion(2.255,.085,.225,"frame4",T3(CX,-2.46,.285),.006,.030,.0008,pipe=False); box(2.08,2.34,.05,"soot",T3(CX,-1.25,.25),.004)
    area(4.6,.04,(CX,-.16,CEIL-.02),(CX,.02,.9),62,(1,.68,.40))
if BD==5:      # from the catalogue: a full front pad before two wide ones, light between them, a swelling base on brass pins
    linen("frame5",(.80,.80,.80),300,.35)
    for q in (-1,1):
        slab(1.50,1.16,0,.09,"frame5",7,T3(CX+q*.752,-.012,.76,0,pi/2),.035)
        area(.05,.42,(CX+q*1.055,-.115,.72),(CX+q*1.6,-.09,.80),7,(1,.60,.26)); area(.36,.03,(CX+q*1.26,-.135,.56),(CX+q*1.26,-.10,1.2),5,(1,.60,.26))
        for y in (-.30,-2.36): rod((CX+q*1.04,y,.15),(CX+q*1.04,y,0),.009,"bronze")
    slab(2.12,.98,0,.11,"frame5",7,T3(CX,-.108,.72,0,pi/2),.040)
    rr=[]; th=np.linspace(0,2*pi,220,endpoint=False)
    for t in np.linspace(-1,1,26):      # swelling side: widest in the middle
        k=.075*(1-abs(t)**2.4); hx,hy=1.10+k,1.235+k; rr.append(np.stack([CX+hx*np.sign(np.cos(th))*np.abs(np.cos(th))**(2/9),-1.25+hy*np.sign(np.sin(th))*np.abs(np.sin(th))**(2/9),np.full(220,.275+.135*t)],1))
    rr=[rr[0]*[.0,.0,1]+[CX*1.,-1.25,0]]+rr+[(rr[-1]-[CX,-1.25,0])*[.92,.93,1]+[CX,-1.25,0]]; loft("swell",rr,"frame5",smooth=60)
    area(3.0,.03,(CX,-.03,1.36),(CX,.02,3),12,(1,.68,.40)); area(4.6,.04,(CX,-.16,CEIL-.02),(CX,.02,.9),42,(1,.68,.40))
for q in (-1,1):       # floating marble nightstands
    x=CX+q*(1.58+DX*(2 if BD==3 else 1)); box(.86,.44,.045,"violat",T3(x,-.38,.50),.004); box(.82,.42,.17,"nutw",T3(x,-.38,.392),.003); box(.80,.004,.004,"bronze",T3(x,-.592,.392),.001)
def bedframe():
    if BD>3: cushion(2.02,2.20,.34,"sheet",T3(0,-1.25,.44),.010,.07,.001,pipe=False); return
    if BD==3: cushion(1.92,2.06,.34,"sheet",T3(0,-1.18,.44),.010,.08,.001,pipe=False); return
    box(1.86,2.10,.10,"bronzed",T3(0,-1.22,.08),.004); cushion(1.95,2.08,.24,"sofa",T3(0,-1.22,.24),.006,.05,.001,pipe=False); cushion(1.90,2.06,.26,"sheet",T3(0,-1.18,.46),.010,.07,.001,pipe=False)
linen("sheet",(.76,.71,.63),420,.2); group(bedframe,T3(CX,0))
def puff(o,t): q=o.modifiers.new("t","SOLIDIFY"); q.thickness=t; q.offset=1; return o
puff(soft("dduvet"+{3:"c",4:"d",5:"d"}.get(BD,"a"),"sheet",T3(CX,0,.012)),.030); soft("fold","flax",T3(CX,-.86,.655),(.96,1,.42))
for q in (-1,1):
    soft("back1" if q<0 else "back3","sheet",T3(CX+q*.49,-.33,  .82,q*.03,pi/2-.36),(.80,.92,.62)); soft("back2","flax",T3(CX+q*.47,-.55,.77,-q*.05,pi/2-.50),(.74,.80,.55))
soft("pc","wine",T3(CX,-.79,.75,.04,pi/2-.62),(1.0,.92,.9))
puff(soft("drun"+{3:"c",4:"d",5:"d"}.get(BD,"a"),"mohair",T3(CX,0,.036)),.012)
# bench at the foot
slab(1.55,.46,.30,.43,"mohair",3.4,T3(CX,-2.86),.05); [slab(.30,.36,0,.30,"violat",2.6,T3(CX+q*.50,-2.86),.01) for q in (-1,1)]
# lamps: blown glass globes on bronze lines, one each side
emis("globe",(1,.68,.40),3.2); M["globe"].name="globe"
for q in (-1,1):
    x=CX+q*(1.66+DX)
    for k,(dx,z,r) in enumerate(((0,1.62,.105),(.17*q,1.98,.075),(-.13*q,2.26,.058))):
        ball("glb",r,"globe",T3(x+dx,-.42,z),n=48)["lg"]="fire"; lathe("cap",[(.0005,.0),(.026,.0),(.026,.05),(.0005,.052)],"bronze",n=32,mat=T3(x+dx,-.42,z+r-.012)); rod((x+dx,-.42,z+r+.03),(x+dx,-.42,CEIL),.0018,"bronze"); point((x+dx,-.42,z-r-.03),[13,7,4][k],(1,.62,.34),r*.8,"fire")
for k,(w_,d_,h_,c) in enumerate(((.24,.17,.030,"wine"),(.21,.15,.024,"ivory"))): box(w_,d_,h_,c,T3(CX-1.72-DX*(2 if BD==3 else 1),-.40,.523+[.015,.042][k],[.2,.1][k]),.002)
vase("a","cer",T3(CX+1.78+DX*(2 if BD==3 else 1),-.36,.523),.72); branch(T3(CX+1.78+DX*(2 if BD==3 else 1),-.36,.72),41,4,.42); vase("c","bronze",T3(CX+{1:1.45,2:1.60,3:1.72,4:1.45,5:1.62}[BD],-.44,.523),.6)
# a chair by the sea
group(barrel,T3(-2.72,-3.35,0,2.35)); soft("pc","flax",T3(-2.80,-3.24,.62,.85,pi/2-.40),(.70,.80,.85)); reading(-3.35,-2.55)
woolrug(CX-2.05,CX+2.15,-4.05,-.75)
for p,q,e,z in (((CX-.9,-3.2,CEIL),(CX-.3,-1.5,.6),120,58),((CX+.9,-3.2,CEIL),(CX+.3,-1.5,.6),120,58),((CX,-4.6,CEIL),(CX,-2.9,.4),70,46),((-2.4,-4.6,CEIL),(-2.7,-3.3,.5),85,46)): spot(tuple(np.array(p)-(0,0,.02)),q,e,z,.7); cyl(.035,CEIL-.012,CEIL+.01,"bronzed",T3(p[0],p[1]),e=.003,n=32)
LG('out',area(6,2.4,(X0+.4,-4,1.7),(0,-3.0,.6),55,(.74,.80,1))); area(5,1.4,(0,-9,2.6),(0,-3,.6),34,(1,.80,.62)); finish()
CAMS=dict(
 main=dict(wide=((2.15,-6.75,1.46),(-1.02,-.4,.98),27,0,0,3.2,5.4),tall=((2.0,-6.9,1.46),(-.42,-.4,1.15),29,0,-.05,3.2,5.6)),
 bed=dict(wide=((-.70,-5.15,1.34),(CX+.02,-1.0,.80),33,.13,0,2.2,3.7),tall=((-.55,-5.75,1.42),(CX+.0,-1.0,.86),37,0,-.16,2.2,4.3)),
 bench=dict(wide=((1.95,-4.95,1.05),(CX,-2.6,.38),42,.13,0,2.0,2.6),tall=((1.75,-5.2,1.10),(CX,-2.6,.38),42,0,-.16,2.0,2.8)),
 globes=dict(wide=((.55,-2.75,1.40),(CX+1.60,-.35,1.42),34,.13,0,2.0,2.5),tall=((.75,-3.1,1.40),(CX+1.60,-.35,1.38),36,0,-.16,2.0,2.8)),
 seachair=dict(wide=((-1.25,-5.55,1.02),(-2.70,-3.2,.56),40,.13,0,2.0,2.6),tall=((-1.05,-5.8,1.05),(-2.68,-3.2,.56),40,0,-.16,2.0,2.9)))
FAB=dict(sofa={2:9,3:10}.get(BD,4),frame4=11,frame5=4,mohair=5); DOTS=dict(bed=(CX-.35,-1.75,.80),bench=(CX,-3.08,.40),globes=(CX+1.66,-.52,1.62),chair=(-2.62,-3.62,.46),night=(CX-1.58,-.60,.46))
import shoot; shoot.go("bedroom",CAMS,FAB,DOTS)
