"""Find bilingual encyclopedia entries for the frozen review cohort (read-only APIs)."""
import argparse
import json
import re
import time
import unicodedata
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

WIKIJOO = "https://wikijoo.ir/api.php"
ENWIKI = "https://en.wikipedia.org/w/api.php"
HEADERS = {"User-Agent": "ChronoAtlas/1.1 (https://github.com/AliNazariii/chronoatlas)"}


def api(endpoint, **params):
    url = endpoint + "?" + urlencode(dict(action="query", format="json", formatversion=2, **params))
    for attempt in range(4):
        try:
            with urlopen(Request(url, headers=HEADERS), timeout=35) as response:
                data = json.load(response)
            if "query" not in data:
                raise RuntimeError(str(data.get("error", data))[:200])
            time.sleep(0.10)
            return data["query"]
        except (OSError, RuntimeError) as err:
            if attempt == 3:
                raise
            print(f"retry {endpoint}: {err}", flush=True)
            time.sleep(2 ** attempt)


def spelling_forms(name):
    """Parenthetical endonyms and alternative spellings are leads, never automatic matches."""
    forms = {name}
    forms.update(p.strip(" :") for p in re.split(r"[()/]", name) if p.strip(" :"))
    for s in list(forms):
        s = s.replace("’", "'")
        ascii_form = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
        forms.update((s, ascii_form))
    return {f.strip() for f in forms if len(f.strip()) >= 2}


def save(path, data):
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False) + "\n")
    temporary.replace(path)


def persian_titles(english, cache):
    if cache.exists():
        return json.loads(cache.read_text())
    ids = sorted({str(page["pageid"]) for page in english.values() if page})
    links = {}
    for start in range(0, len(ids), 40):
        pages = api(ENWIKI, pageids="|".join(ids[start:start + 40]),
                    prop="langlinks", lllang="fa", lllimit="max")["pages"]
        for page in pages:
            if page.get("langlinks"):
                links[page["title"]] = page["langlinks"][0]["title"]
    save(cache, links)
    return links


def fetch_titles(endpoint, titles, cache, *, content=False):
    found = json.loads(cache.read_text()) if cache.exists() else {}
    todo = sorted(titles - found.keys())
    for i in range(0, len(todo), 35):
        batch = todo[i:i+35]
        params = dict(prop="revisions", rvprop="ids|content", rvslots="main") if content else dict(prop="pageprops", ppprop="disambiguation")
        query = api(endpoint, titles="|".join(batch), redirects=1, **params)
        paths = {v["from"]: v["to"] for key in ("normalized","redirects") for v in query.get(key, [])}
        pages = {v["title"]: v for v in query["pages"]}
        for term in batch:
            target = term
            visited = set()
            while target in paths and target not in visited:
                visited.add(target)
                target = paths[target]
            page = pages.get(target, {})
            found[term] = page if "pageid" in page and "disambiguation" not in page.get("pageprops", {}) else None
        save(cache, found)
    return found


def discover(roster, cache_dir):
    variants = {name: spelling_forms(name) for name in roster}
    terms = set().union(*variants.values())
    en = fetch_titles(ENWIKI, terms | {s+" people" for s in terms}, cache_dir/"english.json")
    linked = persian_titles(en, cache_dir / "fa-links.json")
    persian = {}
    for name, forms in variants.items():
        persian[name] = set()
        for term in list(forms):
            for lookup in [term, term+" people"]:
                if page := en.get(lookup):
                    canonical = page["title"]
                    if canonical in linked:
                        persian[name].add(linked[canonical])
                    forms.update((canonical, re.sub(r" people$| \([^()]+\)$", "", canonical)))
    save(cache_dir / "persian-leads.json", {name: sorted(titles) for name, titles in persian.items()})
    entries = fetch_titles(WIKIJOO, set().union(*variants.values()), cache_dir/"entries.json", content=True)
    results = {}
    for name, forms in variants.items():
        results[name] = {str(e["pageid"]): e["title"] for t in sorted(forms) if (e := entries.get(t))}
    (cache_dir/"matches.json").write_text(json.dumps(results, ensure_ascii=False, indent=2)+"\n")
    print(f"{len(roster)} names screened; {sum(bool(v) for v in results.values())} with candidate entries")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("roster", type=Path, help="review JSON keyed by source name, or list of names")
    parser.add_argument("cache_dir", type=Path)
    args = parser.parse_args()
    args.cache_dir.mkdir(parents=True, exist_ok=True)
    discover(json.loads(args.roster.read_text()), args.cache_dir)
