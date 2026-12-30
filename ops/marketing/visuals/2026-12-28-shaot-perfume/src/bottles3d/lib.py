# Perfume bottles in the stone niche. 1 unit = 1 cm. Each bottle module gives build(K) and a scale.
import bpy,math,sys,os,numpy as np
from mathutils import Vector,Matrix
from PIL import Image,ImageDraw,ImageFont
HERE=os.path.dirname(os.path.abspath(__file__)); F=lambda n: f"{HERE}/f/{n}.ttf"
W,H=1300,2312; FPX=2914.; CAMH=9.5; HOR=1207; D0=47.
S=bpy.context.scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); global S; S=bpy.context.scene
# ---- shapes
def rrect(w,d,r,n=10):
    r=max(1e-5,min(r,w/2-1e-6,d/2-1e-6)); P=[]
    for cx,cy,a0 in((w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)):
        for k in range(n+1): a=math.radians(a0+90*k/n); P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return np.array(P)
def cham(w,d,c,r,n=5):   # rectangle with cut corners, every corner a little rounded
    P=[(w/2,-d/2+c),(w/2,d/2-c),(w/2-c,d/2),(-w/2+c,d/2),(-w/2,d/2-c),(-w/2,-d/2+c),(-w/2+c,-d/2),(w/2-c,-d/2)]; return rpoly(P,r,n)
def rpoly(P,r,n=5):      # polygon with rounded corners, equal number of points per corner
    P=[np.array(p,float) for p in P]; O=[]; m=len(P)
    for i in range(m):
        a,b,c=P[i-1],P[i],P[(i+1)%m]; u=(a-b); lu=np.linalg.norm(u); v=(c-b); lv=np.linalg.norm(v); t=min(r,lu*.49,lv*.49); p0=b+u/lu*t; p2=b+v/lv*t
        for k in range(n+1): s=k/n; O.append((1-s)**2*p0+2*s*(1-s)*b+s*s*p2)
    return np.array(O)
def sup(w,d,e,n=160,ph=0):    # superellipse
    a=np.arange(n)*math.tau/n+ph; c,s=np.cos(a),np.sin(a); return np.column_stack([np.sign(c)*np.abs(c)**(2/e)*w/2,np.sign(s)*np.abs(s)**(2/e)*d/2])
def ring(P,z): return np.column_stack([P,np.full(len(P),z)]) if np.isscalar(z) else np.column_stack([P,z])
def loft(R,c0=True,c1=True):
    n=len(R[0]); V=np.concatenate(R); Fc=[]
    for i in range(len(R)-1):
        for k in range(n): a,b=i*n+k,i*n+(k+1)%n; Fc.append((a,b,b+n,a+n))
    if c0: Fc.append(tuple(range(n))[::-1])
    if c1: Fc.append(tuple(range((len(R)-1)*n,len(R)*n)))
    return V,Fc
def mesh(name,V,Fc,m,smooth=40,uv=None):
    d=bpy.data.meshes.new(name); d.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(f) for f in Fc]); d.materials.append(m)
    if uv is not None:
        l=d.uv_layers.new(name="UV"); 
        for p in d.polygons:
            for li in p.loop_indices: l.data[li].uv=uv[d.loops[li].vertex_index]
    d.validate(); d.update(); o=bpy.data.objects.new(name,d); S.collection.objects.link(o)
    if smooth: d.shade_smooth(); e=o.modifiers.new("e","EDGE_SPLIT"); e.split_angle=math.radians(smooth) if smooth<170 else math.pi
    if smooth and smooth>=170: o.modifiers.remove(o.modifiers["e"])
    return o
def lathe(name,prof,m,n=128,smooth=40,c0=True,c1=True,sx=1,sy=1):
    a=np.arange(n)*math.tau/n; return mesh(name,*loft([np.column_stack([np.cos(a)*r*sx,np.sin(a)*r*sy,np.full(n,z)]) for r,z in prof],c0,c1),m,smooth)
