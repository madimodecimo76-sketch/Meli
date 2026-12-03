"""Osito de peluche con el estilo de Argos y Laika: contorno café oscuro grueso, sombreado suave, cachetitos."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S = 4; W, H = 600, 680
LINE = (58, 31, 20, 255)
def lienzo(): return Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
def P(*v): return [x * S for x in v]
def forma(dib, col, lw=12):
    """dib(d) dibuja la silueta; se pinta contorno grueso, relleno y sombreado suave"""
    m = Image.new("L", (W * S, H * S), 0); dib(ImageDraw.Draw(m), 255)
    borde = m.filter(ImageFilter.MaxFilter(lw * S // 2 * 2 + 1))
    capa = lienzo(); capa.paste(LINE, (0, 0), borde)
    rel = Image.new("RGBA", capa.size, col + (255,))
    # sombreado: más oscuro hacia las orillas y abajo, brillo arriba a la izquierda
    a = np.asarray(m).astype(np.float32) / 255
    dist = np.asarray(m.filter(ImageFilter.GaussianBlur(28 * S))).astype(np.float32) / 255
    yy, xx = np.mgrid[0:H * S, 0:W * S] / S
    sombra = np.clip(1 - dist * 1.3, 0, 1) * 0.35 + np.clip((yy - 300) / 600, 0, 0.15)
    r = np.asarray(rel).astype(np.float32)
    r[..., :3] *= (1 - sombra[..., None] * 0.55)
    rel = Image.fromarray(r.astype(np.uint8)); capa.paste(rel, (0, 0), m)
    return capa
def oso(salida):
    tan, claro, rosa = (201, 140, 86), (243, 214, 172), (255, 150, 170)
    img = lienzo()
    capas = [
        (lambda d, f: d.ellipse(P(150, 330, 450, 640), fill=f), tan),                                                  # cuerpo
        (lambda d, f: (d.ellipse(P(98, 400, 208, 540), fill=f), d.ellipse(P(392, 400, 502, 540), fill=f)), tan),       # brazos
        (lambda d, f: (d.ellipse(P(110, 540, 270, 660), fill=f), d.ellipse(P(330, 540, 490, 660), fill=f)), tan),     # patas
        (lambda d, f: (d.ellipse(P(105, 40, 225, 160), fill=f), d.ellipse(P(375, 40, 495, 160), fill=f)), tan),       # orejas
        (lambda d, f: d.ellipse(P(110, 70, 490, 400), fill=f), tan),                                                   # cabeza
    ]
    for dib, col in capas: img.alpha_composite(forma(dib, col))
    d = ImageDraw.Draw(img)
    for c in [(132, 64, 198, 136), (402, 64, 468, 136)]: d.ellipse(P(*c), fill=claro + (255,))         # interior orejas
    d.ellipse(P(220, 420, 380, 590), fill=claro + (255,))                                               # pancita
    for c in [(140, 575, 240, 645), (360, 575, 460, 645)]: d.ellipse(P(*c), fill=claro + (255,))       # plantitas
    d.ellipse(P(220, 230, 380, 345), fill=claro + (255,), outline=LINE, width=6 * S)                   # hocico
    d.ellipse(P(275, 245, 325, 280), fill=LINE)                                                         # nariz
    d.ellipse(P(285, 250, 300, 260), fill=(255, 255, 255, 170))
    d.line(P(300, 280, 300, 300), fill=LINE, width=6 * S)
    d.arc(P(262, 278, 302, 318), 20, 160, fill=LINE, width=6 * S); d.arc(P(298, 278, 338, 318), 20, 160, fill=LINE, width=6 * S)
    for cx in (210, 390):
        d.ellipse(P(cx - 26, 180, cx + 26, 240), fill=LINE)
        d.ellipse(P(cx - 15, 188, cx - 1, 204), fill=(255, 255, 255, 255)); d.ellipse(P(cx + 6, 218, cx + 13, 225), fill=(255, 255, 255, 220))
    rub = Image.new("RGBA", img.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(rub)
    for cx in (175, 425): dr.ellipse(P(cx - 34, 255, cx + 34, 290), fill=rosa + (150,))
    img.alpha_composite(rub.filter(ImageFilter.GaussianBlur(5 * S)))
    # moñito rojo al cuello
    for pts in [[(300, 385), (240, 350), (240, 420)], [(300, 385), (360, 350), (360, 420)]]:
        d.polygon([(x * S, y * S) for x, y in pts], fill=(214, 40, 59, 255), outline=LINE, width=6 * S)
    d.ellipse(P(282, 368, 318, 404), fill=(180, 28, 45, 255), outline=LINE, width=6 * S)
    # costurita en la pancita (corazón)
    d.arc(P(278, 470, 302, 494), 150, 360, fill=(232, 90, 120, 255), width=4 * S); d.arc(P(298, 470, 322, 494), 180, 30, fill=(232, 90, 120, 255), width=4 * S)
    d.line(P(281, 486, 300, 512, 319, 486), fill=(232, 90, 120, 255), width=4 * S)
    img.resize((W, H), Image.LANCZOS).save(salida); print("oso", salida)
oso("/home/user/video/public/oso/oso.png")
