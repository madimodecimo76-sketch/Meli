"""Sistema de personajes por piezas (Argos y Laika, vista de frente sentados).

Cada personaje tiene:
  - cara limpia: se borran ojos, cejas y boca del dibujo oficial y se redibujan con una biblioteca de expresiones
  - deformación suave (sin cortes) de cabeza, orejas, cola y dije, con física de resortes
  - patita delantera desmontable: se oculta y se reemplaza por un brazo que puede agarrar objetos o tomar la mano del otro
  - anclas (cabeza, cuello, hombro) que siguen la deformación: ahí se pegan ropa y objetos
  - giro: la vista de frente se cierra y abre en la vista de perfil de la hoja oficial
Uso: python rig_personajes.py salida.mp4  [--hoja salida.png]
"""
import sys, math, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd

PUB = "/home/user/video/public"
UP = 2            # el dibujo se agranda x2 para muestrear con calidad
SS = 2            # superresolución para dibujar las expresiones
CW, CH = 1080, 1920
FPS = 30
LINEA = (43, 18, 12, 255)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def sstep(a0, b0, x):
    t = np.clip((x - a0) / (b0 - a0), 0, 1); return t * t * (3 - 2 * t)

# ======================= CONFIGURACIÓN DE CADA PERSONAJE (coordenadas del PNG oficial) =======================
ARGOS = dict(
    src="argos-perfil/frente", pie=(216, 612), k=1.0, estilo="argos",
    ojos=[(151, 212), (304, 210)], mask_ojo=(36, 38, True), boca=(229, 250), mask_boca=(168, 251, 292, 297, False),
    cejas_borrar=[], ceja_dy=46, caja=(70, 120, 390, 340), rubor=[(116, 250), (340, 248)],
    cabeza=dict(y=(405, 315), piv=(216, 372)),
    orejas=[dict(poly=[(20, 140), (80, -12), (198, 32), (182, 80), (120, 104)], piv=(120, 104), corte=(125, 95)),
            dict(poly=[(236, 32), (345, -12), (420, 140), (318, 104), (252, 80)], piv=(315, 104), corte=(125, 95))],
    cola=dict(poly=None, rect=(0, 450, 70, 618), piv=(72, 560)), dije=dict(c=(230, 393), r=27, piv=(230, 368)),
    excluir=None,
    pata=dict(poly=[(124, 468), (224, 468), (234, 614), (116, 614)], hueco=[(124, 468), (226, 468), (230, 590), (120, 590)],
              transp=(121, 229, 588), arco=(118, 548, 232, 600), muestra=(160, 190, 500, 530)),
    hombro=(176, 480), mano_reposo=(176, 598), brazo=((247, 163, 28), (255, 240, 217)), grosor=88,
    gorro=dict(a=(205, 92), w=290, r=-6, c=((200, 16, 46), (255, 255, 255))), bufanda=dict(a=(220, 372), w=290, c=(70, 120, 200)),
    perfil="argos-hoja/perfil-der",
)
LAIKA = dict(
    src="laika-perfil/frente", pie=(331, 712), k=1.38, estilo="laika",
    ojos=[(228, 246), (428, 246)], mask_ojo=(66, 62, False), k_ojo=1.55, boca=(331, 300), mask_boca=(268, 302, 396, 392, True),
    cejas_borrar=[(228, 162, 34, 16), (430, 162, 34, 16)], ceja_dy=61, caja=(120, 110, 560, 420), rubor=[(198, 330), (465, 330)],
    cabeza=dict(y=(470, 395), piv=(331, 445)),
    orejas=[dict(poly=[(24, 204), (72, 108), (156, 96), (182, 132), (168, 300), (156, 400), (72, 400), (20, 336)], piv=(150, 118), corte=(110, 175)),
            dict(poly=[(638, 204), (590, 108), (506, 96), (480, 132), (494, 300), (506, 400), (590, 400), (642, 336)], piv=(512, 118), corte=(110, 175))],
    cola=dict(poly=[(90, 602), (82, 528), (114, 484), (146, 490), (152, 540), (146, 596)], rect=None, piv=(132, 600)),
    dije=dict(c=(330, 488), r=32, piv=(330, 452)),
    excluir=dict(c=(466, 84), rx=64, ry=58),   # el moño no se mueve con la oreja
    pata=dict(poly=[(348, 526), (428, 526), (432, 716), (342, 716)], hueco=[(346, 526), (430, 526), (430, 692), (346, 692)],
              transp=(344, 430, 694), arco=(342, 650, 432, 712), muestra=(300, 340, 560, 600)),
    hombro=(392, 522), mano_reposo=(388, 700), brazo=((255, 250, 245), (255, 238, 228)), grosor=78,
    gorro=dict(a=(262, 150), w=270, r=-16, c=((255, 143, 184), (255, 255, 255))), bufanda=dict(a=(331, 426), w=260, c=(232, 19, 43)),
    perfil="laika-perfil/perfil-der",
)

