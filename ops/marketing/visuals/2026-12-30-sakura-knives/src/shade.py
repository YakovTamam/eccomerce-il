# python shade.py out.webp : shadow of blossoming branches, 120x60 cm. red = near layer, green = a softer, farther one
import sys,numpy as np; from PIL import Image,ImageDraw,ImageFilter; import math
K=10; W,H=1200,600; R=np.random.default_rng(8)
def layer(n,seed,blur,dens):
    r=np.random.default_rng(seed); im=Image.new("L",(W*2,H*2),255); d=ImageDraw.Draw(im)
    def flower(x,y,s):
        a0=r.uniform(0,6.3); sq=r.uniform(.45,1); an=r.uniform(0,3.1)
        for k in range(5):
            a=a0+k*math.tau/5; P=[]
            for t in np.linspace(0,math.tau,14): u=s*.62+math.cos(t)*s*.55; v=math.sin(t)*s*.42; p,q=u*math.cos(a)-v*math.sin(a),u*math.sin(a)+v*math.cos(a); q*=sq; P.append((x+p*math.cos(an)-q*math.sin(an),y+p*math.sin(an)+q*math.cos(an)))
            d.polygon(P,fill=int(r.uniform(35,85)))
    def branch(x,y,a,l,w,dep):
        st=int(l/14); 
        for i in range(st):
            a+=r.normal(0,.10); nx,ny=x+math.cos(a)*14,y+math.sin(a)*14; d.line([(x,y),(nx,ny)],fill=20,width=max(2,int(w*(1-.6*i/st)))); x,y=nx,ny
            if dep and r.random()<.10: branch(x,y,a+r.choice((-1,1))*r.uniform(.5,1.0),l*r.uniform(.3,.5),w*.55,dep-1)
            if r.random()<dens*(1.5 if w<9 else .5): 
                for _ in range(r.integers(1,4)): flower(x+r.normal(0,20),y+r.normal(0,20),r.uniform(17,27))
    for i in range(n): branch(-40+i*W*2/n+r.uniform(-80,80),r.uniform(-60,60) if i%2 else r.uniform(300,620),r.uniform(.12,.5)*(1 if i%2 else -.4),r.uniform(900,1300),r.uniform(12,18),2)
    return im.resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))
a,b=layer(3,3,4.5,.16),layer(2,12,9,.13); Image.merge("RGB",(a,b,Image.new("L",(W,H),255))).save(sys.argv[1],quality=82); Image.fromarray((np.asarray(a,"f4")*np.asarray(b,"f4")/255).astype("u1")).save("t_shade.png")
