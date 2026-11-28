import os, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
I = "/tmp/claude-0/-home-user/b4a775bb-e2ea-54c3-9a01-90c55f584834/images"
OUT = "/home/user/video/public/argos-perfil"; os.makedirs(OUT, exist_ok=True)
k8 = 1536 / 1500
P = {  # nombre: (hoja, caja en coordenadas mostradas, factor)
 "correr1": ("8.webp", (312, 858, 424, 962), k8), "correr2": ("8.webp", (408, 858, 497, 962), k8), "correr3": ("8.webp", (490, 858, 592, 962), k8),
 "sentado": ("8.webp", (20, 318, 142, 452), k8),
 "salto1": ("8.webp", (586, 850, 682, 962), k8), "salto2": ("8.webp", (655, 832, 786, 962), k8),
 "dormir": ("8.webp", (952, 860, 1118, 962), k8),
 "enamorado": ("8.webp", (952, 318, 1062, 452), k8),
 "saluda": ("9.webp", (16, 350, 156, 565), 1), "celebra": ("9.webp", (176, 350, 325, 565), 1),
 "rueda": ("7.webp", (622, 636, 824, 784), 1),
 "frente": ("8.webp", (14, 44, 172, 252), k8),
}
for n, (h, (x0, y0, x1, y1), k) in P.items():
    im = Image.open(f"{I}/{h}").convert("RGB")
    c = tuple(int(v * k) for v in (x0, y0, x1, y1))
    a = np.asarray(im.crop(c)).astype(int)
    mx, mn = a.max(-1), a.min(-1)
    cerca = (mn >= 226) & ((mx - mn) / np.maximum(mx, 1) < 0.11)   # blanco o beige del panel (el crema es más saturado)
    lab0, n0 = nd.label(cerca)
    toca = set(np.unique(np.concatenate([lab0[0], lab0[-1], lab0[:, 0], lab0[:, -1]]))) - {0}
    fondo = np.isin(lab0, list(toca))
    m = ~fondo
    m = nd.binary_opening(m, iterations=2)
    lab, nn = nd.label(m)
    tam = nd.sum(np.ones_like(lab), lab, range(1, nn + 1))
    keep = lab == (1 + int(np.argmax(tam)))
    alfa = (keep & m).astype(np.uint8) * 255
    pz = im.crop(c).convert("RGBA"); pz.putalpha(Image.fromarray(alfa).filter(ImageFilter.GaussianBlur(0.7)))
    pz = pz.crop(pz.getbbox()); pz = pz.resize((pz.width * 3, pz.height * 3), Image.LANCZOS)
    pz.save(f"{OUT}/{n}.png"); print(n, pz.size)
