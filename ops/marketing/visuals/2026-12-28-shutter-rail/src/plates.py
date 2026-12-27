import cv2,numpy as np
e=cv2.imread('img/ext.png').astype(np.float32);i=cv2.imread('img/int.png').astype(np.float32)
X0,X1,Y0,YL,Y1=704,2010,516,590,1232
pr=e[YL:Y1-20,900:1800].mean((1,2));pr-=cv2.GaussianBlur(pr[:,None],(1,61),0)[:,0];ac=[(pr[k:]*pr[:-k]).mean() for k in range(20,45)];p=20+int(np.argmax(ac));print('slat',p)
s=e[YL:Y1,X0:X1];n=YL-Y0;k=int(np.ceil(n/p))+1;best=min(range(k*p-3,k*p+4),key=lambda d:abs(s[d-6:d]-s[:6]).mean() if d-6>=0 else 9e9)
top=s[best-n:best] if best>=n else s[:n];sh=np.vstack([top,s]);sh=np.clip((sh/255)**.86*255*1.12,0,255)
w=cv2.imread('img/word.png',0).astype(np.float32)/255;w=cv2.resize(w,(sh.shape[1],sh.shape[0]))
rng=np.random.default_rng(3);nz=cv2.GaussianBlur(rng.normal(size=w.shape).astype(np.float32),(0,0),14);nz/=nz.std();fn=cv2.GaussianBlur(rng.normal(size=w.shape).astype(np.float32),(0,0),1.1);fn/=fn.std()
m=cv2.GaussianBlur(w,(0,0),1.6)*np.clip(.93+.05*nz+.05*fn-.10*(fn>1.7),0,1);over=cv2.GaussianBlur(w,(0,0),13)*.10*(1-w);m=np.clip(m+over,0,.97)
L=sh.mean(2);rel=np.clip(L/cv2.GaussianBlur(L,(0,0),22),.25,1.5);paint=np.float32([206,222,232])[None,None]*(rel[...,None]**.75)*.86
base=sh;cv2.imwrite('img/shutter.png',np.clip(sh*(1-m[...,None])+paint*m[...,None],0,255))
ww=np.zeros_like(w);q=cv2.resize(w,None,fx=.50,fy=.80,interpolation=cv2.INTER_AREA);y0=78;x0=(w.shape[1]-q.shape[1])//2;ww[y0:y0+q.shape[0],x0:x0+q.shape[1]]=q
m=cv2.GaussianBlur(ww,(0,0),1.6)*np.clip(.93+.05*nz+.05*fn-.10*(fn>1.7),0,1)+cv2.GaussianBlur(ww,(0,0),13)*.10*(1-ww);m=np.clip(m,0,.97)
cv2.imwrite('img/shutterm.png',np.clip(base*(1-m[...,None])+paint*m[...,None],0,255));sh=base;print(sh.shape)
# facade with a hole (alpha), interior without the rail
a=np.full(e.shape[:2],255,np.uint8);a[Y0:Y1-2,X0:X1]=0;a=cv2.GaussianBlur(a,(0,0),.8);cv2.imwrite('img/facade.png',np.dstack([np.clip(e,0,255).astype(np.uint8),a]))
def heal(im,x0,x1,y0,y1,dx,dy,f=7):
    src=np.roll(im,(-dy,-dx),(0,1));m=np.zeros(im.shape[:2],np.float32);m[y0:y1,x0:x1]=1;m=cv2.GaussianBlur(m,(0,0),f/2)[...,None]
    lo=lambda z:cv2.GaussianBlur(z,(0,0),25);mm=np.zeros(im.shape[:2],np.uint8);mm[y0-4:y1+4,x0-4:x1+4]=1
    sm=cv2.resize(cv2.inpaint(cv2.resize(im,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA).astype(np.uint8),cv2.dilate(cv2.resize(mm,None,fx=.25,fy=.25,interpolation=cv2.INTER_NEAREST),np.ones((3,3))),6,cv2.INPAINT_TELEA),(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    return im*(1-m)+(lo(sm)+src-lo(src))*m
i=heal(i,360,2360,374,414,0,112);
for x in (516,2203):i=heal(i,x-34,x+34,30,382,90 if x<1000 else -90,0)
cv2.imwrite('img/inner.png',np.clip(i,0,255))
cv2.imwrite('img/z.jpg',np.vstack([cv2.resize(np.clip(i,0,255),(1306,735)),cv2.resize(np.clip(sh,0,255),(1306,716))]))
