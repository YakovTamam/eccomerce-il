import cv2,numpy as np,sys
from scipy import ndimage as nd
N='hoodie-grey tee-white windbreaker hoodie-orange work-jacket longsleeve vest hoodie-zip tee-black work-pants'.split()
R=[]
for n in N:
    s=cv2.imread(f'img/s-{n}.png').astype(np.float32)/255;m=cv2.imread(f'img/b-{n}.png',0).astype(np.float32)/255
    # keep the main shape (and what touches it), refine the edge against the photo
    lab,k=nd.label(m>.3);sz=nd.sum(m>.3,lab,range(1,k+1));keep=np.isin(lab,[i+1 for i,z in enumerate(sz) if z>.01*max(sz) ]);m=m*nd.binary_dilation(keep,iterations=6)
    g=cv2.cvtColor(s,cv2.COLOR_BGR2GRAY);r=8;box=lambda a:cv2.blur(a,(2*r+1,2*r+1));mg,mp=box(g),box(m);a=(box(g*m)-mg*mp)/(box(g*g)-mg*mg+1e-3);b=mp-a*mg;q=np.clip(box(a)*g+box(b),0,1);edge=(m>.02)&(m<.98);edge=nd.binary_dilation(edge,iterations=4);al=np.where(edge,.5*q+.5*m,m);al=np.clip((al-.18)/.68,0,1)
    # pull colour from inside so no concrete shows on the rim
    sure=al>.985;idx=nd.distance_transform_edt(~sure,return_distances=False,return_indices=True);col=s[idx[0],idx[1]];col=cv2.GaussianBlur(col,(0,0),1.2);w=al[...,None]**2;c=s*w+col*(1-w)
    np.save(f'img/{n}.npy',np.dstack([c,al]).astype(np.float16));ys,xs=np.where(al>.5);print(n,xs.min(),xs.max(),ys.min(),ys.max())
    bg=np.float32([.72,.74,.75]);o=c*al[...,None]+bg*(1-al[...,None]);R.append(cv2.resize((o*255).astype(np.uint8),(480,600),interpolation=cv2.INTER_AREA))
cv2.imwrite('img/cut.jpg',np.vstack([np.hstack(R[:5]),np.hstack(R[5:])]))
