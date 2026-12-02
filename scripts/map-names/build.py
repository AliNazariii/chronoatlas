"""Generate Persian display names without editing geographic source attributes."""
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
ATLAS = HERE.parents[1] / "public/atlas"
TARGET = ATLAS / "labels-fa.json"


def vocabulary():
    names = set()
    for path in [ATLAS / "intervals.geojson", *sorted((ATLAS / "snapshots").glob("*.geojson"))]:
        if ".detail." in path.name:
            continue
        for feature in json.loads(path.read_text())["features"]:
            p = feature["properties"]
            names.update(p[k] for k in ("name", "capital", "subject", "partOf", "control", "sourceType") if p.get(k))
    for entity in json.loads((ATLAS / "entities.json").read_text()):
        names.update([entity["name"], *entity.get("aliases", [])])
    return names


def reviewed():
    result = {}
    for line in (HERE / "reviewed.tsv").read_text().splitlines():
        terms, value = line.split("\t")
        for term in terms.split("|"):
            key = term.casefold()
            if key in result and result[key] != value:
                raise ValueError(f"Conflicting Persian spellings for {term}")
            result[key] = value
    return result


MANUAL = reviewed()
AUDIT = json.loads((ATLAS / "name-review.json").read_text())
WIKIDATA = {k.casefold(): v["fa"] for k, v in json.loads((HERE / "wikidata.json").read_text())["labels"].items()}
DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
LETTERS = {"a":"ا","b":"ب","c":"ک","d":"د","e":"ِ","f":"ف","g":"گ","h":"ه","i":"ی",
           "j":"ج","k":"ک","l":"ل","m":"م","n":"ن","o":"و","p":"پ","q":"ک","r":"ر",
           "s":"س","t":"ت","u":"و","v":"و","w":"و","x":"کس","y":"ی","z":"ز"}
INITIAL = {"a":"اَ","e":"اِ","i":"ای","o":"اُ","u":"او"}
DIGRAPHS = {"sch":"ش","tsh":"چ","tch":"چ","sh":"ش","ch":"چ","zh":"ژ","kh":"خ","gh":"غ","dh":"د",
            "th":"ت","ph":"ف","ng":"نگ","ts":"تس","qu":"کو","ck":"ک","dg":"ج",
            "ee":"ی","oo":"و","ou":"او","au":"او","ai":"ای","ay":"ای","ei":"ی","ie":"ی","aa":"ا"}
SPECIAL = str.maketrans({"ł":"l","đ":"d","ð":"d","þ":"th","æ":"ae","œ":"oe","ø":"o","ŋ":"ng",
                         "ɨ":"i","ʉ":"u","ɬ":"l","ı":"i","ʷ":"w","ʰ":"h","ß":"ss","β":"v","θ":"th","ω":"o"})
DIRECTIONS = {"northern":"شمالی","north":"شمالی","upper":"علیا","southern":"جنوبی","south":"جنوبی",
              "eastern":"شرقی","east":"شرقی","western":"غربی","west":"غربی","central":"مرکزی",
              "lower":"سفلی","northwestern":"شمال غربی","northeastern":"شمال شرقی",
              "southeastern":"جنوب شرقی","southwestern":"جنوب غربی"}
CATEGORIES = {"first nation":"ملت نخستین","nation":"ملت","tribes":"قبایل","tribe":"قبیلهٔ",
              "empire":"امپراتوری","kingdom":"پادشاهی","kingdoms":"پادشاهی‌های","culture":"فرهنگ",
              "cultures":"فرهنگ‌های","confederacy":"اتحادیهٔ","confederation":"اتحادیهٔ",
              "settlements":"سکونتگاه‌های","state":"دولت","states":"دولت‌های","emirate":"امارت",
              "duchy":"دوک‌نشین","principalities":"امیرنشین‌های","reservation":"قلمرو",
              "district":"ناحیهٔ","society":"جامعهٔ","bay":"خلیج","territory":"قلمرو","people":"قوم",
              "language":"زبان","islands":"جزایر","island":"جزیرهٔ","city":"شهر","khanate":"خانات",
              "khaganate":"خاقانات","sultanate":"سلطنت","caliphate":"خلافت","dynasty":"دودمان"}


