import numpy as np,cv2,re,json
from scipy import ndimage as nd
src=open('pack.py').read();N=eval(re.search(r'N=(\{.*?\})\n',src,re.S).group(1));out={};P=[]
for n,(hx,hy) in N.items():
    a=np.load(f'img/{n}.npy').astype(np.float32);al=a[...,3];c=a[...,:3]
    # follow the wire down from the hook until it splits into the hanger's shoulders
    y=hy+110;xs=[]
    while y<hy+420:
        r=np.where(al[y,hx-160:hx+160]>.5)[0]
        if len(r)==0: y+=1;continue
        if r.max()-r.min()>34:break
        xs.append((y,hx-160+r.mean()));y+=1
    ny=int(xs[-1][0])-4 if xs else y;nx=float(np.mean([v for q,v in xs[-14:]])) if xs else hx
    if n=='vest':ny,nx=308,918.;hy=82
    # cast shadow that came along with the right shoulder
    lum=c.max(2);reg=np.zeros(al.shape,bool)
    if n=='windbreaker':reg[330:640,1150:1500]=1
    elif n in('longsleeve','tee-white'):reg[300:660 if n=='longsleeve' else 9999]=1;reg[:520,560:1130]=0
    lim={'longsleeve':.17,'tee-white':.30,'hoodie-orange':.20,'hoodie-grey':.13}.get(n,.17)
    if reg.any():
        dk=(lum<lim)&(al>.05)&reg;outs=nd.binary_dilation(al<.05,iterations=5);lab,k=nd.label(dk);good=np.unique(lab[outs&dk]);sz=nd.sum(dk,lab,good);kill=np.isin(lab,[g for g,z in zip(good,sz) if g and z>120])
        body=nd.binary_opening((al>.5)&~nd.binary_dilation(kill,iterations=3),iterations=3)|((al>.02)&~reg)
        soft=cv2.GaussianBlur(body.astype(np.float32),(0,0),1.5);near=nd.binary_dilation(kill,iterations=8);print(n,'shadow px',kill.sum());al[near]=np.minimum(al,np.clip((soft-.35)/.4,0,1))[near]
    cut=ny-6;al[:cut]=0
    cx,cy=nx-6,min(hy,ny-150);S=4;m=np.zeros((ny+60,1792),np.uint8);m=cv2.resize(m,None,fx=S,fy=S)
    R=52;pts=[(cx+R*np.cos(t),cy-R*np.sin(t)) for t in np.linspace(np.radians(205),np.radians(-38),60)]
    p0=pts[-1];p3=(nx,cy+R+46);t0=np.radians(-38);d=np.array([np.sin(t0),np.cos(t0)])
    for t in np.linspace(0,1,24)[1:]:
        p1=(p0[0]+d[0]*30,p0[1]+d[1]*30);p2=(nx,p3[1]-34);q=[(1-t)**3*p0[i]+3*(1-t)**2*t*p1[i]+3*(1-t)*t*t*p2[i]+t**3*p3[i] for i in(0,1)];pts.append(tuple(q))
    pts.append((nx,ny+8));pp=(np.array(pts)*S).astype(np.int32)
    cv2.polylines(m,[pp],False,255,15*S,cv2.LINE_AA);cv2.circle(m,tuple(int(v) for v in pp[0]),9*S,255,-1);h=np.zeros_like(m);cv2.polylines(h,[pp-np.array([3*S,2*S])],False,255,4*S,cv2.LINE_AA)
    m=cv2.resize(m,(1792,ny+60),interpolation=cv2.INTER_AREA).astype(np.float32)/255;h=cv2.GaussianBlur(cv2.resize(h,(1792,ny+60),interpolation=cv2.INTER_AREA).astype(np.float32)/255,(0,0),1)
    w=m*(1-al[:ny+60]*(np.arange(ny+60)>ny+4)[:,None]);col=np.float32([.055,.05,.05])+h[...,None]*.24
    c[:ny+60]=c[:ny+60]*(1-w[...,None])+col*w[...,None];al[:ny+60]=np.maximum(al[:ny+60],m)
    c[:cut][m[:cut]<=.001]=.05
    if n=='hoodie-orange':
        reg=np.zeros(al.shape,np.uint8);b=(c[...,0]>.42)&(al>.05);b[:420]=0;b[760:]=0;b[:,:760]=0;b[:,1060:]=0;print('white px',b.sum());reg[b]=1;reg=cv2.dilate(reg,np.ones((13,13)));q=cv2.inpaint((np.clip(c,0,1)*255).astype(np.uint8),reg,7,cv2.INPAINT_TELEA);c[reg>0]=q[reg>0]/255.;hole=np.zeros_like(reg);hole[420:760,760:1060]=1;al[(hole>0)&(al>.02)]=1
    out[n]=(round(cx),round(cy));np.save(f'img/{n}-h.npy',np.dstack([c,al]).astype(np.float16))
    o=c*al[...,None]+.72*(1-al[...,None]);P.append(cv2.resize((np.clip(o,0,1)*255).astype(np.uint8)[:,:],(480,600),interpolation=cv2.INTER_AREA))
P.append(np.full_like(P[0],180));cv2.imwrite('out/z.png',np.vstack([np.hstack(P[:4]),np.hstack(P[4:])]));print(json.dumps(out))
