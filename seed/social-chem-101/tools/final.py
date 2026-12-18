import sys, json, re
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / ".github"))
import memory as M
picked, drops, out = sys.argv[1], sys.argv[2], sys.argv[3]
D = [d for d in open(drops).read().splitlines() if d.strip()]
used, keep = set(), []
for m in json.load(open(picked)):
    hit = [d for d in D if d in m["text"]]
    if hit: used.update(hit); continue
    t = m["title"]
    t = re.sub(r"^Should ", "", t); t = t[:1].upper() + t[1:]
    m = {"title": t, "text": m["text"]}
    assert not M.problems(m), (m, M.problems(m))
    keep.append(m)
print("kept", len(keep), "unused drops:", [d for d in D if d not in used])
json.dump(keep, open(out, "w"), indent=1)
