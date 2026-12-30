from lib import *
LQ=1.36/1.5; AR=1/1.5
def fit(a,t,font,size,x,y,fill,w,anchor="mm"):   # text squeezed to a measured width
    f=ImageFont.truetype(F(font),1000); cap=-f.getbbox("H",anchor="ls")[1]; n=f.getlength(t)/cap*size; return a.text(t,font,size,x,y,fill,anchor,sx=w/n) if .9<w/n<1.12 else a.text(t,font,size,x,y,fill,anchor,track=(w-n)/max(1,len(t)-1))
def closed(R,zc0=0.,zc1=0.,k=6):   # close both ends with shrinking rings so that nothing pinches
    a,b=R[0],R[-1]; A=[]; B=[]
    for j in range(1,k+1):
        s=1-j/k*.985; A.append(np.column_stack([a[:,:2]*s,a[:,2]+zc0*(1-s*s)])); B.append(np.column_stack([b[:,:2]*s,b[:,2]+zc1*(1-s*s)]))
    return A[::-1]+R+B
def gold(name="gold",rough=.16,c=(1.0,.72,.33),**k): return pbr(name,c,rough,1,**k)
def chanel():
    g=glass("g",1.5,shade=(.93,.90,.84),wave=.004)
    prof=[(0,.30),(.05,.12),(.14,.02),(.3,0)]+[(z,.055*math.sin(math.pi*min(1,z/8.3))) for z in(.8,2,3.5,5,6.5,7.6)]+[(8.25,.01)]+[(8.25+.62*math.sin(t),.55*(1-math.cos(t))) for t in np.linspace(.2,math.pi/2,8)]
    R=[ring(cham(7.2-2*i,2.95-2*i*.8,.46,.22),z) for z,i in prof]; mesh("body",*loft(R),g,28)
    lq=glass("lq",LQ,absorb=(.012,.235,1.6),shade=(1.,.88,.55)); R=[]
    for z,i in [(.86,.42),(.92,.2),(1.02,.07),(1.2,0),(3,.0),(5,0),(7,0),(7.75,.02)]+[(7.75+.5*math.sin(t),.45*(1-math.cos(t))) for t in np.linspace(.3,math.pi/2,6)]:
        P=cham(6.72-2*i,2.15-2*i*.8,.36,.22); w=np.clip(1.6-z,0,1)*.30; R.append(ring(P,z+w*(1-(P[:,0]/3.4)**2)))
    mesh("liquid",*loft(closed(R,.0,0.)),lq,35)
    au=gold(rough=.13); wh=pbr("white",.82,.25,coat=.5); pl=pbr("pump",(.85,.66,.36),.3,1)
    lathe("bandA",[(1.17,8.84),(1.20,8.87),(1.20,8.98),(1.17,9.0)],au); lathe("bandB",[(1.165,9.0),(1.165,9.60)],wh); lathe("bandC",[(1.17,9.60),(1.20,9.62),(1.20,9.74),(1.15,9.78)],au)
    a=Art(.62,.62,(20,20,20,0)); d,k=a.d,a.k
    d.ellipse((.03*k,.03*k,.59*k,.59*k),outline=(20,20,20,255),width=int(.022*k))
    for x,s,e in((.255,225,495),(.365,45,315)): d.arc(((x-.105)*k,.205*k,(x+.105)*k,.415*k),s,e,fill=(20,20,20,255),width=int(.034*k))
    patch("cc",-.31,.31,9.0,9.6,lambda x,z:-math.sqrt(1.172**2-x*x),printed("cc",a.arr(),.4))
    fr=glass("gc",1.5,.06,shade=(.95,.95,.95)); lathe("collar",[(1.0,9.79),(1.34,9.82),(1.46,9.93),(1.47,10.1),(1.40,10.27),(1.18,10.38),(.95,10.40)],fr); lathe("neck",[(.70,9.78),(.70,10.4),(.72,10.55),(.66,10.62),(.66,10.98),(.60,11.03)],au)
    # stopper: cut like a stone, hollow for the spray head
    R=[]
    for y,w,h,c in((-1.22,3.55,1.02,.30),(-1.20,3.63,1.10,.32),(-.66,4.60,1.86,.50),(-.60,4.63,1.90,.50),(.60,4.63,1.90,.50),(.66,4.60,1.86,.50),(1.20,3.63,1.10,.32),(1.22,3.55,1.02,.30)):
        P=cham(w,h,c,.05,3); R.append(np.column_stack([P[:,0],np.full(len(P),y),P[:,1]+11.52]))
    V,Fc=loft(R); mesh("stopper",V,[f[::-1] for f in Fc],g,14)
    lathe("dome",[(.02,10.60),(.90,10.60),(.96,10.66),(.96,11.35)]+[(.96*math.cos(t),11.35+.62*math.sin(t)) for t in np.linspace(.15,1.55,10)],glass("air",AR,shade=(1,1,1)))
    lathe("pump",[(.30,7.55),(.42,7.60),(.42,7.95),(.55,8.0),(.55,8.6)],pl); lathe("p2",[(.12,7.1),(.2,7.15),(.2,7.6)],pbr("pw",(.8,.6,.3),.4)); tube("dip",smooth([(0,0,7.2),(.15,0,5.5),(.9,.1,3.4),(2.2,.15,1.5),(2.55,.2,1.15)]),.13,glass("tube",1.12,.05,shade=(.9,.7,.3)))
    a=Art(3.32,3.32,(250,249,245)); K=(14,13,13); fit(a,"N°5","jost-600",.33,1.66,.63,K,.92); fit(a,"CHANEL","jost-700",.45,1.66,1.38,K,2.84); fit(a,"PARIS","jost-500",.18,1.66,1.93,K,.96); fit(a,"EAU DE PARFUM","jost-500",.20,1.66,2.68,K,2.86)
    im=np.asarray(a.im.convert("RGB")); lab=printed("lab",im,.55,spec=.35,bump=(40,.25,.004)); o=patch("label",-1.66,1.66,3.82,7.14,lambda x,z:-1.462,lab,2,2)
    return 1.0,12.45
