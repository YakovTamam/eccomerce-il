# The-House, the villa at dusk: one living room picture. Usage: villa.py out.png W H samples
import sys,os; from hw import *
from scipy.ndimage import gaussian_filter1d as gf
OPT=sys.argv
reset(); mats(); s=bpy.context.scene
CEIL=3.05; WX=1.25      # ceiling height, where glass meets marble
# ---------- materials
def mathn(N,L,op,a,b=None):
    q=N("ShaderNodeMath"); q.operation=op
    for i,v in enumerate((a,b)):
        if v is None: continue
        if isinstance(v,(int,float)): q.inputs[i].default_value=v
        else: L(v,q.inputs[i])
    return q.outputs[0]
def mix(N,L,f,a,b,kind="MIX"):
    q=N("ShaderNodeMix"); q.data_type="RGBA"; q.blend_type=kind; I=[i for i in q.inputs if i.enabled]
    for i,v in zip(I,(f,a,b)):
        if isinstance(v,(int,float)): i.default_value=v
        elif isinstance(v,tuple): i.default_value=(*v,1)
        else: L(v,i)
    return [o for o in q.outputs if o.enabled][0]
def noise(N,L,v,sc,det=8,dist=0,rough=.55):
    t=N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=sc; t.inputs["Detail"].default_value=det; t.inputs["Distortion"].default_value=dist; t.inputs["Roughness"].default_value=rough; L(v,t.inputs["Vector"]); return t
def warp(N,L,v,sc,amt,det=5):
    t=noise(N,L,v,sc,det); c=N("ShaderNodeVectorMath"); c.operation="SUBTRACT"; L(t.outputs["Color"],c.inputs[0]); c.inputs[1].default_value=(.5,.5,.5); m=N("ShaderNodeVectorMath"); m.operation="SCALE"; L(c.outputs[0],m.inputs[0]); m.inputs["Scale"].default_value=amt; a=N("ShaderNodeVectorMath"); L(v,a.inputs[0]); L(m.outputs[0],a.inputs[1]); return a.outputs[0]
def viola(n,mirror=None,scale=1.,rough=.16):      # calacatta viola: warm white broken by wine-dark veins, book-matched around x=mirror
    m,b=principled(n,**{"Specular IOR Level":.5,"Coat Weight":.25,"Coat Roughness":.06}); N,L,b=nodes(m); g=N("ShaderNodeNewGeometry"); v=g.outputs["Position"]
    if mirror is not None:
        q=N("ShaderNodeSeparateXYZ"); L(v,q.inputs[0]); ax=mathn(N,L,"ABSOLUTE",mathn(N,L,"SUBTRACT",q.outputs[0],mirror)); c=N("ShaderNodeCombineXYZ"); L(ax,c.inputs[0]); L(q.outputs[1],c.inputs[1]); L(q.outputs[2],c.inputs[2]); v=c.outputs[0]
    mp=N("ShaderNodeMapping"); mp.inputs["Rotation"].default_value=(0,.62,0); mp.inputs["Scale"].default_value=(.98*scale,.98*scale,.40*scale); mp.inputs["Location"].default_value=(2.3,1.1,.4); L(v,mp.inputs["Vector"]); v=mp.outputs[0]
    w1=warp(N,L,v,1.0,1.05,9); vo=N("ShaderNodeTexVoronoi"); vo.feature="DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value=1.35; L(w1,vo.inputs["Vector"])
    th=noise(N,L,v,1.1,3); d=mathn(N,L,"DIVIDE",vo.outputs[0],mathn(N,L,"MAXIMUM",mathn(N,L,"MULTIPLY",mathn(N,L,"SUBTRACT",th.outputs[0],.41),.62),.007))
    r1=ramp(N,[(0,(1,1,1)),(.16,(.78,.78,.78)),(.42,(.20,.20,.20)),(1,(0,0,0))]); L(d,r1.inputs[0])
    w2=warp(N,L,v,3.2,.55,8); v2=N("ShaderNodeTexVoronoi"); v2.feature="DISTANCE_TO_EDGE"; v2.inputs["Scale"].default_value=3.6; L(w2,v2.inputs["Vector"]); r2=ramp(N,[(0,(.34,.34,.34)),(.03,(.10,.10,.10)),(.09,(0,0,0))]); L(v2.outputs[0],r2.inputs[0])
    cl=noise(N,L,v,2.1,10,.8); base=ramp(N,[(.30,(.50,.40,.315)),(.48,(.71,.625,.53)),(.68,(.83,.775,.69))]); L(cl.outputs[0],base.inputs[0])
    vc=noise(N,L,v,6,8,1.); vcol=ramp(N,[(.35,(.040,.018,.020)),(.55,(.105,.036,.036)),(.72,(.23,.125,.09))]); L(vc.outputs[0],vcol.inputs[0])
    k=mathn(N,L,"MULTIPLY",r2.outputs[0],mathn(N,L,"MULTIPLY",th.outputs[0],1.3)); c=mix(N,L,k,base.outputs[0],(.23,.11,.085)); c=mix(N,L,r1.outputs[0],c,vcol.outputs[0]); L(c,b.inputs["Base Color"]); b.inputs["Roughness"].default_value=rough
