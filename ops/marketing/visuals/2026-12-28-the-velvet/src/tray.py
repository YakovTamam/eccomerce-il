import sys; from st import *
mode,SP,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); reset(); setup(); velvet("v",(.010,.010,.013),(.30,.31,.36))
principled("table",**{"Base Color":(.012,.008,.007,1),"Roughness":.75,"Specular IOR Level":.12})
tall=mode=="tall"; X0,Y0=(6.0,9.6) if tall else (9.9,6.5)
def rr(a,b,r,z,n=14): return [(sx*(a-r)+r*math.cos(t),sy*(b-r)+r*math.sin(t),z) for (sx,sy,t0) in ((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)) for t in np.linspace(t0,t0+pi/2,n)]
def wall(name,m,prof,r=1.7): loft(name,[rr(X0+o,Y0+o,r+o,z) for o,z in prof],m,smooth=45)
wall("tray","walnut",[(.02,-.9),(.62,-.9),(.70,-.82),(.70,1.02),(.64,1.12),(.52,1.16)]); wall("brass","brass",[(.52,1.16),(.50,1.185),(.36,1.185),(.34,1.16)]); wall("in","walnut",[(.34,1.16),(.18,1.14),(.10,1.06),(.08,.2)])
mesh("tb",[(-90,-60,-.9),(90,-60,-.9),(90,90,-.9),(-90,90,-.9)],[(0,1,2,3)],"table")
RX,RY=(-2.6,-5.6) if tall else (.95,-3.1)
def pad(X,Y,Z):
    d=np.maximum(np.abs(X)-(X0-.1),np.abs(Y)-(Y0-.1)); q=np.clip((1.5+d)/1.5,0,1); Z=Z+.42*q**2.4-(.0); u=(X-RX)*math.cos(.32)+(Y-RY)*math.sin(.32); v=-(X-RX)*math.sin(.32)+(Y-RY)*math.cos(.32); return Z-.5*np.exp(-(np.abs(v)/.17)**4)*np.clip((1.15-np.abs(u))/.15,0,1)
n1,n2=(300,460) if tall else (460,300); gx=np.linspace(-X0-.05,X0+.05,n1); gy=np.linspace(-Y0-.05,Y0+.05,n2); XX,YY=np.meshgrid(gx,gy,indexing="ij"); r=np.random.default_rng(4); Z=sum(np.sin((XX*math.cos(a)+YY*math.sin(a))*f+b)*.012 for a,f,b in zip(r.uniform(0,3,6),r.uniform(.3,1.1,6),r.uniform(0,6,6))); Z=pad(XX,YY,Z)
c=1.7; k=(np.hypot(np.maximum(np.abs(XX)-(X0-c),0),np.maximum(np.abs(YY)-(Y0-c),0))<=c+.05); F=[(i*n2+j,(i+1)*n2+j,(i+1)*n2+j+1,i*n2+j+1) for i in range(n1-1) for j in range(n2-1) if k[i,j] and k[i+1,j] and k[i,j+1] and k[i+1,j+1]]; mesh("pad",np.stack([XX,YY,Z],2).reshape(-1,3),F,"v",smooth=180)
S=lambda: set(bpy.context.scene.objects); T=lambda x,y,z=0,a=0,s=1: Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z")@Matrix.Scale(s,4)
P=dict(n=(-1.0,1.7,.08,1.0),b=(2.35,-2.2,.2,.98),e=(3.1,-6.9,.1,1.05)) if tall else dict(n=(-5.0,-3.2,-.05,1.10),b=(4.9,1.9,.2,1.),e=(5.9,-3.1,.12,1.1))
b=S(); necklace(w=6.0,h=6.6); shift(b,T(P["n"][0],P["n"][1],.03,P["n"][2],P["n"][3])); b=S(); bracelet(); shift(b,T(P["b"][0],P["b"][1],0,P["b"][2],P["b"][3])); b=S(); ring_solitaire(); shift(b,T(RX,RY,.62,.32)); b=S(); earrings(gap=1.0); shift(b,T(P["e"][0],P["e"][1],.02,P["e"][2],P["e"][3]))
def spot(p,to,e,size,bl,c=(1,.93,.84),r=.8): l=bpy.data.lights.new("s","SPOT"); l.energy=e; l.spot_size=math.radians(size); l.spot_blend=bl; l.color=c; l.shadow_soft_size=r; o=link(bpy.data.objects.new("s",l)); o.location=p; o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat("-Z","Y").to_euler(); o.visible_camera=False
spot((-9,9,26),(0,-.5,0),95000,44 if not tall else 50,.85); spot((16,-3,20),(2,-1,0),20000,40,1,(.80,.90,1)); area(16,2,(0,17,9),(0,0,0),500,(1,.9,.78))
if tall: scene(W,H,SP,(1.6,-27,33),(0,2.3,0),50,9,(0,-3,1))
else: scene(W,H,SP,(-3.0,-26.5,23.5),(4.2,.35,.0),45,9,(0,-3,1.2))
studio(1.05,sc=3.4); shoot(f"out/tray_{mode}.png")
