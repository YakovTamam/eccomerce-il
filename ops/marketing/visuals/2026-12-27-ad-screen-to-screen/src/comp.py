# usage: comp.py clip outdir  -> replaces the green screen with ui0/ui per frame
import cv2,numpy as np,sys,os
clip,out=sys.argv[1:3];os.makedirs(out,exist_ok=True)
ui0=cv2.imread('ui0.png').astype(np.float32);ui1=cv2.imread('ui.png').astype(np.float32)
cap=cv2.VideoCapture(clip);F=[]
while True:
    ok,f=cap.read()
    if not ok:break
    F.append(f)
def quad(f):
    b,g,r=[c.astype(np.int16) for c in cv2.split(f)]
    m=((g-np.maximum(b,r))>70).astype(np.uint8)*255
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5)))
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=max(cs,key=cv2.contourArea)
    p=cv2.convexHull(c)[:,0].astype(np.float32);x,y,w,h=cv2.boundingRect(p);H,W=f.shape[:2]
    # fit a line to the straight middle part of each side
    L=[]
    q=c[:,0].astype(np.float32)
    top,bot=q[:,1].min(),q[:,1].max();le,ri=q[:,0].min(),q[:,0].max()
    ym=(q[:,1]>top+.2*h)&(q[:,1]<top+.6*h);cx=np.median(q[:,0])
    for sel in [ym&(q[:,0]<le+.3*w),ym&(q[:,0]>ri-.3*w)]:
        L.append(np.polyfit(q[sel,1],q[sel,0],1))       # x=a*y+b
    # corners projected from extremes along the long axis
    a=(L[0][0]+L[1][0])/2;ux=np.array([1,-a]);ux/=np.linalg.norm(ux);uy=np.array([a,1]);uy/=np.linalg.norm(uy)
    s=q@uy;t0,t1=np.percentile(s,.3),np.percentile(s,99.7)
    def pt(l,t):
        # point on x=a*y+b with p.uy=t
        y=(t-l[1]*uy[0])/(l[0]*uy[0]+uy[1]);return [l[0]*y+l[1],y]
    return np.float32([pt(L[0],t0),pt(L[1],t0),pt(L[1],t1),pt(L[0],t1)]),m
Q=[quad(f)[0] for f in F];Q=np.array(Q)
k=np.array([1,2,3,2,1])/9;S=Q.copy();P=np.pad(Q,((2,2),(0,0),(0,0)),mode='edge')
for i in range(len(Q)):S[i]=(P[i:i+5]*k[:,None,None]).sum(0)
h,w=ui1.shape[:2];src=np.float32([[0,0],[w,0],[w,h],[0,h]])
fps=cap.get(5);print(len(F),fps,F[0].shape);print(S[0],S[len(S)//2],S[-1])
for i,f in enumerate(F):
    t=i/fps;a=np.clip((t-.9)/.25,0,1);ui=ui0*(1-a)+ui1*a
    H=cv2.getPerspectiveTransform(src,S[i]);sc=np.linalg.norm(S[i][1]-S[i][0])/w
    u=cv2.GaussianBlur(ui,(0,0),max(.01,.45/sc)) if sc<.8 else ui
    W=cv2.warpPerspective(u,H,(f.shape[1],f.shape[0]),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    F32=f.astype(np.float32);b,g,r=cv2.split(F32);mx=np.maximum(b,r)
    al=np.clip((g-mx-18)/70,0,1);al=cv2.GaussianBlur(al,(0,0),.8)
    g2=np.minimum(g,np.maximum(b,(r*.5+b*.5))*1.0+1);fg=cv2.merge([b,g2,r])
    o=fg*(1-al[...,None])+W*al[...,None]
    cv2.imwrite(f'{out}/{i+1:04d}.png',np.clip(o,0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,1])
