import sys,os
from rembg import remove,new_session
from PIL import Image
s=new_session('birefnet-general-lite')
for n in sys.argv[1:]:
    im=Image.open(f'/home/user/eccomerce-il/public/demo/street-{n}.webp').convert('RGB')
    im=im.resize((im.width*2,im.height*2),Image.LANCZOS)
    remove(im,session=s,only_mask=True).save(f'img/b-{n}.png');print(n,flush=True)
