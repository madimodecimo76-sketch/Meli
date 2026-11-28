# Detecta cada dibujo de las hojas por su contorno oscuro y lo recorta con fondo transparente (x3)
import numpy as np, scipy.ndimage as nd, sys, os, json
from PIL import Image, ImageFilter, ImageDraw
I="/tmp/claude-0/-home-user/b4a775bb-e2ea-54c3-9a01-90c55f584834/images"; OUT="/home/user/video/public/modelos/crudo"
os.makedirs(OUT, exist_ok=True); info={}
for h in (12,13,14):
    im=Image.open(f"{I}/{h}.webp").convert("RGB"); a=np.asarray(im).astype(int)
    lum=a.mean(-1); osc=(lum<120)
    m=nd.binary_dilation(osc,iterations=4); m=nd.binary_fill_holes(m); m=nd.binary_erosion(m,iterations=3)
    lab,n=nd.label(m); objs=nd.find_objects(lab)
    k=0
    for i,sl in enumerate(objs):
        y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
        w,hh=x1-x0,y1-y0; area=(lab[sl]==i+1).sum()
        if w<28 or hh<28 or area<900: continue
        # recorte con el método de siempre: fondo claro conectado al borde
        p=4; y0,x0=max(0,y0-p),max(0,x0-p); y1,x1=min(a.shape[0],y1+p),min(a.shape[1],x1+p)
        c=a[y0:y1,x0:x1]; mx,mn=c.max(-1),c.min(-1)
        cerca=(mn>=200)&((mx-mn)/np.maximum(mx,1)<0.2)
        l0,_=nd.label(cerca); toca=set(np.unique(np.concatenate([l0[0],l0[-1],l0[:,0],l0[:,-1]])))-{0}
        mm=nd.binary_erosion(lab[y0:y1,x0:x1]==i+1,iterations=1)
        mm=nd.binary_opening(mm,iterations=1); L,nL=nd.label(mm)
        if nL>1: mm=L==(1+int(np.argmax(nd.sum(np.ones_like(L),L,range(1,nL+1)))))
        ys,xs=np.where(mm); yy0,yy1,xx0,xx1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; mm=mm[yy0:yy1,xx0:xx1]; x0,y0,x1,y1=x0+xx0,y0+yy0,x0+xx1,y0+yy1
        alfa=Image.fromarray((mm*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
        rgba=im.crop((x0,y0,x1,y1)).convert("RGBA"); rgba.putalpha(alfa)
        rgba=rgba.resize((rgba.width*4,rgba.height*4),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,60,2))
        nombre=f"h{h}_{k:03d}"; rgba.save(f"{OUT}/{nombre}.png"); info[nombre]=[int(v) for v in (x0,y0,x1,y1)]; k+=1
    print(h,k)
json.dump(info,open(f"{OUT}/cajas.json","w"))
# hoja índice con números
for h in (12,13,14):
    im=Image.open(f"{I}/{h}.webp").convert("RGB").resize((3072,2048)); d=ImageDraw.Draw(im)
    for nm,(x0,y0,x1,y1) in info.items():
        if not nm.startswith(f"h{h}"): continue
        d.rectangle((x0*2,y0*2,x1*2,y1*2),outline=(0,120,255),width=3); d.text((x0*2+4,y0*2+2),nm[4:],fill=(0,0,255),font_size=30)
    im.save(f"/tmp/claude-0/-home-user/b4a775bb-e2ea-54c3-9a01-90c55f584834/scratchpad/indice{h}.png")