def sauvage():
    g=glass("g",1.5,shade=(.80,.84,.92),wave=.003); r=3.03
    lathe("body",[(2.55,.0),(2.75,.03),(2.93,.13),(3.01,.30),(r,.5),(r,9.55)]+[(r-.42*(1-math.cos(t)),9.55+.42*math.sin(t)) for t in np.linspace(.2,math.pi/2,8)]+[(1.6,10.0)],g,160,30)
    q=N("paint"); b=q.add("BsdfPrincipled"); tc=q.add("NewGeometry"); sp=q.add("SeparateXYZ"); q.ln(tc.outputs["Position"],sp.inputs[0]); mr=q.add("MapRange"); mr.inputs[1].default_value=1.2*.92; mr.inputs[2].default_value=9.8*.92; q.ln(sp.outputs[2],mr.inputs[0])
    cr=q.add("ValToRGB"); e=cr.color_ramp; e.interpolation="EASE"; e.elements[0].position=0; e.elements[0].color=(.34,.48,.66,1); e.elements[1].position=.62; e.elements[1].color=(.0022,.0032,.0075,1); x=e.elements.new(.22); x.color=(.085,.14,.25,1); x=e.elements.new(.42); x.color=(.007,.012,.030,1); q.ln(mr.outputs[0],cr.inputs[0]); q.ln(cr.outputs[0],b.inputs["Base Color"]); I(b,"Roughness",.25); I(b,"Specular IOR Level",.4)
    gl=q.add("BsdfGlass"); I(gl,"IOR",LQ); I(gl,"Color",(.55,.70,.92)); op=q.add("ValToRGB"); op.color_ramp.interpolation="EASE"; op.color_ramp.elements[0].color=(.30,.30,.30,1); op.color_ramp.elements[1].position=.36; op.color_ramp.elements[1].color=(1,1,1,1); q.ln(mr.outputs[0],op.inputs[0]); mx=q.add("MixShader"); q.ln(op.outputs[0],mx.inputs[0]); q.ln(gl.outputs[0],mx.inputs[1]); q.ln(b.outputs[0],mx.inputs[2]); q.ln(mx.outputs[0],q.o.inputs[0])
    lathe("inner",[(.02,1.62),(1.2,1.60),(2.2,1.64),(2.5,1.72),(2.66,1.86),(2.73,2.06),(2.74,2.3),(2.74,9.3),(2.6,9.6),(2.2,9.72),(.02,9.72)],q.m,160,40)
    bk=pbr("cap",.0035,.045,coat=1,spec=.6); P=[(1.66,10.02),(1.76,10.06)]; rc=1.78
    for z0,z1 in((10.06,10.95),(11.10,11.88),(12.03,12.81),(12.96,13.80)): P+=[(rc-.13,z0),(rc-.02,z0+.012),(rc,z0+.04),(rc,z1-.04),(rc-.02,z1-.012),(rc-.13,z1)]
    P=P[2:-1]+[(rc-.05,13.83),(rc-.14,13.93),(rc-.3,13.96),(.02,13.96)]; lathe("cap",[(1.62,10.0)]+P,bk,160,30)
    lathe("ring",[(1.70,9.97),(1.72,9.99),(1.72,10.06),(1.6,10.07)],pbr("sil",.6,.2,1))
    a=Art(5.2,8.2,(236,238,242,0)); C=(236,238,242,255); fit(a,"SAUVAGE","eb-garamond-500",.69,2.6,1.15,C,4.42); x=1.62; a.text("D","sorts-mill-goudy-400",.86,x,6.75,C,"ls"); a.text("ior","sorts-mill-goudy-400",.76,x+1.0,6.75,C,"ls")
    m=printed("print",a.arr(),.35,.0); w=2.6; rr=r+.006; n=60; X=[rr*math.sin(t) for t in np.linspace(-w/rr,w/rr,n)]; zb,zt=.62,8.82
    V=[(x,-math.sqrt(rr*rr-x*x),z) for z in(zb,zt) for x in X]; uv=[(i/(n-1),j) for j in(0,1) for i in range(n)]; mesh("print",V,[(i,i+1,n+i+1,n+i) for i in range(n-1)],m,180,uv)
    return .92,13.96
