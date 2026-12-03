"""Sistema de personajes v2 (Argos y Laika): vistas de FRENTE y de PERFIL, guardarropa amplio, espejo y 60 fps.

Cada vista de cada personaje es un "rig":
  - cara limpia + biblioteca de expresiones (ojos, cejas, bocas, rubor, lágrimas)
  - deformación suave de cabeza, orejas, cola y dije con física de resortes
  - patita desmontable que se vuelve brazo (agarrar objetos, tomarse de la mano, dar regalos)
  - anclas: cabeza, cara, cuello, hombro, mano → ahí se pone la ropa del guardarropa
  - espejo: la vista de perfil puede mirar a la derecha o a la izquierda
Uso:
  python personajes.py demo salida.mp4      (demostración)
  python personajes.py catalogo salida.png  (hoja del guardarropa)
  python personajes.py expresiones salida.png
"""
import sys, math, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd

PUB = "/home/user/video/public"
UP, SS = 2, 2
CW, CH = 1080, 1920
LINEA = (43, 18, 12, 255)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def sstep(a0, b0, x):
    t = np.clip((x - a0) / (b0 - a0), 0, 1); return t * t * (3 - 2 * t)

# ====================================== CONFIGURACIONES ======================================
ARGOS_FRENTE = dict(
    src="argos-perfil/frente", pie=(216, 612), k=1.0, estilo="argos", boca_estilo="frente",
    ojos=[(151, 212), (304, 210)], mask_ojo=(36, 38, True), boca=(229, 250), mask_boca=(168, 251, 292, 297, False),
    cejas_borrar=[], ceja_dy=46, caja=(70, 120, 390, 340), rubor=[(116, 250), (340, 248)],
    cabeza=dict(y=(405, 315), piv=(216, 372)),
    orejas=[dict(poly=[(20, 140), (80, -12), (198, 32), (182, 80), (120, 104)], piv=(120, 104), corte=(125, 95)),
            dict(poly=[(236, 32), (345, -12), (420, 140), (318, 104), (252, 80)], piv=(315, 104), corte=(125, 95))],
    cola=dict(poly=None, rect=(0, 450, 70, 618), piv=(72, 560)), dije=dict(c=(230, 393), r=27, piv=(230, 368)), excluir=None,
    pata=dict(poly=[(124, 468), (224, 468), (234, 614), (116, 614)], hueco=[(124, 468), (226, 468), (230, 590), (120, 590)],
              transp=(121, 229, 588), arco=(118, 548, 232, 600), muestra=(160, 190, 500, 530)),
    anclas=dict(cabeza=(205, 92, 290, -6), cara=(228, 212, 320, 0), cuello=(220, 372, 290, 0), hombro=(176, 480), mano=(176, 598)),
    brazo=((247, 163, 28), (255, 240, 217)), grosor=88,
)
ARGOS_PERFIL = dict(
    src="argos-hoja/perfil-der", pie=(395, 590), k=0.9, k_ojo=0.72, estilo="argos", boca_estilo="perfil",
    ojos=[(421, 193)], mask_ojo=(27, 31, False), boca=(494, 227), mask_boca=(438, 228, 498, 268, False),
    cejas_borrar=[], ceja_dy=40, caja=(350, 120, 526, 300), rubor=[(440, 236)],
    cabeza=dict(y=(372, 292), piv=(330, 335)),
    orejas=[dict(poly=[(222, 132), (262, 12), (302, 28), (308, 96), (276, 124)], piv=(272, 122), corte=(150, 112)),
            dict(poly=[(334, 88), (390, 18), (422, 30), (418, 86), (382, 98)], piv=(382, 92), corte=(112, 80))],
    cola=dict(poly=[(0, 430), (60, 393), (132, 404), (158, 446), (152, 522), (132, 562), (28, 566), (0, 510)], rect=None, piv=(142, 470)),
    dije=dict(c=(420, 368), r=22, piv=(415, 345)), excluir=None,
    pata=dict(poly=[(382, 398), (446, 398), (448, 594), (378, 594)], hueco=[(384, 398), (444, 398), (444, 566), (384, 566)],
              transp=(380, 448, 568), arco=(380, 520, 448, 590), muestra=(350, 380, 410, 440)),
    anclas=dict(cabeza=(305, 80, 240, 8), cara=(421, 193, 60, 0), cuello=(330, 335, 240, 20), hombro=(410, 405), mano=(420, 575)),
    brazo=((247, 163, 28), (255, 240, 217)), grosor=80,
)
LAIKA_FRENTE = dict(
    src="laika-perfil/frente", pie=(331, 712), k=1.38, k_ojo=1.55, estilo="laika", boca_estilo="frente",
    ojos=[(228, 246), (428, 246)], mask_ojo=(66, 62, False), boca=(331, 300), mask_boca=(268, 302, 396, 392, True),
    cejas_borrar=[(228, 162, 34, 16), (430, 162, 34, 16)], ceja_dy=61, caja=(120, 110, 560, 420), rubor=[(198, 330), (465, 330)],
    cabeza=dict(y=(470, 395), piv=(331, 445)),
    orejas=[dict(poly=[(24, 204), (72, 108), (156, 96), (182, 132), (168, 300), (156, 400), (72, 400), (20, 336)], piv=(150, 118), corte=(110, 175)),
            dict(poly=[(638, 204), (590, 108), (506, 96), (480, 132), (494, 300), (506, 400), (590, 400), (642, 336)], piv=(512, 118), corte=(110, 175))],
    cola=dict(poly=[(90, 602), (82, 528), (114, 484), (146, 490), (152, 540), (146, 596)], rect=None, piv=(132, 600)),
    dije=dict(c=(330, 488), r=32, piv=(330, 452)), excluir=dict(c=(466, 84), rx=64, ry=58),
    pata=dict(poly=[(348, 526), (428, 526), (432, 716), (342, 716)], hueco=[(346, 526), (430, 526), (430, 692), (346, 692)],
              transp=(344, 430, 694), arco=(342, 650, 432, 712), muestra=(300, 340, 560, 600)),
    anclas=dict(cabeza=(262, 150, 270, -16), cara=(328, 250, 400, 0), cuello=(331, 426, 260, 0), hombro=(392, 522), mano=(388, 700)),
    brazo=((255, 250, 245), (255, 238, 228)), grosor=78,
)
LAIKA_PERFIL = dict(
    src="laika-perfil/perfil-der", pie=(330, 740), k=1.38, k_ojo=1.48, estilo="laika", boca_estilo="perfil",
    ojos=[(397, 279)], mask_ojo=(66, 70, False), boca=(494, 314), mask_boca=(430, 312, 518, 386, True),
    cejas_borrar=[(405, 222, 30, 14)], ceja_dy=41, caja=(300, 150, 534, 420), rubor=[(360, 341)],
    cabeza=dict(y=(475, 405), piv=(335, 450)),
    orejas=[dict(poly=[(74, 174), (149, 124), (229, 136), (248, 248), (229, 397), (149, 409), (68, 372), (56, 248)], piv=(217, 143), corte=(110, 190))],
    cola=dict(poly=[(6, 521), (56, 509), (68, 558), (87, 645), (74, 695), (25, 682), (6, 595)], rect=None, piv=(80, 650)),
    dije=dict(c=(397, 490), r=30, piv=(390, 455)), excluir=dict(c=(360, 77), rx=100, ry=62),
    pata=dict(poly=[(358, 560), (436, 560), (440, 744), (352, 744)], hueco=[(360, 560), (434, 560), (434, 718), (360, 718)],
              transp=(356, 438, 720), arco=(356, 676, 438, 738), muestra=(330, 356, 540, 570)),
    anclas=dict(cabeza=(215, 132, 250, -24), cara=(397, 279, 110, 0), cuello=(300, 446, 230, -12), hombro=(398, 562), mano=(404, 726)),
    brazo=((255, 250, 245), (255, 238, 228)), grosor=76,
)

class Resorte:
    def __init__(s, kk=180, c=9): s.x = s.v = 0.0; s.k = kk; s.c = c
    def paso(s, f, dt): s.v += (-s.k * s.x - s.c * s.v + f) * dt; s.x += s.v * dt; return s.x

