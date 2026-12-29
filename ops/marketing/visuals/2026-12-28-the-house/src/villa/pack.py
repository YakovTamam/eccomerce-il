# EXR layers -> web files. Stored as y = log2(1+64x)/log2(1+64*16) per channel, 8 bit. usage pack.py room [preview]
import os; ND=os.environ.get("NEW","new"); SD=os.environ.get("SITE","site")
import bpy,numpy as np,sys,glob,os,json; from PIL import Image
EXPO=2**1.0; MX=16.
def exr(p): i=bpy.data.images.load(os.path.abspath(p)); i.colorspace_settings.name="Non-Color"; w,h=i.size; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h,w,4)[::-1,:,:3]
enc=lambda x: np.log2(1+64*np.clip(x,0,MX))/np.log2(1+64*MX); dec=lambda y: (2**(y*np.log2(1+64*MX))-1)/64
def lut():      # the film look, 32 steps a side, blue slices side by side
    n=32; g=np.linspace(0,1,n); B,G,R=np.meshgrid(g,g,g,indexing="ij"); A=np.zeros((n,n*n,4),np.float32); A[...,3]=1
    for b in range(n): A[:,b*n:(b+1)*n,0]=dec(R[b]); A[:,b*n:(b+1)*n,1]=dec(G[b]); A[:,b*n:(b+1)*n,2]=dec(B[b])
    i=bpy.data.images.new("lut",n*n,n,float_buffer=True); i.colorspace_settings.name="Linear Rec.709"; i.pixels.foreach_set(A[::-1].ravel()); s=bpy.context.scene; s.view_settings.view_transform="AgX"; s.view_settings.look="AgX - High Contrast"; s.view_settings.exposure=0; s.render.image_settings.file_format="PNG"; i.save_render(os.path.abspath(SD+"/i/film.webp"),scene=s)
    p=SD+"/i/film.webp"; im=Image.open(p).convert("RGB"); im.save(p,lossless=True,exact=True,method=6)  # the admin route serves webp, not png
    return np.asarray(im).astype(float)/255
def film(x,L):
    y=np.clip(enc(x),0,1)*31; z=y[...,2]; z0=np.floor(z).astype(int); f=(z-z0)[...,None]; from scipy.ndimage import map_coordinates as mc
    def at(k): return np.stack([mc(L[...,c],[y[...,1],k*32+y[...,0]],order=1) for c in range(3)],-1)
    return at(z0)*(1-f)+at(np.minimum(z0+1,31))*f
if __name__=="__main__":
    room=sys.argv[1]; os.makedirs(SD+"/i",exist_ok=True); os.makedirs(SD+"/r",exist_ok=True); L=lut(); tot=0
    for p in sorted(glob.glob(f"{ND}/{room}_*_fire*.exr")):
        b=os.path.basename(p).split("_fire")[0];
        if not glob.glob(f"{ND}/{b}_z*.exr"): continue  # still rendering
        g=lambda n: glob.glob(f"{ND}/{b}_{n}*.exr")[0]; X={n:exr(g(n))*EXPO*(.62 if (room,n)==("dining","room") else 1) for n in ("out","room","fire")}
        for n,x in X.items(): f=f"{SD}/r/{b}_{n}.webp"; Image.fromarray((enc(x)*255+.5).astype("uint8")).save(f,quality=84,method=6); tot+=os.path.getsize(f)
        m=exr(g("mask")); z=exr(g("z"))[...,0]; d=1/np.clip(z,.6,1e4)     # inverse depth, 1 = .6*? metres
        cov=m[...,0]; num=np.where(cov>.4,np.round(m[...,1]/np.maximum(cov,1e-3)*12),0); from scipy.ndimage import distance_transform_edt as near, grey_dilation, gaussian_filter
        cov=np.clip(cov*2.4,0,1); lea=np.where(m[...,1]>7.5/12*np.maximum(m[...,0],1e-3),m[...,0],0)*(np.abs(m[...,1]/np.maximum(m[...,0],1e-3)*12-8)<.5); cov=np.maximum(cov,gaussian_filter(grey_dilation(np.clip(lea*3,0,1),3),.7))  # dark leather: no pale rim
        if num.any(): num=num[tuple(near(num==0,return_distances=False,return_indices=True))]
        hh,ww=d.shape; D=gaussian_filter(grey_dilation(gaussian_filter(d,1),ww//60),ww/70);  # soft on purpose: thin things (candles, stems) lean together with what is around them
        hf=lambda q,k: np.asarray(Image.fromarray((np.clip(q,0,1)*255).astype("uint8")).resize((ww,hh),k))/255.
        # cloth: coverage, full size. map: depth | effect | cloth number, half size
        f1=f"{SD}/r/{b}_cloth.webp"; Image.fromarray((np.clip(cov,0,1)*255+.5).astype("uint8")).save(f1,quality=80,method=6); f2=f"{SD}/r/{b}_map.webp"; a=np.stack([D/.8,hf(m[...,2],Image.BILINEAR),hf(num*23/255,Image.NEAREST)],-1); Image.fromarray((np.clip(a,0,1)*255+.5).astype("uint8")).save(f2,lossless=True,method=6); tot+=os.path.getsize(f1)+os.path.getsize(f2)
        h,w=X["out"].shape[:2]; cv=np.asarray(Image.fromarray((np.clip(cov,0,1)*255).astype("uint8")).resize((w,h),Image.BILINEAR))[...,None]/255.; nm=np.asarray(Image.fromarray(num.astype("uint8")).resize((w,h),Image.NEAREST)); T=np.ones((12,3)); T.__setitem__(1,(.82,.72,.585)); T[2]=(.115,.058,.036); T[3]=(.120,.062,.038); T[4]=(.78,.68,.55); T[5]=(.078,.080,.048); T[6]=(.135,.024,.031); T[7]=(.76,.66,.53); T[8]=(.165,.086,.056); T[9]=(.17,.092,.058); T[10]=(.80,.70,.565); T[11]=(.60,.52,.43)
        x=sum(X.values()); x=x*(1-cv)+x*T[nm]*cv; Image.fromarray((film(x,L)*255+.5).astype("uint8")).save(f"{SD}/i/{b}.jpg",quality=86); print(b,w,h,flush=True)
    print(round(tot/1e6,2),"MB")
    P={os.path.basename(f)[:-9]:json.load(open(f)) for f in glob.glob(f"{ND}/*_pts.json")}; J={r:{k:v for k,v in q.items() if k.startswith("main")} for r,q in P.items()}
    J.get("salon",{}).get("main_tall",{}).update(sofa=[.30,.575])  # on a phone only the sofa's end is in the picture
    J.get("salon",{}).get("main_wide",{}).update(chair=[.845,.70])  # beside the room's name, not under it
    open(f"{SD}/points.js","w").write("// Written by pack.py: where each piece stands in the main pictures, 0..1 from the top left.\nconst POINTS = "+json.dumps(J,separators=(",",":"),sort_keys=True)+";\n")
