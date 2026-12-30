"""Sube videos directo a YouTube (API de datos v3), sin Buffer.

Secretos (variables de entorno): YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
(se sacan una sola vez con el OAuth Playground de Google; ver publicar/YOUTUBE-DIRECTO.md).

Cuota: cada subida gasta 1600 de las 10 000 unidades diarias del proyecto → máx. 6 videos/día.
"""
import json
import os
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://www.googleapis.com/youtube/v3"
SUBIDA = "https://www.googleapis.com/upload/youtube/v3"
TROZO = 16 * 1024 * 1024  # múltiplo de 256 KiB, como pide YouTube
UA = {"User-Agent": "publicador/1.0"}


def _pedir(url, datos=None, headers=None, metodo=None, crudo=False):
    req = urllib.request.Request(url, data=datos, headers={**UA, **(headers or {})}, method=metodo)
    try:
        r = urllib.request.urlopen(req, timeout=300)
    except urllib.error.HTTPError as e:
        if crudo and e.code == 308:  # "sigue subiendo": YouTube recibió parte del archivo
            return e
        raise RuntimeError(f"YouTube HTTP {e.code}: {e.read().decode(errors='replace')[:600]}")
    if crudo:
        return r
    with r:
        return json.loads(r.read() or b"{}")


def token():
    datos = urllib.parse.urlencode({
        "client_id": os.environ["YT_CLIENT_ID"].strip().strip('"\'').strip(), "client_secret": os.environ["YT_CLIENT_SECRET"].strip().strip('"\'').strip(),
        "refresh_token": os.environ["YT_REFRESH_TOKEN"].strip().strip('"\'').strip(), "grant_type": "refresh_token",
    }).encode()
    return _pedir("https://oauth2.googleapis.com/token", datos,
                  {"Content-Type": "application/x-www-form-urlencoded"})["access_token"]


def _descargar(url):
    f = tempfile.NamedTemporaryFile(suffix=".mp4", delete=False)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=600) as r, f:
        while True:
            b = r.read(1 << 20)
            if not b:
                break
            f.write(b)
    if os.path.getsize(f.name) < 100_000:
        raise RuntimeError(f"El enlace del video no dio un MP4 (¿Drive sin compartir?): {url}")
    return f.name


def _subir_archivo(destino, ruta, tok):
    total = os.path.getsize(ruta)
    hecho = 0
    with open(ruta, "rb") as f:
        while hecho < total:
            f.seek(hecho)
            trozo = f.read(TROZO)
            fin = hecho + len(trozo) - 1
            for intento in range(5):
                try:
                    r = _pedir(destino, trozo, {"Authorization": f"Bearer {tok}", "Content-Length": str(len(trozo)),
                                                "Content-Range": f"bytes {hecho}-{fin}/{total}"}, "PUT", crudo=True)
                    break
                except (RuntimeError, OSError) as x:
                    if intento == 4 or "HTTP 4" in str(x):
                        raise
                    time.sleep(5 * (intento + 1))
            if r.status in (200, 201):
                return json.loads(r.read() or b"{}")
            rango = r.headers.get("Range")  # p. ej. "bytes=0-16777215"
            hecho = int(rango.split("-")[1]) + 1 if rango else hecho
    raise RuntimeError("La subida terminó sin respuesta de YouTube")


def miniatura(video_id, ruta, tok):
    with open(ruta, "rb") as f:
        img = f.read()
    tipo = "image/png" if ruta.endswith(".png") else "image/jpeg"
    return _pedir(f"{SUBIDA}/thumbnails/set?videoId={video_id}", img,
                  {"Authorization": f"Bearer {tok}", "Content-Type": tipo}, "POST")


def publicar(e, raiz_repo):
    """e: entrada del calendario. Devuelve {id, url, privacidad} o lanza error."""
    tok = token()
    meta = {
        "snippet": {"title": e["titulo"][:100], "description": e["texto"][:5000],
                    "categoryId": e.get("categoria", "27"), "defaultLanguage": "es", "defaultAudioLanguage": "es-419",
                    "tags": (e.get("etiquetas") or [t.lstrip("#") for t in e["texto"].split() if t.startswith("#")])[:15]},
        "status": {"privacyStatus": e.get("privacidad", "public"), "selfDeclaredMadeForKids": False,
                   "embeddable": True},
    }
    ruta = _descargar(e["video"])
    try:
        ini = _pedir(f"{SUBIDA}/videos?uploadType=resumable&part=snippet,status",
                     json.dumps(meta).encode(),
                     {"Authorization": f"Bearer {tok}", "Content-Type": "application/json; charset=UTF-8",
                      "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(os.path.getsize(ruta))},
                     "POST", crudo=True)
        v = _subir_archivo(ini.headers["Location"], ruta, tok)
    finally:
        os.unlink(ruta)
    r = {"id": v["id"], "url": f"https://youtu.be/{v['id']}", "privacidad": v.get("status", {}).get("privacyStatus")}
    if e.get("portada") and e.get("formato") in ("16x9", "largo"):  # los Shorts usan el 1er fotograma
        try:
            miniatura(v["id"], os.path.join(raiz_repo, e["portada"]), tok)
            r["miniatura"] = "ok"
        except Exception as x:  # sin canal verificado YouTube no deja poner miniaturas
            r["miniatura"] = str(x)[:200]
    return r


def verificar():
    for n in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"):
        v = os.environ.get(n, "")
        print(f"{n}: {len(v)} caracteres, empieza con {v.strip()[:4]!r}, completo (el ID no es secreto): {v.strip() if n == 'YT_CLIENT_ID' else '-'}, espacios/saltos al borde: {v != v.strip()}")
    tok = token()
    c = _pedir(f"{API}/channels?part=snippet,status&mine=true", headers={"Authorization": f"Bearer {tok}"})
    for ch in c.get("items", []):
        s = ch.get("status", {})
        print("YouTube directo:", ch["snippet"]["title"], "| videos largos:", s.get("longUploadsStatus"),
              "| (allowed = canal verificado)")
    if not c.get("items"):
        print("YouTube directo: la cuenta autorizada no tiene canal")
