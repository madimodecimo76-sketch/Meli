"""Separa a Argos (argos-perfil/frente) en piezas para animación por recortes, sin redibujarlo.
Cada pieza es un PNG del mismo tamaño que el original (432x618), así todas comparten coordenadas."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC = "/home/user/video/public/argos-perfil/frente.png"; OUT = "/home/user/video/public/argos-rig"
im = Image.open(SRC).convert("RGBA"); W, H = im.size; a = np.asarray(im).copy()
def mask_poly(pts):
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return np.asarray(m) > 0
def mask_circ(cx, cy, r):
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).ellipse((cx - r, cy - r, cx + r, cy + r), fill=255); return np.asarray(m) > 0
yy, xx = np.mgrid[0:H, 0:W]
def guardar(nombre, sel, src=a):
    p = src.copy(); p[..., 3] = np.where(sel, p[..., 3], 0); Image.fromarray(p).save(f"{OUT}/{nombre}.png")
oreja_i = mask_poly([(20, 140), (80, -12), (198, 32), (182, 80), (120, 104)])
oreja_d = mask_poly([(236, 32), (345, -12), (420, 140), (318, 104), (252, 80)])
cola = (xx < 62) & (yy > 440)
dije = mask_circ(230, 393, 27)
cabeza = (yy < 372) & ~oreja_i & ~oreja_d
# cuerpo: sin cabeza, sin cola y con el hueco del dije rellenado con el color del pecho
cuerpo = (yy >= 330) & ~cola
b = a.copy()
crema = a[455, 230, :3]
rojo = a[356, 180, :3]
b[dije, :3] = crema; b[dije & (yy < 374), :3] = rojo; b[dije, 3] = np.maximum(b[dije, 3], 255 * (a[dije, 3] > 0))
guardar("cuerpo", cuerpo, b)
guardar("cola", cola)
guardar("cabeza", cabeza)
guardar("oreja_i", oreja_i)
guardar("oreja_d", oreja_d)
guardar("collar", (yy >= 336) & (yy <= 392) & (xx > 88) & (xx < 350) & ~dije, b)
guardar("dije", dije)
# color del pelo junto a los ojos, para los párpados
print("pelo", tuple(a[168, 148, :3]), tuple(a[168, 293, :3]), "crema", tuple(crema))
# hoja de piezas para mostrar
nombres = ["cabeza", "oreja_i", "oreja_d", "collar", "dije", "cuerpo", "cola"]
o = Image.new("RGB", (W * len(nombres), H + 40), "white"); d = ImageDraw.Draw(o)
for i, n in enumerate(nombres):
    p = Image.open(f"{OUT}/{n}.png"); bg = Image.new("RGBA", (W, H), "#cfe8ff"); bg.alpha_composite(p); o.paste(bg.convert("RGB"), (i * W, 40)); d.text((i * W + 10, 8), n, fill="black", font_size=28)
o.save(f"{OUT}/_piezas.png")
