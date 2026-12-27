import numpy as np,cv2
from PIL import Image
N={'hoodie-grey':(915,142),'tee-white':(903,127),'windbreaker':(892,75),'hoodie-orange':(896,138),'work-jacket':(881,149),'longsleeve':(885,63),'vest':(907,82)}
for n in N:
    a=np.load(f'img/{n}-h.npy').astype(np.float32);c,al=a[...,:3],a[...,3:]
    rgba=np.dstack([c[...,::-1],al]);im=Image.fromarray((np.clip(rgba,0,1)*255).astype(np.uint8),'RGBA').resize((1280,1600),Image.LANCZOS);im.save(f'as/{n}.webp',quality=88,method=6,exact=True)
    m=cv2.resize(al,(160,200),interpolation=cv2.INTER_AREA);m=cv2.GaussianBlur(np.pad(m,20),(0,0),5);cv2.imwrite(f'as/s-{n}.png',(m*255).astype(np.uint8))
Image.open('img/facade.png').save('as/facade.webp',quality=86,method=6,exact=True)
for n in('inner','shutter','shutterm'):Image.open(f'img/{n}.png').save(f'as/{n}.webp',quality=86,method=6)