def latinize(word):
    expanded = unicodedata.normalize("NFKD", word.casefold()).translate(SPECIAL)
    return "".join(ch for ch in expanded if "a" <= ch <= "z")


def transliterate(word):
    if word.isdigit():
        return word.translate(DIGITS)
    latin = latinize(word)
    result = []
    pos = 0
    while pos < len(latin):
        for digraph, persian in DIGRAPHS.items():
            if latin.startswith(digraph, pos):
                result.append("آ" if pos == 0 and digraph == "aa" else persian)
                pos += len(digraph)
                break
        else:
            c = latin[pos]
            if pos == 0 and c in INITIAL:
                result.append(INITIAL[c])
            elif c == "e" and pos == len(latin)-1:
                result.append("ه")
            elif c == "c" and latin[pos+1:pos+2] in {"i","e","y"}:
                result.append("س")
            elif pos == 0 or c != latin[pos-1] or c in "aeiou":
                result.append(LETTERS[c])
            pos += 1
    return "".join(result)


def render(name):
    key = name.strip().casefold()
    if not key:
        return ""
    if key in MANUAL:
        return MANUAL[key]
    if key in WIKIDATA:
        return WIKIDATA[key]
    if key in DIRECTIONS:
        return DIRECTIONS[key]
    if key in CATEGORIES:
        return CATEGORIES[key]
    if key in ("and","&"):
        return "و"
    if key == "the":
        return ""
    if "(" in key:
        head, tail = name.split("(", 1)
        if ")" in tail:
            inside, rest = tail.rsplit(")", 1)
            label = render(head)
            alias = render(inside)
            if alias and alias != label:
                label = f"{label} ({alias})" if label else alias
            return " ".join(x for x in (label, render(rest)) if x)
    if "/" in key:
        return " / ".join(dict.fromkeys(val for s in name.split("/") if (val := render(s))))
    if " and " in key or " & " in key:
        return " و ".join(render(s) for s in re.split(r"\s+(?:and|&)\s+", name, flags=re.I))
    if " of " in key:
        first, second = re.split(r"\s+of\s+", name, maxsplit=1, flags=re.I)
        return (render(first) + " " + render(second)).strip()
    for direction, persian in DIRECTIONS.items():
        if key.startswith(direction + " "):
            return (render(name[len(direction)+1:]) + " " + persian).strip()
    for suffix, category in CATEGORIES.items():
        if key.endswith(" " + suffix):
            return (category + " " + render(name[:-len(suffix)-1])).strip()
    if "," in name:
        return "، ".join(render(s.strip()) for s in name.split(",") if s.strip())
    if "-" in key or "–" in key:
        return "–".join(render(s) for s in re.split(r"[-–]", name) if s.strip())
    words = name.split()
    if len(words) > 1:
        return " ".join(filter(None, (render(s) for s in words)))
    return transliterate(name)


def generate():
    data = {}
    methods = Counter()
    for name in sorted(vocabulary()):
        key = name.strip().casefold()
        method = "editorial" if key in MANUAL else "wikidata" if key in WIKIDATA else "transcription"
        # Reviewed whole labels never change the reading of a word in another name.
        decision = AUDIT.get(name, {})
        if decision.get("status") == "sourced":
            method = "sourced"
            fa = decision["fa"]
        else:
            fa = " ".join(render(name).split()).strip("– ")
        if not fa or any(ch.isalpha() and "ARABIC" not in unicodedata.name(ch, "") for ch in fa) or re.search(r"[0-9]", fa) or not re.search(r"[\u0600-\u06ff]", fa):
            raise ValueError(f"No usable Persian label for {name!r}: {fa!r}")
        data[name] = fa
        methods[method] += 1
    return data, methods


if __name__ == "__main__":
    labels, methods = generate()
    payload = json.dumps(labels, ensure_ascii=False, sort_keys=True, separators=(",",":")) + "\n"
    if "--check" in sys.argv:
        assert TARGET.read_text() == payload, "Map labels are incomplete or stale"
        assert labels["Roman Empire"] == "امپراتوری روم" and labels["Iran (Persia)"] == "ایران (پارس)"
        assert labels["Miller"] != "آسیابان" and labels["Male"] == "ماله"
    else:
        TARGET.write_text(payload)
    print(f"{len(labels)} source labels: {dict(methods)}")