def planks(n,a,c,axis,wd,rough,gl=.0):         # boards with their own grain and shade; joints are modelled
    m,b=principled(n,**{"Specular IOR Level":.45,"Coat Weight":gl,"Coat Roughness":.22}); N,L,b=nodes(m); sc=[22,22,22]; sc[axis]=.85; mp=coords(N,L,tuple(sc)); w=warp(N,L,mp.outputs[0],.16,2.2,3)
    big=noise(N,L,w,.55,4,1.6); fine=noise(N,L,w,2.6,9,.4,.62); r=ramp(N,[(.30,c),(.48,tuple((x+y)/2 for x,y in zip(a,c))),(.66,a)]); L(big.outputs[0],r.inputs[0]); r2=ramp(N,[(.32,(.52,.52,.52)),(.6,(1.12,1.12,1.12))]); L(fine.outputs[0],r2.inputs[0]); col=mix(N,L,.85,r.outputs[0],r2.outputs[0],"MULTIPLY")
    oi=N("ShaderNodeObjectInfo"); h=N("ShaderNodeHueSaturation"); mr=N("ShaderNodeMapRange"); mr.inputs["To Min"].default_value=.68; mr.inputs["To Max"].default_value=1.28; L(oi.outputs["Random"],mr.inputs["Value"]); L(mr.outputs[0],h.inputs["Value"]); L(col,h.inputs["Color"]); L(h.outputs[0],b.inputs["Base Color"])
    rr=ramp(N,[(.3,(rough+.13,)*3),(.7,(rough,)*3)]); L(fine.outputs[0],rr.inputs[0]); L(rr.outputs[0],b.inputs["Roughness"]); bump(N,L,b,fine.outputs[0],.22,.0015)
def limestone(n):
    m,b=principled(n,**{"Specular IOR Level":.45}); N,L,b=nodes(m); mp=coords(N,L,(1,1,1)); a=noise(N,L,mp.outputs[0],1.1,10,.6,.62); f=noise(N,L,mp.outputs[0],38,4); r=ramp(N,[(.30,(.105,.083,.064)),(.5,(.150,.122,.097)),(.7,(.205,.170,.138))]); L(a.outputs[0],r.inputs[0]); r2=ramp(N,[(.36,(.72,.72,.72)),(.5,(1,1,1))]); L(f.outputs[0],r2.inputs[0]); L(mix(N,L,.55,r.outputs[0],r2.outputs[0],"MULTIPLY"),b.inputs["Base Color"]); rr=ramp(N,[(.35,(.24,)*3),(.65,(.13,)*3)]); L(a.outputs[0],rr.inputs[0]); L(rr.outputs[0],b.inputs["Roughness"]); bump(N,L,b,f.outputs[0],.10,.0012)
def boucle(n,c,c2,sc=150):       # looped wool: round loops of two shades
    m,b=principled(n,**{"Roughness":.95,"Specular IOR Level":.10,"Sheen Weight":.45,"Sheen Roughness":.45}); N,L,b=nodes(m); mp=coords(N,L); w=warp(N,L,mp.outputs[0],60,.012,2); v=N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value=sc; L(w,v.inputs["Vector"]); big=noise(N,L,mp.outputs[0],24,4)
    r=ramp(N,[(.05,c),(.75,c2)]); L(v.outputs["Distance"],r.inputs[0]); r2=ramp(N,[(.3,(.80,.80,.80)),(.7,(1.08,1.08,1.08))]); L(big.outputs[0],r2.inputs[0]); L(mix(N,L,1.,r.outputs[0],r2.outputs[0],"MULTIPLY"),b.inputs["Base Color"]); inv=mathn(N,L,"SUBTRACT",1.,v.outputs["Distance"]); p=bump(N,L,b,big.outputs[0],.5,.006); bump(N,L,b,inv,.75,.0045,p)
def linen(n,c,sc=520,sh=.25):
    m,b=principled(n,**{"Roughness":.88,"Specular IOR Level":.15,"Sheen Weight":sh,"Sheen Roughness":.4}); N,L,b=nodes(m); mp=coords(N,L); a=noise(N,L,mp.outputs[0],sc*.5,3); g=noise(N,L,mp.outputs[0],9,5); r=ramp(N,[(.3,tuple(q*.70 for q in c)),(.65,c)]); L(a.outputs[0],r.inputs[0]); r2=ramp(N,[(.3,(.86,)*3),(.7,(1.06,)*3)]); L(g.outputs[0],r2.inputs[0]); L(mix(N,L,1.,r.outputs[0],r2.outputs[0],"MULTIPLY"),b.inputs["Base Color"]); bump(N,L,b,a.outputs[0],.45,.0016)
viola("viola",None); viola("violat",None,1.5,.13); planks("nutc",(.122,.066,.037),(.034,.0165,.009),1,.2,.34,.15); planks("nutw",(.122,.066,.037),(.034,.0165,.009),2,.2,.34,.2); limestone("lime")
boucle("sofa",(.80,.80,.80),(.46,.46,.46)); boucle("oat2",(.50,.42,.325),(.25,.195,.14),120); linen("wine",(.070,.012,.017),300,.45); linen("flax",(.60,.52,.415)); linen("umber",(.115,.070,.045),300,.6); linen("sheerm",(.74,.69,.61))
linen("mohair",(.80,.80,.80),260,.55); principled("bronze",**{"Base Color":(.235,.140,.078,1),"Metallic":1.,"Roughness":.32}); principled("bronzed",**{"Base Color":(.070,.044,.028,1),"Metallic":1.,"Roughness":.42}); principled("soot",**{"Base Color":(.010,.009,.008,1),"Roughness":.7}); principled("cer",**{"Base Color":(.030,.026,.023,1),"Roughness":.55}); principled("ivory",**{"Base Color":(.72,.66,.56,1),"Roughness":.55,"Subsurface Weight":.15})
def emis(n,c,e): glow(n,c,e); M[n].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(0,0,0,1)
def LG(g,o): o['lg']=g; return o
VS["u"]=[(.0005,0),(.09,0),(.15,.07),(.175,.17),(.15,.28),(.075,.35),(.058,.40),(.070,.42),(.062,.42),(.05,.39)]
