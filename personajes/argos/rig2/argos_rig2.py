"""ETAPA 1 del personaje por piezas: Argos (frente, sentado) con
 - cara limpia (se borran ojos y boca del dibujo y se redibujan con una biblioteca de expresiones),
 - patita delantera separada que se levanta y saluda,
 - deformación suave (sin cortes) para cabeza/cuello, orejas, cola y dije,
 - física de resortes para orejas y cola (reaccionan a los movimientos de la cabeza y del cuerpo).
Uso: python argos_rig2.py salida.mp4 [--hoja]   (--hoja: guarda una hoja con todas las expresiones)"""
import sys, math, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

SRC = "/home/user/video/public/argos-perfil/frente.png"
W0, H0 = 432, 618
UP = 2
FPS, DUR = 60, 7.0
D = 1.9
CW, CH = 1080, 1920
PIE = np.array([216.0, 612.0])
LINEA = (43, 18, 12, 255)

# ---------------- 1. preparar las piezas ----------------
src = Image.open(SRC).convert("RGBA").resize((W0 * UP, H0 * UP), Image.LANCZOS)
a = np.asarray(src).copy()
rgb = np.ascontiguousarray(a[..., :3]); alfa = a[..., 3]
yy0, xx0 = np.mgrid[0:H0 * UP, 0:W0 * UP] / UP
oscuro = rgb.mean(-1) < 110
def zona_elipse(cx, cy, rx, ry): return ((xx0 - cx) / rx) ** 2 + ((yy0 - cy) / ry) ** 2 <= 1
ojos = zona_elipse(151, 212, 36, 38) | zona_elipse(304, 210, 36, 38)
boca = (xx0 > 168) & (xx0 < 292) & (yy0 > 251) & (yy0 < 297) & oscuro
mascara = (ojos & (oscuro | (rgb.min(-1) > 225))) | boca
mascara = nd.binary_dilation(mascara, iterations=3 * UP)
# relleno suave: promedio de los colores de alrededor (convolución normalizada), sin manchas
valido = (~mascara & (alfa > 200)).astype(np.float32)
num = np.stack([nd.gaussian_filter(rgb[..., c].astype(np.float32) * valido, 9 * UP) for c in range(3)], -1)
den = nd.gaussian_filter(valido, 9 * UP)[..., None] + 1e-6
relleno = num / den
mz = nd.gaussian_filter(mascara.astype(np.float32), 1.5 * UP)[..., None]
limpio = (rgb * (1 - mz) + relleno * mz).astype(np.uint8)
base = np.dstack([limpio, alfa])

# patita delantera (la izquierda de la pantalla): se recorta y se rellena el hueco con el color del pecho
pata_poly = [(124, 468), (224, 468), (234, 614), (116, 614)]
m = Image.new("L", (W0 * UP, H0 * UP), 0); ImageDraw.Draw(m).polygon([(x * UP, y * UP) for x, y in pata_poly], fill=255)
m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))) / 255.0
pata = a.copy(); pata[..., 3] = (a[..., 3] * m).astype(np.uint8)
PATA = Image.fromarray(pata)
crema = np.median(a[int(500 * UP):int(530 * UP), int(160 * UP):int(190 * UP), :3].reshape(-1, 3), 0)
hueco = Image.new("L", (W0 * UP, H0 * UP), 0); dh = ImageDraw.Draw(hueco)
dh.polygon([(x * UP, y * UP) for x, y in [(124, 468), (226, 468), (230, 590), (120, 590)]], fill=255)
hm = np.asarray(hueco.filter(ImageFilter.GaussianBlur(2))) / 255.0
for c in range(3): base[..., c] = (base[..., c] * (1 - hm) + crema[c] * hm).astype(np.uint8)
fondo_bajo = (yy0 > 588) & (xx0 > 121) & (xx0 < 229)
base[fondo_bajo, 3] = 0
B = Image.fromarray(base.astype(np.uint8)); db = ImageDraw.Draw(B)
db.arc([118 * UP, 548 * UP, 232 * UP, 600 * UP], 0, 180, fill=LINEA, width=7 * UP)  # borde de la pancita donde estaba la pata
BASE = B

