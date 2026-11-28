import sys
from PIL import Image, ImageDraw
src = Image.open(sys.argv[1]).convert("RGBA")
out = sys.argv[2]
cajas = {
 "frente": (50,35,265,338), "perfil-der": (310,35,585,338), "espalda": (685,35,895,338), "perfil-izq": (990,35,1260,338),
 "de-pie": (1280,20,1515,342), "feliz": (25,408,250,672), "triste": (312,422,520,674), "enojado": (595,420,855,672),
 "sorprendido": (890,408,1145,672), "dormido": (1190,445,1510,660), "acostado": (25,772,310,952),
 "corriendo": (330,735,655,948), "arriba": (700,725,885,958), "abajo": (980,735,1205,958), "estirandose": (1240,725,1510,958),
}
for nombre, c in cajas.items():
    im = src.crop(c).copy()
    w, h = im.size
    # quitar el fondo claro con relleno desde los bordes (no toca los blancos dentro del dibujo)
    marca = (255, 0, 255, 255)
    for x in list(range(0, w, 3)):
        for y in (0, h - 1):
            if sum(im.getpixel((x, y))[:3]) > 745:
                ImageDraw.floodfill(im, (x, y), marca, thresh=14)
    for y in list(range(0, h, 3)):
        for x in (0, w - 1):
            if sum(im.getpixel((x, y))[:3]) > 745:
                ImageDraw.floodfill(im, (x, y), marca, thresh=14)
    px = im.load()
    for y in range(h):
        for x in range(w):
            if px[x, y] == marca:
                px[x, y] = (0, 0, 0, 0)
    bb = im.getbbox()
    im = im.crop(bb)
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    im.save(f"{out}/{nombre}.png")
    print(nombre, im.size)
