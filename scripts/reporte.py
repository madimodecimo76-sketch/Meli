#!/usr/bin/env python3
"""Reporte mensual de ARGOS RECOMIENDA: seguidores, vistas y mejores contenidos por red.
Lo corre GitHub Actions el día 1 de cada mes (y a mano). Guarda:
  reportes/AAAA-MM.json  (datos del mes)   reportes/AAAA-MM.png (imagen del reporte)
  reportes/historial.json (una foto por mes: seguidores y totales por red, para comparar mes a mes)
Uso: python3 scripts/reporte.py [AAAA-MM]   (sin mes: el mes anterior; "actual": el mes en curso hasta hoy)
Secretos: META_TOKEN, BUFFER_TOKEN."""
import calendar, datetime as dt, json, os, sys, urllib.parse, urllib.request
PERFIL = "Argos Recomienda"; COLOR = "#e07a1f"
IG, FB = "17841456665443845", "1505273415993361"
G = "https://graph.facebook.com/v21.0"
TZ = dt.timezone(dt.timedelta(hours=-6))
RAIZ = os.path.join(os.path.dirname(__file__), "..", "reportes")
MESES = ["", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

def pedir(url, datos=None, h=None):
    req = urllib.request.Request(url, data=(json.dumps(datos).encode() if datos is not None else None), headers={"User-Agent": "reporte/1.0", **(h or {})})
    try:
        with urllib.request.urlopen(req, timeout=90) as r: return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e: return {"_error": e.code, "_body": e.read().decode()[:300]}

def meta(ruta, tok=None):
    sep = "&" if "?" in ruta else "?"
    return pedir(f"{G}/{ruta}{sep}access_token={tok or os.environ['META_TOKEN']}")

def buffer(q, v):
    return pedir("https://api.buffer.com", {"query": q, "variables": v}, {"Authorization": f"Bearer {os.environ['BUFFER_TOKEN']}", "Content-Type": "application/json"})

def rango(arg):
    hoy = dt.datetime.now(TZ)
    if arg == "actual": a, m = hoy.year, hoy.month
    elif arg: a, m = map(int, arg.split("-"))
    else: a, m = (hoy.year, hoy.month - 1) if hoy.month > 1 else (hoy.year - 1, 12)
    ini = dt.datetime(a, m, 1, tzinfo=TZ); fin = dt.datetime(a, m, calendar.monthrange(a, m)[1], 23, 59, 59, tzinfo=TZ)
    return a, m, ini, min(fin, hoy)

import re
_EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u200d\u2B00-\u2BFF]")
def titulo(t): return re.sub(r"\s+", " ", _EMOJI.sub("", (t or "").strip().split("\n")[0])).strip()[:70]

def ig(ini, fin):
    cuenta = meta(f"{IG}?fields=followers_count,media_count,username")
    posts, url = [], f"{IG}/media?fields=id,caption,timestamp,like_count,comments_count,permalink,media_product_type&limit=50"
    while url:
        r = meta(url) if not url.startswith("http") else pedir(url)
        for p in r.get("data", []):
            t = dt.datetime.fromisoformat(p["timestamp"].replace("+0000", "+00:00"))
            if t < ini: url = None; break
            if t > fin: continue
            ins = meta(f"{p['id']}/insights?metric=views,reach,saved,shares")
            v = {d["name"]: d["values"][0]["value"] for d in ins.get("data", [])}
            posts.append(dict(red="instagram", fecha=t.astimezone(TZ).isoformat(), titulo=titulo(p.get("caption")), link=p.get("permalink"),
                              vistas=v.get("views"), likes=p.get("like_count", 0), comentarios=p.get("comments_count", 0), compartidos=v.get("shares"), guardados=v.get("saved")))
        else:
            url = r.get("paging", {}).get("next")
    return dict(seguidores=cuenta.get("followers_count"), publicaciones_totales=cuenta.get("media_count"), insights="_error" not in meta(f"{IG}/insights?metric=reach&period=day")), posts