# ---------------- 2. biblioteca de expresiones (se dibujan a 4x y se reducen) ----------------
SS = 2
S = UP * SS
CARA_BOX = (90, 140, 370, 330)
def P(x, y): return ((x - CARA_BOX[0]) * S, (y - CARA_BOX[1]) * S)
def linea(d, pts, w=7, col=LINEA): d.line([P(*p) for p in pts], fill=col, width=int(w * S), joint="curve"); [d.ellipse([P(*p)[0] - w * S / 2, P(*p)[1] - w * S / 2, P(*p)[0] + w * S / 2, P(*p)[1] + w * S / 2], fill=col) for p in (pts[0], pts[-1])]
def arco(cx, cy, w, h, n=16, arriba=True):
    return [(cx - w / 2 + w * i / n, cy + (-1 if arriba else 1) * h * math.sin(math.pi * i / n)) for i in range(n + 1)]
def corazon(d, cx, cy, s):
    pts = [(cx + s * math.sin(t) ** 3, cy - s * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16) for t in np.linspace(0, 2 * math.pi, 60)]
    d.polygon([P(*p) for p in pts], fill=(232, 19, 43, 255), outline=LINEA, width=int(4 * S))
OJOS = [(151, 212), (304, 210)]
def ojo(d, tipo, cx, cy, abre=1.0, gx=0.0, gy=0.0, lado=0):
    if tipo == "abierto" and abre < 0.18: tipo = "cerrado"
    if tipo == "abierto":
        ry = 31 * max(abre, 0.18)
        d.ellipse([P(cx - 29, cy - ry)[0], P(cx - 29, cy - ry)[1], P(cx + 29, cy + ry)[0], P(cx + 29, cy + ry)[1]], fill=(43, 18, 12, 255))
        if abre > 0.5:
            hx, hy = cx - 8 + gx * 6, cy - 12 + gy * 5
            d.ellipse([*P(hx - 7, hy - 7), *P(hx + 7, hy + 7)], fill=(255, 255, 255, 255))
            d.ellipse([*P(cx + 9 + gx * 4 - 3.5, cy + 10 + gy * 4 - 3.5), *P(cx + 9 + gx * 4 + 3.5, cy + 10 + gy * 4 + 3.5)], fill=(255, 255, 255, 230))
    elif tipo == "cerrado": linea(d, arco(cx, cy + 2, 46, 9, arriba=False), 7)
    elif tipo == "feliz": linea(d, arco(cx, cy + 8, 46, 16, arriba=True), 8)
    elif tipo == "sorpresa":
        d.ellipse([*P(cx - 30, cy - 34), *P(cx + 30, cy + 34)], fill=(255, 255, 255, 255), outline=LINEA, width=int(5 * S))
        d.ellipse([*P(cx - 14 + gx * 6, cy - 14), *P(cx + 14 + gx * 6, cy + 14)], fill=(43, 18, 12, 255))
        d.ellipse([*P(cx - 8 + gx * 6, cy - 9), *P(cx - 2 + gx * 6, cy - 3)], fill=(255, 255, 255, 255))
    elif tipo == "triste":
        d.ellipse([*P(cx - 27, cy - 26), *P(cx + 27, cy + 30)], fill=(43, 18, 12, 255))
        d.ellipse([*P(cx - 12, cy - 4), *P(cx - 2, cy + 6)], fill=(255, 255, 255, 255))
        sg = 1 if lado == 0 else -1  # párpado caído hacia afuera
        d.polygon([P(cx - 34, cy - 36), P(cx + 34, cy - 36), P(cx + 34, cy - 30 + sg * 12), P(cx - 34, cy - 30 - sg * 12)], fill=(250, 165, 33, 255))
    elif tipo == "corazon": corazon(d, cx, cy + 2, 30)