# ====================================== RIG ======================================
class Rig:
    def __init__(s, cfg):
        s.c = cfg
        im = Image.open(f"{PUB}/{cfg['src']}.png").convert("RGBA")
        s.W0, s.H0 = im.size; s.PIE = np.array(cfg["pie"], float)
        a = np.asarray(im.resize((s.W0 * UP, s.H0 * UP), Image.LANCZOS)).copy()
        rgb = a[..., :3].astype(np.float32); alfa = a[..., 3]
        Y, X = np.mgrid[0:s.H0 * UP, 0:s.W0 * UP] / UP
        osc = rgb.mean(-1) < 110
        rx, ry, solo = cfg["mask_ojo"]; m = np.zeros_like(osc)
        for cx, cy in cfg["ojos"]:
            e = ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1
            m |= (e & (osc | (rgb.min(-1) > 225))) if solo else e
        for cx, cy, bx, by in cfg["cejas_borrar"]: m |= (((X - cx) / bx) ** 2 + ((Y - cy) / by) ** 2 <= 1) & osc
        x0, y0, x1, y1, lengua = cfg["mask_boca"]
        caja = (X > x0) & (X < x1) & (Y > y0) & (Y < y1); rosa = (rgb[..., 0] > 190) & (rgb[..., 0] - rgb[..., 1] > 55)
        m |= caja & (osc | (rosa if lengua else False))
        m = nd.binary_dilation(m, iterations=3 * UP)
        val = (~m & (alfa > 200) & ~osc).astype(np.float32)
        # relleno en varias escalas: cerca de la orilla usa el pelo vecino; al centro de zonas grandes, uno más lejano
        relleno = np.zeros_like(rgb); falta = np.ones(rgb.shape[:2], np.float32)
        for sg in (9, 22, 50, 110):
            num = np.stack([nd.gaussian_filter(rgb[..., i] * val, sg * UP) for i in range(3)], -1)
            den = nd.gaussian_filter(val, sg * UP)
            ok = np.clip(den / 0.08, 0, 1) * falta
            relleno += (num / (den[..., None] + 1e-6)) * ok[..., None]; falta = falta - ok
        mz = nd.gaussian_filter(m.astype(np.float32), 1.5 * UP)[..., None]
        base = np.dstack([rgb * (1 - mz) + relleno * mz, alfa]).astype(np.uint8)
        s.parpado = [tuple(int(v) for v in base[int((cy - rx * 0.9) * UP), int(cx * UP), :3]) for cx, cy in cfg["ojos"]]
        s.BASE = Image.fromarray(base)
        p = cfg["pata"]; b2 = base.copy()
        sx0, sx1, sy0, sy1 = p["muestra"]; crema = np.median(b2[sy0 * UP:sy1 * UP, sx0 * UP:sx1 * UP, :3].reshape(-1, 3), 0)
        h = Image.new("L", (s.W0 * UP, s.H0 * UP), 0); ImageDraw.Draw(h).polygon([(x * UP, y * UP) for x, y in p["hueco"]], fill=255)
        hm = np.asarray(h.filter(ImageFilter.GaussianBlur(2))) / 255.0
        for i in range(3): b2[..., i] = (b2[..., i] * (1 - hm) + crema[i] * hm).astype(np.uint8)
        tx0, tx1, ty = p["transp"]; b2[(Y > ty) & (X > tx0) & (X < tx1), 3] = 0
        B2 = Image.fromarray(b2); ImageDraw.Draw(B2).arc([v * UP for v in p["arco"]], 0, 180, fill=LINEA, width=7 * UP)
        s.BASE_SIN = B2
        yy, xx = np.mgrid[0:s.H0, 0:s.W0].astype(np.float32)
        def poli(pts):
            mm = Image.new("L", (s.W0, s.H0), 0); ImageDraw.Draw(mm).polygon(pts, fill=255); return np.asarray(mm) > 0
        suave = lambda mk, sg: np.clip(nd.gaussian_filter(mk.astype(np.float32), sg), 0, 1)
        s.w_cab = sstep(cfg["cabeza"]["y"][0], cfg["cabeza"]["y"][1], yy)
        excl = 1.0
        if cfg["excluir"]:
            e = cfg["excluir"]; excl = 1 - suave(((xx - e["c"][0]) / e["rx"]) ** 2 + ((yy - e["c"][1]) / e["ry"]) ** 2 <= 1, 6)
        s.w_orejas = []
        for o in cfg["orejas"]:
            lo, hi = o["corte"]
            if lo > hi: w = suave(poli(o["poly"]) & (yy < lo - 7), 9) * sstep(lo, hi, yy)   # orejas paradas: se fija la base
            else: w = suave(poli(o["poly"]), 9) * sstep(lo, hi, yy)                      # orejas caídas: se fija arriba
            s.w_orejas.append(w * excl)
        co = cfg["cola"]
        s.w_cola = suave(poli(co["poly"]), 8) if co["poly"] else suave((xx < co["rect"][2]) & (yy > co["rect"][1]), 12) * sstep(60, 30, xx)
        dj = cfg["dije"]; s.w_dije = suave(((xx - dj["c"][0]) ** 2 + (yy - dj["c"][1]) ** 2) < dj["r"] ** 2, 4)
        s.pesos = np.stack([s.w_cab, s.w_cola, s.w_dije] + s.w_orejas)
        s.res = dict(o0=Resorte(120, 7), o1=Resorte(120, 7), cola=Resorte(90, 5), dije=Resorte(110, 4))
        s.prev = None; s.vprev = (0.0, 0.0)
        s._cache = {}

    # ---------------- expresiones ----------------
    def cara(s, e):
        clave = tuple(sorted((kk, round(v, 2) if isinstance(v, float) else v) for kk, v in e.items()))
        if clave in s._cache: return s._cache[clave]
        c = s.c; k = c["k"]; x0, y0, x1, y1 = c["caja"]; S = UP * SS
        P = lambda x, y: ((x - x0) * S, (y - y0) * S)
        capa = Image.new("RGBA", ((x1 - x0) * S, (y1 - y0) * S), (0, 0, 0, 0)); d = ImageDraw.Draw(capa)
        def lin(pts, w=7):
            w = w * k; d.line([P(*p) for p in pts], fill=LINEA, width=int(w * S), joint="curve")
            for p in (pts[0], pts[-1]): q = P(*p); d.ellipse([q[0] - w * S / 2, q[1] - w * S / 2, q[0] + w * S / 2, q[1] + w * S / 2], fill=LINEA)
        def arco(cx, cy, w, h, arriba=True, n=16): return [(cx - w / 2 + w * i / n, cy + (-1 if arriba else 1) * h * math.sin(math.pi * i / n)) for i in range(n + 1)]
        def elip(cx, cy, rx, ry, **kw): d.ellipse([*P(cx - rx, cy - ry), *P(cx + rx, cy + ry)], **kw)
        if e.get("rubor", 0) > 0.02:
            r = Image.new("RGBA", capa.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(r)
            for cx, cy in c["rubor"]: dr.ellipse([*P(cx - 26 * k, cy - 14 * k), *P(cx + 26 * k, cy + 14 * k)], fill=(255, 110, 145, int(160 * e["rubor"])))
            capa.alpha_composite(r.filter(ImageFilter.GaussianBlur(3 * S))); d = ImageDraw.Draw(capa)
        R = 29 * c.get("k_ojo", k)
        tipo = e.get("ojos", "abierto"); abre = e.get("abre", 1.0); gx, gy = e.get("gx", 0), e.get("gy", 0)
        pest = c["estilo"] == "laika"
        for lado, (cx, cy) in enumerate(c["ojos"]):
            sgn = -1 if lado == 0 else 1
            t = "cerrado" if (tipo == "abierto" and abre < 0.2) else tipo
            if t == "abierto":
                ry = R * 1.07 * max(abre, 0.2); cxm = cx + gx * 3 * k
                elip(cx, cy, R, ry, fill=(40, 18, 12, 255))
                if pest and abre > 0.5: elip(cxm, cy + 0.42 * R, 0.6 * R, 0.34 * R, fill=(140, 72, 40, 255))
                if abre > 0.5:
                    elip(cxm - 0.3 * R, cy - 0.38 * R + gy * 4 * k, 0.27 * R, 0.27 * R, fill=(255, 255, 255, 255))
                    elip(cxm + 0.32 * R, cy + 0.32 * R, 0.12 * R, 0.12 * R, fill=(255, 255, 255, 235))
                if pest:
                    lin([(cx + sgn * 0.85 * R, cy - 0.6 * R), (cx + sgn * 1.28 * R, cy - 0.95 * R)], 5)
                    lin([(cx + sgn * 0.98 * R, cy - 0.25 * R), (cx + sgn * 1.42 * R, cy - 0.42 * R)], 5)
            elif t == "cerrado":
                lin(arco(cx, cy + 4 * k, 1.6 * R, 0.32 * R, arriba=False), 6)
                if pest: lin([(cx + sgn * 0.8 * R, cy + 0.1 * R), (cx + sgn * 1.15 * R, cy - 0.15 * R)], 5)
            elif t == "feliz": lin(arco(cx, cy + 0.3 * R, 1.6 * R, 0.5 * R, arriba=True), 6)
            elif t == "sorpresa":
                elip(cx, cy, 1.05 * R, 1.18 * R, fill=(255, 255, 255, 255), outline=LINEA, width=int(5 * k * S))
                elip(cx + gx * 6 * k, cy, 0.5 * R, 0.5 * R, fill=(40, 18, 12, 255)); elip(cx + gx * 6 * k - 0.18 * R, cy - 0.2 * R, 0.12 * R, 0.12 * R, fill=(255, 255, 255, 255))
            elif t == "triste":
                elip(cx, cy + 0.1 * R, 0.95 * R, 1.0 * R, fill=(40, 18, 12, 255)); elip(cx - 0.25 * R, cy + 0.1 * R, 0.2 * R, 0.2 * R, fill=(255, 255, 255, 255))
                d.polygon([P(cx - 1.25 * R, cy - 1.25 * R), P(cx + 1.25 * R, cy - 1.25 * R), P(cx + 1.25 * R, cy - 0.95 * R + (0.42 * R if sgn > 0 else 0)),
                           P(cx - 1.25 * R, cy - 0.95 * R + (0.42 * R if sgn < 0 else 0))], fill=s.parpado[lado] + (255,))
            elif t == "corazon":
                hs = R * 1.05
                pts = [(cx + hs * math.sin(u) ** 3, cy + 2 * k - hs * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u)) / 16) for u in np.linspace(0, 2 * math.pi, 60)]
                d.polygon([P(*p) for p in pts], fill=(232, 19, 43, 255), outline=LINEA, width=int(4 * k * S))
            elif t == "estrella":
                pts = [(cx + R * (1.0 if i % 2 == 0 else 0.45) * math.sin(i * math.pi / 5), cy - R * (1.0 if i % 2 == 0 else 0.45) * math.cos(i * math.pi / 5)) for i in range(10)]
                d.polygon([P(*p) for p in pts], fill=(255, 212, 0, 255), outline=LINEA, width=int(4 * k * S))
            ce = e.get("cejas", "normal" if pest else ""); yb = cy - c["ceja_dy"] * k
            if ce == "normal": lin(arco(cx + sgn * 2 * k, yb, 30 * k, 5 * k), 6)
            elif ce == "arriba": lin(arco(cx, yb - 6 * k, 30 * k, 7 * k), 7)
            elif ce == "preocupada": lin([(cx + sgn * 16 * k, yb + 6 * k), (cx - sgn * 14 * k, yb - 6 * k)], 7)
            elif ce == "enojada": lin([(cx + sgn * 16 * k, yb - 8 * k), (cx - sgn * 14 * k, yb + 4 * k)], 7)
        bx, by = c["boca"]; bt = e.get("boca", "sonrisa")
        if c["boca_estilo"] == "frente":
            sonr = lambda: (lin([(bx, by + 16 * k), (bx - 12 * k, by + 29 * k), (bx - 30 * k, by + 31 * k), (bx - 47 * k, by + 21 * k)]),
                            lin([(bx, by + 16 * k), (bx + 12 * k, by + 29 * k), (bx + 30 * k, by + 31 * k), (bx + 47 * k, by + 21 * k)]))
            if bt != "risa": lin([(bx, by), (bx, by + 16 * k)])
            if bt == "sonrisa": sonr()
            elif bt == "linea": lin([(bx - 26 * k, by + 24 * k), (bx + 26 * k, by + 24 * k)])
            elif bt == "O": elip(bx, by + 34 * k, 14 * k, 16 * k, fill=(90, 20, 20, 255), outline=LINEA, width=int(5 * k * S)); elip(bx, by + 42 * k, 9 * k, 6 * k, fill=(255, 120, 140, 255))
            elif bt == "risa":
                lin([(bx, by), (bx, by + 12 * k)])
                pts = [(bx - 33 * k, by + 14 * k), (bx + 33 * k, by + 14 * k)] + [(bx + 33 * k - 66 * k * i / 16, by + 14 * k + 40 * k * math.sin(math.pi * i / 16)) for i in range(17)]
                d.polygon([P(*p) for p in pts], fill=(90, 20, 20, 255), outline=LINEA, width=int(5 * k * S)); elip(bx, by + 46 * k, 17 * k, 10 * k, fill=(255, 120, 140, 255))
            elif bt == "triste": lin(arco(bx, by + 34 * k, 56 * k, 12 * k, arriba=True))
            elif bt == "lengua":
                d.rounded_rectangle([*P(bx - 12 * k, by + 25 * k), *P(bx + 12 * k, by + 54 * k)], radius=int(11 * k * S), fill=(255, 120, 140, 255), outline=LINEA, width=int(4 * k * S)); sonr()
        else:  # boca de perfil (mira a la derecha)
            sonr = lambda: lin([(bx, by), (bx - 14 * k, by + 14 * k), (bx - 32 * k, by + 16 * k), (bx - 42 * k, by + 8 * k)])
            if bt == "sonrisa": sonr()
            elif bt == "linea": lin([(bx, by + 6 * k), (bx - 38 * k, by + 12 * k)])
            elif bt == "O": elip(bx - 16 * k, by + 20 * k, 11 * k, 13 * k, fill=(90, 20, 20, 255), outline=LINEA, width=int(4 * k * S))
            elif bt == "risa":
                pts = [(bx, by), (bx - 44 * k, by + 6 * k)] + [(bx - 44 * k + 44 * k * i / 12, by + 6 * k + 30 * k * math.sin(math.pi * i / 12)) for i in range(13)]
                d.polygon([P(*p) for p in pts], fill=(90, 20, 20, 255), outline=LINEA, width=int(4 * k * S)); elip(bx - 20 * k, by + 24 * k, 12 * k, 7 * k, fill=(255, 120, 140, 255))
            elif bt == "triste": lin([(bx - 4 * k, by + 16 * k), (bx - 22 * k, by + 8 * k), (bx - 40 * k, by + 18 * k)])
            elif bt == "lengua":
                d.rounded_rectangle([*P(bx - 30 * k, by + 12 * k), *P(bx - 10 * k, by + 40 * k)], radius=int(10 * k * S), fill=(255, 120, 140, 255), outline=LINEA, width=int(4 * k * S)); sonr()
        if e.get("lagrima", -1) >= 0:
            p_ = e["lagrima"]; cx, cy = c["ojos"][0]; x, y = cx + 19 * k, cy + 26 * k + p_ * 40 * k
            d.polygon([P(x, y - 12 * k), P(x + 8 * k, y + 2 * k), P(x, y + 9 * k), P(x - 8 * k, y + 2 * k)], fill=(120, 190, 255, int(255 * (1 - p_ * 0.5))))
        out = capa.resize((capa.width // SS, capa.height // SS), Image.LANCZOS)
        if len(s._cache) > 400: s._cache.clear()
        s._cache[clave] = out
        return out

    def imagen(s, e, sin_pata=False):
        img = (s.BASE_SIN if sin_pata else s.BASE).copy()
        img.alpha_composite(s.cara(e), (s.c["caja"][0] * UP, s.c["caja"][1] * UP))
        return img

    # ---------------- deformación ----------------
    def directa(s, p, Q):
        c = s.c
        W = nd.map_coordinates(s.pesos.reshape(-1, s.H0, s.W0)[0], [p[1].ravel(), p[0].ravel()], order=1, mode="nearest") if False else None
        ws = [nd.map_coordinates(w, [p[1], p[0]], order=1, mode="nearest") for w in s.pesos]
        wc, wcola, wdije, wo = ws[0], ws[1], ws[2], ws[3:]
        def R(q, cc, ang):
            r = math.radians(ang); ca, sa = math.cos(r), math.sin(r); x, y = q[0] - cc[0], q[1] - cc[1]
            return np.stack([cc[0] + ca * x - sa * y, cc[1] + sa * x + ca * y])
        q = p.copy()
        for w, o, ang in zip(wo, c["orejas"], (Q["o0"], Q["o1"])): q = q + w * (R(q, o["piv"], ang) - q)
        h = R(q, c["cabeza"]["piv"], Q["ladeo"]); h[1] = h[1] + Q["cabY"]
        q = q + wc * (h - q)
        q = q + wcola * (R(q, c["cola"]["piv"], Q["cola"]) - q)
        q = q + wdije * (R(q, c["dije"]["piv"], Q["dije"]) - q)
        return np.stack([s.PIE[0] + (q[0] - s.PIE[0]) * Q["sx"] * Q.get("giro", 1), s.PIE[1] + (q[1] - s.PIE[1]) * Q["sy"] + Q["salto"] / Q["D"]])

    def a_pantalla(s, p_dib, Q):
        q = s.directa(np.array([[float(p_dib[0])], [float(p_dib[1])]]), Q)
        sg = -1 if Q.get("espejo") else 1
        return (Q["cx"] + sg * (q[0, 0] - s.PIE[0]) * Q["D"], Q["piso"] + (q[1, 0] - s.PIE[1]) * Q["D"])

    def fisica(s, Q, dt, alegria):
        if s.prev is None: s.prev = dict(Q)
        vel = ((Q["ladeo"] - s.prev["ladeo"]) / dt, (Q["salto"] - s.prev["salto"]) / dt)
        vx = (Q["cx"] - s.prev["cx"]) / dt * (-1 if Q.get("espejo") else 1)
        acc = ((vel[0] - s.vprev[0]) / dt, (vel[1] - s.vprev[1]) / dt); s.vprev = vel; s.prev = dict(Q)
        r = s.res; lim = lambda v, m: max(-m, min(m, v))
        Q["o0"] = lim(r["o0"].paso(-0.9 * acc[0] + 0.05 * acc[1] - 0.02 * vx, dt) + Q["ladeo"] * 0.3, 16)
        Q["o1"] = lim(r["o1"].paso(-0.9 * acc[0] - 0.05 * acc[1] - 0.02 * vx, dt) + Q["ladeo"] * 0.3, 16)
        Q["cola"] = lim(r["cola"].paso(-0.02 * acc[1] + 0.01 * vx, dt) + math.sin(Q["t"] * 20) * 12 * alegria, 25)
        Q["dije"] = lim(r["dije"].paso(-0.6 * acc[0] + 0.03 * acc[1] - 0.05 * vx, dt), 30)

    def dibujar(s, frame, Q, e, sin_pata=False):
        D = Q["D"]; g = Q.get("giro", 1)
        if g < 0.1: return
        sg = -1 if Q.get("espejo") else 1
        mx = max(s.PIE[0], s.W0 - s.PIE[0]) * D * g
        x0 = int(max(0, Q["cx"] - mx - 170)); x1 = int(min(CW, Q["cx"] + mx + 170))
        y0 = int(max(0, Q["piso"] - s.H0 * D * 1.12 - 120)); y1 = int(min(CH, Q["piso"] + 30))
        if x1 - x0 < 4 or y1 - y0 < 4: return
        # la deformación se resuelve en una rejilla gruesa (cada 2 px) y se interpola: mucho más rápido, igual de suave
        gy, gx = np.mgrid[y0:y1:2, x0:x1:2].astype(np.float32)
        o = np.stack([s.PIE[0] + sg * (gx - Q["cx"]) / D, s.PIE[1] + (gy - Q["piso"]) / D])
        p = np.stack([s.PIE[0] + (o[0] - s.PIE[0]) / (Q["sx"] * g), s.PIE[1] + (o[1] - Q["salto"] / D - s.PIE[1]) / Q["sy"]])
        for _ in range(6): p = p - (s.directa(p, Q) - o)
        Wd, Hd = x1 - x0, y1 - y0
        px = cv2.resize(p[0].astype(np.float32), (Wd, Hd), interpolation=cv2.INTER_LINEAR)
        py = cv2.resize(p[1].astype(np.float32), (Wd, Hd), interpolation=cv2.INTER_LINEAR)
        arr = np.asarray(s.imagen(e, sin_pata)).astype(np.float32) / 255.0
        pre = np.dstack([arr[..., :3] * arr[..., 3:4], arr[..., 3:4]])
        mapa = cv2.remap(pre, px * UP, py * UP, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        reg = frame[y0:y1, x0:x1]; reg[:] = reg * (1 - mapa[..., 3:4]) + mapa[..., :3] * 255

# ====================================== GUARDARROPA ======================================
def _L(w): return Image.new("RGBA", (int(w * 2.4), int(w * 2.4)), (0, 0, 0, 0))
def _lw(w, f=0.025): return max(3, int(w * f))
def _osc(c, f=0.78): return tuple(int(v * f) for v in c)
def _corazon(d, cx, cy, s, col, lw):
    pts = [(cx + s * math.sin(u) ** 3, cy - s * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u)) / 16) for u in np.linspace(0, 2 * math.pi, 50)]
    d.polygon(pts, fill=col, outline=LINEA, width=lw)
# --- cabeza (ancla = base del accesorio) ---
def gorro_tejido(w, col=(255, 143, 184)):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w)
    d.polygon([(c + w * 0.46 * math.cos(u), c - 0.06 * w - w * 0.62 * math.sin(u)) for u in np.linspace(0, math.pi, 30)], fill=col + (255,), outline=LINEA, width=lw)
    for i in range(-3, 4): d.line([(c + i * w * 0.11, c - 0.06 * w), (c + i * w * 0.085, c - 0.55 * w)], fill=(0, 0, 0, 40), width=lw)
    d.rounded_rectangle([c - w * 0.5, c - w * 0.12, c + w * 0.5, c + w * 0.02], radius=int(w * 0.07), fill=(255, 255, 255, 255), outline=LINEA, width=lw)
    d.ellipse([c - w * 0.1, c - w * 0.82, c + w * 0.1, c - w * 0.62], fill=(255, 255, 255, 255), outline=LINEA, width=lw)
    return L