def fb(ini, fin):
    tok = meta(f"{FB}?fields=access_token").get("access_token")
    pag = meta(f"{FB}?fields=followers_count,fan_count", tok)
    posts = []
    r = meta(f"{FB}/video_reels?fields=id,description,created_time,permalink_url&limit=50", tok)
    for p in r.get("data", []):
        t = dt.datetime.fromisoformat(p["created_time"].replace("+0000", "+00:00"))
        if not (ini <= t <= fin): continue
        ins = meta(f"{p['id']}/video_insights?metric=blue_reels_play_count", tok)
        vistas = next((d["values"][0]["value"] for d in ins.get("data", [])), None)
        posts.append(dict(red="facebook", fecha=t.astimezone(TZ).isoformat(), titulo=titulo(p.get("description")), link="https://www.facebook.com" + p.get("permalink_url", ""),
                          vistas=vistas, likes=None, comentarios=None, compartidos=None))
    return dict(seguidores=pag.get("followers_count")), posts

def buf(ini, fin):
    org = buffer("{ account { organizations { id } } }", {})["data"]["account"]["organizations"][0]["id"]
    q = """query($i: PostsInput!, $a: String) { posts(first: 100, after: $a, input: $i) { pageInfo { hasNextPage endCursor }
      edges { node { text dueAt sentAt channelService externalLink metrics { type value } } } } }"""
    i = {"organizationId": org, "filter": {"status": ["sent"], "dueAt": {"start": ini.isoformat(), "end": fin.isoformat()}}}
    posts, a = [], None
    while True:
        r = buffer(q, {"i": i, "a": a})
        d = (r.get("data") or {}).get("posts")
        if not d: print("Buffer:", r); break
        for e in d["edges"]:
            n = e["node"]; m = {x["type"]: x["value"] for x in (n.get("metrics") or [])}
            posts.append(dict(red=n["channelService"], fecha=n.get("sentAt") or n["dueAt"], titulo=titulo(n["text"]), link=n.get("externalLink"),
                              vistas=m.get("views"), likes=m.get("reactions"), comentarios=m.get("comments"), compartidos=m.get("shares"),
                              tiempo_prom_seg=m.get("averageTimeWatched")))
        if not d["pageInfo"]["hasNextPage"]: break
        a = d["pageInfo"]["endCursor"]
    return posts

def puntos(p):  # para ordenar los mejores: vistas + interacciones con más peso
    return (p.get("vistas") or 0) + 5 * (p.get("likes") or 0) + 10 * (p.get("comentarios") or 0) + 15 * (p.get("compartidos") or 0)

def resumen(posts, red):
    ps = [p for p in posts if p["red"] == red]
    s = lambda k: sum((p.get(k) or 0) for p in ps)
    return dict(publicaciones=len(ps), vistas=s("vistas"), likes=s("likes"), comentarios=s("comentarios"), compartidos=s("compartidos"))

