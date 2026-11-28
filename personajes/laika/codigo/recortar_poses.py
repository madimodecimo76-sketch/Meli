import os, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
I = "/tmp/claude-0/-home-user/b4a775bb-e2ea-54c3-9a01-90c55f584834/images"
OUT = "/home/user/video/public/laika-perfil"; os.makedirs(OUT, exist_ok=True)
k8 = 1536 / 1500
P = {
 "frente": ("11.webp", (8, 42, 234, 298), 1), "perfil-der": ("11.webp", (236, 42, 422, 298), 1), "espalda": ("11.webp", (424, 42, 616, 298), 1),
 "saluda": ("11.webp", (8, 366, 184, 562), 1), "celebra": ("11.webp", (186, 362, 352, 562), 1), "pensando": ("11.webp", (354, 362, 508, 562), 1),
 "triste": ("11.webp", (510, 366, 668, 562), 1), "de-pie": ("11.webp", (692, 396, 838, 560), 1), "camina": ("11.webp", (838, 396, 980, 560), 1),
 "corre": ("11.webp", (982, 392, 1148, 556), 1), "sentada": ("11.webp", (1146, 366, 1308, 560), 1),
 "acostada": ("11.webp", (8, 626, 192, 762), 1), "acostada-lado": ("11.webp", (194, 626, 402, 762), 1), "boca-abajo": ("11.webp", (404, 626, 592, 762), 1),
 "acurrucada": ("11.webp", (594, 626, 762, 762), 1), "arriba": ("11.webp", (772, 626, 898, 792), 1), "abajo": ("11.webp", (898, 646, 1032, 792), 1),
 "estira": ("11.webp", (1032, 646, 1184, 792), 1), "rasca": ("11.webp", (1184, 622, 1308, 792), 1),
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