def gorro_santa(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w)
    d.polygon([(c - 0.46 * w, c - 0.04 * w), (c - 0.1 * w, c - 0.78 * w), (c + 0.5 * w, c - 0.62 * w), (c + 0.3 * w, c - 0.4 * w), (c + 0.44 * w, c - 0.04 * w)], fill=(232, 19, 43, 255), outline=LINEA, width=lw)
    d.rounded_rectangle([c - 0.52 * w, c - 0.16 * w, c + 0.52 * w, c + 0.04 * w], radius=int(0.1 * w), fill=(255, 255, 255, 255), outline=LINEA, width=lw)
    d.ellipse([c + 0.4 * w, c - 0.74 * w, c + 0.6 * w, c - 0.54 * w], fill=(255, 255, 255, 255), outline=LINEA, width=lw)
    return L
def sombrero_paja(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w)
    d.ellipse([c - 0.75 * w, c - 0.2 * w, c + 0.75 * w, c + 0.1 * w], fill=(238, 200, 110, 255), outline=LINEA, width=lw)
    d.rounded_rectangle([c - 0.38 * w, c - 0.55 * w, c + 0.38 * w, c - 0.02 * w], radius=int(0.18 * w), fill=(245, 212, 128, 255), outline=LINEA, width=lw)
    d.rectangle([c - 0.38 * w, c - 0.2 * w, c + 0.38 * w, c - 0.08 * w], fill=(232, 19, 43, 255))
    for i in range(-5, 6): d.line([(c + i * 0.12 * w, c - 0.15 * w), (c + i * 0.14 * w, c + 0.06 * w)], fill=(200, 160, 80, 255), width=max(2, lw // 2))
    return L
def boina(w, col=(232, 137, 43)):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w)
    d.ellipse([c - 0.55 * w, c - 0.34 * w, c + 0.5 * w, c + 0.04 * w], fill=col + (255,), outline=LINEA, width=lw)
    d.ellipse([c - 0.4 * w, c - 0.3 * w, c + 0.15 * w, c - 0.12 * w], fill=tuple(min(255, v + 30) for v in col) + (255,))
    d.rounded_rectangle([c - 0.02 * w, c - 0.46 * w, c + 0.04 * w, c - 0.32 * w], radius=4, fill=LINEA)
    return L
def gorra(w, col=(61, 123, 217)):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w)
    d.pieslice([c - 0.46 * w, c - 0.5 * w, c + 0.46 * w, c + 0.4 * w], 180, 360, fill=col + (255,), outline=LINEA, width=lw)
    d.ellipse([c + 0.1 * w, c - 0.1 * w, c + 0.85 * w, c + 0.06 * w], fill=_osc(col) + (255,), outline=LINEA, width=lw)
    d.ellipse([c - 0.06 * w, c - 0.53 * w, c + 0.06 * w, c - 0.44 * w], fill=_osc(col) + (255,), outline=LINEA, width=lw)
    d.line([(c - 0.2 * w, c - 0.44 * w), (c - 0.24 * w, c - 0.05 * w)], fill=_osc(col, 0.6) + (255,), width=lw)
    return L