def ceja(d, tipo, cx, cy, lado):
    s = -1 if lado == 0 else 1  # hacia el centro de la cara
    if tipo == "preocupada": linea(d, [(cx - 16 * s * -1, cy - 40), (cx + 14 * s * -1, cy - 52)][::1], 7)
    elif tipo == "enojada": linea(d, [(cx - 16 * -s, cy - 54), (cx + 14 * -s, cy - 42)], 7)
    elif tipo == "arriba": linea(d, arco(cx, cy - 52, 30, 6), 7)
def boca(d, tipo):
    cx = 229
    if tipo != "risa": linea(d, [(cx, 250), (cx, 266)], 7)
    if tipo == "sonrisa":
        linea(d, [(cx, 266), (217, 279), (199, 281), (182, 271)], 7); linea(d, [(cx, 266), (241, 279), (259, 281), (276, 271)], 7)
    elif tipo == "linea": linea(d, [(203, 274), (255, 274)], 7)
    elif tipo == "O":
        d.ellipse([*P(cx - 14, 268), *P(cx + 14, 300)], fill=(90, 20, 20, 255), outline=LINEA, width=int(5 * S))
        d.ellipse([*P(cx - 9, 286), *P(cx + 9, 298)], fill=(255, 120, 140, 255))
    elif tipo == "risa":
        linea(d, [(cx, 250), (cx, 262)], 7)
        pts = [(196, 264), (262, 264)] + [(262 - 66 * i / 16, 264 + 40 * math.sin(math.pi * i / 16)) for i in range(17)]
        d.polygon([P(*p) for p in pts], fill=(90, 20, 20, 255), outline=LINEA, width=int(5 * S))
        d.ellipse([*P(212, 286), *P(246, 306)], fill=(255, 120, 140, 255))
    elif tipo == "triste": linea(d, arco(cx, 284, 56, 12, arriba=True), 7)
    elif tipo == "lengua":
        d.rounded_rectangle([*P(cx - 11, 276), *P(cx + 11, 302)], radius=int(10 * S), fill=(255, 120, 140, 255), outline=LINEA, width=int(4 * S))
        linea(d, [(cx, 266), (217, 279), (199, 281), (182, 271)], 7); linea(d, [(cx, 266), (241, 279), (259, 281), (276, 271)], 7)