def rouge():
    g=glass("g",1.52,absorb=(.16,2.3,2.0),shade=(.62,.02,.02),wave=.004); R=[]
    for z,w,d,c in((0,4.75,2.9,.35),(.03,4.85,2.98,.37),(.55,6.58,4.12,.54),(.62,6.63,4.18,.56),(6.70,6.63,4.18,.56),(6.77,6.58,4.12,.55),(7.38,3.95,3.35,.5),(7.42,3.80,3.25,.5)): R.append(ring(cham(w,d,c,.07,4),z))
    mesh("body",*loft(R),g,16)
    lq=glass("lq",1.36/1.52,absorb=(.04,.8,.9),shade=(.9,.2,.15)); R=[]
    for z,i in((1.02,.5),(1.08,.24),(1.22,.08),(1.45,0),(5.7,0),(5.95,.1),(6.15,.35),(6.25,.8)): P=cham(5.35-2*i,2.9-1.5*i,.7,.5,8); R.append(ring(P,z+.16*(1-(P[:,0]/2.7)**2)*(z<2)))
    mesh("liquid",*loft(closed(R)),lq,40)
    au=gold(rough=.10,c=(1.,.70,.31)); sa=gold("gold2",.20,(1.,.72,.34)); lathe("collar",[(1.66,7.41),(1.68,7.46),(1.63,7.50),(1.62,7.52),(1.62,8.78)],au,128)
    R=[ring(rrect(3.72-2*i,3.72-2*i,.30-min(i,.2)),z) for z,i in((8.74,.10),(8.76,.03),(8.81,0),(10.80,0),(10.86,.02),(10.90,.07),(10.915,.16))]; mesh("cap",*loft(R),sa,35)
    a=Art(4.58,4.57,(236,190,106)); C=(92,34,30); L="libre-bodoni-500"
    fit(a,"Maison",L,.315,.36,.58,C,1.36,"ls"); fit(a,"Francis Kurkdjian",L,.315,.36,1.02,C,3.42,"ls"); fit(a,"Paris",L,.315,.36,1.46,C,.95,"ls"); 
    for dx in(-.008,0,.008): a.text("Baccarat","petit-formal-script-400",.35,4.24+dx,2.52,C,"rs")
    sw=smooth([(2.32,2.24,0),(2.26,2.44,0),(2.10,2.66,0),(1.92,2.72,0),(1.86,2.62,0)],60); a.d.line([(x*a.k,y*a.k) for x,y,_ in sw],fill=C,width=int(.028*a.k),joint="curve")
    fit(a,"Rouge 540",L,.315,4.30,2.96,C,2.0,"rs"); fit(a,"Extrait de parfum",L,.26,2.29,4.17,C,2.62,"ms")
    im=np.asarray(a.im.convert("RGB")); ink=np.asarray(a.im.convert("L")); q=N("lab"); b=q.add("BsdfPrincipled"); t=q.add("TexImage"); t.image=img(im,"br"); t.interpolation="Cubic"; q.ln(t.outputs[0],b.inputs["Base Color"]); mt=q.add("TexImage"); mt.image=img(((ink>120)*235).astype("u1"),"br_m","Non-Color"); q.ln(mt.outputs[0],b.inputs["Metallic"]); I(b,"Roughness",.30); noise_bump(q,b,11,.35,.007,4); q.ln(b.outputs[0],q.o.inputs[0])
    R=[]
    for y,i in((-2.092,0),(-2.125,0),(-2.14,.02)): P=rrect(4.58-2*i,4.57-2*i,.05,3); R.append(np.column_stack([P[:,0],np.full(len(P),y),P[:,1]+3.735]))
    V,Fc=loft(R,False); mesh("plate",V,Fc,sa,30); patch("label",-2.265,2.265,3.735-2.26,3.735+2.26,lambda x,z:-2.1415-.03*(1-(x/2.3)**4),q.m,24,2)
    return 1.12,10.92
