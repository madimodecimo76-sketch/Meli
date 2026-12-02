"""Animación de Argos por deformación suave (sin cortes): el dibujo original se dobla como una malla.
Cada zona (cabeza, orejas, cola, dije) tiene un peso que se difumina hacia el resto, así el cuello y la base
de las orejas se estiran en lugar de separarse. Se dibuja cuadro por cuadro a 60 fps.
Uso: python argos_deforma.py salida.mp4"""
import sys, subprocess, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

SRC = "/home/user/video/public/argos-perfil/frente.png"
FPS, DUR = 60, 3.0
W0, H0 = 432, 618
UP = 2                      # el dibujo se agranda x2 para muestrear con más calidad
D = 1.9                     # escala en pantalla (en unidades del dibujo original)
CW, CH = 1080, 1920
PIE = np.array([216.0, 612.0])
salida = sys.argv[1]

src = Image.open(SRC).convert("RGBA").resize((W0 * UP, H0 * UP), Image.LANCZOS)
yy, xx = np.mgrid[0:H0, 0:W0].astype(np.float32)

def suave(m, s):
    return np.clip(nd.gaussian_filter(m.astype(np.float32), s), 0, 1)
def poli(pts):
    m = Image.new("L", (W0, H0), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return np.asarray(m) > 0
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# pesos (en coordenadas del dibujo original)
w_cabeza = smooth(405, 315, yy)                                  # cuello: transición suave
w_orejaI = suave(poli([(30, 140), (80, -12), (198, 32), (182, 80), (120, 104)]) & (yy < 118), 9) * smooth(125, 95, yy)
w_orejaD = suave(poli([(236, 32), (345, -12), (420, 140), (318, 104), (252, 80)]) & (yy < 118), 9) * smooth(125, 95, yy)
w_cola = suave((xx < 70) & (yy > 450), 12) * smooth(60, 30, xx)
cx, cy = 230, 393
w_dije = suave(((xx - cx) ** 2 + (yy - cy) ** 2) < 27 ** 2, 4)
# se muestrean a resolución de pantalla con interpolación
def a_grid(w):
    return w

def rot(p, c, ang):
    a = math.radians(ang); ca, sa = math.cos(a), math.sin(a)
    x, y = p[0] - c[0], p[1] - c[1]
    return np.stack([c[0] + ca * x - sa * y, c[1] + sa * x + ca * y])

def k(t, pts):
    ts = [p[0] for p in pts]; vs = [p[1] for p in pts]
    if t <= ts[0]: return vs[0]
    if t >= ts[-1]: return vs[-1]
    for i in range(len(ts) - 1):
        if ts[i] <= t <= ts[i + 1]:
            u = (t - ts[i]) / (ts[i + 1] - ts[i]); u = 0.5 - 0.5 * math.cos(math.pi * u)
            return vs[i] + (vs[i + 1] - vs[i]) * u
def resorte(t, t0, amp, f=9, am=5):
    return 0 if t < t0 else amp * math.exp(-am * (t - t0)) * math.sin(f * (t - t0))

def pose(t):
    if t < 0.35: y = 0
    elif t < 0.55: u = (t - 0.35) / 0.2; y = -170 * (1 - (1 - u) ** 2)
    elif t < 0.75: u = (t - 0.55) / 0.2; y = -170 * (1 - u * u)
    else: y = 0
    sy = k(t, [(0, 1), (0.3, 0.9), (0.42, 1.08), (0.55, 1.03), (0.75, 1), (0.8, 0.88), (0.95, 1.03), (1.08, 1)])
    sy *= 1 + math.sin(t * 4) * 0.012
    return dict(
        salto=y, sy=sy, sx=1 / math.sqrt(sy),
        ladeo=k(t, [(0, 0), (0.3, 3), (0.5, -2), (0.85, 0), (1.1, 0), (1.4, 11), (1.9, 10), (2.15, -9), (2.55, -8), (2.85, 0)]),
        cabY=k(t, [(0, 0), (0.3, 8), (0.45, -8), (0.8, 12), (0.95, 0)]),
        orejaI=k(t, [(0.35, 0), (0.5, 12), (0.7, -5)]) + resorte(t, 0.78, -12) + resorte(t, 1.45, 9, 22, 6) + resorte(t, 2.2, -7, 20, 6),
        orejaD=k(t, [(0.35, 0), (0.5, -12), (0.7, 5)]) + resorte(t, 0.78, 12) + resorte(t, 1.6, -10, 22, 6) + resorte(t, 2.2, 7, 20, 6),
        cola=math.sin(t * 22) * (8 if t < 0.75 else 16) + k(t, [(0.35, 0), (0.55, 14), (0.75, 0)]),
        dije=resorte(t, 0.35, 16, 11, 3) + resorte(t, 0.78, -20, 11, 3) + resorte(t, 1.4, -12, 11, 3) + resorte(t, 2.15, 14, 11, 3),
        parp=max(k(t, [(1.5, 0), (1.56, 1), (1.62, 1), (1.7, 0)]), k(t, [(2.15, 0), (2.22, 1), (2.5, 1), (2.58, 0)])),
        feliz=2.1 < t < 2.6,
    )

def W(wmap, p):
    """muestrea un mapa de pesos en puntos p (coordenadas del original)"""
    return nd.map_coordinates(wmap, [p[1], p[0]], order=1, mode="nearest")

def directa(p, P):
    """deformación directa: punto en reposo -> punto deformado (coordenadas del original)"""
    q = p.copy()
    q = q + W(w_orejaI, p) * (rot(q, (120, 104), P["orejaI"]) - q)
    q = q + W(w_orejaD, p) * (rot(q, (315, 104), P["orejaD"]) - q)
    wc = W(w_cabeza, p)
    h = rot(q, (216, 372), P["ladeo"]); h[1] += P["cabY"]
    q = q + wc * (h - q)
    q = q + W(w_cola, p) * (rot(q, (72, 560), P["cola"]) - q)
    q = q + W(w_dije, p) * (rot(q, (230, 368), P["dije"]) - q)
    q = np.stack([PIE[0] + (q[0] - PIE[0]) * P["sx"], PIE[1] + (q[1] - PIE[1]) * P["sy"] + P["salto"] / D])
    return q

# zona de pantalla donde puede estar Argos
x0 = int(540 - W0 * D / 2 - 120); x1 = int(540 + W0 * D / 2 + 120)
y1 = 1520; y0 = max(0, int(1500 - H0 * D - 260))
oy, ox = np.mgrid[y0:y1, x0:x1].astype(np.float32)
base_o = np.stack([(ox - (540 - W0 * D / 2)) / D, (oy - (1500 - H0 * D)) / D])  # pantalla -> coords del original

def inversa(P):
    # punto inicial: deshacer solo el aplastado/salto (exacto), luego iterar
    o = base_o
    p = np.stack([PIE[0] + (o[0] - PIE[0]) / P["sx"], PIE[1] + (o[1] - P["salto"] / D - PIE[1]) / P["sy"]])
    for _ in range(7):
        p = p - (directa(p, P) - o)
    return p

SRC_NP = np.asarray(src).astype(np.float32)
def color_aro(x, y, r0=32, r1=40):
    Y, X = np.mgrid[0:H0 * UP, 0:W0 * UP]
    d = np.hypot(X - x * UP, Y - (y - 6) * UP)
    m = (d > r0 * UP) & (d < r1 * UP) & (Y < (y - 6) * UP) & (SRC_NP[..., 3] > 200)
    return tuple(int(v) for v in np.median(SRC_NP[m][:, :3], 0))
OJOS = [(148, 204), (293, 203)]
COLOR_OJO = [color_aro(x, y) for x, y in OJOS]

def parpados(img, P):
    c = P["parp"]
    if c < 0.02: return img
    capa = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(capa)
    for (x, y), col in zip(OJOS, COLOR_OJO):
        X, Y = x * UP, y * UP
        rx, ry = 36 * UP, 38 * UP; Y = Y + 4 * UP
        # el párpado baja desde arriba: elipse del tamaño del ojo recortada a la fracción c
        m = Image.new("L", img.size, 0); dm = ImageDraw.Draw(m)
        dm.ellipse((X - rx, Y - ry, X + rx, Y + ry), fill=255)
        dm.rectangle((0, Y - ry + 2 * ry * c, img.size[0], img.size[1]), fill=0)
        ojo = Image.new("RGBA", img.size, col + (0,)); ojo.putalpha(m.filter(ImageFilter.GaussianBlur(2.5)))
        capa.alpha_composite(ojo)
    d = ImageDraw.Draw(capa)
    if c > 0.85:
        for (x, y), col in zip(OJOS, COLOR_OJO):
            X, Y = x * UP, y * UP
            sgn = -1 if P["feliz"] else 1
            pts = [(X + (i - 10) * 2.2 * UP, Y + (sgn * (1 - ((i - 10) / 10) ** 2) * 13 - sgn * 2) * UP) for i in range(21)]
            d.line(pts, fill=(58, 26, 18, 255), width=8 * UP, joint="curve")
    out = img.copy(); out.alpha_composite(capa); return out

fondo = np.zeros((CH, CW, 3), np.float32)
g = np.linspace(0, 1, CH)[:, None]
top, mid = np.array([255, 247, 238]), np.array([255, 235, 214])
piso1, piso2 = np.array([248, 217, 182]), np.array([241, 204, 159])
for yv in range(CH):
    f = yv / CH
    fondo[yv] = (top + (mid - top) * (f / 0.74)) if f < 0.74 else (piso1 + (piso2 - piso1) * ((f - 0.74) / 0.26))

ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{CW}x{CH}", "-r", str(FPS), "-i", "-",
                       "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", salida], stdin=subprocess.PIPE)
