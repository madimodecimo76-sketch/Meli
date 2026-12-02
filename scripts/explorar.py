"""Exploración de qué métricas entregan Buffer y Meta con las claves de Argos (no publica nada)."""
import json, os, urllib.request, urllib.parse
def pedir(url, datos=None, h=None):
    req = urllib.request.Request(url, data=(json.dumps(datos).encode() if datos else None), headers={"User-Agent": "x", **(h or {})})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e: return {"HTTP": e.code, "body": e.read().decode()[:600]}
B = {"Authorization": f"Bearer {os.environ['BUFFER_TOKEN']}", "Content-Type": "application/json"}
q = lambda s, v=None: pedir("https://api.buffer.com", {"query": s, "variables": v or {}}, B)
print("Q", json.dumps(q('{ __schema { queryType { fields { name args { name type { name kind ofType { name } } } } } } }'))[:3000])
for t in ["Post", "PostsInput", "PostsFiltersInput", "Channel", "PostMetric"]:
    print(t, json.dumps(q('query($n:String!){ __type(name:$n){ fields { name } inputFields { name type { name kind ofType { name } } } } }', {"n": t}))[:1500])
G = "https://graph.facebook.com/v21.0"; T = os.environ["META_TOKEN"]
m = lambda r: pedir(f"{G}/{r}{'&' if '?' in r else '?'}access_token={T}")
print("IG", json.dumps(m("17841456665443845?fields=followers_count,media_count,username")))
med = m("17841456665443845/media?fields=id,caption,timestamp,like_count,comments_count,permalink,media_product_type&limit=3")
print("IGmedia", json.dumps(med)[:800])
for x in med.get("data", [])[:1]:
    print("IGins", json.dumps(m(f"{x['id']}/insights?metric=views,reach,saved,shares,total_interactions")))
pt = m("1505273415993361?fields=access_token")
PT = pt.get("access_token", "")
p = lambda r: pedir(f"{G}/{r}{'&' if '?' in r else '?'}access_token={PT}")
print("FB", json.dumps(p("1505273415993361?fields=followers_count,fan_count,name")))
vr = p("1505273415993361/video_reels?fields=id,description,created_time,permalink_url&limit=3")
print("FBreels", json.dumps(vr)[:800])
for x in vr.get("data", [])[:1]:
    print("FBins", json.dumps(p(f"{x['id']}/video_insights?metric=blue_reels_play_count,post_impressions_unique,post_video_likes_by_reaction_type,post_video_social_actions"))[:1500])
