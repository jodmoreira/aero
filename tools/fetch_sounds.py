"""Baixa os sons do Wikimedia Commons, recorta o trecho mais forte e salva em snd/<id>.mp3.

Cada item em content.json pode ter:
  "sound_src": "File:Nome.ogg"   arquivo de som no Commons
  "sound_at": 3.5                (opcional) início do trecho, em segundos
  "sound_len": 6                 (opcional) duração do trecho, em segundos
Uso: python3 tools/fetch_sounds.py            # só os que faltam
     python3 tools/fetch_sounds.py vaca gato  # refaz estes
Precisa de ffmpeg (com libmp3lame).
"""
import array, json, pathlib, subprocess, sys, tempfile, time, urllib.parse, urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from fetch_images import get, api, strip  # mesmas regras de ritmo e User-Agent

ROOT = pathlib.Path(__file__).resolve().parent.parent
RATE = 22050

def loudest(path, length):
    """Início (s) da janela de `length` segundos com mais energia."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE),
                          "-f", "s16le", "-"], capture_output=True, check=True).stdout
    pcm = array.array("h", raw)
    step = RATE // 10
    blocks = [sum(x * x for x in pcm[i:i + step:4]) for i in range(0, len(pcm), step)]
    n = int(length * 10)
    if len(blocks) <= n:
        return 0.0, len(pcm) / RATE
    best, cur = 0, sum(blocks[:n])
    top = cur
    for i in range(1, len(blocks) - n + 1):
        cur += blocks[i + n - 1] - blocks[i - 1]
        if cur > top:
            top, best = cur, i
    return best / 10, len(pcm) / RATE

def cut(src, it, out, info, title, credits):
    length = float(it.get("sound_len", 6))
    start, total = loudest(src, length)
    if "sound_at" in it:
        start = float(it["sound_at"])
    dur = min(length, total - start)
    fade = min(0.4, dur / 4)
    out.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.2f}", "-t", f"{dur:.2f}",
                    "-i", str(src), "-ac", "1",
                    "-af", f"afade=t=in:d={fade:.2f},afade=t=out:st={dur - fade:.2f}:d={fade:.2f},"
                           "loudnorm=I=-18:TP=-2",
                    "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "64k", str(out)], check=True)
    it["sound"] = f"snd/{it['id']}.mp3"
    m = info.get("extmetadata", {})
    credits[f"snd/{it['id']}.mp3"] = {
        "file": title, "source": info["descriptionurl"],
        "author": strip(m.get("Artist", {}).get("value")),
        "license": strip(m.get("LicenseShortName", {}).get("value")),
    }
    print(it["id"], f"{start:.1f}s+{dur:.1f}s", title, credits[f"snd/{it['id']}.mp3"]["license"], flush=True)

def main(only):
    data = json.loads((ROOT / "content.json").read_text())
    cpath = ROOT / "credits.json"
    credits = json.loads(cpath.read_text()) if cpath.exists() else {}
    todo = {}
    for cat in data["categories"]:
        for it in cat["items"]:
            src = it.get("sound_src")
            if not src:
                continue
            out = ROOT / "snd" / f"{it['id']}.mp3"
            if (only and it["id"] in only) or (not only and not out.exists()):
                todo.setdefault(src.replace("_", " "), []).append((it, out))
    names = list(todo)
    for i in range(0, len(names), 40):
        ch = names[i:i + 40]
        d = api("https://commons.wikimedia.org/w/api.php", action="query", titles="|".join(ch),
                prop="imageinfo", iiprop="url|extmetadata")
        norm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
        for p in d["query"]["pages"]:
            key = norm.get(p["title"], p["title"])
            if key not in todo or "imageinfo" not in p:
                print("NÃO ACHEI:", p["title"], flush=True); continue
            info = p["imageinfo"][0]
            with tempfile.TemporaryDirectory() as tmp:
                src = pathlib.Path(tmp) / ("in" + pathlib.Path(urllib.parse.urlparse(info["url"]).path).suffix)
                src.write_bytes(get(info["url"]))
                for it, out in todo[key]:
                    cut(src, it, out, info, p["title"], credits)
            time.sleep(1)
        time.sleep(3)
    for cat in data["categories"]:  # "sound" só para quem tem arquivo pronto
        for it in cat["items"]:
            f = f"snd/{it['id']}.mp3"
            if it.get("sound_src") and (ROOT / f).exists():
                it["sound"] = f
            else:
                it.pop("sound", None); credits.pop(f, None)
    (ROOT / "content.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    cpath.write_text(json.dumps(credits, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    main(set(sys.argv[1:]))
