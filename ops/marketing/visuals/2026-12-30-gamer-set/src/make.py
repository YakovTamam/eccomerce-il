# python make.py <frames dir> <pal> <out dir> <part> <parts> [caption.png] : puts the recording on the set
import json,sys,glob,math; from comp import *
D,pal,O,a,n=sys.argv[1:6]; a,n=int(a),int(n); cap=Image.open(sys.argv[6]).convert("RGBA") if len(sys.argv)>6 else None
os.makedirs(O,exist_ok=True); R=Room(lay="out/full6",pal=pal.split(',')[0]); fs=sorted(glob.glob(D+"/*.jpg")); N=len(fs)
if ',' in pal:   # room colour per frame: names in pal.json {frame: palette}, 12 frames of cross-fade
    K=sorted((int(a),b) for a,b in json.load(open(D+'.json')).items()); T={b:R.tint(b) for b in {b for _,b in K}}
    def light(k):
        i=max(j for j,(a,_) in enumerate(K) if a<=k); u=min(1,(k-K[i][0])/float(os.environ.get("FADE","12"))) if i else 1; u=u*u*(3-2*u); A=T[K[i][1]]; B=T[K[i-1][1]]; R.base,R.baseglow=(A if u==1 else tuple(x*u+y*(1-u) for x,y in zip(A,B)))
else: light=lambda k: None
for k in range(a,N,n):
    p=f"{O}/{k:04d}.jpg"
    if os.path.exists(p): continue
    t=k/30; light(k); im=R.frame(Image.open(fs[k]),k,1+.012*math.sin(t*37)*math.sin(t*5.3))
    # hand-held: slow push with a small sway
    z=1.007+.009*(k/N); dx=2.0*math.sin(t*1.1)+1.0*math.sin(t*2.7+1); dy=2.2*math.sin(t*.9+2)+1.2*math.sin(t*2.2); th=math.radians(.10*math.sin(t*.8)); c,s=math.cos(th)/z,math.sin(th)/z; cx,cy=540,800
    im=im.transform(im.size,Image.AFFINE,(c,-s,cx-c*(cx+dx)+s*(cy+dy),s,c,cy-s*(cx+dx)-c*(cy+dy)),Image.BICUBIC)
    if cap: im.paste(cap,(0,0),cap)
    im.save(p,quality=95,subsampling=0)
print("PART",a,"done")