def corona_flores(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.02)
    d.arc([c - 0.5 * w, c - 0.2 * w, c + 0.5 * w, c + 0.2 * w], 180, 360, fill=(70, 150, 70, 255), width=lw * 3)
    cols = [(255, 140, 180), (255, 220, 90), (180, 140, 255), (255, 140, 180), (140, 210, 255), (255, 220, 90), (255, 140, 180)]
    for i, col in enumerate(cols):
        u = math.pi + math.pi * (i + 0.5) / len(cols); fx, fy = c + 0.5 * w * math.cos(u), c + 0.2 * w * math.sin(u)
        for j in range(5):
            v = j * 2 * math.pi / 5; px, py = fx + 0.06 * w * math.cos(v), fy + 0.06 * w * math.sin(v)
            d.ellipse([px - 0.055 * w, py - 0.055 * w, px + 0.055 * w, py + 0.055 * w], fill=col + (255,), outline=LINEA, width=lw)
        d.ellipse([fx - 0.035 * w, fy - 0.035 * w, fx + 0.035 * w, fy + 0.035 * w], fill=(255, 200, 0, 255))
    return L
def corona(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w)
    pts = [(c - 0.36 * w, c), (c - 0.4 * w, c - 0.42 * w), (c - 0.2 * w, c - 0.2 * w), (c, c - 0.5 * w), (c + 0.2 * w, c - 0.2 * w), (c + 0.4 * w, c - 0.42 * w), (c + 0.36 * w, c)]
    d.polygon(pts, fill=(255, 212, 0, 255), outline=LINEA, width=lw)
    for x, y, col in [(-0.4, -0.42, (232, 19, 43)), (0, -0.5, (61, 123, 217)), (0.4, -0.42, (47, 179, 107))]:
        d.ellipse([c + x * w - 0.05 * w, c + y * w - 0.05 * w, c + x * w + 0.05 * w, c + y * w + 0.05 * w], fill=col + (255,), outline=LINEA, width=lw // 2)
    return L
def diadema_reno(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w)
    d.arc([c - 0.48 * w, c - 0.3 * w, c + 0.48 * w, c + 0.3 * w], 190, 350, fill=LINEA, width=lw * 3)
    for sg in (-1, 1):
        bx = c + sg * 0.3 * w; by = c - 0.24 * w
        cuerno = [(bx, by), (bx + sg * 0.05 * w, by - 0.4 * w), (bx + sg * 0.2 * w, by - 0.55 * w)]
        d.line(cuerno, fill=(140, 90, 50, 255), width=int(0.07 * w)); d.line([(bx + sg * 0.04 * w, by - 0.25 * w), (bx + sg * 0.2 * w, by - 0.33 * w)], fill=(140, 90, 50, 255), width=int(0.055 * w))
    d.ellipse([c - 0.06 * w, c - 0.36 * w, c + 0.06 * w, c - 0.24 * w], fill=(232, 19, 43, 255), outline=LINEA, width=lw)
    return L
def gorro_fiesta(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w)
    d.polygon([(c - 0.3 * w, c), (c, c - 0.8 * w), (c + 0.3 * w, c)], fill=(140, 120, 255, 255), outline=LINEA, width=lw)
    for i, col in enumerate([(255, 212, 0), (255, 120, 170), (80, 210, 140)]):
        y = c - 0.18 * w - i * 0.2 * w; hw = 0.3 * w * (1 - (0.18 + i * 0.2) / 0.8)
        d.line([(c - hw, y), (c + hw, y)], fill=col + (255,), width=int(0.06 * w))
    d.ellipse([c - 0.08 * w, c - 0.92 * w, c + 0.08 * w, c - 0.76 * w], fill=(255, 212, 0, 255), outline=LINEA, width=lw)
    return L
def sombrero_vaquero(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w)
    d.chord([c - 0.8 * w, c - 0.4 * w, c + 0.8 * w, c + 0.2 * w], 0, 180, fill=(150, 95, 55, 255), outline=LINEA, width=lw)
    d.rounded_rectangle([c - 0.34 * w, c - 0.62 * w, c + 0.34 * w, c - 0.04 * w], radius=int(0.16 * w), fill=(170, 110, 65, 255), outline=LINEA, width=lw)
    d.rectangle([c - 0.34 * w, c - 0.2 * w, c + 0.34 * w, c - 0.1 * w], fill=(70, 40, 20, 255))
    return L
# --- cara (ancla = centro entre los ojos; en perfil, el ojo) ---
def lentes(w, tipo="sol", perfil=False):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.035 if perfil else 0.022)
    col = dict(sol=(30, 30, 40, 235), redondos=(200, 230, 255, 110), corazon=(255, 60, 120, 200))[tipo]
    marco = dict(sol=LINEA, redondos=(120, 70, 30, 255), corazon=(200, 20, 80, 255))[tipo]
    centros = [(c, c, 0.5 * w)] if perfil else [(c - 0.25 * w, c, 0.16 * w), (c + 0.25 * w, c, 0.16 * w)]
    for (x, y, r) in centros:
        if tipo == "corazon": _corazon(d, x, y + r * 0.1, r * 1.05, col, lw)
        elif tipo == "sol": d.rounded_rectangle([x - r * 1.05, y - r * 0.8, x + r * 1.05, y + r * 0.9], radius=int(r * 0.45), fill=col, outline=marco, width=lw)
        else: d.ellipse([x - r, y - r, x + r, y + r], fill=col, outline=marco, width=lw)
        if tipo != "corazon": d.line([(x - r * 0.5, y - r * 0.4), (x - r * 0.1, y - r * 0.6)], fill=(255, 255, 255, 180), width=lw)
    if perfil: d.line([(c - 0.5 * w, c - 0.1 * w), (c - 1.6 * w, c - 0.25 * w)], fill=marco, width=lw)
    else: d.line([(c - 0.09 * w, c - 0.03 * w), (c + 0.09 * w, c - 0.03 * w)], fill=marco, width=lw)
    return L