def imagen(datos, previo, salida):
    from PIL import Image, ImageDraw, ImageFont
    def f(s, b=False):
        try: return ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if b else ''}.ttf", s)
        except Exception: return ImageFont.load_default()
    RED = {"instagram": ("Instagram", "#d62976"), "facebook": ("Facebook", "#1877f2"), "tiktok": ("TikTok", "#111111"), "youtube": ("YouTube", "#ff0000")}
    W = 2100; im = Image.new("RGB", (W, 1500), "white"); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 130), fill=COLOR)
    d.text((40, 28), f"{PERFIL}  ·  Reporte de {MESES[datos['mes']]} {datos['año']}", font=f(58, True), fill="white")
    d.text((W - 40, 52), f"datos al {datos['corte'][:10]}", font=f(28), fill="white", anchor="ra")
    y = 170; cw = (W - 100) // 4
    for i, red in enumerate(["instagram", "facebook", "tiktok", "youtube"]):
        x = 40 + i * (cw + 7); n, c = RED[red]; r = datos["redes"][red]; pr = (previo or {}).get("redes", {}).get(red, {})
        d.rounded_rectangle((x, y, x + cw, y + 420), 24, outline=c, width=5)
        d.rounded_rectangle((x, y, x + cw, y + 70), 24, fill=c); d.rectangle((x, y + 40, x + cw, y + 70), fill=c)
        d.text((x + cw // 2, y + 14), n, font=f(36, True), fill="white", anchor="ma")
        filas = [("Seguidores", r.get("seguidores")), ("Publicaciones", r["publicaciones"]), ("Vistas", r["vistas"] if r["vistas"] or red in ("tiktok", "youtube") else None),
                 ("Likes", r["likes"] if red != "facebook" else None), ("Comentarios", r["comentarios"] if red != "facebook" else None), ("Compartidos", r["compartidos"] if red == "tiktok" else None)]
        yy = y + 95
        for et, v in filas:
            d.text((x + 24, yy), et, font=f(28), fill="#555")
            txt = "—" if v is None else f"{v:,}"
            d.text((x + cw - 24, yy), txt, font=f(30, True), fill="#222", anchor="ra")
            ant = pr.get({"Seguidores": "seguidores"}.get(et, "")) if et == "Seguidores" else None
            if ant is not None and v is not None:
                dif = v - ant; d.text((x + cw - 24, yy + 34), f"{'+' if dif >= 0 else ''}{dif} vs mes anterior", font=f(20), fill="#2a9d4b" if dif >= 0 else "#d33", anchor="ra")
            yy += 52
    y += 470
    d.text((40, y), "Mejores contenidos del mes", font=f(40, True), fill="#222"); y += 60
    top = sorted(datos["posts"], key=puntos, reverse=True)[:8]
    if not top: d.text((40, y), "Todavía no hay publicaciones en este mes.", font=f(30), fill="#666"); y += 50
    for k, p in enumerate(top):
        n, c = RED.get(p["red"], (p["red"], "#888"))
        d.text((40, y), f"{k + 1}.", font=f(30, True), fill="#222")
        d.rounded_rectangle((95, y, 265, y + 38), 8, fill=c); d.text((180, y + 6), n, font=f(22, True), fill="white", anchor="ma")
        d.text((290, y + 2), p["titulo"][:58], font=f(28), fill="#222")
        st = [f"{p[k2]:,} {e}" for k2, e in [("vistas", "vistas"), ("likes", "likes"), ("comentarios", "coment."), ("compartidos", "compart.")] if p.get(k2)]
        d.text((W - 40, y + 2), "  ·  ".join(st) or "sin datos", font=f(26, True), fill="#444", anchor="ra")
        y += 56
    y += 20
    nota = datos.get("notas", [])
    for t in nota: d.text((40, y), "• " + t, font=f(24), fill="#777"); y += 36
    im.crop((0, 0, W, y + 30)).save(salida)

def main():
    arg = sys.argv[1] if len(sys.argv) > 1 else ""
    a, m, ini, fin = rango(arg)
    clave = f"{a}-{m:02d}"
    igc, igp = ig(ini, fin); fbc, fbp = fb(ini, fin); bp = buf(ini, fin)
    posts = igp + fbp + bp
    redes = {r: resumen(posts, r) for r in ["instagram", "facebook", "tiktok", "youtube"]}
    redes["instagram"]["seguidores"] = igc["seguidores"]; redes["facebook"]["seguidores"] = fbc["seguidores"]
    notas = []
    if not igc.get("insights"): notas.append("Instagram y Facebook: las vistas necesitan el permiso de estadísticas en la clave de Meta (instagram_manage_insights y read_insights).")
    notas.append("TikTok y YouTube: los seguidores no los entrega Buffer; vistas y likes sí (se actualizan cada día).")
    datos = dict(perfil=PERFIL, año=a, mes=m, corte=dt.datetime.now(TZ).isoformat(timespec="minutes"), redes=redes, posts=sorted(posts, key=puntos, reverse=True), notas=notas)
    os.makedirs(RAIZ, exist_ok=True)
    json.dump(datos, open(f"{RAIZ}/{clave}.json", "w"), ensure_ascii=False, indent=1)
    hist_f = f"{RAIZ}/historial.json"
    hist = json.load(open(hist_f)) if os.path.exists(hist_f) else {}
    ant = sorted(k for k in hist if k < clave)
    previo = hist[ant[-1]] if ant else None
    hist[clave] = {"corte": datos["corte"], "redes": redes}
    json.dump(dict(sorted(hist.items())), open(hist_f, "w"), ensure_ascii=False, indent=1)
    imagen(datos, previo, f"{RAIZ}/{clave}.png")
    print(json.dumps(redes, ensure_ascii=False)); print("mejores:", [(p["red"], p["titulo"][:30], puntos(p)) for p in datos["posts"][:5]])

if __name__ == "__main__":
    main()
