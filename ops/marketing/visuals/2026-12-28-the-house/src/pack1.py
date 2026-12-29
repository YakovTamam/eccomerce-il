import runpy,sys,os
from PIL import Image,ImageChops
sys.argv=["pack.py","84","all"]; runpy.run_path("pack.py")
# whole pictures for browsers without WebGL: the default fabrics are painted in
L=[((i/255)**2.2) for i in range(256)]
for f in("wide","tall"):
    for k,n in(("h","hall"),("o20","stage")):
        a=Image.open(f"seq/{f}_{k}.png").convert("RGB"); m=Image.open(f"seq/{f}_{k}_m.png").convert("RGB").resize(a.size); r,g,_=m.split()
        for mask,t in((r,(.56,.135,.045)),(g,(.88,.78,.64))):
            b=Image.merge("RGB",[c.point([round(255*((x*q)**(1/2.2))) for x in L]) for c,q in zip(a.split(),t)]); a.paste(b,(0,0),mask)
        a.save(f"site/i/still-{f}-{n}.jpg",quality=84)
