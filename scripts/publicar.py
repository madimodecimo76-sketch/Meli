#!/usr/bin/env python3
"""Publicador de ARGOS RECOMIENDA (independiente del de Curiosidades de la Biblia).
Publica lo que toca según publicar/calendario.json (lo corre GitHub Actions cada hora).

Redes:
  instagram -> API de Meta (Reel)          cuenta = id de IG
  facebook  -> API de Meta (Reel de página) cuenta = id de página
  tiktok / youtube -> Buffer "shareNow"     cuenta = id de canal de Buffer

Secretos (variables de entorno): META_TOKEN (Meta: página e Instagram de Argos), BUFFER_TOKEN (Buffer de Argos: YouTube y TikTok).
Estado: publicar/hecho.json (id de entrada -> resultado). Nunca publica dos veces la misma entrada.
Uso: python3 scripts/publicar.py [--prueba]   (--prueba: muestra qué publicaría, sin publicar)
"""
import datetime as dt
import json
import os
import sys
import time
import urllib.parse
import urllib.request

RAIZ = os.path.join(os.path.dirname(__file__), "..", "publicar")
CAL = os.path.join(RAIZ, "calendario.json")
HECHO = os.path.join(RAIZ, "hecho.json")
G = "https://graph.facebook.com/v21.0"
ADELANTO_MIN = 5  # el flujo corre cada 10 min: publica lo que toque en los próximos 5 min
PRUEBA = "--prueba" in sys.argv


def pedir(url, datos=None, headers=None, metodo=None):
    h = {"User-Agent": "publicador/1.0", **(headers or {})}
    cuerpo = None
    if datos is not None:
        if isinstance(datos, (dict, list)) and h.get("Content-Type") == "application/json":
            cuerpo = json.dumps(datos).encode()
        else:
            cuerpo = urllib.parse.urlencode(datos).encode()
    req = urllib.request.Request(url, data=cuerpo, headers=h, method=metodo or ("POST" if cuerpo is not None else "GET"))
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"HTTP {e.code}: {e.read().decode()[:500]}")


def meta(ruta, datos=None):
    return pedir(f"{G}/{ruta}", datos, {"Authorization": f"Bearer {os.environ['META_TOKEN']}"})


def instagram(e):
    c = meta(f"{e['cuenta']}/media", {
        "media_type": "REELS", "video_url": e["video"], "caption": e["texto"],
        "share_to_feed": "true", "thumb_offset": "0",
    })["id"]
    for _ in range(60):  # hasta 10 min
        s = meta(f"{c}?fields=status_code,status")
        if s.get("status_code") == "FINISHED":
            break
        if s.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram no procesó el video: {s}")
        time.sleep(10)
    else:
        raise RuntimeError("Instagram tardó demasiado en procesar el video")
    return meta(f"{e['cuenta']}/media_publish", {"creation_id": c})


def facebook(e):
    tok = meta(f"{e['cuenta']}?fields=access_token")["access_token"]
    ini = pedir(f"{G}/{e['cuenta']}/video_reels", {"upload_phase": "start", "access_token": tok})
    pedir(ini["upload_url"], {}, {"Authorization": f"OAuth {tok}", "file_url": e["video"]})  # Meta baja el video del link
    for _ in range(60):
        s = pedir(f"{G}/{ini['video_id']}?fields=status&access_token={tok}")
        fase = s.get("status", {}).get("uploading_phase", {}).get("status")
        if fase == "complete":
            break
        if fase == "error":
            raise RuntimeError(f"Facebook no recibió el video: {s}")
        time.sleep(10)
    r = pedir(f"{G}/{e['cuenta']}/video_reels", {
        "upload_phase": "finish", "video_id": ini["video_id"], "video_state": "PUBLISHED",
        "description": e["texto"], "access_token": tok,
    })
    if not r.get("success"):
        raise RuntimeError(f"Facebook no publicó: {r}")
    out = {"video_id": ini["video_id"]}
    if e.get("portada"):  # miniatura con la portada (si falla, el video ya está publicado)
        try:
            miniatura(ini["video_id"], tok, os.path.join(RAIZ, "..", e["portada"]))
            out["portada"] = True
        except Exception as x:
            out["portada"] = f"no se pudo: {str(x)[:200]}"
    return out


