"""Baixa a foto principal do artigo da Wikipedia (em inglês) de cada item e grava os créditos.

Uso: python3 tools/fetch_images.py [id ...]
Faz poucas chamadas em lote à API (para respeitar os limites da Wikimedia) e baixa as fotos de upload.wikimedia.org.
Um item pode ter "file": "File:Nome.jpg" para escolher uma foto específica do Commons,
ou "own_photo": true quando a foto foi colocada à mão em img/ (o script não a substitui).
"""
import io, json, pathlib, re, sys, time, urllib.parse, urllib.request
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = {"User-Agent": "aero-build/1.0 (https://github.com/jodmoreira/aero)"}

def get(url, tries=12):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception as e:
            print("  retry", e, file=sys.stderr, flush=True); time.sleep(600)
    raise RuntimeError(url)

def api(base, **params):
    params.update(format="json", formatversion="2")
    return json.loads(get(base + "?" + urllib.parse.urlencode(params)))

def chunks(xs, n=50):
    for i in range(0, len(xs), n):
        yield xs[i:i + n]

def strip(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()

def main(only):
    data = json.loads((ROOT / "content.json").read_text())
    cpath = ROOT / "credits.json"
    credits = json.loads(cpath.read_text()) if cpath.exists() else {}
    todo = []
    for cat in data["categories"]:
        for it in cat["items"]:
            if it.get("hex") or it.get("own_photo"):
                continue
            out = ROOT / "img" / cat["id"] / f"{it['id']}.jpg"
            if (only and it["id"] in only) or (not only and not out.exists()):
                todo.append((cat, it, out))
    if not todo:
        return
    # 1) artigo -> nome do arquivo da foto principal (em lote)
    need = [it["wiki"] for _, it, _ in todo if not it.get("file")]
    page_file = {}
    for ch in chunks(need):
        d = api("https://en.wikipedia.org/w/api.php", action="query", prop="pageimages",
                piprop="name", titles="|".join(ch), redirects=1)
        q = d["query"]
        alias = {}
        for k in ("normalized", "redirects"):
            for r in q.get(k, []):
                alias[r["from"]] = r["to"]
        found = {p["title"]: p.get("pageimage") for p in q["pages"]}
        for t in ch:
            tt = t
            while tt in alias:
                tt = alias[tt]
            page_file[t] = found.get(tt)
        time.sleep(3)
    files = {}
    for cat, it, out in todo:
        f = it.get("file") or (page_file.get(it["wiki"]) and "File:" + page_file[it["wiki"]])
        if not f:
            print("SEM FOTO:", it["id"], flush=True); continue
        files[f.replace("_", " ")] = (cat, it, out)
    # 2) arquivo -> URL da miniatura + autor/licença (em lote)
    for ch in chunks(list(files)):
        d = api("https://commons.wikimedia.org/w/api.php", action="query", titles="|".join(ch),
                prop="imageinfo", iiprop="url|extmetadata", iiurlwidth="1000")
        norm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
        for p in d["query"]["pages"]:
            key = norm.get(p["title"], p["title"])
            if key not in files or "imageinfo" not in p:
                print("NÃO ACHEI:", p["title"], flush=True); continue
            cat, it, out = files[key]
            info = p["imageinfo"][0]
            out.parent.mkdir(parents=True, exist_ok=True)
            img = Image.open(io.BytesIO(get(info["thumburl"]))).convert("RGB")
            img.thumbnail((1000, 1000))
            img.save(out, "JPEG", quality=82, optimize=True, progressive=True)
            m = info.get("extmetadata", {})
            credits[f"img/{cat['id']}/{it['id']}.jpg"] = {
                "file": p["title"], "source": info["descriptionurl"],
                "author": strip(m.get("Artist", {}).get("value")),
                "license": strip(m.get("LicenseShortName", {}).get("value")),
            }
            cpath.write_text(json.dumps(credits, ensure_ascii=False, indent=1))
            print(cat["id"], it["id"], p["title"], flush=True)
            time.sleep(0.5)
        time.sleep(3)

if __name__ == "__main__":
    main(set(sys.argv[1:]))
