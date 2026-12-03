"""Mejora las poses recortadas de las hojas con Real-ESRGAN (anime 6B, licencia BSD-3): contornos nítidos sin redibujar.
Toma cada PNG transparente, lo regresa a su tamaño original (las poses se habían agrandado x3 con LANCZOS, por eso se veían borrosas),
lo agranda x4 con la IA sobre fondo blanco y le pone una silueta (alfa) también afinada.
Uso: python mejorar_poses.py carpeta_entrada carpeta_salida [--factor 3]"""
import sys, os, glob, math
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image, ImageFilter

class RDB(nn.Module):
    def __init__(s, nf=64, gc=32):
        super().__init__()
        s.conv1 = nn.Conv2d(nf, gc, 3, 1, 1); s.conv2 = nn.Conv2d(nf + gc, gc, 3, 1, 1); s.conv3 = nn.Conv2d(nf + 2 * gc, gc, 3, 1, 1)
        s.conv4 = nn.Conv2d(nf + 3 * gc, gc, 3, 1, 1); s.conv5 = nn.Conv2d(nf + 4 * gc, nf, 3, 1, 1); s.lr = nn.LeakyReLU(0.2, True)
    def forward(s, x):
        x1 = s.lr(s.conv1(x)); x2 = s.lr(s.conv2(torch.cat((x, x1), 1))); x3 = s.lr(s.conv3(torch.cat((x, x1, x2), 1)))
        x4 = s.lr(s.conv4(torch.cat((x, x1, x2, x3), 1))); x5 = s.conv5(torch.cat((x, x1, x2, x3, x4), 1)); return x5 * 0.2 + x
class RRDB(nn.Module):
    def __init__(s, nf, gc=32):
        super().__init__(); s.rdb1 = RDB(nf, gc); s.rdb2 = RDB(nf, gc); s.rdb3 = RDB(nf, gc)
    def forward(s, x): return s.rdb3(s.rdb2(s.rdb1(x))) * 0.2 + x
class RRDBNet(nn.Module):
    def __init__(s, nb=6, nf=64):
        super().__init__()
        s.conv_first = nn.Conv2d(3, nf, 3, 1, 1); s.body = nn.Sequential(*[RRDB(nf) for _ in range(nb)]); s.conv_body = nn.Conv2d(nf, nf, 3, 1, 1)
        s.conv_up1 = nn.Conv2d(nf, nf, 3, 1, 1); s.conv_up2 = nn.Conv2d(nf, nf, 3, 1, 1); s.conv_hr = nn.Conv2d(nf, nf, 3, 1, 1); s.conv_last = nn.Conv2d(nf, 3, 3, 1, 1)
        s.lr = nn.LeakyReLU(0.2, True)
    def forward(s, x):
        f = s.conv_first(x); f = f + s.conv_body(s.body(f))
        f = s.lr(s.conv_up1(F.interpolate(f, scale_factor=2, mode="nearest"))); f = s.lr(s.conv_up2(F.interpolate(f, scale_factor=2, mode="nearest")))
        return s.conv_last(s.lr(s.conv_hr(f)))

torch.set_num_threads(4)
red = RRDBNet()
sd = torch.load("/root/.esrgan/anime6B.pth", map_location="cpu"); red.load_state_dict(sd.get("params_ema", sd)); red.eval()

def x4(rgb):
    t = torch.from_numpy(rgb.astype(np.float32) / 255).permute(2, 0, 1)[None]
    with torch.no_grad(): o = red(t).clamp(0, 1)[0].permute(1, 2, 0).numpy()
    return (o * 255 + 0.5).astype(np.uint8)

def mejorar(src, dst, factor=3):
    im = Image.open(src).convert("RGBA")
    w0, h0 = max(1, round(im.width / factor)), max(1, round(im.height / factor))
    pequeño = im.resize((w0, h0), Image.LANCZOS)
    bg = Image.new("RGBA", pequeño.size, (255, 255, 255, 255)); bg.alpha_composite(pequeño)
    rgb = np.asarray(bg.convert("RGB"))
    pad = 8; rgbp = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)), mode="edge")
    up = x4(rgbp)[pad * 4: -pad * 4, pad * 4: -pad * 4]
    W, H = up.shape[1], up.shape[0]
    a = np.asarray(pequeño.split()[3].resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
    a = np.clip((a - 0.5) * 2.2 + 0.5, 0, 1)                     # silueta más definida
    # quita el halo claro que dejó el fondo de la hoja: se come la orilla mientras sea clara
    claro = (up.min(-1) > 200).astype(np.float32)
    borde = a.copy()
    for _ in range(4):
        er = np.asarray(Image.fromarray((borde * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))).astype(np.float32) / 255
        borde = np.where(claro > 0, er, borde)
    a = np.minimum(a, borde)
    a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))).astype(np.float32) / 255
    a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255
    out = np.dstack([up, (a * 255).astype(np.uint8)])
    Image.fromarray(out).save(dst)
    return W, H

if __name__ == "__main__":
    ent, sal = sys.argv[1], sys.argv[2]
    factor = float(sys.argv[sys.argv.index("--factor") + 1]) if "--factor" in sys.argv else 3
    if not sal.endswith(".png"): os.makedirs(sal, exist_ok=True)
    archivos = [ent] if ent.endswith(".png") else sorted(glob.glob(f"{ent}/*.png"))
    for f in archivos:
        d = f"{sal}/{os.path.basename(f)}" if not sal.endswith(".png") else sal
        print(os.path.basename(f), mejorar(f, d, factor), flush=True)
