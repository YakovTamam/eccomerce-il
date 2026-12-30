# The all-black gaming keyboard: cut-corner metal case, lit legends, light between the keys, light line around the base, wrist rest
import math,random,numpy as np
from mathutils import Vector,Matrix
from props import U,LAY,cap,text,loft,mesh,rrect,tubep,smooth,mm
def ring(E,i,r=1.2,n=4):
    """convex outline E=(x0,x1,y0,y1,cut front,cut back) moved in by i, with small round corners"""
    x0,x1,y0,y1,cf,cb=E; P=np.array([(x0+cf,y0),(x1-cf,y0),(x1,y0+cf),(x1,y1-cb),(x1-cb,y1),(x0+cb,y1),(x0,y1-cb),(x0,y0+cf)],float); m=len(P); d=np.roll(P,-1,0)-P; d/=np.linalg.norm(d,axis=1)[:,None]; N=np.column_stack([d[:,1],-d[:,0]]); O=[]
    for k in range(m):
        a,b=N[k-1],N[k]; s=(a+b)/(1+a@b); c=P[k]-s*(i+r)
        for j in range(n+1): q=a+(b-a)*j/n; O.append(c+r*q/np.linalg.norm(q))
    return np.array(O)
def lay(E,L): return [np.column_stack([ring(E,i),np.full(40,z)]) for i,z in L]
def split(o,a=28): b=o.modifiers.new("e","EDGE_SPLIT"); b.split_angle=math.radians(a); return o
def keyboard(K,loc,rot):
    M=K.M; W=16*U; D=6.25*U; R0=Matrix.Translation(loc)@Matrix.Rotation(rot,4,"Z"); B=R0@Matrix.Rotation(math.radians(5.5),4,"X")@Matrix.Scale(mm,4); rng=random.Random(2)
    hw,hd=W/2,D/2; zt=13.6; E=(-hw-12,hw+12,-hd-8,hd+17,13,24); I=(-hw-1.6,hw+1.6,-hd-1.6,hd+1.6,1.2,1.2)
    # case: skirt, light line, body with a wide 45 degree edge, deck, well
    V,F=loft(lay(E,[(4,-1.0),(3.0,-.6),(3.0,2.2)]),False,False); split(mesh(K,"kb_foot",V,F,M["bmetal"],mw=B))
    V,F=loft(lay(E,[(2.4,2.2),(2.0,2.4),(2.0,4.0),(2.4,4.2)]),False,False); mesh(K,"kb_line",V,F,K.emi("kline",26),"keys",False,mw=B)
    V,F=loft(lay(E,[(3.0,4.2),(.3,4.2),(0,4.5),(0,7.3),(.9,7.35)]),False,False); split(mesh(K,"kb_low",V,F,M["bmetal"],mw=B))
    V,F=loft(lay(E,[(.75,7.3),(.45,7.5),(.45,8.5),(.75,8.7)]),False,False); mesh(K,"kb_line2",V,F,K.emi("kline2",11),"keys",False,mw=B)
    V,F=loft(lay(E,[(.9,8.65),(0,8.7),(0,zt-3.4),(3.2,zt-.4),(3.6,zt)])+[np.column_stack([ring(I,-.5),np.full(40,zt)]),np.column_stack([ring(I,0),np.full(40,zt-.5)]),np.column_stack([ring(I,0),np.full(40,4.0)])],False,False); split(mesh(K,"kb_case",V,F,M["bmetal"],mw=B))
    V,F=loft([np.column_stack([ring(I,-.1),np.full(40,5.4)])],False,True); mesh(K,"kb_plate",V,F,K.emi("kplate",5),"keys",False,mw=B)
    # slanted vents on the back deck
    y=hd+8.2
    def bar(n,x0,x1,w,z,m,lg="wash",sl=2.4): mesh(K,n,np.array([(x0,y-w,z),(x1,y-w,z),(x1+sl*w/1.2,y+w,z),(x0+sl*w/1.2,y+w,z)]),[(0,1,2,3)],m,lg,False,mw=B)
    
    for s in(-1,1):
        for k in range(7): x=s*(60+k*6.2); bar("kb_vent",x-1.3,x+1.3,2.6,zt+.04,M["bgloss"],sl=2.4)
    KV,KF,HV,HF,LV,LF,TV,TF=[[] for _ in range(8)]
    def add(A,AF,V,F): n=sum(len(q) for q in A); A.append(V); AF.extend([tuple(i+n for i in f) for f in F])
    for r,row in enumerate(LAY):
        x=-W/2; y=hd-(r+.5+(.25 if r else 0))*U; i=0
        while i<len(row):
            q=row[i]
            if q is None: x+=row[i+1]*U; i+=2; continue
            a,b,w,c=q; i+=1; V,F,top=cap(w,r,w>5); cx=x+w*U/2; x+=w*U; t=rng.gauss(0,.004); V=V.copy(); V[:,0],V[:,1]=V[:,0]*math.cos(t)-V[:,1]*math.sin(t),V[:,0]*math.sin(t)+V[:,1]*math.cos(t)
            off=np.array([cx+rng.gauss(0,.05),y+rng.gauss(0,.05),10.9+rng.gauss(0,.05)]); add(KV,KF,V+off,F); ww=w*U-6.9
            for s,sz,px,py,al in((a,(6.0 if len(a)==1 else 3.6),-ww/2+.4,3.2,"LEFT"),(b,5.2,ww/2-.3,-1.7,"RIGHT")):
                if s:
                    q=text(K,s,sz,None,None,top,px,py,al)
                    if q: add(TV,TF,q[0]+off,q[1])
            for sx in([0] if w<2 else [-w*U/2+U*.62,0,w*U/2-U*.62] if w<5 else [-50,-25,0,25,50]):
                P=[np.column_stack([rrect(q,q,1.2,3),np.full(16,z)]) for q,z in((14.0,4.4),(13.8,7.2),(11.0,10.6))]; v,f=loft(P); add(HV,HF,v+np.array([cx+sx,y,0]),f)
                for v in([[-4,7.4,8.0],[4,7.4,8.0],[4,8.9,7.0],[-4,8.9,7.0]],[[4,-7.4,8.0],[-4,-7.4,8.0],[-4,-8.9,7.0],[4,-8.9,7.0]]): add(LV,LF,np.array(v)+np.array([cx+sx,y,0]),[(0,1,2,3)])
    mesh(K,"kb_caps",np.concatenate(KV),KF,M["bcap"],mw=B); mesh(K,"kb_sw",np.concatenate(HV),HF,M["glowplate"],mw=B)
    mesh(K,"kb_led",np.concatenate(LV),LF,K.emi("kled",9),"keys",False,mw=B); mesh(K,"kb_leg",np.concatenate(TV),TF,K.emi("kleg",5.5),"keys",False,mw=B)
    # knob: knurled black metal on a lit ring
    n=96; kx=W/2-U*.5-.5; ky=hd-U*.5; a=np.arange(n)*math.tau/n; cyl=lambda L: loft([np.column_stack([kx+q*np.cos(a),ky+q*np.sin(a),np.full(n,z)]) for z,q in L])
    V,F=cyl([(5,9.2),(12.4,9.2),(12.5,8.4)]); mesh(K,"kb_kring",V,F,K.emi("kring",7),"keys",False,mw=B); R=[]
    for z,r_,kn in((12.5,8.5,0),(13.0,8.9,1),(22.0,8.9,1),(22.6,8.4,0),(23.1,7.8,0),(23.1,7.1,0),(22.7,6.8,0)):
        q=r_+(np.where(np.arange(n)%2,.24,-.12) if kn else 0); R.append(np.column_stack([kx+q*np.cos(a),ky+q*np.sin(a),np.full(n,z)]))
    V,F=loft(R); split(mesh(K,"kb_knob",V,F,M["bmetal"],mw=B),32)
    # wrist rest: metal tray and a soft cushion with a seam
    T=R0@Matrix.Translation((0,0,-.0055))@Matrix.Scale(mm,4); y1=-hd-11.5; Q=(E[0],E[1],y1-68,y1,22,9); QP=(E[0],E[1],y1-68,y1-6.5,22,16)
    V,F=loft(lay(Q,[(1.2,.2),(.2,.6),(0,1.0),(0,5.0),(.8,5.8),(1.5,5.8)]),False,True); split(mesh(K,"wr_tray",V,F,M["bmetal"],mw=T))
    L=[(3.0,5.2),(2.4,6.6),(2.2,8.2),(2.5,10.0),(3.4,11.8),(5.0,13.3),(7.2,14.3),(10,14.9),(14,15.3),(19,15.5)]; G=[]
    for i,z in L: q=np.column_stack([ring(QP,i,max(1.2,3-i*.2)),np.full(40,z)]); q[:,2]-=np.clip((y1-20-q[:,1])/46,0,1)**1.6*4.2*(z-5)/10.6; G.append(q)
    V,F=loft(G); split(mesh(K,"wr_pad",V,F,M["bsoft"],mw=T),60)
    v=np.array([(-hw+14,y1-4.6,5.86),(hw-14,y1-4.6,5.86),(hw-16,y1-3.0,5.86),(-hw+16,y1-3.0,5.86)]); mesh(K,"wr_line",v,[(0,1,2,3)],K.emi("wline",9),"keys",False,mw=T)
    return B,(W,D)
