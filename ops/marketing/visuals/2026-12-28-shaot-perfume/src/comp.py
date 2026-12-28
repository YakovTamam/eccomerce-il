# Vertical video: the big screen, the phone in front of it, and the light both throw into a dark room.
import sys,os,numpy as np
from PIL import Image,ImageDraw,ImageFilter
a,b=int(sys.argv[1]),int(sys.argv[2]);W,H=1080,1920
os.makedirs('rec/reel',exist_ok=True)
SW,SH=1060,596;SX,SY=(W-SW)//2,440          # screen
PW,PH=386,835;PX,PY=(W-PW)//2,900           # phone glass
S=2
def rr(w,h,r):
    m=Image.new('L',(w*S,h*S),0);ImageDraw.Draw(m).rounded_rectangle((0,0,w*S-1,h*S-1),r*S,fill=255);return m.resize((w,h),Image.LANCZOS)
sm=rr(SW,SH,8);pm=rr(PW,PH,48)
bez=Image.new('RGB',(W,H));d=ImageDraw.Draw(bez)
rng=np.random.default_rng(1);grain=[rng.normal(0,2.2,(H,W,1)).astype('f4') for _ in range(6)]
yy,xx=np.mgrid[0:H,0:W].astype('f4')
desk=1300
wall=np.clip(1-np.abs(yy-750)/900,0,1)[...,None]
T=[(Image.open(f't{i}.png'),s,e) for i,(s,e) in enumerate([(0,118),(150,290),(392,480)])]
body=rr(PW+26,PH+26,66);edge=rr(PW+32,PH+32,69)
shadow=Image.new('L',(W,H),0);shadow.paste(rr(PW+70,PH+60,80),(PX-35,PY-10));shadow=np.asarray(shadow.filter(ImageFilter.GaussianBlur(38)),'f4')[...,None]/255
for f in range(a,b):
    s=Image.open(f'rec/wide/{f:04d}.jpg');p=Image.open(f'rec/phone/{f:04d}.jpg')
    s1=s.resize((SW,SH),Image.LANCZOS)
    # light in the room: the screen's own picture, far out of focus
    g=Image.new('RGB',(W//8,H//8));t=s.resize((SW*13//80,SH*2//8));g.paste(t,((W//8-t.width)//2,SY//8-9));g=g.filter(ImageFilter.GaussianBlur(19)).resize((W,H),Image.BICUBIC)
    base=np.asarray(g,'f4')*2.1*wall+np.array([7,7,9],'f4')
    # desk: mirrored, stretched, blurred
    r=s1.transpose(Image.FLIP_TOP_BOTTOM).resize((W,H-desk+160)).filter(ImageFilter.GaussianBlur(26))
    ra=np.asarray(r,'f4')[:H-desk]
    fall=np.clip(1-(yy[desk:]-desk)/620,0,1)[...,None]**1.4
    base[desk:]=base[desk:]*.55+ra*.42*fall+np.array([6,6,7],'f4')
    base[desk-2:desk]*=1.25
    im=Image.fromarray(np.clip(base,0,255).astype('u1'))
    d=ImageDraw.Draw(im)
    d.rectangle((W//2-70,SY+SH+10,W//2+70,desk+22),fill=(13,13,15))
    d.rounded_rectangle((SX-12,SY-12,SX+SW+11,SY+SH+17),16,fill=(9,9,10),outline=(38,38,42),width=2)
    im.paste(s1,(SX,SY),sm)
    arr=np.asarray(im,'f4')*(1-.72*shadow);im=Image.fromarray(arr.astype('u1'))
    im.paste((92,92,98),(PX-16,PY-16),edge);im.paste((5,5,6),(PX-13,PY-13),body)
    im.paste(p.resize((PW,PH),Image.LANCZOS),(PX,PY),pm)
    ImageDraw.Draw(im).rounded_rectangle((W//2-58,PY+13,W//2+58,PY+43),15,fill=(0,0,0))
    for t,s0,e0 in T:
        o=min(1,(f-s0+(12 if s0==0 else 0))/12,(e0-f+(12 if e0==480 else 0))/12)
        if o>0:
            c=t.copy();c.putalpha(c.getchannel('A').point(lambda v:int(v*o)));im.paste(c,(0,96),c)
    # slow breathing camera
    q=2*np.pi*f/480;z=1.018+.010*np.sin(q);dx=5*np.sin(q*2);dy=6*np.sin(q*3+1)
    im=im.transform((W,H),Image.AFFINE,(1/z,0,W/2-(W/2+dx)/z,0,1/z,H/2-(H/2+dy)/z),Image.BICUBIC)
    out=np.asarray(im,'f4')+grain[f%6]
    Image.fromarray(np.clip(out,0,255).astype('u1')).save(f'rec/reel/{f:04d}.jpg',quality=95)