def tube(name,P,r,m,res=12,rad=None,cyc=False):
    c=bpy.data.curves.new(name,"CURVE"); c.dimensions="3D"; c.bevel_depth=r; c.bevel_resolution=max(1,res//4); c.use_fill_caps=True; s=c.splines.new("POLY"); s.points.add(len(P)-1); s.use_cyclic_u=cyc; s.use_smooth=True
    for i,p in enumerate(P): s.points[i].co=(*map(float,p),1); s.points[i].radius=1 if rad is None else float(rad[i])
    c.materials.append(m); o=bpy.data.objects.new(name,c); S.collection.objects.link(o); return o
def smooth(P,n=60):
    from scipy.interpolate import CubicSpline; P=np.array(P,float); t=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); return CubicSpline(t,P)(np.linspace(0,t[-1],n))
def patch(name,x0,x1,z0,z1,yf,m,nx=40,nz=8):   # sheet over a front surface: y=yf(x,z)
    X=np.linspace(x0,x1,nx); Z=np.linspace(z0,z1,nz); V=[(x,yf(x,z),z) for z in Z for x in X]; uv=[((x-x0)/(x1-x0),(z-z0)/(z1-z0)) for z in Z for x in X]; Fc=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(nz-1) for i in range(nx-1)]; return mesh(name,V,Fc,m,180,uv)
# ---- materials
class N:
    def __init__(s,name): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear(); s.o=s.add("OutputMaterial")
    def add(s,k,**p):
        n=s.t.nodes.new("ShaderNode"+k)
        for a,b in p.items(): setattr(n,a,b)
        return n
    def ln(s,a,b): s.t.links.new(a,b); return b
def I(n,k,v): n.inputs[k].default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 and n.inputs[k].type=="RGBA" else v
def noise_bump(q,b,sc,st,dist,detail=3,stretch=None):
    g=q.add("NewGeometry"); n=q.add("TexNoise"); I(n,"Scale",sc); I(n,"Detail",detail); src=g.outputs["Position"]
    if stretch: mp=q.add("Mapping"); mp.inputs["Scale"].default_value=stretch; q.ln(src,mp.inputs[0]); src=mp.outputs[0]
    q.ln(src,n.inputs["Vector"]); u=q.add("Bump"); I(u,"Strength",st); I(u,"Distance",dist); q.ln(n.outputs[0],u.inputs["Height"]); q.ln(u.outputs[0],b.inputs["Normal"]); return u
def pbr(name,col,rough,metal=0,coat=0,spec=.5,bump=None,aniso=0,smudge=.15):
    q=N(name); b=q.add("BsdfPrincipled"); I(b,"Base Color",col if isinstance(col,tuple) else (col,)*3); I(b,"Metallic",metal); I(b,"Coat Weight",coat); I(b,"Coat Roughness",.03); I(b,"Specular IOR Level",spec); I(b,"Anisotropic",aniso)
    if bump: noise_bump(q,b,*bump)
    g=q.add("NewGeometry"); n=q.add("TexNoise"); I(n,"Scale",2.2); I(n,"Detail",6); r=q.add("MapRange"); r.inputs[1].default_value=.35; r.inputs[2].default_value=.7; r.inputs[3].default_value=rough*(1-smudge); r.inputs[4].default_value=rough*(1+smudge); q.ln(g.outputs["Position"],n.inputs["Vector"]); q.ln(n.outputs[0],r.inputs[0]); q.ln(r.outputs[0],b.inputs["Roughness"])
    q.ln(b.outputs[0],q.o.inputs[0]); q.b=b; return q.m
def glass(name,ior=1.5,rough=0.,absorb=None,shade=(.9,.9,.9),wave=.0,tint=(1,1,1)):
    """ior is relative: outer glass 1.5, glass to liquid 1.36/1.5, glass to air 1/1.5. absorb = per cm for r,g,b"""
    q=N(name); g=q.add("BsdfGlass"); I(g,"IOR",ior); I(g,"Roughness",rough); I(g,"Color",tint); lp=q.add("LightPath"); tr=q.add("BsdfTransparent"); I(tr,"Color",shade); mx=q.add("MixShader"); q.ln(lp.outputs["Is Shadow Ray"],mx.inputs[0]); q.ln(g.outputs[0],mx.inputs[1]); q.ln(tr.outputs[0],mx.inputs[2]); q.ln(mx.outputs[0],q.o.inputs[0])
    if wave: noise_bump(q,g,.9,1.,wave,1)
    if absorb:
        m=max(absorb); v=q.add("VolumeAbsorption"); I(v,"Density",m); I(v,"Color",tuple(1-a/m for a in absorb)); q.ln(v.outputs[0],q.o.inputs[1])
    return q.m