def orchid():
    bk=pbr("bk",.0030,.075,coat=1,spec=.6,smudge=.3); cs=pbr("bk2",.0030,.06,coat=1,spec=.6); au=gold(rough=.17,c=(1.,.70,.28)); HW,HD=3.51,1.95
    nr=118; per=10; n=nr*per; a=np.linspace(0,math.tau,20001); c,s=np.cos(a),np.sin(a); e=2.5; X=np.sign(c)*np.abs(c)**(2/e)*HW; Y=np.sign(s)*np.abs(s)**(2/e)*HD; L=np.concatenate([[0],np.cumsum(np.hypot(np.diff(X),np.diff(Y)))]); tt=np.arange(n)*L[-1]/n; ang=np.interp(tt,L,a); rib=np.abs(np.sin(np.arange(n)/per*math.pi))**.75
    def sec(hw,hd,amp):
        c,s=np.cos(ang),np.sin(ang); x=np.sign(c)*np.abs(c)**(2/e)*hw; y=np.sign(s)*np.abs(s)**(2/e)*hd; tx,ty=np.gradient(x),np.gradient(y); l=np.hypot(tx,ty)+1e-9; o=(rib-1)*amp; return np.column_stack([x+ty/l*o,y-tx/l*o])
    zs=[(0,.34,0),(.03,.2,0),(.10,.08,.2),(.20,.02,.7),(.32,0,1)]; R=[ring(sec(HW-i,HD-i,.080*k),z) for z,i,k in zs]
    for z in np.linspace(.6,7.86,14): R.append(ring(sec(HW,HD,.080),z))
    for t in np.linspace(.06,1.52,30):
        q=math.cos(t)**.92; z=7.86+2.2*math.sin(t); R.append(ring(sec(1.12+(HW-1.12)*q,1.05+(HD-1.05)*q,.080*(.35+.65*q)*min(1,q*4)),z))
    mesh("body",*loft(R),bk,180)
    lathe("neck",[(1.2,9.95),(1.08,10.08),(1.06,10.5),(1.12,10.54),(1.24,10.60),(1.27,10.72),(1.24,10.86),(1.12,10.94),(1.06,11.0)],cs)
    n2=56*10; a2=np.arange(n2)*math.tau/n2; rb=np.abs(np.sin(np.arange(n2)/10*math.pi))**.75; R=[]
    def cr(r,am): q=r+(rb-1)*am*1.5; return np.column_stack([np.cos(a2)*q,np.sin(a2)*q])
    for z,r,k in((10.98,1.06,0),(11.0,1.10,.4),(11.05,1.125,1),(12.5,1.125,1),(14.05,1.12,1)): R.append(ring(cr(r,.045*k),z))
    for t in np.linspace(.1,1.5,16): R.append(ring(cr(1.12*math.cos(t)**.85,.045*math.cos(t)),14.05+.95*math.sin(t)))
    mesh("cap",*loft(R),cs,180)
    R=[]
    for y,i in((-1.5,0),(-1.985,0),(-2.005,.02),(-2.005,.10),(-1.985,.11),(-1.985,.2)): P=rrect(3.90-2*i,3.78-2*i,.04,3); R.append(np.column_stack([P[:,0],np.full(len(P),y),P[:,1]+3.70]))
    mesh("frame",*loft(R,False),cs,30)
    w,h=3.65,3.52; a=Art(w,h,0,mode="L"); fit(a,"TOM FORD","jost-600",.26,w/2,1.57,255,1.98); fit(a,"BLACK ORCHID","jost-600",.26,w/2,1.94,255,2.76); fit(a,"50 ML","jost-600",.2,w/2,3.13,255,.80)
    from scipy.ndimage import gaussian_filter; hh=np.asarray(a.im,'f4'); hh=gaussian_filter(hh,2.2); t_=(gaussian_filter(np.asarray(a.im,"f4"),.8)/255)[...,None]; m=printed("plq",(np.array([255,206,112])*(1-t_)+np.array([150,102,40])*t_).astype("u1"),.20,1,height=hh.astype("u1"),hd=.022,bump=(16,.18,.004)); patch("plaque",-w/2,w/2,3.70-h/2,3.70+h/2,lambda x,z:-1.99-.025*(1-(x/1.85)**2),m,30,2)
    co=gold("cord",.30,(1.,.74,.32))
    for j,z in enumerate((10.16,10.27,10.38)):
        t=np.linspace(0,math.tau,260); 
        for ph in(0,math.pi*2/3,math.pi*4/3): r=1.15+.03*np.cos(t*46+ph); tube("cord",np.column_stack([np.cos(t+j)*r,np.sin(t+j)*r,z+.03*np.sin(t*46+ph)+.03*np.sin(t+j*2)]),.040,co,cyc=False)
    R=[]
    for y,i in((-1.18,0),(-1.40,0),(-1.42,.02)): P=rrect(.70-2*i,.68-2*i,.03,3); R.append(np.column_stack([P[:,0]+.02,np.full(len(P),y),P[:,1]+10.16]))
    mesh("tag",*loft(R,False),au,30); a=Art(.66,.64,0,mode="L"); a.d.rectangle((14,14,a.im.width-15,a.im.height-15),outline=255,width=7); fit(a,"TF","jost-500",.27,.33,.32,255,.36); hh=gaussian_filter(np.asarray(a.im,'f4'),1.6); patch("tagf",-.31,.35,9.84,10.48,lambda x,z:-1.424,printed("tf",np.dstack([np.full(hh.shape,v,'u1') for v in(240,196,112)]),.2,1,height=hh.astype("u1"),hd=.01),2,2)
    def front(z): t=math.asin(min(1,max(0,(z-7.86)/2.2))); return -(1.05+(HD-1.05)*math.cos(t)**.92)
    for x in(-.10,.13):
        P=[(x,min(front(z)-.05,-1.30) if z>9.7 else front(z)-.055,z) for z in np.linspace(9.85,8.55,30)]; tube("tail",P,.040,au); tube("end",P[-8:],.058,au)
    return .90,15.0
