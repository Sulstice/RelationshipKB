"""Turn candidates into lessons with short imperative titles, and keep only distinct ideas."""
import sys, re, json, collections
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / ".github"))
import memory as M
cand, out, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
POS = r"(?:it'?s|it is) (?:good|important|healthy|kind|okay|ok|fine|reasonable|right|nice|polite|respectful|considerate|wise|smart|best|helpful|caring|loving|admirable|encouraged|acceptable|alright|all right) (?:to|for you to)|you should(?: always| try to| be able to)?|you ought to|you need to|you must|it'?s expected (?:that you(?:'ll| will)?|that you should|for you to|to)|it is expected (?:that you(?: will| should)?|for you to|to)"
NEG = r"(?:it'?s|it is) (?:wrong|bad|rude|mean|unkind|hurtful|selfish|inappropriate|not okay|not ok|unfair|disrespectful|frowned upon|not good|toxic|cruel|unhealthy|manipulative|controlling|dishonest|immoral) (?:to|for you to)|you shouldn't(?: ever)?|you should not(?: ever)?|you should never|never"
def title(text):
    t = text.rstrip(".!?")
    m = re.match(rf"^(?:{NEG})\s+(.*)$", t, re.I)
    if m:
        rest = m.group(1)
        if rest.lower().startswith("not "): return None
        s = "Don't " + rest
    else:
        m = re.match(rf"^(?:{POS})\s+(.*)$", t, re.I)
        if not m: return None
        s = m.group(1)
        if s.lower().startswith(("be able to ",)): s = s[11:]
        s = s[:1].upper() + s[1:]
    if re.match(r"^(?:you|they|people|a |an |the )", s, re.I): return None  # not an imperative
    if len(s.split()) > 8 or len(s) > 80: return None
    return s
FRAME = set("it its it's is s good bad wrong rude important expected should shouldn't not you your to a an the be in with of and for that when if are okay ok always never partner partners significant other others relationship relationships romantic someone their them they who than t don do".split())
def content(text):
    return {w for w in M.tokenize(text) if w not in FRAME and len(w) > 2}
items = json.load(open(cand))
kept, sets, topics = [], [], collections.Counter()
for x in items:
    t = title(x["text"])
    if not t: continue
    m = {"title": t, "text": x["text"]}
    if M.problems(m) or M.cautions(m): continue
    c = content(x["text"])
    if len(c) < 2: continue
    if any(len(c & s) / len(c | s) >= 0.4 for s in sets): continue
    head = sorted(c)[0]
    kept.append(m); sets.append(c)
print("distinct", len(kept))
json.dump(kept[:N], open(out, "w"), indent=1)