_im={}
def img(arr,name,cs="sRGB"):
    a=np.asarray(arr); p=f"{HERE}/tmp/{name}.png"; os.makedirs(f"{HERE}/tmp",exist_ok=True); Image.fromarray(a).save(p); i=bpy.data.images.load(p); i.colorspace_settings.name=cs; return i
def printed(name,rgba,rough=.35,metal=0,height=None,hd=.004,coat=0,spec=.5,bump=None,rmap=None):
    """a label: colour and coverage from a picture, optional relief"""
    q=N(name); b=q.add("BsdfPrincipled"); t=q.add("TexImage"); t.image=img(rgba,name); t.extension="CLIP"; t.interpolation="Cubic"; q.ln(t.outputs[0],b.inputs["Base Color"]); I(b,"Metallic",metal); I(b,"Roughness",rough); I(b,"Coat Weight",coat); I(b,"Coat Roughness",.05); I(b,"Specular IOR Level",spec)
    if rmap is not None: r=q.add("TexImage"); r.image=img(rmap,name+"_r","Non-Color"); q.ln(r.outputs[0],b.inputs["Roughness"])
    if height is not None:
        h=q.add("TexImage"); h.image=img(height,name+"_h","Non-Color"); h.interpolation="Cubic"; u=q.add("Bump"); I(u,"Distance",hd); I(u,"Strength",1.); q.ln(h.outputs[0],u.inputs["Height"]); q.ln(u.outputs[0],b.inputs["Normal"])
        if bump: g=q.add("NewGeometry"); n=q.add("TexNoise"); I(n,"Scale",bump[0]); I(n,"Detail",2); q.ln(g.outputs["Position"],n.inputs["Vector"]); u2=q.add("Bump"); I(u2,"Strength",bump[1]); I(u2,"Distance",bump[2]); q.ln(n.outputs[0],u2.inputs["Height"]); q.ln(u2.outputs[0],u.inputs["Normal"])
    elif bump: noise_bump(q,b,*bump)
    if np.asarray(rgba).shape[-1]==4: tr=q.add("BsdfTransparent"); mx=q.add("MixShader"); q.ln(t.outputs[1],mx.inputs[0]); q.ln(tr.outputs[0],mx.inputs[1]); q.ln(b.outputs[0],mx.inputs[2]); q.ln(mx.outputs[0],q.o.inputs[0])
    else: q.ln(b.outputs[0],q.o.inputs[0])
    return q.m