# ======================= PERSONAJE =======================
class Personaje:
    def __init__(s, cfg):
        s.c = cfg
        im = Image.open(f"{PUB}/{cfg['src']}.png").convert("RGBA")
        s.W0, s.H0 = im.size
        s.PIE = np.array(cfg["pie"], float)
        src = im.resize((s.W0 * UP, s.H0 * UP), Image.LANCZOS)
        a = np.asarray(src).copy(); rgb = a[..., :3].astype(np.float32); alfa = a[..., 3]
        Y, X = np.mgrid[0:s.H0 * UP, 0:s.W0 * UP] / UP
        oscuro = rgb.mean(-1) < 110
        # --- cara limpia ---
        rx, ry, solo_osc = cfg["mask_ojo"]
        m = np.zeros_like(oscuro)
        for cx, cy in cfg["ojos"]:
            e = ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1
            m |= (e & (oscuro | (rgb.min(-1) > 225))) if solo_osc else e
        for cx, cy, bx, by in cfg["cejas_borrar"]:
            m |= (((X - cx) / bx) ** 2 + ((Y - cy) / by) ** 2 <= 1) & oscuro
        x0, y0, x1, y1, lengua = cfg["mask_boca"]
        caja = (X > x0) & (X < x1) & (Y > y0) & (Y < y1)
        rosa = (rgb[..., 0] > 190) & (rgb[..., 0] - rgb[..., 1] > 55)
        m |= caja & (oscuro | (rosa if lengua else False))
        m = nd.binary_dilation(m, iterations=3 * UP)
        val = (~m & (alfa > 200) & ~oscuro).astype(np.float32)
        num = np.stack([nd.gaussian_filter(rgb[..., i] * val, 9 * UP) for i in range(3)], -1)
        den = nd.gaussian_filter(val, 9 * UP)[..., None] + 1e-6
        mz = nd.gaussian_filter(m.astype(np.float32), 1.5 * UP)[..., None]
        limpio = rgb * (1 - mz) + (num / den) * mz
        base = np.dstack([limpio, alfa]).astype(np.uint8)
        s.limpio = base
        s.color_parpado = [tuple(int(v) for v in base[int((cy - rx * 0.9) * UP), int(cx * UP), :3]) for cx, cy in cfg["ojos"]]
        s.BASE = Image.fromarray(base)
        # --- versión sin patita (para el brazo) ---
        p = cfg["pata"]
        b2 = base.copy()
        sx0, sx1, sy0, sy1 = p["muestra"]
        crema = np.median(b2[sy0 * UP:sy1 * UP, sx0 * UP:sx1 * UP, :3].reshape(-1, 3), 0)
        h = Image.new("L", (s.W0 * UP, s.H0 * UP), 0); ImageDraw.Draw(h).polygon([(x * UP, y * UP) for x, y in p["hueco"]], fill=255)
        hm = np.asarray(h.filter(ImageFilter.GaussianBlur(2))) / 255.0
        for i in range(3): b2[..., i] = (b2[..., i] * (1 - hm) + crema[i] * hm).astype(np.uint8)
        tx0, tx1, ty = p["transp"]
        b2[(Y > ty) & (X > tx0) & (X < tx1), 3] = 0
        B2 = Image.fromarray(b2); ImageDraw.Draw(B2).arc([v * UP for v in p["arco"]], 0, 180, fill=LINEA, width=7 * UP)
        s.BASE_SIN = B2
        # --- pesos de deformación (resolución original) ---
        yy, xx = np.mgrid[0:s.H0, 0:s.W0].astype(np.float32)
        def poli(pts):
            mm = Image.new("L", (s.W0, s.H0), 0); ImageDraw.Draw(mm).polygon(pts, fill=255); return np.asarray(mm) > 0
        suave = lambda mk, sg: np.clip(nd.gaussian_filter(mk.astype(np.float32), sg), 0, 1)
        cab = cfg["cabeza"]
        s.w_cab = sstep(cab["y"][0], cab["y"][1], yy)
        excl = 1.0
        if cfg["excluir"]:
            e = cfg["excluir"]; excl = 1 - suave(((xx - e["c"][0]) / e["rx"]) ** 2 + ((yy - e["c"][1]) / e["ry"]) ** 2 <= 1, 6)
        s.w_orejas = []
        for o in cfg["orejas"]:
            lim = o["corte"]
            w = suave(poli(o["poly"]), 9) * (sstep(lim[0], lim[1], yy) if lim[0] < lim[1] else sstep(lim[0], lim[1], yy))
            if lim[0] > lim[1]: w = suave(poli(o["poly"]) & (yy < lim[0] - 7), 9) * sstep(lim[0], lim[1], yy)
            s.w_orejas.append(w * excl)
        co = cfg["cola"]
        if co["poly"]: s.w_cola = suave(poli(co["poly"]), 8)
        else:
            x0_, y0_, x1_, y1_ = co["rect"]; s.w_cola = suave((xx < x1_) & (yy > y0_), 12) * sstep(60, 30, xx)
        dj = cfg["dije"]; s.w_dije = suave(((xx - dj["c"][0]) ** 2 + (yy - dj["c"][1]) ** 2) < dj["r"] ** 2, 4)
        s.perfil = Image.open(f"{PUB}/{cfg['perfil']}.png").convert("RGBA")
        # física
        s.res = dict(oI=Resorte(120, 7), oD=Resorte(120, 7), cola=Resorte(90, 5), dije=Resorte(110, 4))
        s.prev = None; s.vprev = (0.0, 0.0)

    # ---------------- expresiones ----------------
    def cara(s, e):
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
        R = 29 * c.get('k_ojo', k)
        tipo = e.get("ojos", "abierto"); abre = e.get("abre", 1.0); gx, gy = e.get("gx", 0), e.get("gy", 0)
        for lado, (cx, cy) in enumerate(c["ojos"]):
            sgn = -1 if lado == 0 else 1  # hacia afuera
            t = "cerrado" if (tipo == "abierto" and abre < 0.2) else tipo
            pest = c["estilo"] == "laika"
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
                lin(arco(cx, cy + 4 * k, 1.6 * R, 0.32 * R, arriba=False))
                if pest: lin([(cx + sgn * 0.8 * R, cy + 0.1 * R), (cx + sgn * 1.15 * R, cy - 0.15 * R)], 5)
            elif t == "feliz":
                lin(arco(cx, cy + 0.3 * R, 1.6 * R, 0.55 * R, arriba=True), 8)
            elif t == "sorpresa":
                elip(cx, cy, 1.05 * R, 1.18 * R, fill=(255, 255, 255, 255), outline=LINEA, width=int(5 * k * S))
                elip(cx + gx * 6 * k, cy, 0.5 * R, 0.5 * R, fill=(40, 18, 12, 255))
                elip(cx + gx * 6 * k - 0.18 * R, cy - 0.2 * R, 0.12 * R, 0.12 * R, fill=(255, 255, 255, 255))
            elif t == "triste":
                elip(cx, cy + 0.1 * R, 0.95 * R, 1.0 * R, fill=(40, 18, 12, 255))
                elip(cx - 0.25 * R, cy + 0.1 * R, 0.2 * R, 0.2 * R, fill=(255, 255, 255, 255))
                inner = -sgn
                d.polygon([P(cx - 1.25 * R, cy - 1.25 * R), P(cx + 1.25 * R, cy - 1.25 * R), P(cx + 1.25 * R, cy - 0.95 * R - inner * 0.0 + (0.42 * R if sgn > 0 else -0.0)),
                           P(cx - 1.25 * R, cy - 0.95 * R + (0.42 * R if sgn < 0 else 0))], fill=s.color_parpado[lado] + (255,))
            elif t == "corazon":
                hs = 30 * k
                pts = [(cx + hs * math.sin(u) ** 3, cy + 2 * k - hs * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u)) / 16) for u in np.linspace(0, 2 * math.pi, 60)]
                d.polygon([P(*p) for p in pts], fill=(232, 19, 43, 255), outline=LINEA, width=int(4 * k * S))
            # cejas
            ce = e.get("cejas", "normal" if c["estilo"] == "laika" else "")
            yb = cy - c["ceja_dy"] * k
            if ce == "normal": lin(arco(cx + sgn * 2 * k, yb, 30 * k, 5 * k), 6)
            elif ce == "arriba": lin(arco(cx, yb - 6 * k, 30 * k, 7 * k), 7)
            elif ce == "preocupada": lin([(cx + sgn * 16 * k, yb + 6 * k), (cx - sgn * 14 * k, yb - 6 * k)], 7)
            elif ce == "enojada": lin([(cx + sgn * 16 * k, yb - 8 * k), (cx - sgn * 14 * k, yb + 4 * k)], 7)
        # boca
        bx, by = c["boca"]; bt = e.get("boca", "sonrisa")
        sonr = lambda: (lin([(bx, by + 16 * k), (bx - 12 * k, by + 29 * k), (bx - 30 * k, by + 31 * k), (bx - 47 * k, by + 21 * k)]),
                        lin([(bx, by + 16 * k), (bx + 12 * k, by + 29 * k), (bx + 30 * k, by + 31 * k), (bx + 47 * k, by + 21 * k)]))
        if bt != "risa": lin([(bx, by), (bx, by + 16 * k)])
        if bt == "sonrisa": sonr()
        elif bt == "linea": lin([(bx - 26 * k, by + 24 * k), (bx + 26 * k, by + 24 * k)])
        elif bt == "O":
            elip(bx, by + 34 * k, 14 * k, 16 * k, fill=(90, 20, 20, 255), outline=LINEA, width=int(5 * k * S)); elip(bx, by + 42 * k, 9 * k, 6 * k, fill=(255, 120, 140, 255))
        elif bt == "risa":
            lin([(bx, by), (bx, by + 12 * k)])
            pts = [(bx - 33 * k, by + 14 * k), (bx + 33 * k, by + 14 * k)] + [(bx + 33 * k - 66 * k * i / 16, by + 14 * k + 40 * k * math.sin(math.pi * i / 16)) for i in range(17)]
            d.polygon([P(*p) for p in pts], fill=(90, 20, 20, 255), outline=LINEA, width=int(5 * k * S)); elip(bx, by + 46 * k, 17 * k, 10 * k, fill=(255, 120, 140, 255))
        elif bt == "triste": lin(arco(bx, by + 34 * k, 56 * k, 12 * k, arriba=True))
        elif bt == "lengua":
            d.rounded_rectangle([*P(bx - 12 * k, by + 25 * k), *P(bx + 12 * k, by + 54 * k)], radius=int(11 * k * S), fill=(255, 120, 140, 255), outline=LINEA, width=int(4 * k * S)); sonr()
        if e.get("lagrima", -1) >= 0:
            p_ = e["lagrima"]; cx, cy = c["ojos"][0]; x, y = cx + 19 * k, cy + 26 * k + p_ * 40 * k
            d.polygon([P(x, y - 12 * k), P(x + 8 * k, y + 2 * k), P(x, y + 9 * k), P(x - 8 * k, y + 2 * k)], fill=(120, 190, 255, int(255 * (1 - p_ * 0.5))))
        return capa.resize((capa.width // SS, capa.height // SS), Image.LANCZOS)

    def imagen(s, e, sin_pata):
        img = (s.BASE_SIN if sin_pata else s.BASE).copy()
        img.alpha_composite(s.cara(e), (s.c["caja"][0] * UP, s.c["caja"][1] * UP))
        return img

    # ---------------- deformación ----------------
    @staticmethod
    def _rot(p, c, ang):
        r = math.radians(ang); ca, sa = math.cos(r), math.sin(r); x, y = p[0] - c[0], p[1] - c[1]
        return np.stack([c[0] + ca * x - sa * y, c[1] + sa * x + ca * y])
    @staticmethod
    def _W(w, p): return nd.map_coordinates(w, [np.atleast_1d(p[1]), np.atleast_1d(p[0])], order=1, mode="nearest").reshape(np.shape(p[0]))
    def directa(s, p, Q):
        c = s.c; q = p.copy(); R = s._rot; W = s._W
        for w, o, ang in zip(s.w_orejas, c["orejas"], (Q["oI"], Q["oD"])): q = q + W(w, p) * (R(q, o["piv"], ang) - q)
        h = R(q, c["cabeza"]["piv"], Q["ladeo"]); h[1] = h[1] + Q["cabY"]
        q = q + W(s.w_cab, p) * (h - q)
        q = q + W(s.w_cola, p) * (R(q, c["cola"]["piv"], Q["cola"]) - q)
        q = q + W(s.w_dije, p) * (R(q, c["dije"]["piv"], Q["dije"]) - q)
        return np.stack([s.PIE[0] + (q[0] - s.PIE[0]) * Q["sx"] * Q["giro"], s.PIE[1] + (q[1] - s.PIE[1]) * Q["sy"] + Q["salto"] / Q["D"]])
    def a_pantalla(s, p_dib, Q):
        q = s.directa(np.array([[float(p_dib[0])], [float(p_dib[1])]]), Q)
        ox, oy = Q["cx"] - s.PIE[0] * Q["D"], Q["piso"] - s.PIE[1] * Q["D"]
        return (ox + q[0, 0] * Q["D"], oy + q[1, 0] * Q["D"])

    def fisica(s, Q, dt, alegria):
        if s.prev is None: s.prev = Q
        vel = ((Q["ladeo"] - s.prev["ladeo"]) / dt, (Q["salto"] - s.prev["salto"]) / dt + (Q["cx"] - s.prev["cx"]) / dt * 0.0)
        vx = (Q["cx"] - s.prev["cx"]) / dt
        acc = ((vel[0] - s.vprev[0]) / dt, (vel[1] - s.vprev[1]) / dt); s.vprev = vel; s.prev = dict(Q)
        r = s.res; lim = lambda v, m: max(-m, min(m, v))
        Q["oI"] = lim(r["oI"].paso(-0.9 * acc[0] + 0.05 * acc[1] - 0.02 * vx, dt) + Q["ladeo"] * 0.3, 16)
        Q["oD"] = lim(r["oD"].paso(-0.9 * acc[0] - 0.05 * acc[1] - 0.02 * vx, dt) + Q["ladeo"] * 0.3, 16)
        Q["cola"] = lim(r["cola"].paso(-0.02 * acc[1], dt) + math.sin(Q["t"] * 20) * 12 * alegria, 25)
        Q["dije"] = lim(r["dije"].paso(-0.6 * acc[0] + 0.03 * acc[1] - 0.05 * vx, dt), 30)

    def dibujar(s, frame, Q, e, sin_pata):
        """Deforma el personaje y lo compone sobre frame (float32 HxWx3)."""
        D = Q["D"]
        if Q["giro"] < 0.12: return
        ox, oy = Q["cx"] - s.PIE[0] * D, Q["piso"] - s.PIE[1] * D
        x0 = int(max(0, ox - 160)); x1 = int(min(CW, ox + s.W0 * D * 1.0 + 160)); y0 = int(max(0, oy - 260)); y1 = int(min(CH, Q["piso"] + 40))
        if x1 <= x0 or y1 <= y0: return
        gy, gx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        o = np.stack([(gx - ox) / D, (gy - oy) / D])
        p = np.stack([s.PIE[0] + (o[0] - s.PIE[0]) / (Q["sx"] * Q["giro"]), s.PIE[1] + (o[1] - Q["salto"] / D - s.PIE[1]) / Q["sy"]])
        for _ in range(6): p = p - (s.directa(p, Q) - o)
        arr = np.asarray(s.imagen(e, sin_pata)).astype(np.float32) / 255.0
        pre = arr[..., :3] * arr[..., 3:4]
        cs = [p[1] * UP, p[0] * UP]
        ch = np.stack([nd.map_coordinates(pre[..., i], cs, order=1, mode="constant") for i in range(3)], -1)
        al = nd.map_coordinates(arr[..., 3], cs, order=1, mode="constant")
        reg = frame[y0:y1, x0:x1]; reg[:] = reg * (1 - al[..., None]) + ch * 255

    def dibujar_perfil(s, img, Q, g):
        D = Q["D"]; w = max(1, int(s.perfil.width * D * g)); h = int(s.perfil.height * D)
        pi = s.perfil.resize((w, h), Image.LANCZOS)
        img.alpha_composite(pi, (int(Q["cx"] - w / 2), int(Q["piso"] - h + Q["salto"])))

class Resorte:
    def __init__(s, kk=180, c=9): s.x = s.v = 0.0; s.k = kk; s.c = c
    def paso(s, f, dt): s.v += (-s.k * s.x - s.c * s.v + f) * dt; s.x += s.v * dt; return s.x

# ======================= ROPA Y OBJETOS (vectores al estilo del personaje) =======================
def _lienzo(w): return Image.new("RGBA", (int(w * 2), int(w * 2)), (0, 0, 0, 0))
def pegar(img, capa, centro, ang, esc=1.0):
    if esc <= 0.02: return
    if esc != 1.0: capa = capa.resize((max(1, int(capa.width * esc)), max(1, int(capa.height * esc))), Image.LANCZOS)
    capa = capa.rotate(-ang, resample=Image.BICUBIC)
    img.alpha_composite(capa, (int(centro[0] - capa.width / 2), int(centro[1] - capa.height / 2)))
def gorro(w, col):
    L = _lienzo(w); d = ImageDraw.Draw(L); c = w; lw = max(4, int(w * 0.025))
    top = [(c + w * 0.46 * math.cos(u), c - 0.06 * w - w * 0.62 * math.sin(u)) for u in np.linspace(0, math.pi, 30)]
    d.polygon(top, fill=col[0] + (255,), outline=LINEA, width=lw)
    for i in range(-3, 4): d.line([(c + i * w * 0.11, c - 0.06 * w), (c + i * w * 0.085, c - 0.55 * w)], fill=(0, 0, 0, 40), width=lw)
    d.rounded_rectangle([c - w * 0.5, c - w * 0.12, c + w * 0.5, c + w * 0.02], radius=int(w * 0.07), fill=col[1] + (255,), outline=LINEA, width=lw)
    d.ellipse([c - w * 0.1, c - w * 0.82, c + w * 0.1, c - w * 0.62], fill=col[1] + (255,), outline=LINEA, width=lw)
    return L
def bufanda(w, col):
    L = _lienzo(w); d = ImageDraw.Draw(L); c = w; lw = max(4, int(w * 0.022)); osc = tuple(int(v * 0.8) for v in col)
    d.rounded_rectangle([c + w * 0.18, c - w * 0.02, c + w * 0.36, c + w * 0.42], radius=int(w * 0.05), fill=col + (255,), outline=LINEA, width=lw)
    for i in range(3): d.line([(c + w * 0.18, c + w * (0.12 + i * 0.1)), (c + w * 0.36, c + w * (0.12 + i * 0.1))], fill=osc + (255,), width=lw * 2)
    d.rounded_rectangle([c - w * 0.5, c - w * 0.1, c + w * 0.5, c + w * 0.1], radius=int(w * 0.1), fill=col + (255,), outline=LINEA, width=lw)
    for i in range(-4, 5): d.line([(c + i * w * 0.1, c - w * 0.08), (c + i * w * 0.1 - w * 0.04, c + w * 0.08)], fill=osc + (255,), width=lw)
    return L
def flor(w):
    L = _lienzo(w); d = ImageDraw.Draw(L); c = w; lw = max(3, int(w * 0.04))
    d.line([(c, c), (c + w * 0.05, c - w * 0.6)], fill=(60, 140, 60, 255), width=lw * 2)
    d.ellipse([c - w * 0.2, c - w * 0.35, c, c - w * 0.25], fill=(90, 180, 80, 255), outline=LINEA, width=lw // 2)
    fx, fy = c + w * 0.05, c - w * 0.72
    for i in range(5):
        u = i * 2 * math.pi / 5; px, py = fx + w * 0.17 * math.cos(u), fy + w * 0.17 * math.sin(u)
        d.ellipse([px - w * 0.14, py - w * 0.14, px + w * 0.14, py + w * 0.14], fill=(255, 140, 180, 255), outline=LINEA, width=lw)
    d.ellipse([fx - w * 0.1, fy - w * 0.1, fx + w * 0.1, fy + w * 0.1], fill=(255, 212, 0, 255), outline=LINEA, width=lw)
    return L
def corazon_poly(d, cx, cy, s, col=(232, 19, 43, 255), lw=4):
    pts = [(cx + s * math.sin(u) ** 3, cy - s * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u)) / 16) for u in np.linspace(0, 2 * math.pi, 50)]
    d.polygon(pts, fill=col, outline=LINEA, width=lw)
def brazo(img, hombro, mano, grosor, col):
    """Brazo y patita en vector: un trazo grueso con contorno y una patita con deditos."""
    d = ImageDraw.Draw(img); g = grosor; lw = max(5, int(g * 0.09))
    d.line([hombro, mano], fill=LINEA, width=int(g + 2 * lw)); d.ellipse([hombro[0] - g / 2 - lw, hombro[1] - g / 2 - lw, hombro[0] + g / 2 + lw, hombro[1] + g / 2 + lw], fill=LINEA)
    d.line([hombro, mano], fill=col[0] + (255,), width=int(g)); d.ellipse([hombro[0] - g / 2, hombro[1] - g / 2, hombro[0] + g / 2, hombro[1] + g / 2], fill=col[0] + (255,))
    r = g * 0.62
    d.ellipse([mano[0] - r - lw, mano[1] - r - lw, mano[0] + r + lw, mano[1] + r + lw], fill=LINEA)
    d.ellipse([mano[0] - r, mano[1] - r, mano[0] + r, mano[1] + r], fill=col[1] + (255,))
    ang = math.atan2(mano[1] - hombro[1], mano[0] - hombro[0])
    for o in (-0.35, 0, 0.35):
        a2 = ang + o; d.line([(mano[0] + math.cos(a2) * r * 0.35, mano[1] + math.sin(a2) * r * 0.35), (mano[0] + math.cos(a2) * r * 0.85, mano[1] + math.sin(a2) * r * 0.85)], fill=LINEA, width=max(3, lw // 2))
def etiqueta(img, texto, op=1.0):
    if op <= 0.02: return
    d = ImageDraw.Draw(img); f = ImageFont.truetype(FONT, 56)
    w = d.textlength(texto, font=f); x0 = (CW - w) / 2 - 40
    capa = Image.new("RGBA", img.size, (0, 0, 0, 0)); dc = ImageDraw.Draw(capa)
    dc.rounded_rectangle([x0, 180, x0 + w + 80, 280], radius=50, fill=(255, 255, 255, int(240 * op)), outline=LINEA[:3] + (int(255 * op),), width=6)
    dc.text((x0 + 40, 196), texto, font=f, fill=LINEA[:3] + (int(255 * op),))
    img.alpha_composite(capa)

# ======================= GUION DE LA DEMOSTRACIÓN =======================
def k(t, pts):
    if t <= pts[0][0]: return pts[0][1]
    if t >= pts[-1][0]: return pts[-1][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t0 <= t <= t1: u = (t - t0) / (t1 - t0); u = 0.5 - 0.5 * math.cos(math.pi * u); return v0 + (v1 - v0) * u
def pop(t, t0, d=0.3): return 0 if t < t0 else min(1.0, (t - t0) / d) * (1 + 0.15 * math.sin(math.pi * min(1, (t - t0) / d)))
def parpadeo(t, ms): return min([1.0] + [k(t, [(m, 1), (m + 0.06, 0), (m + 0.12, 0), (m + 0.2, 1)]) for m in ms])
DUR = 11.0
SECCIONES = [(0, 2.6, "Expresiones"), (2.6, 4.0, "Girar"), (4.0, 5.2, "Ropa"), (5.2, 6.8, "Agarrar objetos"), (6.8, 11.0, "Tomarse de la mano")]

def guion_laika(t):
    e = dict(ojos="abierto", boca="lengua", abre=parpadeo(t, [0.4, 1.9, 4.9, 7.9, 9.9]), rubor=0.3)
    e["gx"] = k(t, [(0.8, 0), (0.95, -1), (1.25, -1), (1.4, 1), (1.6, 1), (1.7, 0)])
    if 0.8 < t < 1.7: e.update(cejas="arriba", boca="O" if t > 1.2 else "linea", rubor=0)
    if 1.7 <= t < 2.2: e.update(ojos="feliz", boca="risa", rubor=1)
    if 2.2 <= t < 2.6: e.update(ojos="sorpresa", boca="O", cejas="arriba", rubor=0)
    if 4.0 <= t < 5.2: e.update(ojos="feliz", boca="sonrisa", rubor=1)
    if 5.2 <= t < 6.8: e.update(boca="lengua", rubor=0.8)
    if t >= 8.2: e.update(ojos="corazon", boca="sonrisa", rubor=1)
    duo = t >= 6.8
    Q = dict(t=t, D=k(t, [(6.8, 1.22), (7.5, 0.92)]), cx=k(t, [(6.8, 540), (7.5, 330)]), piso=1560,
             salto=-150 * max(0, math.sin(math.pi * (t - 1.75) / 0.42)) if 1.75 < t < 2.17 else (-60 * max(0, math.sin(math.pi * (t - 2.2) / 0.22)) if 2.2 < t < 2.42 else 0),
             sy=k(t, [(0, 1), (1.65, 1), (1.73, 0.88), (1.82, 1.08), (2.17, 1), (2.22, 0.9), (2.35, 1.02), (2.45, 1), (4.05, 1), (4.12, 0.93), (4.3, 1.02), (4.45, 1)]) * (1 + math.sin(t * 4) * 0.012),
             ladeo=k(t, [(0, 0), (0.8, 0), (1.0, -8), (1.25, -8), (1.45, 8), (1.65, 8), (1.75, 0), (4.0, 0), (4.3, 6), (5.0, 6), (5.3, -4), (6.6, -4), (6.8, 0), (8.0, 0), (8.4, 8), (11, 6)]),
             cabY=0.0, giro=1.0)
    Q["sx"] = 1 / math.sqrt(Q["sy"])
    # giro: se cierra la vista de frente (2.7–2.95), perfil (2.95–3.55), vuelve (3.55–3.8)
    perfil = None
    if 2.7 <= t < 2.95: Q["giro"] = max(0.0, 1 - (t - 2.7) / 0.25)
    elif 2.95 <= t < 3.55: perfil = min(1.0, (t - 2.95) / 0.15) if t < 3.1 else (min(1.0, (3.55 - t) / 0.15) if t > 3.4 else 1.0); Q["giro"] = 0.0
    elif 3.55 <= t < 3.8: Q["giro"] = (t - 3.55) / 0.25
    if perfil is not None: Q["salto"] = -abs(math.sin((t - 2.95) * 9)) * 18
    acc = dict(gorro=pop(t, 4.1), bufanda=pop(t, 4.45), flor=pop(t, 5.45) if t < 6.95 else max(0, 1 - (t - 6.95) / 0.2))
    brazo_on = t >= 5.25
    return Q, e, perfil, acc, brazo_on, duo
def guion_argos(t):
    e = dict(ojos="abierto", boca="sonrisa", abre=parpadeo(t, [7.7, 9.3, 10.5]), rubor=0.4, gx=k(t, [(7.0, 0), (7.6, -1), (8.0, 0)]))
    if 7.2 <= t < 7.7: e.update(cejas="arriba")
    if t >= 8.25: e.update(ojos="corazon", boca="risa" if t < 8.9 else "sonrisa", rubor=1)
    Q = dict(t=t, D=1.02, cx=k(t, [(6.8, 1350), (7.6, 790)]), piso=1560,
             salto=-abs(math.sin((t - 6.8) * 9)) * 30 if 6.8 < t < 7.6 else (-70 * max(0, math.sin(math.pi * (t - 8.25) / 0.3)) if 8.25 < t < 8.55 else 0),
             sy=k(t, [(7.55, 1), (7.62, 0.9), (7.75, 1.03), (7.85, 1), (8.22, 1), (8.28, 0.9), (8.4, 1.05), (8.6, 1)]) * (1 + math.sin(t * 4 + 1) * 0.012),
             ladeo=k(t, [(6.8, 0), (7.8, 0), (8.2, -7), (11, -5)]), cabY=0.0, giro=1.0)
    Q["sx"] = 1 / math.sqrt(Q["sy"])
    acc = dict(gorro=pop(t, 7.0) if t > 7.0 else 0, bufanda=pop(t, 7.25) if t > 7.25 else 0)
    return Q, e, acc, t >= 7.65

def hoja(salida):
    tipos = [("normal", {}), ("parpadeo", dict(ojos="cerrado")), ("curiosa", dict(cejas="arriba", boca="O", gx=-1)), ("feliz", dict(ojos="feliz", boca="risa", rubor=1)),
             ("lengüita", dict(boca="lengua", rubor=0.6)), ("seria", dict(boca="linea")), ("triste", dict(ojos="triste", boca="triste", cejas="preocupada", lagrima=0.3)),
             ("sorpresa", dict(ojos="sorpresa", boca="O", cejas="arriba")), ("enojada", dict(cejas="enojada", boca="linea")), ("enamorada", dict(ojos="corazon", rubor=1))]
    L = Personaje(LAIKA)
    out = Image.new("RGB", (5 * 300, 2 * 340), "white"); d = ImageDraw.Draw(out); f = ImageFont.truetype(FONT, 22)
    for i, (n, e) in enumerate(tipos):
        img = L.imagen(e, False); c = img.crop((0, 0, img.width, int(520 * UP))); c.thumbnail((290, 290))
        bg = Image.new("RGBA", c.size, (255, 235, 242, 255)); bg.alpha_composite(c)
        out.paste(bg.convert("RGB"), (300 * (i % 5) + 5, 340 * (i // 5) + 5)); d.text((300 * (i % 5) + 110, 340 * (i // 5) + 305), n, fill="black", font=f)
    out.save(salida); print("hoja", salida)

def main():
    if "--hoja" in sys.argv: return hoja(sys.argv[sys.argv.index("--hoja") + 1])
    salida = sys.argv[1]
    L, A = Personaje(LAIKA), Personaje(ARGOS)
    fondo = np.zeros((CH, CW, 3), np.float32)
    for yv in range(CH):
        f = yv / CH; top, mid, p1, p2 = map(np.array, ([255, 244, 247], [255, 228, 236], [242, 206, 218], [232, 188, 204]))
        fondo[yv] = (top + (mid - top) * (f / 0.78)) if f < 0.78 else (p1 + (p2 - p1) * ((f - 0.78) / 0.22))
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{CW}x{CH}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", salida], stdin=subprocess.PIPE)
    dt = 1 / FPS
    for n in range(int(DUR * FPS)):
        t = n / FPS
        frame = fondo.copy()
        Ql, el, perfil, accL, brazoL, duo = guion_laika(t)
        L.fisica(Ql, dt, 1.0 if (1.7 <= t < 2.2 or 4.0 <= t or t >= 8.2) else 0.35)
        def sombra(cx, w):
            xa, xb = max(0, int(cx - w)), min(CW, int(cx + w))
            if xb <= xa: return
            ys, xs = np.mgrid[1530:1590, xa:xb]
            sh = np.clip(1 - (((xs - cx) / w) ** 2 + ((ys - 1558) / 22) ** 2), 0, 1) ** 0.5 * 0.16
            frame[ys, xs] *= (1 - sh[..., None] * 0.6)
        sombra(Ql["cx"], 260 * Ql["D"])
        if duo:
            Qa, ea, accA, brazoA = guion_argos(t)
            A.fisica(Qa, dt, 1.0 if t >= 8.2 else 0.4)
            if Qa["cx"] < CW + 300: sombra(Qa["cx"], 240 * Qa["D"])
        L.dibujar(frame, Ql, el, brazoL)
        if duo and Qa["cx"] < CW + 320: A.dibujar(frame, Qa, ea, brazoA)
        img = Image.fromarray(np.clip(frame, 0, 255).astype(np.uint8)).convert("RGBA")
        if perfil is not None: L.dibujar_perfil(img, Ql, perfil)
        # --- ropa y objetos de Laika (siguen la cabeza y el cuello deformados) ---
        D = Ql["D"]
        if Ql["giro"] >= 0.12:
            g = LAIKA["gorro"]; bfa = LAIKA["bufanda"]
            pegar(img, bufanda(bfa["w"] * D, bfa["c"]), L.a_pantalla(bfa["a"], Ql), Ql["ladeo"] * 0.3, accL["bufanda"])
            hombro = L.a_pantalla(LAIKA["hombro"], Ql)
            if brazoL:
                reposo = L.a_pantalla(LAIKA["mano_reposo"], Ql)
                sube = k(t, [(5.25, 0), (5.6, 1), (6.8, 1), (7.0, 0.4)])
                frente = L.a_pantalla((420, 470), Ql)
                mano = (reposo[0] + (frente[0] - reposo[0]) * sube, reposo[1] + (frente[1] - reposo[1]) * sube)
                if duo and t >= 7.0:
                    hA = A.a_pantalla(ARGOS["hombro"], Qa) if Qa["cx"] < CW + 320 else (1100, 1300)
                    meta = ((hombro[0] + hA[0]) / 2, (hombro[1] + hA[1]) / 2 + 55)
                    u = k(t, [(7.0, 0), (7.65, 0), (8.1, 1)])
                    mano = (mano[0] + (meta[0] - 18 - mano[0]) * u, mano[1] + (meta[1] - mano[1]) * u)
                if accL["flor"] > 0.02: pegar(img, flor(260 * D), (mano[0] + 4, mano[1] - 8), math.sin(t * 3) * 8, accL["flor"])
                brazo(img, hombro, mano, LAIKA["grosor"] * D, LAIKA["brazo"])
            pegar(img, gorro(g["w"] * D, g["c"]), L.a_pantalla(g["a"], Ql), g["r"] + Ql["ladeo"], accL["gorro"])
        if duo and Qa["cx"] < CW + 320:
            Da = Qa["D"]; g = ARGOS["gorro"]; bfa = ARGOS["bufanda"]
            pegar(img, bufanda(bfa["w"] * Da, bfa["c"]), A.a_pantalla(bfa["a"], Qa), Qa["ladeo"] * 0.3, accA["bufanda"])
            if brazoA:
                hA = A.a_pantalla(ARGOS["hombro"], Qa); reposo = A.a_pantalla(ARGOS["mano_reposo"], Qa)
                hL = L.a_pantalla(LAIKA["hombro"], Ql)
                meta = ((hL[0] + hA[0]) / 2, (hL[1] + hA[1]) / 2 + 40)
                u = k(t, [(7.65, 0), (8.1, 1)])
                mano = (reposo[0] + (meta[0] + 18 - reposo[0]) * u, reposo[1] + (meta[1] - reposo[1]) * u)
                brazo(img, hA, mano, ARGOS["grosor"] * Da, ARGOS["brazo"])
            pegar(img, gorro(g["w"] * Da, g["c"]), A.a_pantalla(g["a"], Qa), g["r"] + Qa["ladeo"], accA["gorro"])
            if t > 8.1:  # corazones al tomarse de la mano
                dd = ImageDraw.Draw(img)
                for i in range(8):
                    p_ = ((t - 8.1) * 0.5 + i / 8) % 1
                    corazon_poly(dd, 545 + math.sin(i * 2.1 + t) * 120 * p_, 1250 - p_ * 520, 26 + (i % 3) * 8, (232, 19, 43, int(255 * (1 - p_))), 3)
        for t0, t1, txt in SECCIONES:
            if t0 <= t < t1: etiqueta(img, txt, min(1, (t - t0) / 0.2, (t1 - t) / 0.2))
        ff.stdin.write(np.asarray(img.convert("RGB")).tobytes())
        if n % 30 == 0: print("cuadro", n, flush=True)
    ff.stdin.close(); ff.wait(); print("listo", salida)

if __name__ == "__main__":
    main()