N = int(DUR * FPS)
for n in range(N):
    t = n / FPS
    P = pose(t)
    img = np.asarray(parpados(src, P)).astype(np.float32) / 255.0
    pre = img[..., :3] * img[..., 3:4]  # alfa premultiplicado para bordes limpios
    p = inversa(P)
    cs = [p[1] * UP, p[0] * UP]
    ch = [nd.map_coordinates(pre[..., i], cs, order=1, mode="constant") for i in range(3)]
    al = nd.map_coordinates(img[..., 3], cs, order=1, mode="constant")
    frame = fondo.copy()
    # sombra
    s = 1 + P["salto"] / 400
    ys, xs = np.mgrid[1450:1510, 200:880]
    sh = np.clip(1 - (((xs - 540) / (230 * s)) ** 2 + ((ys - 1478) / 23) ** 2), 0, 1) ** 0.5 * 0.16
    frame[1450:1510, 200:880] *= (1 - sh[..., None] * (1 - np.array([90, 50, 20]) / 255))
    reg = frame[y0:y1, x0:x1]
    reg[:] = reg * (1 - al[..., None]) + np.stack(ch, -1) * 255
    ff.stdin.write(np.clip(frame, 0, 255).astype(np.uint8).tobytes())
    if n % 30 == 0: print("cuadro", n, flush=True)
ff.stdin.close(); ff.wait(); print("listo", salida)