class Art:   # a drawing in cm
    def __init__(s,w,h,bg,ppc=260,mode="RGBA"): s.k=ppc; s.w,s.h=w,h; s.im=Image.new(mode,(int(w*ppc),int(h*ppc)),bg); s.d=ImageDraw.Draw(s.im)
    def text(s,t,font,size,x,y,fill,anchor="mm",track=0,sx=1.):   # size = cap height in cm, y from the top
        f=ImageFont.truetype(F(font),1000); cap=-f.getbbox("H",anchor="ls")[1]; f=ImageFont.truetype(F(font),max(4,int(1000*size*s.k/cap*2))); tr=track*s.k*2; wd=sum(f.getlength(c) for c in t)+tr*(len(t)-1) if track else f.getlength(t); im=Image.new("L",(int(wd)+int(f.size*1.2),int(f.size*2.2)),0); d=ImageDraw.Draw(im); X=f.size*.6; Y=int(f.size*1.4)
        if track:
            for c in t: d.text((X,Y),c,font=f,fill=255,anchor="ls"); X+=f.getlength(c)+tr
        else: d.text((X,Y),t,font=f,fill=255,anchor="ls")
        im=im.resize((max(1,int(im.width/2*sx)),im.height//2),Image.LANCZOS); wd=wd/2*sx; x0=x*s.k-f.size*.3*sx-{"l":0,"m":wd/2,"r":wd}[anchor[0]]; y0=y*s.k-Y/2+{"m":size*s.k/2,"s":0}[anchor[1]]; s.im.paste(Image.new(s.im.mode,im.size,fill),(int(x0),int(y0)),im); return wd/s.k
    def arr(s): return np.asarray(s.im)
# ---- the niche: simple walls that glow with the photograph, seen from the camera
def niche(plate,gain_t=1.6,gain_r=1.,soft=6,pt=None):
    from scipy.ndimage import gaussian_filter; im2=bpy.data.images.new("plate2",W,H,float_buffer=True,alpha=False); im2.colorspace_settings.name="Non-Color"; a=np.ones((H,W,4),"f4"); a[...,:3]=gaussian_filter(plate if pt is None else pt,(soft,soft,0))[::-1]; im2.pixels.foreach_set(a.ravel()); im2.update(); im2.pack()
    im=bpy.data.images.new("plate",W,H,float_buffer=True,alpha=False); im.colorspace_settings.name="Non-Color"; a=np.ones((H,W,4),"f4"); a[...,:3]=plate[::-1]; im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
    q=N("niche"); e=q.add("Emission"); t=q.add("TexImage"); t.image=im; t.extension="EXTEND"; g=q.add("NewGeometry")
    # project from the camera by hand, so that rays seen through glass look up the right place
    sp=q.add("SeparateXYZ"); q.ln(g.outputs["Position"],sp.inputs[0])
    def M(op,a,b): n=q.add("Math"); n.operation=op; [q.ln(v,n.inputs[i]) if not isinstance(v,(int,float)) else setattr(n.inputs[i],"default_value",v) for i,v in enumerate((a,b))]; return n.outputs[0]
    dp=M("ADD",sp.outputs[1],D0); u=M("ADD",M("DIVIDE",M("MULTIPLY",sp.outputs[0],FPX/W),dp),651/W); v=M("ADD",M("DIVIDE",M("MULTIPLY",M("SUBTRACT",sp.outputs[2],CAMH),FPX/H),dp),1-HOR/H)
    c=q.add("CombineXYZ"); q.ln(u,c.inputs[0]); q.ln(v,c.inputs[1]); q.ln(c.outputs[0],t.inputs[0]); t2=q.add("TexImage"); t2.image=im2; t2.extension="EXTEND"; q.ln(c.outputs[0],t2.inputs[0])
    lp=q.add("LightPath"); mc=q.add("Mix"); mc.data_type="RGBA"; q.ln(lp.outputs["Is Camera Ray"],mc.inputs[0]); q.ln(t2.outputs[0],mc.inputs[6]); q.ln(t.outputs[0],mc.inputs[7]); q.ln(mc.outputs[2],e.inputs[0]); s=M("ADD",1,M("MULTIPLY",lp.outputs["Is Transmission Ray"],gain_t-1)); q.ln(s,e.inputs[1]); q.ln(e.outputs[0],q.o.inputs[0]); m=q.m
    yf,yb,w=-3.0,5.0,5.45; zt=16.5
    A=[(w*math.cos(a),zt+w*math.sin(a)) for a in np.linspace(0,math.pi,40)]; P=[(w,0.)]+A+[(-w,0.)]; n=len(P); V=[(x,yf,z) for x,z in P]+[(x,yb,z) for x,z in P]
    mesh("walls",V,[(i,i+1,n+i+1,n+i) for i in range(n-1)]+[tuple(range(n,2*n))],m,0)
    mesh("ledge",[(-7,-3.7,0),(7,-3.7,0),(7,yb,0),(-7,yb,0)],[(0,1,2,3)],m,0); mesh("front",[(-9,-3.7,-6),(9,-3.7,-6),(9,-3.7,0),(-9,-3.7,0)],[(0,1,2,3)],m,0)
def camera(border,scale):
    c=bpy.data.cameras.new("c"); o=bpy.data.objects.new("c",c); S.collection.objects.link(o); S.camera=o; o.location=(0,-D0,CAMH); o.rotation_euler=(math.pi/2,0,0); c.sensor_fit="HORIZONTAL"; c.sensor_width=36; c.lens=FPX/W*36; c.shift_x=-(651-W/2)/W; c.shift_y=(HOR-H/2)/W; c.clip_end=500
    r=S.render; r.resolution_x,r.resolution_y=W,H; r.resolution_percentage=int(100*scale); r.use_border=True; r.use_crop_to_border=True; x0,y0,x1,y1=border; r.border_min_x=x0/W; r.border_max_x=x1/W; r.border_min_y=1-y1/H; r.border_max_y=1-y0/H
def card(name,loc,to,sx,sy,p,col=(1,1,1),grad=False,vf=False):   # soft light, seen only in reflections and by the light itself
    q=N(name); e=q.add("Emission"); I(e,"Color",col); I(e,"Strength",p)
    if grad: # bright in the middle, falling to the sides, like a real softbox
        t=q.add("TexCoord"); s=q.add("SeparateXYZ"); q.ln(t.outputs["Generated"],s.inputs[0]); f=q.add("ValToRGB"); f.color_ramp.elements[0].color=(0,0,0,1); f.color_ramp.elements[1].position=.5; f.color_ramp.elements[1].color=(1,1,1,1); x=f.color_ramp.elements.new(1.); x.color=(0,0,0,1); f.color_ramp.interpolation="EASE"; q.ln(s.outputs[0],f.inputs[0]); m=q.add("Math"); m.operation="MULTIPLY"; I(m,1,p); q.ln(f.outputs[0],m.inputs[0]); q.ln(m.outputs[0],e.inputs[1])
        if vf:
            g=q.add("ValToRGB"); g.color_ramp.interpolation="EASE"; g.color_ramp.elements[0].color=(0,0,0,1); g.color_ramp.elements[1].position=.4; g.color_ramp.elements[1].color=(1,1,1,1); y=g.color_ramp.elements.new(1.); y.color=(.25,.25,.25,1); q.ln(s.outputs[1],g.inputs[0]); m2=q.add("Math"); m2.operation="MULTIPLY"; q.ln(m.outputs[0],m2.inputs[0]); q.ln(g.outputs[0],m2.inputs[1]); q.ln(m2.outputs[0],e.inputs[1])
    q.ln(e.outputs[0],q.o.inputs[0]); o=mesh(name,[(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)],[(0,1,2,3)],q.m,0); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("Z","Y").to_euler(); o.visible_camera=False; o.visible_shadow=False; return o
def cycles(spp,denoise=True):
    r=S.render; r.engine="CYCLES"; c=S.cycles; c.device="CPU"; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.006; c.use_denoising=denoise; c.denoiser="OPENIMAGEDENOISE"; c.max_bounces=28; c.transmission_bounces=28; c.glossy_bounces=10; c.transparent_max_bounces=24; c.diffuse_bounces=3; c.volume_bounces=0; c.caustics_refractive=True; c.caustics_reflective=True; c.sample_clamp_indirect=6; c.blur_glossy=.2; c.filter_width=1.3; r.threads_mode="FIXED"; r.threads=int(os.environ.get("TH","4")); S.view_settings.view_transform="Raw"; r.image_settings.file_format="OPEN_EXR"; r.image_settings.color_mode="RGB"; r.image_settings.color_depth="32"
    w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.03,.028,.026,1)
def scale_all(names_before,s):
    e=bpy.data.objects.new("rig",None); S.collection.objects.link(e)
    for o in list(S.collection.objects):
        if o.name not in names_before and o is not e: o.parent=e
    e.scale=(s,s,s); return e

def flag(name,x0,x1,z0,z1,y,v=0.):   # black card, seen only through glass: gives glass its dark edge
    q=N(name); e=q.add("Emission"); I(e,"Color",(1,.55,.22)); I(e,"Strength",v); q.ln(e.outputs[0],q.o.inputs[0]); o=mesh(name,[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],[(0,1,2,3)],q.m,0); o.visible_camera=o.visible_shadow=o.visible_glossy=o.visible_diffuse=False; return o
