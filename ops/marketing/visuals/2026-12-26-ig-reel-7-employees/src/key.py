import numpy as np
from PIL import Image,ImageFilter
for n in ['d1','d2','d3','d4','d5','d6','d7','d8','hand']:
    a=np.asarray(Image.open(n+'.png').convert('RGB')).astype(float);r,g,b=a[...,0],a[...,1],a[...,2]
    ex=g-np.maximum(r,b); m=ex>70
    ys,xs=np.where(m); lo=lambda v:np.percentile(v,.3); hi=lambda v:np.percentile(v,99.7)
    box=[int(lo(xs)),int(lo(ys)),int(hi(xs)),int(hi(ys))]
    al=1-np.clip((ex-25)/60,0,1)
    x0,y0,x1,y1=box; M=np.zeros_like(al,bool); M[max(0,y0-14):y1+15,max(0,x0-14):x1+15]=1; al[~M]=1
    g2=np.minimum(g,np.maximum(r,b)*1.02)   # despill
    o=np.dstack([r,g2,b,al*255]).clip(0,255).astype('uint8')
    Image.fromarray(o).save(n+'-key.png'); print(n,box,m.mean().round(3))