def aventus():
    k=.0138; from scipy.interpolate import PchipInterpolator as PI
    sh=PI(*np.array([(9.05,3.90),(9.16,3.86),(9.26,3.70),(9.42,3.32),(9.62,2.80),(9.95,2.16),(10.35,1.68),(10.75,1.36),(11.04,1.235)]).T); dp=lambda hw: 1.62*min(1,.72+.28*(hw/3.9)**.6)
    g=glass("g",1.5,shade=(.93,.94,.94),wave=.004); e=3.4; R=[]
    for z,hw,d in((0,3.85,1.62),(.05,4.02,1.78),(.2,4.17,1.92),(.42,4.19,1.94),(.62,4.12,1.88),(.74,3.96,1.70),(.82,3.90,1.63)): R.append(ring(sup(2*hw,2*d,e),z))
    for z in(1.5,3,5,7,8.5,9.0): R.append(ring(sup(7.8,3.24,e),z))
    for z in np.linspace(9.05,11.04,26): h=float(sh(z)); R.append(ring(sup(2*h,2*dp(h),e-(e-2.05)*min(1,(z-9.05)/1.8)),z))
    mesh("body",*loft(R),g,30)
    lq=glass("lq",LQ,absorb=(.03,.018,.012),shade=(.95,.95,.9)); R=[]
    for z,i in((1.0,.5),(1.06,.2),(1.2,.05),(1.4,0),(5,0),(8.4,0)): R.append(ring(sup(7.1-2*i,2.5-1.6*i,3.),z))
    q=PI(*np.array([(8.4,3.55),(8.62,3.42),(8.85,2.9),(9.15,2.1),(9.5,1.45),(9.85,1.0),(10.1,.8)]).T)
    for z in np.linspace(8.5,10.1,16): h=float(q(z)); R.append(ring(sup(2*h,2.5*min(1,.5+.5*h/3.5),2.7),z))
    mesh("liquid",*loft(closed(R)),lq,40)
    # embossed black sleeve
    s=N("lea"); b=s.add("BsdfPrincipled"); I(b,"Base Color",(.006,.006,.007)); I(b,"Roughness",.36); I(b,"Specular IOR Level",.55); noise_bump(s,b,1.,1.,.10,3,(1.1,1.1,15.)); s.ln(b.outputs[0],s.o.inputs[0]); P=sup(7.88,3.32,e,320); up=np.where(P[:,1]<0,np.clip(1-np.abs(P[:,0])/1.95,0,1)*.59,0); R=[ring(P*.994,.86),ring(P,.90)]+[ring(P,z) for z in(2,3.5,5)]+[ring(P,6.34+up),ring(P*.994,6.37+up)]; mesh("sleeve",*loft(R,False,False),s.m,40)
    yf=lambda x,z:-1.66*(1-min(1,abs(x)/3.94)**e)**(1/e)-.012
    bk=pbr("bk",.004,.07,coat=1,spec=.6); C=lambda p:(p[0]-318)*k
    def st(P,r=.068,n=60,taper=None):
        P=smooth([(C(p),0,(1105-p[1])*k) for p in P],n) if len(P)>2 else np.array([(C(p),0,(1105-p[1])*k) for p in P]); P[:,1]=[-1.62*(1-min(1,abs(x)/3.9)**e)**(1/e)-.02 for x in P[:,0]]; tube("logo",P,r,bk,16,taper)
    tp=np.concatenate([np.linspace(1,1,45),np.linspace(1,.35,25)])
    c1=lambda P:[(130+x/3.947,490+y/3.947) for x,y in P]; L=lambda *P: st(c1(P)); tp=np.concatenate([np.ones(95),np.linspace(1,.25,15)])
    st(c1([(248,96),(205,76),(150,74),(98,105),(76,165),(92,225),(150,274),(260,310),(440,362),(600,408),(740,446),(900,486),(1100,535),(1260,574),(1372,592)]),n=110,taper=tp)
    L((1205,250),(1205,68)); st(c1([(1205,68),(1290,64),(1355,72),(1405,112),(1420,170),(1395,222),(1330,258),(1180,306),(1000,364),(860,410),(740,446),(600,486),(420,532),(260,572),(135,600)]),n=110,taper=tp)
    L((372,255),(372,72)); st(c1([(372,72),(440,71),(505,74),(545,98),(545,140),(505,164),(440,165),(385,165)])); L((498,165),(546,255))
    for x0,x1,x2 in((655,836,822),(920,1102,1087)): L((x0,68),(x0,248)); L((x0,75),(x1,75)); L((x0,155),(x2,155)); L((x0,244),(x1,244))
    a=Art(5.0,2.55,(232,234,236)); D=(22,22,24); d,K=a.d,a.k; tx=lambda p:(p[0]*362/1500*k*K,(p[1]-660)/4.144*k*K)
    def ln(P,w=5,n=50): Q=smooth([(x,y,0) for x,y in P],n) if len(P)>2 else np.array([(x,y,0) for x,y in P]); d.line([tx(q) for q in Q],fill=D,width=max(2,int(w*362/1500*k*K)),joint="curve")
    def fl(P): d.polygon([tx(p) for p in P],fill=D)
    for P,w in (([(212,742),(180,800),(172,860),(185,910),(220,955)],9),([(212,742),(245,765),(275,760),(320,810),(352,840),(385,822)],6),([(220,955),(262,945),(300,965),(340,985)],7),([(215,770),(270,800),(330,845),(395,895),(410,915)],4),([(200,790),(260,825),(330,870),(400,912)],4),([(190,825),(250,850),(320,885),(395,918)],4),([(186,865),(250,878),(320,900),(390,922)],4),([(200,905),(260,905),(330,915),(385,928)],4),([(230,940),(290,930),(350,930)],4),([(355,850),(400,885),(430,905),(440,935)],6),([(385,822),(425,820)],5),([(390,845),(430,850)],4),([(388,868),(432,872)],4),
      ([(425,815),(470,850),(520,900),(545,925)],14),([(450,805),(500,850),(550,890),(552,915)],12),([(520,825),(555,848),(560,890)],9),([(545,925),(600,945),(660,962),(700,955)],8),
      ([(447,810),(440,780),(436,755),(460,728),(490,724),(515,738),(518,760),(525,775),(510,790),(500,808)],6),([(445,760),(470,745),(500,742)],4),([(500,755),(505,765)],8),
      ([(565,850),(600,815),(615,795),(640,785),(668,800),(690,825),(715,855),(745,880),(762,900),(752,925),(735,940),(720,930)],8),([(615,800),(618,850),(650,900),(690,930),(705,960)],6),([(625,830),(665,870),(715,890),(745,880)],6),([(680,815),(655,845)],6),([(728,868),(712,905),(715,935)],6),([(685,850),(695,856)],12),([(635,790),(640,820),(625,830)],5),
      ([(705,960),(712,1000),(710,1060)],7),([(630,985),(670,970),(700,968)],7),([(640,1010),(690,995),(705,1010)],5),([(665,1080),(720,1062),(775,1030),(830,1035),(900,1062),(945,1092)],7),([(870,1112),(820,1085),(780,1085),(730,1130),(690,1148),(630,1132)],7),([(700,1125),(760,1085)],4),
      ([(350,968),(385,940),(440,925),(540,935),(620,965),(600,990),(555,1015),(480,1040),(430,1025),(385,990),(350,968)],5),([(385,1000),(440,1048),(500,1058),(550,1040),(560,1015)],5),
      ([(550,1035),(585,1060),(588,1095),(540,1125),(470,1155),(430,1180),(412,1210)],6),([(520,1065),(470,1095),(420,1125),(400,1140),(405,1190),(412,1210)],6),([(445,1158),(520,1165),(600,1155),(640,1140)],7),([(400,1132),(470,1125)],5),
      ([(345,985),(335,1015),(300,1035),(262,1020),(235,985),(195,975),(150,985),(115,1005),(100,1040),(85,1075),(95,1090),(82,1140)],6),([(285,1070),(255,1060),(215,1020),(185,1015),(165,1040),(150,1080),(125,1115),(82,1140)],6),([(140,1000),(125,1045),(100,1080)],4),([(165,1000),(145,1050),(110,1110)],4),
      ([(285,1070),(330,1055),(375,1052)],6),([(285,1070),(300,1130),(330,1185),(318,1255),(330,1275),(390,1290),(450,1318)],7),([(435,1165),(400,1200),(370,1240),(375,1255),(430,1270),(480,1290),(515,1308)],7)): ln(P,w)
    for x in np.linspace(440,600,13): ln([(490+(x-520)*.25,945),(x,1040-abs(x-500)*.32)],3)
    fl([(605,1000),(630,1000),(622,1150),(596,1155)]); fl([(378,1000),(395,1005),(410,1050),(455,1068),(520,1068),(440,1085),(372,1090)]); fl([(440,935),(530,935),(525,952),(440,955)]); fl([(895,1062),(945,1092),(920,1110),(866,1112)]); fl([(455,1308),(505,1322),(508,1340),(442,1338)]); fl([(498,1295),(532,1330),(508,1334),(488,1308)])
    w1=a.text("A","marcellus-sc-400",.36,2.36,2.20,D,"ls"); fit(a,"VENTUS","marcellus-sc-400",.27,2.36+w1+.03,2.20,D,2.10,"ls")
    im=np.asarray(a.im.convert("RGB")); patch("label",-2.5,2.5,2.32,4.87,lambda x,z:yf(x,z)-.02,printed("av",im,.34,.15,bump=(30,.15,.003)),60,2)
    lathe("collar",[(1.0,11.03),(1.24,11.05),(1.27,11.10),(1.27,11.33),(1.24,11.38),(1.0,11.40)],glass("gc",1.45,.04,shade=(.95,.95,.95))); lathe("pumpn",[(.7,10.75),(.7,11.4)],pbr("pw",.75,.3)); lathe("pump",[(.12,9.7),(.2,9.75),(.2,10.2),(.42,10.25),(.42,10.8)],pbr("pw2",.7,.25,.3)); tube("dip",smooth([(0,0,9.9),(.02,0,8),(.1,0,6)]),.10,glass("tube",1.12,.03,shade=(.95,.95,.95)))
    R=[]
    for z,hw in((11.40,1.10),(11.43,1.15),(11.5,1.165),(12.9,1.33),(14.30,1.50),(14.38,1.505),(14.41,1.48)): R.append(ring(cham(2*hw,2*hw*.86,.62*hw/1.5,.05,4),z))
    mesh("cap",*loft(R),bk,20); R=[]
    for t in np.linspace(0,1.45,14): q=math.cos(t)**.8; R.append(ring(cham(2.94*q,2.94*.86*q,.6*q,.12*q,4),14.42+.52*math.sin(t)))
    mesh("dome",*loft(R),pbr("sil",(.72,.73,.75),.2,1,bump=(12,.3,.01)),40)
    return .90,14.94
B=[("rouge",rouge),("chanel",chanel),("orchid",orchid),("sauvage",sauvage),("aventus",aventus)]
