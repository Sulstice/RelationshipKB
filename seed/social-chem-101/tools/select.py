"""Pick seed lessons from Social Chemistry 101 rules of thumb (CC BY-SA 4.0)."""
import csv, sys, re, json, collections
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / ".github"))
import memory as M
csv.field_size_limit(10**8)
src, out = sys.argv[1], sys.argv[2]
KW = re.compile(r"\b(partners?|boyfriends?|girlfriends?|spouses?|husbands?|wives|wife|dating|dates?|marriages?|married|relationships?|romantic|romance|exes|ex|fianc\w*|crush\w*|break ?ups?|breaking up|cheat\w*|intima\w*|significant others?|lovers?|in love|divorc\w*|flirt\w*)\b", re.I)
# romance only: drop rules about friends' partners, weddings of others, school exams, games
OFF = re.compile(r"\b(friend'?s'? (?:partner|boyfriend|girlfriend|husband|wife|spouse)|sibling|brother|sister|parent|mom|dad|mother|father|roommate|coworker|boss|employer|teacher|student|exam|gam\w+|funeral|secretary|wedding gift|in-laws?|daughter|son|kids?|child\w*|pregnan\w*|nude|sex\w*|blowjob\w*|porn\w*|orgasm|penis|vagina|naked|kink\w*|drunk|kill|murder|weight|fat|ugly)\b", re.I)
DESCRIPTIVE = re.compile(r"^(it'?s|it is) (?:okay|ok|understandable|normal|natural|fine|acceptable|common) (?:to|for|if|when)\b.*\b(?:feel|be upset|be sad|be angry|be hurt|be mad|be jealous|be uncomfortable|be annoyed)\b", re.I)
BAD = re.compile(r"\b(women|men|girls|guys|ladies|gay|lesbian|trans\w*|religio\w*|race|racist|black|white|asian|god|church|money|rich|poor|soul-crushing|dramatic|insecure|whore|slut|bitch|crazy|stupid|dumb)\b", re.I)
GOOD_START = re.compile(r"^(you should|you shouldn't|you should not|it'?s good|it is good|it'?s wrong|it is wrong|it'?s bad|it is bad|it'?s rude|it is rude|it'?s important|it is important|it'?s kind|it is kind|it'?s expected|it is expected|partners|couples|people in relationships|spouses|it'?s healthy|it is healthy|it'?s okay to (?:say|end|take|ask|leave|set|break|tell|need|want|have)|it is okay to (?:say|end|take|ask|leave|set|break|tell|need|want|have))\b", re.I)

def clean(s):
    s = re.sub(r"\s+", " ", s).strip()
    s = s.replace(" ,", ",").replace(" .", ".").replace("\u2019", "'")
    s = re.sub(r"^It Is\b", "It is", s)
    if s and s[-1] not in ".!?": s += "."
    return s[0].upper() + s[1:]

def title_of(action):
    a = re.sub(r"\s+", " ", action).strip().rstrip(".!?,;:").strip()
    a = a.replace("\u2019", "'")
    return a[:1].upper() + a[1:]

best = {}
for r in csv.DictReader(open(src, encoding="utf-8"), delimiter="\t"):
    if r["split"] not in ("train", "dev", "test") or r["rot-bad"] != "0": continue
    if r["rot-agree"] not in ("3", "4") or r["action-agree"] not in ("3", "4"): continue
    rot = clean(r["rot"])
    if not KW.search(rot) or OFF.search(rot) or BAD.search(rot) or DESCRIPTIVE.search(rot): continue
    if not GOOD_START.search(rot): continue
    if not (7 <= len(rot.split()) <= 24): continue
    if re.search(r"[^ -~]", rot) or "  " in rot: continue
    t = title_of(r["action"] or "")
    if not t or not (2 <= len(t.split()) <= 8) or len(t) > 80 or OFF.search(t) or BAD.search(t): continue
    if re.search(r"[^ -~]", t): continue
    m = {"title": t, "text": rot}
    if M.problems(m) or M.cautions(m): continue
    score = (int(r["rot-agree"]) + int(r["action-agree"])) + (1 if "advice" in r["rot-categorization"] else 0) \
        + (1 if re.search(r"\b(partner|significant other|relationship)\b", rot, re.I) else 0) \
        + (1 if re.search(r"\b(talk|listen|honest|communicat\w*|respect|apolog\w*|boundar\w*|trust|support|compromise|ask|tell)\b", rot, re.I) else 0)
    key = M.fingerprint(rot)
    if key not in best or best[key][0] < score:
        best[key] = (score, m, r["area"])
items = sorted(best.values(), key=lambda x: (-x[0], x[1]["text"]))
print("candidates", len(items), collections.Counter(a for _, _, a in items))
# drop near copies, greedy by score
kept, vecs = [], []
for s, m, a in items:
    v = M.word_vector(m["text"])
    if any(M.similarity(v, w) >= 0.75 for w in vecs): continue
    kept.append({"score": s, "area": a, **m}); vecs.append(v)
print("after near-copy drop", len(kept))
json.dump(kept, open(out, "w"), indent=1)
