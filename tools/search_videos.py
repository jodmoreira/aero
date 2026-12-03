"""Lista vídeos candidatos no Wikimedia Commons (para escolher manualmente).
Uso: python3 tools/search_videos.py "lion" "house cat" ...
"""
import json, sys, time, urllib.parse, urllib.request
UA = {"User-Agent": "aero-build/1.0 (https://github.com/jodmoreira/aero)"}
def api(**p):
    p.update(format="json", formatversion="2", action="query")
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p)
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.loads(r.read())
        except Exception as e:
            print("  retry", e, file=sys.stderr); time.sleep(20 + 20 * i)
for q in sys.argv[1:]:
    d = api(generator="search", gsrnamespace="6", gsrlimit="12", gsrsearch=f"filetype:video {q}",
            prop="imageinfo", iiprop="size|mime")
    print(f"## {q}")
    for pg in sorted(d.get("query", {}).get("pages", []), key=lambda p: p.get("index", 0)):
        ii = (pg.get("imageinfo") or [{}])[0]
        print(f"  {ii.get('duration', 0):6.0f}s {ii.get('size', 0)/1e6:7.1f}MB {ii.get('width')}x{ii.get('height')}  {pg['title']}")
    sys.stdout.flush(); time.sleep(2)