# --- cuello (ancla = centro del collar) ---
def bufanda(w, col=(232, 19, 43)):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.022); o = _osc(col)
    d.rounded_rectangle([c + w * 0.18, c - w * 0.02, c + w * 0.36, c + w * 0.42], radius=int(w * 0.05), fill=col + (255,), outline=LINEA, width=lw)
    for i in range(3): d.line([(c + w * 0.18, c + w * (0.12 + i * 0.1)), (c + w * 0.36, c + w * (0.12 + i * 0.1))], fill=o + (255,), width=lw * 2)
    d.rounded_rectangle([c - w * 0.5, c - w * 0.1, c + w * 0.5, c + w * 0.1], radius=int(w * 0.1), fill=col + (255,), outline=LINEA, width=lw)
    for i in range(-4, 5): d.line([(c + i * w * 0.1, c - w * 0.08), (c + i * w * 0.1 - w * 0.04, c + w * 0.08)], fill=o + (255,), width=lw)
    return L
def pajarita(w, col=(232, 19, 43)):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.03)
    d.polygon([(c, c + 0.02 * w), (c - 0.3 * w, c - 0.14 * w), (c - 0.3 * w, c + 0.2 * w)], fill=col + (255,), outline=LINEA, width=lw)
    d.polygon([(c, c + 0.02 * w), (c + 0.3 * w, c - 0.14 * w), (c + 0.3 * w, c + 0.2 * w)], fill=col + (255,), outline=LINEA, width=lw)
    d.ellipse([c - 0.07 * w, c - 0.06 * w, c + 0.07 * w, c + 0.1 * w], fill=_osc(col) + (255,), outline=LINEA, width=lw)
    return L
def corbata(w, col=(61, 123, 217)):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.03)
    d.polygon([(c - 0.07 * w, c), (c + 0.07 * w, c), (c + 0.12 * w, c + 0.7 * w), (c, c + 0.85 * w), (c - 0.12 * w, c + 0.7 * w)], fill=col + (255,), outline=LINEA, width=lw)
    d.polygon([(c - 0.1 * w, c - 0.06 * w), (c + 0.1 * w, c - 0.06 * w), (c + 0.06 * w, c + 0.08 * w), (c - 0.06 * w, c + 0.08 * w)], fill=_osc(col) + (255,), outline=LINEA, width=lw)
    for i in range(3): d.line([(c - 0.1 * w, c + (0.25 + i * 0.18) * w), (c + 0.1 * w, c + (0.15 + i * 0.18) * w)], fill=(255, 255, 255, 140), width=lw)
    return L
def collar_luces(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.02)
    d.arc([c - 0.5 * w, c - 0.2 * w, c + 0.5 * w, c + 0.2 * w], 0, 180, fill=(40, 90, 40, 255), width=lw * 2)
    for i, col in enumerate([(255, 59, 59), (255, 210, 59), (59, 255, 122), (59, 200, 255), (255, 122, 224), (255, 59, 59), (255, 210, 59)]):
        u = math.pi * (i + 0.5) / 7; x, y = c + 0.5 * w * math.cos(u), c + 0.2 * w * math.sin(u)
        d.ellipse([x - 0.045 * w, y - 0.02 * w, x + 0.045 * w, y + 0.1 * w], fill=col + (255,), outline=LINEA, width=lw)
    return L
def bandana(w, col=(232, 19, 43)):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.025)
    d.polygon([(c - 0.48 * w, c - 0.06 * w), (c + 0.48 * w, c - 0.06 * w), (c, c + 0.5 * w)], fill=col + (255,), outline=LINEA, width=lw)
    for x, y in [(-0.2, 0.05), (0.15, 0.08), (0, 0.25), (-0.05, 0.02), (0.28, 0.0)]:
        d.ellipse([c + x * w - 0.03 * w, c + y * w - 0.03 * w, c + x * w + 0.03 * w, c + y * w + 0.03 * w], fill=(255, 255, 255, 255))
    return L
def capa(w, col=(200, 16, 46)):  # se dibuja DETRÁS del personaje
    L = _L(w * 1.3); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.025)
    d.polygon([(c - 0.4 * w, c), (c + 0.4 * w, c), (c + 0.8 * w, c + 1.1 * w), (c, c + 1.18 * w), (c - 0.8 * w, c + 1.1 * w)], fill=col + (255,), outline=LINEA, width=lw)
    return L
