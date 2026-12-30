# Empty niche: what each of the five pictures shows around its own bottle, put together; the rest filled from nearby stone
import numpy as np; from PIL import Image,ImageDraw; from scipy.ndimage import gaussian_filter,binary_dilation,distance_transform_edt
A='/home/user/eccomerce-il/ops/marketing/visuals/2026-12-28-shaot-perfume/src/as/'; W,H=1300,2312
lin=lambda a: np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); srgb=lambda a: np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-9,1)**(1/2.4)-.055)
I=[lin(np.asarray(Image.open(A+f'b{k}.webp').convert('RGB'),'f4')/255) for k in range(5)]
# rough outlines of the old bottles and their shadows, picture px
SH={0:[('e',(370,1255,920,1815)),('r',(560,1030,740,1330)),('e',(300,1750,1000,1870))],1:[('r',(470,1225,825,1815)),('r',(560,1005,740,1260)),('e',(430,1740,870,1850))],2:[('r',(440,1225,860,1820)),('r',(500,1005,800,1250)),('e',(360,1730,940,1860))],3:[('p',[(545,1070),(755,1070),(810,1830),(490,1830)]),('r',(575,840,730,1100)),('e',(400,1740,900,1850))],4:[('e',(420,1190,880,1900)),('r',(565,1000,735,1260)),('e',(370,1760,930,1850))]}
M=[]
for k in range(5):
    m=Image.new('L',(W,H)); d=ImageDraw.Draw(m)
    for t,b in SH[k]: (d.ellipse if t=='e' else d.rectangle if t=='r' else d.polygon)(b,fill=255)
    M.append(np.asarray(m)>0)
lum=[i@np.array([.3,.55,.15],'f4') for i in I]
# bring every picture to one brightness, slowly varying, using places all of them see
ok=~np.any(M,0); g=lambda a,s: gaussian_filter(a,s)
ref=lum[4]; tot=np.zeros((H,W),'f4'); w=np.zeros((H,W),'f4')
for k in range(5):
    q=(~M[k]).astype('f4')*(~M[4]); r=(g(ref*q,60)+1e-5)/(g(lum[k]*q,60)+1e-5); a=np.clip(distance_transform_edt(~M[k])/30,0,1); tot+=lum[k]*r*a; w+=a
base=np.where(w>0,tot/np.maximum(w,1e-6),0); hole=w<.02; print('hole px',hole.sum(),np.argwhere(hole).min(0),np.argwhere(hole).max(0))
# hole: stone from the upper part of the niche, brightness carried over from the rim
src=ref/(g(ref,45)+1e-4); ys,xs=np.nonzero(binary_dilation(hole,iterations=26)); fill=np.ones((H,W),'f4'); 
sy=ys-((ys.min()-560)); fill[ys,xs]=src[np.clip(600+np.abs(((ys-ys.min())%760)-380),0,H-1),xs]
q=(~hole).astype('f4'); low=base*q; acc=np.zeros_like(base); ww=np.zeros_like(base)
for s in(20,45,90,160): b=g(low,s)/(g(q,s)+1e-6); c=g(q,s); acc+=b*c; ww+=c
low=acc/ww; f=np.clip(1-distance_transform_edt(~hole)/24,0,1); f=f*f*(3-2*f); base=base*(1-f)+low*fill*f
np.save('base.npy',base.astype('f4'))
# colour of each hour: smooth ratio against the brightness
for k in range(5):
    q=(~binary_dilation(M[k],iterations=8)).astype('f4'); L=g(lum[k]*q,70)+1e-5; C=np.stack([g(I[k][...,c]*q,70) for c in range(3)],-1)/L[...,None]; gain=g(lum[k]*q,120)/(g(base*q,120)+1e-5)
    P=base[...,None]*C*np.clip(gain,.4,1.6)[...,None]; a=np.clip(distance_transform_edt(~M[k])/40,0,1)[...,None]; P=P*(1-a)+I[k]*a
    np.save(f'plate{k}.npy',P.astype('f4')); Image.fromarray((np.clip(srgb(P),0,1)*255+.5).astype('u1')).save(f'plate{k}.png')
S=Image.new('RGB',(2500,1000)); [S.paste(Image.open(f'plate{k}.png').crop((150,600,1150,2000)).resize((498,697)),(k*500,0)) for k in range(5)]; S.crop((0,0,2500,700)).save('plates.jpg')