def cara(e):
    w, h = (CARA_BOX[2] - CARA_BOX[0]) * S, (CARA_BOX[3] - CARA_BOX[1]) * S
    capa = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(capa)
    if e.get("rubor", 0) > 0.02:
        r = Image.new("RGBA", (w, h), (0, 0, 0, 0)); dr = ImageDraw.Draw(r)
        for cx, cy in [(116, 250), (340, 248)]: dr.ellipse([*P(cx - 24, cy - 13), *P(cx + 24, cy + 13)], fill=(255, 120, 150, int(150 * e["rubor"])))
        capa.alpha_composite(r.filter(ImageFilter.GaussianBlur(3 * S)))
    for i, (cx, cy) in enumerate(OJOS):
        ojo(d, e.get("ojos", "abierto"), cx, cy, e.get("abre", 1.0), e.get("gx", 0), e.get("gy", 0), i)
        ceja(d, e.get("cejas", ""), cx, cy, i)
    boca(d, e.get("boca", "sonrisa"))
    if e.get("lagrima", -1) >= 0:
        p = e["lagrima"]; x, y = 170, 238 + p * 40
        d.polygon([P(x, y - 12), P(x + 8, y + 2), P(x, y + 9), P(x - 8, y + 2)], fill=(120, 190, 255, int(255 * (1 - p * 0.5))))
    return capa.resize((w // SS, h // SS), Image.LANCZOS)

# ---------------- 3. deformación suave (pesos) ----------------
yy, xx = np.mgrid[0:H0, 0:W0].astype(np.float32)
def suave(mk, s): return np.clip(nd.gaussian_filter(mk.astype(np.float32), s), 0, 1)
def poli(pts):
    mm = Image.new("L", (W0, H0), 0); ImageDraw.Draw(mm).polygon(pts, fill=255); return np.asarray(mm) > 0
def sstep(a0, b0, x): t = np.clip((x - a0) / (b0 - a0), 0, 1); return t * t * (3 - 2 * t)
w_cabeza = sstep(405, 315, yy)
w_orejaI = suave(poli([(20, 140), (80, -12), (198, 32), (182, 80), (120, 104)]) & (yy < 118), 9) * sstep(125, 95, yy)
w_orejaD = suave(poli([(236, 32), (345, -12), (420, 140), (318, 104), (252, 80)]) & (yy < 118), 9) * sstep(125, 95, yy)
w_cola = suave((xx < 70) & (yy > 450), 12) * sstep(60, 30, xx)
w_dije = suave(((xx - 230) ** 2 + (yy - 393) ** 2) < 27 ** 2, 4)
def rot(p, c, ang):
    r = math.radians(ang); ca, sa = math.cos(r), math.sin(r); x, y = p[0] - c[0], p[1] - c[1]
    return np.stack([c[0] + ca * x - sa * y, c[1] + sa * x + ca * y])
def Wm(wmap, p): return nd.map_coordinates(wmap, [p[1], p[0]], order=1, mode="nearest")
def directa(p, Q):
    q = p.copy()
    q = q + Wm(w_orejaI, p) * (rot(q, (120, 104), Q["orejaI"]) - q)
    q = q + Wm(w_orejaD, p) * (rot(q, (315, 104), Q["orejaD"]) - q)
    h = rot(q, (216, 372), Q["ladeo"]); h[1] += Q["cabY"]
    q = q + Wm(w_cabeza, p) * (h - q)
    q = q + Wm(w_cola, p) * (rot(q, (72, 560), Q["cola"]) - q)
    q = q + Wm(w_dije, p) * (rot(q, (230, 368), Q["dije"]) - q)
    return np.stack([PIE[0] + (q[0] - PIE[0]) * Q["sx"], PIE[1] + (q[1] - PIE[1]) * Q["sy"] + Q["salto"] / D])
x0 = max(0, int(540 - W0 * D / 2 - 150)); x1 = min(CW, int(540 + W0 * D / 2 + 150)); y1 = 1520; y0 = max(0, int(1500 - H0 * D - 200))
oy, ox = np.mgrid[y0:y1, x0:x1].astype(np.float32)
base_o = np.stack([(ox - (540 - W0 * D / 2)) / D, (oy - (1500 - H0 * D)) / D])
def inversa(Q):
    o = base_o
    p = np.stack([PIE[0] + (o[0] - PIE[0]) / Q["sx"], PIE[1] + (o[1] - Q["salto"] / D - PIE[1]) / Q["sy"]])
    for _ in range(7): p = p - (directa(p, Q) - o)
    return p

# ---------------- 4. actuación (guion de 7 s) ----------------
def k(t, pts):
    if t <= pts[0][0]: return pts[0][1]
    if t >= pts[-1][0]: return pts[-1][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t0 <= t <= t1: u = (t - t0) / (t1 - t0); u = 0.5 - 0.5 * math.cos(math.pi * u); return v0 + (v1 - v0) * u
def parpadeo(t, momentos):
    v = 1.0
    for m0 in momentos: v = min(v, k(t, [(m0, 1), (m0 + 0.06, 0), (m0 + 0.12, 0), (m0 + 0.2, 1)]))
    return v
def expresion(t):
    e = dict(ojos="abierto", boca="sonrisa", cejas="", rubor=0.0, abre=parpadeo(t, [0.7, 2.0, 5.9]))
    e["gx"] = k(t, [(0.9, 0), (1.1, -1), (1.6, -1), (1.8, 1), (2.3, 1), (2.5, 0)])          # mira a un lado y al otro
    if 0.9 < t < 2.5: e["cejas"] = "arriba"; e["boca"] = "linea" if t < 1.7 else "O"        # curioso
    if 2.5 <= t < 3.4: e.update(ojos="feliz", boca="risa", rubor=1.0)                        # se ríe
    if 3.4 <= t < 4.6: e.update(boca="lengua", rubor=0.6)                                     # saluda
    if 4.6 <= t < 5.4: e.update(ojos="triste", boca="triste", cejas="preocupada", lagrima=(t - 4.7) / 0.7 if t > 4.7 else -1)  # triste
    if 5.4 <= t < 5.9: e.update(ojos="sorpresa", boca="O", cejas="arriba")                   # sorpresa
    if t >= 5.9: e.update(ojos="corazon", boca="sonrisa", rubor=1.0)                          # enamorado
    return e
def cuerpo(t):
    salto = -170 * max(0, math.sin(math.pi * (t - 2.55) / 0.45)) if 2.55 < t < 3.0 else 0
    salto += -60 * max(0, math.sin(math.pi * (t - 5.4) / 0.25)) if 5.4 < t < 5.65 else 0
    sy = k(t, [(0, 1), (2.4, 1), (2.52, 0.88), (2.62, 1.08), (3.0, 1), (3.06, 0.9), (3.2, 1.02), (3.3, 1), (5.38, 1), (5.45, 1.08), (5.65, 1)])
    sy *= 1 + math.sin(t * 4) * 0.012
    ladeo = k(t, [(0, 0), (0.9, 0), (1.2, -7), (1.6, -7), (1.9, 8), (2.4, 8), (2.6, 0), (3.5, 6), (4.5, 6), (4.7, -5), (5.4, -5), (5.5, 0), (6.1, 4), (7.0, 0)])
    cabY = k(t, [(4.6, 0), (4.9, 14), (5.35, 14), (5.45, -8), (5.7, 0)])
    pata = k(t, [(3.35, 0), (3.6, 135), (4.45, 135), (4.65, 0)]) + (math.sin((t - 3.6) * 14) * 22 if 3.6 < t < 4.45 else 0)
    return dict(salto=salto, sy=sy, sx=1 / math.sqrt(sy), ladeo=ladeo, cabY=cabY, pata=pata)

# física de resortes (se integra cuadro por cuadro)
class Resorte:
    def __init__(s, kk=180, c=9): s.x = s.v = 0; s.k = kk; s.c = c
    def paso(s, fuerza, dt): s.v += (-s.k * s.x - s.c * s.v + fuerza) * dt; s.x += s.v * dt; return s.x

def main():
    salida = sys.argv[1]
    if "--hoja" in sys.argv:
        tipos = [("normal", {}), ("parpadeo", dict(ojos="cerrado")), ("curioso", dict(cejas="arriba", boca="O", gx=-1)), ("feliz", dict(ojos="feliz", boca="risa", rubor=1)),
                 ("lengüita", dict(boca="lengua", rubor=0.6)), ("serio", dict(boca="linea")), ("triste", dict(ojos="triste", boca="triste", cejas="preocupada", lagrima=0.3)),
                 ("sorpresa", dict(ojos="sorpresa", boca="O", cejas="arriba")), ("enojado", dict(cejas="enojada", boca="linea")), ("enamorado", dict(ojos="corazon", rubor=1))]
        hoja = Image.new("RGB", (5 * 300, 2 * 330), "white"); dh2 = ImageDraw.Draw(hoja)
        for i, (n, e) in enumerate(tipos):
            img = BASE.copy(); img.alpha_composite(PATA); img.alpha_composite(cara(e), (CARA_BOX[0] * UP, CARA_BOX[1] * UP))
            c = img.crop((40 * UP, 0, 392 * UP, 420 * UP)); c.thumbnail((290, 290))
            bg = Image.new("RGBA", c.size, (230, 240, 255, 255)); bg.alpha_composite(c)
            hoja.paste(bg.convert("RGB"), (300 * (i % 5) + 5, 330 * (i // 5) + 5)); dh2.text((300 * (i % 5) + 110, 330 * (i // 5) + 300), n, fill="black")
        hoja.save(salida); print("hoja", salida); return
    fondo = np.zeros((CH, CW, 3), np.float32)
    for yv in range(CH):
        f = yv / CH; top, mid, p1, p2 = map(np.array, ([255, 247, 238], [255, 235, 214], [248, 217, 182], [241, 204, 159]))
        fondo[yv] = (top + (mid - top) * (f / 0.74)) if f < 0.74 else (p1 + (p2 - p1) * ((f - 0.74) / 0.26))
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{CW}x{CH}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", salida], stdin=subprocess.PIPE)
    eI, eD, cola, dije = Resorte(170, 8), Resorte(170, 8), Resorte(90, 5), Resorte(120, 4)
    prev = cuerpo(0); vprev = (0, 0); dt = 1 / FPS
    for n in range(int(DUR * FPS)):
        t = n / FPS; Q = cuerpo(t)
        vel = ((Q["ladeo"] - prev["ladeo"]) / dt, (Q["salto"] - prev["salto"]) / dt)
        acc = ((vel[0] - vprev[0]) / dt, (vel[1] - vprev[1]) / dt); vprev = vel; prev = Q
        # orejas: inercia por el ladeo de la cabeza y por los brincos; cola: meneo feliz + reacción
        alegria = 1.0 if (2.5 <= t < 4.6 or t >= 5.9) else 0.35
        Q["orejaI"] = eI.paso(-0.9 * acc[0] + 0.05 * acc[1], dt) + Q["ladeo"] * 0.3
        Q["orejaD"] = eD.paso(-0.9 * acc[0] - 0.05 * acc[1], dt) + Q["ladeo"] * 0.3
        Q["orejaI"] = max(-18, min(18, Q["orejaI"])); Q["orejaD"] = max(-18, min(18, Q["orejaD"]))
        Q["cola"] = max(-25, min(25, cola.paso(-0.02 * acc[1], dt) + math.sin(t * 20) * 12 * alegria))
        Q["dije"] = max(-30, min(30, dije.paso(-0.6 * acc[0] + 0.03 * acc[1], dt)))
        img = BASE.copy()
        pata = PATA.rotate(Q["pata"], resample=Image.BICUBIC, center=(176 * UP, 476 * UP))
        img.alpha_composite(pata)
        img.alpha_composite(cara(expresion(t)), (CARA_BOX[0] * UP, CARA_BOX[1] * UP))
        arr = np.asarray(img).astype(np.float32) / 255.0
        pre = arr[..., :3] * arr[..., 3:4]
        p = inversa(Q); cs = [p[1] * UP, p[0] * UP]
        ch = [nd.map_coordinates(pre[..., i], cs, order=1, mode="constant") for i in range(3)]
        al = nd.map_coordinates(arr[..., 3], cs, order=1, mode="constant")
        frame = fondo.copy()
        s = 1 + Q["salto"] / 400
        ys, xs = np.mgrid[1450:1510, 200:880]
        sh = np.clip(1 - (((xs - 540) / (230 * s)) ** 2 + ((ys - 1478) / 23) ** 2), 0, 1) ** 0.5 * 0.16
        frame[1450:1510, 200:880] *= (1 - sh[..., None] * (1 - np.array([90, 50, 20]) / 255))
        reg = frame[y0:y1, x0:x1]; reg[:] = reg * (1 - al[..., None]) + np.stack(ch, -1) * 255
        ff.stdin.write(np.clip(frame, 0, 255).astype(np.uint8).tobytes())
        if n % 60 == 0: print("cuadro", n, flush=True)
    ff.stdin.close(); ff.wait(); print("listo", salida)

main()