# --- objetos en la mano (ancla = la patita) ---
def flor(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.04)
    d.line([(c, c), (c + w * 0.05, c - w * 0.6)], fill=(60, 140, 60, 255), width=lw * 2)
    d.ellipse([c - w * 0.2, c - w * 0.35, c, c - w * 0.25], fill=(90, 180, 80, 255), outline=LINEA, width=lw // 2)
    fx, fy = c + w * 0.05, c - w * 0.72
    for i in range(5):
        u = i * 2 * math.pi / 5; px, py = fx + w * 0.17 * math.cos(u), fy + w * 0.17 * math.sin(u)
        d.ellipse([px - w * 0.14, py - w * 0.14, px + w * 0.14, py + w * 0.14], fill=(255, 140, 180, 255), outline=LINEA, width=lw)
    d.ellipse([fx - w * 0.1, fy - w * 0.1, fx + w * 0.1, fy + w * 0.1], fill=(255, 212, 0, 255), outline=LINEA, width=lw)
    return L
def globo(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.03)
    d.line([(c, c), (c + 0.05 * w, c - 0.5 * w), (c - 0.02 * w, c - 0.6 * w)], fill=LINEA, width=lw)
    _corazon(d, c, c - 0.95 * w, 0.42 * w, (232, 19, 43, 255), lw)
    d.ellipse([c - 0.25 * w, c - 1.18 * w, c - 0.12 * w, c - 1.05 * w], fill=(255, 255, 255, 170))
    return L
def taza(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.04)
    d.rounded_rectangle([c - 0.3 * w, c - 0.55 * w, c + 0.25 * w, c + 0.05 * w], radius=int(0.08 * w), fill=(255, 255, 255, 255), outline=LINEA, width=lw)
    d.arc([c + 0.12 * w, c - 0.45 * w, c + 0.45 * w, c - 0.12 * w], 270, 90, fill=LINEA, width=lw * 2)
    _corazon(d, c - 0.03 * w, c - 0.22 * w, 0.13 * w, (232, 19, 43, 255), lw // 2)
    for i in range(3): d.arc([c - 0.22 * w + i * 0.15 * w, c - 0.95 * w, c - 0.1 * w + i * 0.15 * w, c - 0.6 * w], 100, 260, fill=(200, 200, 210, 200), width=lw)
    return L
def regalo(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.04)
    d.rectangle([c - 0.38 * w, c - 0.6 * w, c + 0.38 * w, c + 0.05 * w], fill=(232, 19, 43, 255), outline=LINEA, width=lw)
    d.rectangle([c - 0.44 * w, c - 0.74 * w, c + 0.44 * w, c - 0.56 * w], fill=(255, 70, 90, 255), outline=LINEA, width=lw)
    d.rectangle([c - 0.07 * w, c - 0.74 * w, c + 0.07 * w, c + 0.05 * w], fill=(255, 212, 0, 255), outline=LINEA, width=lw // 2)
    for sg in (-1, 1): d.ellipse([c + sg * 0.22 * w - 0.17 * w, c - 0.92 * w, c + sg * 0.22 * w + 0.17 * w, c - 0.72 * w], fill=(255, 212, 0, 255), outline=LINEA, width=lw)
    return L
def helado(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.04)
    d.polygon([(c - 0.2 * w, c - 0.5 * w), (c + 0.2 * w, c - 0.5 * w), (c, c + 0.1 * w)], fill=(232, 180, 110, 255), outline=LINEA, width=lw)
    d.ellipse([c - 0.25 * w, c - 0.82 * w, c + 0.25 * w, c - 0.42 * w], fill=(255, 190, 210, 255), outline=LINEA, width=lw)
    d.ellipse([c - 0.2 * w, c - 1.08 * w, c + 0.2 * w, c - 0.72 * w], fill=(160, 110, 80, 255), outline=LINEA, width=lw)
    d.ellipse([c - 0.05 * w, c - 1.18 * w, c + 0.07 * w, c - 1.06 * w], fill=(232, 19, 43, 255))
    return L
def celular(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.04)
    d.rounded_rectangle([c - 0.22 * w, c - 0.85 * w, c + 0.22 * w, c + 0.05 * w], radius=int(0.07 * w), fill=(30, 30, 40, 255), outline=LINEA, width=lw)
    d.rounded_rectangle([c - 0.17 * w, c - 0.78 * w, c + 0.17 * w, c - 0.02 * w], radius=int(0.04 * w), fill=(140, 200, 255, 255))
    _corazon(d, c, c - 0.42 * w, 0.1 * w, (232, 19, 43, 255), lw // 2)
    return L
def camara(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.04)
    d.rounded_rectangle([c - 0.42 * w, c - 0.6 * w, c + 0.42 * w, c - 0.05 * w], radius=int(0.08 * w), fill=(60, 60, 70, 255), outline=LINEA, width=lw)
    d.rectangle([c - 0.15 * w, c - 0.72 * w, c + 0.1 * w, c - 0.6 * w], fill=(60, 60, 70, 255), outline=LINEA, width=lw)
    d.ellipse([c - 0.2 * w, c - 0.53 * w, c + 0.2 * w, c - 0.13 * w], fill=(150, 200, 255, 255), outline=LINEA, width=lw)
    d.ellipse([c + 0.24 * w, c - 0.55 * w, c + 0.34 * w, c - 0.45 * w], fill=(255, 212, 0, 255))
    return L
def paleta(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.04)
    d.line([(c, c), (c, c - 0.6 * w)], fill=(255, 255, 255, 255), width=lw * 2)
    d.ellipse([c - 0.3 * w, c - 1.18 * w, c + 0.3 * w, c - 0.58 * w], fill=(255, 120, 170, 255), outline=LINEA, width=lw)
    for r in (0.2, 0.1): d.arc([c - r * w, c - 0.88 * w - r * w, c + r * w, c - 0.88 * w + r * w], 0, 300, fill=(255, 255, 255, 255), width=lw)
    return L
def rosa(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.04)
    d.line([(c, c), (c, c - 0.7 * w)], fill=(60, 140, 60, 255), width=lw * 2)
    d.ellipse([c, c - 0.45 * w, c + 0.2 * w, c - 0.35 * w], fill=(90, 180, 80, 255), outline=LINEA, width=lw // 2)
    d.ellipse([c - 0.2 * w, c - 1.05 * w, c + 0.2 * w, c - 0.68 * w], fill=(220, 20, 60, 255), outline=LINEA, width=lw)
    d.arc([c - 0.1 * w, c - 0.95 * w, c + 0.1 * w, c - 0.78 * w], 180, 40, fill=LINEA, width=lw)
    return L
def carta(w):
    L = _L(w); d = ImageDraw.Draw(L); c = L.width / 2; lw = _lw(w, 0.04)
    d.rectangle([c - 0.4 * w, c - 0.6 * w, c + 0.4 * w, c - 0.05 * w], fill=(255, 250, 240, 255), outline=LINEA, width=lw)
    d.line([(c - 0.4 * w, c - 0.6 * w), (c, c - 0.28 * w), (c + 0.4 * w, c - 0.6 * w)], fill=LINEA, width=lw)
    _corazon(d, c, c - 0.3 * w, 0.1 * w, (232, 19, 43, 255), lw // 2)
    return L

ROPA = {  # nombre: (zona, función, ancho relativo al ancla)
    "gorro tejido": ("cabeza", gorro_tejido, 1.0), "gorro de Santa": ("cabeza", gorro_santa, 1.0), "sombrero de paja": ("cabeza", sombrero_paja, 0.9),
    "boina": ("cabeza", boina, 0.95), "gorra": ("cabeza", gorra, 0.95), "corona de flores": ("cabeza", corona_flores, 1.0), "corona": ("cabeza", corona, 0.7),
    "diadema de reno": ("cabeza", diadema_reno, 1.0), "gorro de fiesta": ("cabeza", gorro_fiesta, 0.75), "sombrero vaquero": ("cabeza", sombrero_vaquero, 0.95),
    "lentes de sol": ("cara", lambda w, p: lentes(w, "sol", p), 1.0), "lentes redondos": ("cara", lambda w, p: lentes(w, "redondos", p), 1.0),
    "lentes de corazón": ("cara", lambda w, p: lentes(w, "corazon", p), 1.0),
    "bufanda": ("cuello", bufanda, 1.0), "pajarita": ("cuello", pajarita, 0.6), "corbata": ("cuello", corbata, 0.6), "collar de luces": ("cuello", collar_luces, 1.0),
    "bandana": ("cuello", bandana, 0.9), "capa": ("espalda", capa, 1.0),
    "flor": ("mano", flor, 1.0), "globo de corazón": ("mano", globo, 1.0), "taza": ("mano", taza, 0.8), "regalo": ("mano", regalo, 0.9), "helado": ("mano", helado, 0.8),
    "celular": ("mano", celular, 0.8), "cámara": ("mano", camara, 0.8), "paleta": ("mano", paleta, 0.8), "rosa": ("mano", rosa, 1.0), "carta": ("mano", carta, 0.8),
}
TAM_MANO = 240  # ancho base de los objetos en la mano (px del dibujo)

def capa_ropa(nombre, w_px, perfil=False):
    zona, f, rel = ROPA[nombre]
    return f(w_px * rel, perfil) if zona == "cara" else f(w_px * rel)
def pegar(img, L, centro, ang=0.0, esc=1.0, espejo=False):
    if esc <= 0.02: return
    if espejo: L = L.transpose(Image.FLIP_LEFT_RIGHT); ang = -ang
    if abs(esc - 1) > 1e-3: L = L.resize((max(1, int(L.width * esc)), max(1, int(L.height * esc))), Image.LANCZOS)
    L = L.rotate(-ang, resample=Image.BICUBIC)
    img.alpha_composite(L, (int(centro[0] - L.width / 2), int(centro[1] - L.height / 2)))

def vestir(img, rig, Q, outfit, esc=None, detras=False):
    """Pone las prendas del outfit (lista de nombres) en las anclas del personaje deformado."""
    an = rig.c["anclas"]; perfil = rig.c["boca_estilo"] == "perfil"; esc = esc or {}
    for nombre in outfit:
        zona = ROPA[nombre][0]
        if (zona == "espalda") != detras or zona == "mano": continue
        ax, ay, w, r = an["cuello" if zona == "espalda" else zona]
        p = rig.a_pantalla((ax, ay), Q)
        giro = Q["ladeo"] if zona in ("cabeza", "cara") else Q["ladeo"] * 0.3
        L = capa_ropa(nombre, w * Q["D"], perfil)
        pegar(img, L, p, (r + giro) * (1 if not Q.get("espejo") else 1), esc.get(nombre, 1.0), Q.get("espejo", False))

def brazo(img, hombro, mano, grosor, col):
    d = ImageDraw.Draw(img); g = grosor; lw = max(5, int(g * 0.09))
    # codo: el brazo hace un arco suave en vez de una línea recta
    mx, my = (hombro[0] + mano[0]) / 2, (hombro[1] + mano[1]) / 2 + g * 0.35
    pts = [((1 - u) ** 2 * hombro[0] + 2 * (1 - u) * u * mx + u * u * mano[0], (1 - u) ** 2 * hombro[1] + 2 * (1 - u) * u * my + u * u * mano[1]) for u in np.linspace(0, 1, 14)]
    d.line(pts, fill=LINEA, width=int(g + 2 * lw), joint="curve")
    for p in (pts[0],): d.ellipse([p[0] - g / 2 - lw, p[1] - g / 2 - lw, p[0] + g / 2 + lw, p[1] + g / 2 + lw], fill=LINEA)
    d.line(pts, fill=col[0] + (255,), width=int(g), joint="curve")
    d.ellipse([pts[0][0] - g / 2, pts[0][1] - g / 2, pts[0][0] + g / 2, pts[0][1] + g / 2], fill=col[0] + (255,))
    r = g * 0.62
    d.ellipse([mano[0] - r - lw, mano[1] - r - lw, mano[0] + r + lw, mano[1] + r + lw], fill=LINEA)
    d.ellipse([mano[0] - r, mano[1] - r, mano[0] + r, mano[1] + r], fill=col[1] + (255,))
    ang = math.atan2(mano[1] - pts[-3][1], mano[0] - pts[-3][0])
    for o in (-0.38, 0, 0.38):
        a2 = ang + o; d.line([(mano[0] + math.cos(a2) * r * 0.35, mano[1] + math.sin(a2) * r * 0.35), (mano[0] + math.cos(a2) * r * 0.85, mano[1] + math.sin(a2) * r * 0.85)], fill=LINEA, width=max(3, lw // 2))
    d.ellipse([mano[0] - r * 0.32, mano[1] - r * 0.1, mano[0] + r * 0.32, mano[1] + r * 0.5], fill=(255, 170, 190, 255))  # cojincito

def etiqueta(img, texto, op=1.0, y=180):
    if op <= 0.02: return
    f = ImageFont.truetype(FONT, 54); d = ImageDraw.Draw(img)
    w = d.textlength(texto, font=f); x0 = (CW - w) / 2 - 40
    capa_ = Image.new("RGBA", img.size, (0, 0, 0, 0)); dc = ImageDraw.Draw(capa_)
    dc.rounded_rectangle([x0, y, x0 + w + 80, y + 96], radius=48, fill=(255, 255, 255, int(240 * op)), outline=LINEA[:3] + (int(255 * op),), width=6)
    dc.text((x0 + 40, y + 16), texto, font=f, fill=LINEA[:3] + (int(255 * op),))
    img.alpha_composite(capa_)

# ====================================== CATÁLOGO ======================================
def catalogo(salida):
    LF = Rig(LAIKA_FRENTE); AF = Rig(ARGOS_FRENTE)
    nombres = list(ROPA.keys())
    cols, cel = 6, 300
    filas = math.ceil(len(nombres) / cols)
    hoja = Image.new("RGB", (cols * cel, filas * (cel + 50) + 110), (255, 248, 250)); dh = ImageDraw.Draw(hoja)
    f = ImageFont.truetype(FONT, 24); ft = ImageFont.truetype(FONT, 46)
    dh.text((30, 30), f"Guardarropa de Argos y Laika · {len(nombres)} piezas", font=ft, fill=LINEA)
    for i, n in enumerate(nombres):
        rig = LF if i % 2 == 0 else AF
        Q = dict(t=0, D=1.0, cx=rig.PIE[0], piso=rig.PIE[1], salto=0, sx=1, sy=1, ladeo=0, cabY=0, o0=0, o1=0, cola=0, dije=0)
        zona = ROPA[n][0]
        e = dict(ojos="feliz" if zona == "cara" else "abierto", boca="sonrisa", rubor=0.5)
        lienzo = Image.new("RGBA", (int(rig.W0 * 1.6), int(rig.H0 * 1.5)), (0, 0, 0, 0))
        off = (int(rig.W0 * 0.3), int(rig.H0 * 0.4))
        Q2 = dict(Q, cx=rig.PIE[0] + off[0], piso=rig.PIE[1] + off[1])
        if zona == "espalda": vestir(lienzo, rig, Q2, [n], detras=True)
        lienzo.alpha_composite(rig.imagen(e, zona == "mano").resize((rig.W0, rig.H0), Image.LANCZOS), off)
        if zona == "mano":
            h = rig.a_pantalla(rig.c["anclas"]["hombro"], Q2); m = (h[0] + 40, h[1] - 120)
            pegar(lienzo, capa_ropa(n, TAM_MANO), (m[0], m[1] - 10), 0)
            brazo(lienzo, h, m, rig.c["grosor"], rig.c["brazo"])
        else: vestir(lienzo, rig, Q2, [n])
        bb = lienzo.getbbox(); c = lienzo.crop(bb); c.thumbnail((cel - 20, cel - 20))
        x, y = (i % cols) * cel, 110 + (i // cols) * (cel + 50)
        hoja.paste(c, (x + (cel - c.width) // 2, y + (cel - c.height)), c)
        tw = dh.textlength(n, font=f); dh.text((x + (cel - tw) / 2, y + cel + 8), n, font=f, fill=LINEA)
    hoja.save(salida); print("catálogo", salida)

def expresiones(salida):
    tipos = [("normal", {}), ("parpadeo", dict(ojos="cerrado")), ("curiosa", dict(cejas="arriba", boca="O")), ("feliz", dict(ojos="feliz", boca="risa", rubor=1)),
             ("lengüita", dict(boca="lengua", rubor=0.6)), ("triste", dict(ojos="triste", boca="triste", cejas="preocupada", lagrima=0.3)),
             ("sorpresa", dict(ojos="sorpresa", boca="O", cejas="arriba")), ("enojada", dict(cejas="enojada", boca="linea")), ("enamorada", dict(ojos="corazon", rubor=1)), ("emocionada", dict(ojos="estrella", boca="risa"))]
    rigs = [Rig(LAIKA_PERFIL), Rig(ARGOS_PERFIL)]
    hoja = Image.new("RGB", (len(tipos) * 200, 2 * 260 + 40), "white"); d = ImageDraw.Draw(hoja); f = ImageFont.truetype(FONT, 20)
    for j, r in enumerate(rigs):
        for i, (n, e) in enumerate(tipos):
            img = r.imagen(e); x0, y0, x1, y1 = r.c["caja"]
            c = img.crop((max(0, x0 - 120) * UP, max(0, y0 - 80) * UP, min(r.W0, x1) * UP, min(r.H0, y1 + 60) * UP)); c.thumbnail((190, 230))
            bg = Image.new("RGBA", c.size, (230, 240, 255, 255)); bg.alpha_composite(c); hoja.paste(bg.convert("RGB"), (i * 200 + 5, j * 260 + 5))
            if j == 1: d.text((i * 200 + 50, 2 * 260 + 8), n, font=f, fill="black")
    hoja.save(salida); print("expresiones", salida)

# ====================================== DEMO ======================================
def k(t, pts):
    if t <= pts[0][0]: return pts[0][1]
    if t >= pts[-1][0]: return pts[-1][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t0 <= t <= t1: u = (t - t0) / (t1 - t0); u = 0.5 - 0.5 * math.cos(math.pi * u); return v0 + (v1 - v0) * u
def pop(t, t0, d=0.25): return 0.0 if t < t0 else min(1.0, (t - t0) / d) * (1 + 0.18 * math.sin(math.pi * min(1, (t - t0) / d)))
def parpadeo(t, ms): return min([1.0] + [k(t, [(m, 1), (m + 0.05, 0), (m + 0.1, 0), (m + 0.17, 1)]) for m in ms])

OUTFITS = [  # (inicio, prendas)
    (3.0, ["gorro de Santa", "bufanda"]), (3.6, ["sombrero de paja", "lentes de sol", "bandana"]), (4.2, ["corona de flores", "collar de luces"]),
    (4.8, ["gorra", "lentes redondos", "pajarita"]), (5.4, ["corona", "capa"]), (6.0, ["diadema de reno", "bufanda"]),
]
def demo(salida, FPS=60, DUR=10.5):
    LF, LP, AP = Rig(LAIKA_FRENTE), Rig(LAIKA_PERFIL), Rig(ARGOS_PERFIL)
    fondo = np.zeros((CH, CW, 3), np.float32)
    for yv in range(CH):
        f = yv / CH; top, mid, p1, p2 = map(np.array, ([255, 244, 247], [255, 228, 236], [242, 206, 218], [232, 188, 204]))
        fondo[yv] = (top + (mid - top) * (f / 0.8)) if f < 0.8 else (p1 + (p2 - p1) * ((f - 0.8) / 0.2))
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{CW}x{CH}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", salida], stdin=subprocess.PIPE)
    dt = 1 / FPS; PISO = 1600
    def sombra(frame, cx, w):
        xa, xb = max(0, int(cx - w)), min(CW, int(cx + w))
        if xb <= xa: return
        ys, xs = np.mgrid[PISO - 30:PISO + 30, xa:xb]
        sh = np.clip(1 - (((xs - cx) / w) ** 2 + ((ys - PISO) / 22) ** 2), 0, 1) ** 0.5 * 0.16
        frame[ys, xs] *= (1 - sh[..., None] * 0.6)
    for n in range(int(DUR * FPS)):
        t = n / FPS; frame = fondo.copy(); img_extra = []
        resp = 1 + math.sin(t * 3.2) * 0.012
        # ---------- Laika ----------
        frente = t < 1.0
        rig = LF if frente else LP
        g = 1.0
        if 0.75 <= t < 1.0: g = max(0.0, 1 - (t - 0.75) / 0.25)
        elif 1.0 <= t < 1.25: g = (t - 1.0) / 0.25
        duo = t >= 6.6
        sy = k(t, [(0, 1), (1.9, 1), (1.98, 0.88), (2.06, 1.08), (2.4, 1), (2.45, 0.9), (2.58, 1.03), (2.7, 1)]) * resp
        salto = -150 * max(0, math.sin(math.pi * (t - 2.0) / 0.42)) if 2.0 < t < 2.42 else 0
        for t0, _ in OUTFITS: salto += -28 * max(0, math.sin(math.pi * (t - t0) / 0.2)) if t0 < t < t0 + 0.2 else 0
        Ql = dict(t=t, D=k(t, [(6.6, 1.2), (7.2, 0.95)]), cx=k(t, [(6.6, 540), (7.2, 330)]), piso=PISO, salto=salto, sy=sy, sx=1 / math.sqrt(sy), giro=g,
                  ladeo=k(t, [(0, 0), (1.3, 0), (1.5, -8), (1.75, -8), (1.95, 6), (2.6, 0), (3.0, 0), (3.15, 5), (6.6, 4), (7.4, 0), (8.6, 8), (10.5, 5)]), cabY=0.0)
        if 1.5 <= t < 1.95: Ql["ladeo"] += math.sin((t - 1.5) * 14) * 2  # micro movimiento al estar curiosa
        el = dict(ojos="abierto", boca="sonrisa", rubor=0.3, abre=parpadeo(t, [0.45, 1.35, 2.85, 4.5, 7.6, 9.6]),
                  gx=k(t, [(1.45, 0), (1.55, -1), (1.75, -1), (1.85, 0)]), gy=k(t, [(1.4, 0), (1.5, -0.6), (1.9, 0)]))
        if 1.45 <= t < 1.95: el.update(cejas="arriba", boca="O")
        if 1.95 <= t < 2.7: el.update(ojos="feliz", boca="risa", rubor=1)
        if 3.0 <= t < 6.6: el.update(ojos="feliz" if int((t - 3.0) / 0.6) % 2 else "estrella", boca="risa" if int((t - 3.0) / 0.6) % 2 else "lengua", rubor=0.8)
        if t >= 8.4: el.update(ojos="corazon", boca="sonrisa", rubor=1)
        rig.fisica(Ql, dt, 1.0 if (1.95 <= t) else 0.35)
        if frente and LP.prev is None: pass
        sombra(frame, Ql["cx"], 250 * Ql["D"])
        # ---------- Argos (perfil, en espejo: mira a Laika) ----------
        if duo:
            sa = k(t, [(7.15, 1), (7.22, 0.9), (7.34, 1.04), (7.45, 1)]) * (1 + math.sin(t * 3.2 + 1) * 0.012)
            Qa = dict(t=t, D=1.0, cx=k(t, [(6.6, 1380), (7.2, 790)]), piso=PISO, espejo=True, sy=sa, sx=1 / math.sqrt(sa), giro=1.0,
                      salto=(-abs(math.sin((t - 6.6) * 10)) * 34 if 6.6 < t < 7.2 else 0) + (-60 * max(0, math.sin(math.pi * (t - 8.4) / 0.3)) if 8.4 < t < 8.7 else 0),
                      ladeo=k(t, [(6.6, 0), (7.5, 0), (7.9, -6), (10.5, -4)]), cabY=0.0)
            ea = dict(ojos="abierto", boca="sonrisa", rubor=0.5, abre=parpadeo(t, [7.9, 9.2, 10.2]))
            if 7.25 <= t < 7.9: ea.update(boca="lengua")
            if t >= 8.4: ea.update(ojos="corazon", boca="risa" if t < 9.0 else "sonrisa", rubor=1)
            AP.fisica(Qa, dt, 1.0)
            sombra(frame, Qa["cx"], 210 * Qa["D"])
        # ropa detrás (capa) antes del personaje
        outfit = []
        for t0, prendas in OUTFITS:
            if t >= t0: outfit, t_out = prendas, t0
        if duo: outfit, t_out = ["gorro tejido", "bufanda"], 6.6
        brazoL = t >= 7.25
        img = Image.fromarray(np.clip(frame, 0, 255).astype(np.uint8)).convert("RGBA")
        if outfit and not frente: vestir(img, rig, Ql, outfit, {p: pop(t, t_out) for p in outfit}, detras=True)
        frame = np.asarray(img.convert("RGB")).astype(np.float32)
        rig.dibujar(frame, Ql, el, brazoL and not frente)
        if duo and Qa["cx"] < CW + 300: AP.dibujar(frame, Qa, ea, t >= 7.3)
        img = Image.fromarray(np.clip(frame, 0, 255).astype(np.uint8)).convert("RGBA")
        if outfit and not frente: vestir(img, rig, Ql, outfit, {p: pop(t, t_out) for p in outfit})
        if duo and Qa["cx"] < CW + 300:
            vestir(img, AP, Qa, ["gorro de Santa", "pajarita"], {"gorro de Santa": pop(t, 6.7), "pajarita": pop(t, 6.85)})
        # brazos: Argos trae un regalo y se lo da a Laika; los dos lo sostienen
        if duo and t >= 7.25 and not frente:
            hL = rig.a_pantalla(rig.c["anclas"]["hombro"], Ql); rL = rig.a_pantalla(rig.c["anclas"]["mano"], Ql)
            hA = AP.a_pantalla(AP.c["anclas"]["hombro"], Qa); rA = AP.a_pantalla(AP.c["anclas"]["mano"], Qa)
            centro = ((hL[0] + hA[0]) / 2, (hL[1] + hA[1]) / 2 + 20)
            uA = k(t, [(7.3, 0), (7.8, 1)]); uL = k(t, [(7.9, 0), (8.35, 1)])
            mA = (rA[0] + (centro[0] + 40 - rA[0]) * uA, rA[1] + (centro[1] - rA[1]) * uA)
            mL = (rL[0] + (centro[0] - 40 - rL[0]) * uL, rL[1] + (centro[1] - rL[1]) * uL)
            pegar(img, capa_ropa("regalo", TAM_MANO * 0.95), (centro[0] + 40 * (1 - uL) * 0 + (mA[0] - centro[0] - 40), mA[1] + 30), math.sin(t * 4) * 4)
            brazo(img, hA, mA, AP.c["grosor"] * Qa["D"], AP.c["brazo"])
            brazo(img, hL, mL, rig.c["grosor"] * Ql["D"], rig.c["brazo"])
            if t > 8.35:
                d = ImageDraw.Draw(img)
                for i in range(9):
                    p_ = ((t - 8.35) * 0.45 + i / 9) % 1
                    _corazon(d, centro[0] + math.sin(i * 2.1 + t * 1.5) * 150 * p_, centro[1] - 120 - p_ * 600, 24 + (i % 3) * 9, (232, 19, 43, int(255 * (1 - p_))), 3)
        etq = [(0, 1.3, "De frente → de lado"), (1.3, 3.0, "Vista lateral"), (3.0, 6.6, "Guardarropa"), (6.6, 10.5, "Juntos de perfil")]
        for t0, t1, txt in etq:
            if t0 <= t < t1: etiqueta(img, txt, min(1, (t - t0) / 0.2, (t1 - t) / 0.2))
        if 3.0 <= t < 6.6:
            nombres = " + ".join(outfit)
            f = ImageFont.truetype(FONT, 38); d = ImageDraw.Draw(img); w = d.textlength(nombres, font=f)
            d.text(((CW - w) / 2, 1700), nombres, font=f, fill=LINEA)
        ff.stdin.write(np.asarray(img.convert("RGB")).tobytes())
        if n % 60 == 0: print("cuadro", n, flush=True)
    ff.stdin.close(); ff.wait(); print("listo", salida)

if __name__ == "__main__":
    modo, salida = sys.argv[1], sys.argv[2]
    dict(demo=demo, catalogo=catalogo, expresiones=expresiones)[modo](salida)