def miniatura(video_id, tok, ruta):
    lim = "----publicador7d1"
    img = open(ruta, "rb").read()
    cuerpo = (f"--{lim}\r\nContent-Disposition: form-data; name=\"is_preferred\"\r\n\r\ntrue\r\n"
              f"--{lim}\r\nContent-Disposition: form-data; name=\"source\"; filename=\"portada.jpg\"\r\n"
              f"Content-Type: image/jpeg\r\n\r\n").encode() + img + f"\r\n--{lim}--\r\n".encode()
    req = urllib.request.Request(f"{G}/{video_id}/thumbnails?access_token={tok}", data=cuerpo, method="POST",
                                 headers={"Content-Type": f"multipart/form-data; boundary={lim}", "User-Agent": "publicador/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read())


CREAR = """mutation($i: CreatePostInput!) { createPost(input: $i) {
  __typename ... on PostActionSuccess { post { id status } } ... on LimitReachedError { message }
  ... on InvalidInputError { message } ... on UnexpectedError { message } ... on UnauthorizedError { message }
  ... on NotFoundError { message } ... on RestProxyError { message } } }"""


def buffer(e):
    md = {"tiktok": {"title": e.get("titulo", "")}} if e["red"] == "tiktok" else {"youtube": {
        "type": "regularVideo" if e.get("formato") in ("largo", "16x9") else "short", "title": e["titulo"][:100], "categoryId": e.get("categoria", "27"),
        "madeForKids": False, "privacy": "public", "notifySubscribers": True}}
    i = {"channelId": e["cuenta"], "text": e["texto"], "mode": "shareNow", "schedulingType": "automatic",
         "needsApproval": False, "metadata": md,
         "assets": [{"video": {"url": e["video"], "metadata": {"thumbnailOffset": 0, "title": e.get("titulo", "")}}}]}
    r = pedir("https://api.buffer.com", {"query": CREAR, "variables": {"i": i}},
              {"Authorization": f"Bearer {os.environ['BUFFER_TOKEN']}", "Content-Type": "application/json"})
    p = (r.get("data") or {}).get("createPost") or {}
    if p.get("__typename") != "PostActionSuccess":
        raise RuntimeError(f"Buffer: {p.get('message') or r}")
    return p["post"]


def youtube(e):
    """Directo con la API de YouTube si existen los secretos YT_*; si no, Buffer."""
    if not os.environ.get("YT_REFRESH_TOKEN"):
        return buffer(e)
    sys.path.insert(0, os.path.dirname(__file__))
    import youtube_directo
    return youtube_directo.publicar(e, os.path.join(RAIZ, ".."))


RED = {"instagram": instagram, "facebook": facebook, "tiktok": buffer, "youtube": youtube}


def verificar():
    for nombre in ("META_TOKEN", "BUFFER_TOKEN"):
        v = os.environ.get(nombre, "")
        print(f"{nombre}: {'vacío' if not v else f'{len(v)} caracteres'}")
    try:
        m = meta("me/accounts?fields=name,instagram_business_account{username}")
        print("Meta:", [(a["name"], "pagina", a["id"], a.get("instagram_business_account", {}).get("username"), "ig", a.get("instagram_business_account", {}).get("id")) for a in m["data"]])
    except Exception as x:
        print("Meta ERROR:", x)
    try:
        H = {"Authorization": f"Bearer {os.environ['BUFFER_TOKEN']}", "Content-Type": "application/json"}
        b = pedir("https://api.buffer.com", {"query": "{ account { email organizations { id name } } }"}, H)
        print("Buffer:", b.get("data") or b)
        for o in (b.get("data") or {}).get("account", {}).get("organizations", []):
            c = pedir("https://api.buffer.com", {"query": 'query($o: OrganizationId!) { channels(input: {organizationId: $o}) { id name service } }', "variables": {"o": o["id"]}}, H)
            print("  canales de", o["name"], ":", c.get("data") or c)
    except Exception as x:
        print("Buffer ERROR:", x)
    if os.environ.get("YT_REFRESH_TOKEN"):
        sys.path.insert(0, os.path.dirname(__file__))
        import youtube_directo
        youtube_directo.verificar()
    else:
        print("YouTube directo: faltan los secretos YT_CLIENT_ID / YT_CLIENT_SECRET / YT_REFRESH_TOKEN")


def probar_facebook():
    """Sube un video a la página como BORRADOR, le pone portada y lo borra (no publica nada)."""
    e = next(x for x in json.load(open(CAL)) if x["red"] == "facebook")
    tok = meta(f"{e['cuenta']}?fields=access_token")["access_token"]
    ini = pedir(f"{G}/{e['cuenta']}/video_reels", {"upload_phase": "start", "access_token": tok})
    print("start ok", flush=True)
    print("upload:", pedir(ini["upload_url"], {}, {"Authorization": f"OAuth {tok}", "file_url": e["video"]}))
    for _ in range(30):
        st = pedir(f"{G}/{ini['video_id']}?fields=status&access_token={tok}").get("status", {})
        if st.get("uploading_phase", {}).get("status") in ("complete", "error"):
            break
        time.sleep(10)
    print("estado:", st)
    print("finish DRAFT:", pedir(f"{G}/{e['cuenta']}/video_reels", {"upload_phase": "finish", "video_id": ini["video_id"],
                                                                    "video_state": "DRAFT", "description": "prueba", "access_token": tok}))
    try:
        print("portada:", miniatura(ini["video_id"], tok, os.path.join(RAIZ, "..", e["portada"])))
    except Exception as x:
        print("portada ERROR:", x)
    time.sleep(5)
    print("borrar:", pedir(f"{G}/{ini['video_id']}?access_token={tok}", None, None, "DELETE"))


def editar():
    """Corrige publicaciones ya hechas según publicar/ediciones.json: [{red, id, cuenta, texto}].
    Facebook: cambia la descripción del video. Instagram: intenta cambiar el pie y, si la API no lo permite, deja el texto como comentario."""
    for e in json.load(open("publicar/ediciones.json")):
        try:
            if e["red"] == "facebook":
                tok = meta(f"{e['cuenta']}?fields=access_token")["access_token"]
                print(e["id"], "facebook:", pedir(f"{G}/{e['id']}", {"description": e["texto"], "access_token": tok}), flush=True)
            elif e["red"] == "instagram":
                try:
                    print(e["id"], "instagram pie:", meta(e["id"], {"caption": e["texto"]}), flush=True)
                except Exception as x:
                    print(e["id"], "pie no editable:", str(x)[:200], flush=True)
                    print(e["id"], "instagram comentario:", meta(f"{e['id']}/comments", {"message": e["comentario"]}), flush=True)
        except Exception as x:
            print(e["id"], "ERROR:", str(x)[:400], flush=True)


def main():
    if "--editar" in sys.argv:
        return editar()
    if "--verificar" in sys.argv:
        return verificar()
    if "--probar-facebook" in sys.argv:
        return probar_facebook()
    cal = json.load(open(CAL))
    hecho = json.load(open(HECHO)) if os.path.exists(HECHO) else {}
    ahora = dt.datetime.now(dt.timezone.utc)
    limite = ahora + dt.timedelta(minutes=ADELANTO_MIN)
    fallos = 0
    for e in sorted(cal, key=lambda x: x["cuando"]):
        if e["id"] in hecho or dt.datetime.fromisoformat(e["cuando"]) > limite:
            continue
        print(f"→ {e['id']} ({e['red']}, {e['cuando']})", flush=True)
        if PRUEBA:
            continue
        try:
            r = RED[e["red"]](e)
            hecho[e["id"]] = {"ok": True, "en": ahora.isoformat(timespec="seconds"), "r": r}
            print("   publicado", flush=True)
        except Exception as x:  # se anota para no repetir; revisar a mano
            fallos += 1
            hecho[e["id"]] = {"ok": False, "en": ahora.isoformat(timespec="seconds"), "error": str(x)[:800]}
            print(f"   ERROR: {x}", flush=True)
        json.dump(hecho, open(HECHO, "w"), ensure_ascii=False, indent=1)
    sys.exit(1 if fallos else 0)


if __name__ == "__main__":
    main()
