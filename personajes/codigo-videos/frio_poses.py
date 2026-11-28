# Recorte limpio (método de poses.py) de las expresiones nuevas, quitando la etiqueta rosa de abajo
import json, numpy as np, scipy.ndimage as nd
from PIL import Image, ImageFilter, ImageDraw
I="/tmp/claude-0/-home-user/b4a775bb-e2ea-54c3-9a01-90c55f584834/images"; OUT="/home/user/video/public/modelos"
cajas=json.load(open(f"{OUT}/crudo/cajas.json"))
SEL={"argos/asustado":"h14_022","argos/triste-cara":"h12_024","argos/llorando-cara":"h12_026","argos/triste":"h14_049",
     "laika/asustada":"h14_025","laika/triste":"h14_050","laika/llorando-cara":"h14_030","laika/triste2":"h13_039"}
import os
for nombre,k in SEL.items():
    os.makedirs(f"{OUT}/{nombre.split('/')[0]}",exist_ok=True)
    h=int(k[1:3]); x0,y0,x1,y1=cajas[k]; im=Image.open(f"{I}/{h}.webp").convert("RGB")
    x0,y0,x1,y1=max(0,x0-6),max(0,y0-6),x1+6,y1+2
    a=np.asarray(im.crop((x0,y0,x1,y1))).astype(int); r,g,b=a[...,0],a[...,1],a[...,2]
    rosa=(r>225)&(r-g>18)&(g>150)&(b>160)
    # etiqueta: filas de la mitad inferior con mucho rosa claro
    fr=rosa.mean(1); corte=a.shape[0]
    for yy in range(a.shape[0]-1,a.shape[0]//2,-1):
        if fr[yy]>0.30: corte=yy
    a=a[:corte-1]; mx,mn=a.max(-1),a.min(-1)
    cerca=(mn>=222)&((mx-mn)/np.maximum(mx,1)<0.13)
    l0,_=nd.label(cerca); toca=set(np.unique(np.concatenate([l0[0],l0[-1],l0[:,0],l0[:,-1]])))-{0}
    m=~np.isin(l0,list(toca)); m=nd.binary_opening(m,iterations=1)
    L,n=nd.label(m); m=L==(1+int(np.argmax(nd.sum(np.ones_like(L),L,range(1,n+1)))))
    m=nd.binary_fill_holes(m)
    ys,xs=np.where(m); m=m[ys.min():ys.max()+1,xs.min():xs.max()+1]
    c=im.crop((x0+xs.min(),y0+ys.min(),x0+xs.max()+1,y0+ys.max()+1)).convert("RGBA")
    c.putalpha(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)))
    c=c.resize((c.width*4,c.height*4),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,60,2))
    c.save(f"{OUT}/{nombre}.png"); print(nombre,c.size)
