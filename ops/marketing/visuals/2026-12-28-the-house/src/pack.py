# Packs rendered frames for the site: picture on top, below it two half-size masks (sofa | armchair). Also writes points.js.
import sys,os,glob,json
from PIL import Image
Q=int(sys.argv[1]) if len(sys.argv)>1 else 74; n=tot=0; P={"wide":{},"tall":{}}
for f in glob.glob("seq/*_m.png"):
    b=f[:-6]; fmt,k=os.path.basename(b).split("_"); out=f"site/{fmt}/{k}.webp"
    if not os.path.exists(b+".png"): continue
    if os.path.exists(out) and os.path.getmtime(out)>os.path.getmtime(f) and "all" not in sys.argv: n+=1; tot+=os.path.getsize(out); continue
    a=Image.open(b+".png").convert("RGB"); w,h=a.size; w-=w%4; h-=h%4; a=a.resize((w,h)) if a.size!=(w,h) else a
    m=Image.open(f).convert("RGB").resize((w//2,h//2),Image.LANCZOS); r,g,_=m.split()
    o=Image.new("RGB",(w,h*3//2)); o.paste(a,(0,0)); o.paste(Image.merge("RGB",(r,r,r)),(0,h)); o.paste(Image.merge("RGB",(g,g,g)),(w//2,h))
    o.save(out,quality=82 if k in "hd" else Q,method=5); n+=1; tot+=os.path.getsize(out)
for f in glob.glob("seq/pts_*.json"): P[os.path.basename(f).split("_")[1]].update(json.load(open(f)))
open("site/points.js","w").write("// Where each piece sits in every frame, 0..1 from the top left. Written by pack.py.\nconst PTS = "+json.dumps(P,separators=(",",":"),sort_keys=True)+";\n")
print(n,"frames",round(tot/1e6,1),"MB",{k:len(v) for k,v in P.items()})
