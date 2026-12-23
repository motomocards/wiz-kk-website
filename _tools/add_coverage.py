#!/usr/bin/env python3
"""Add media-coverage entries to /news-release/ and each app's release page.

Usage: python3 _tools/add_coverage.py new.json
new.json: [{"date": "2026-12-19", "media": "AppBank", "title": "...",
            "url": "https://...", "app": "ridefuel"}, ...]
app is one of: ridefuel, bike-life, sakiyomi-navi, intercom-navi, motomo, garage-drop

- URLs already on a page are skipped (http/https, trailing slash, query
  tracking params and #fragment are ignored when comparing).
- Lists are kept newest first. Prints what was added.
"""
import html, json, re, sys
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl, urlencode

ROOT = Path(__file__).resolve().parent.parent
APPS = {
    "ridefuel": "RideFuel",
    "bike-life": "BIKE LIFE",
    "sakiyomi-navi": "先読みナビ",
    "intercom-navi": "インカム接続ナビ",
    "motomo": "motomo",
    "garage-drop": "Garage Drop",
}


def norm(url):
    u = urlsplit(html.unescape(url).strip())
    q = [(k, v) for k, v in parse_qsl(u.query) if not k.lower().startswith(("utm_", "fbclid", "gclid"))]
    path = u.path.rstrip("/") or "/"
    return f"{u.netloc.lower().removeprefix('www.')}{path}?{urlencode(q)}"


def jdate(d):
    y, m, dd = d.split("-")
    return f"{int(y)}年{int(m)}月{int(dd)}日"


def esc(s):
    return html.escape(s, quote=True)


def index_li(e):
    return (f'<li><div class="m"><time datetime="{e["date"]}">{jdate(e["date"])}</time><b>{esc(e["media"])}</b></div>'
            f'<a href="{esc(e["url"])}" target="_blank" rel="noopener">{esc(e["title"])}</a>'
            f'<a class="app" href="/news-release/{e["app"]}/">関連リリース：{APPS[e["app"]]}</a></li>')


def app_li(e):
    return (f'<li>{jdate(e["date"])} {esc(e["media"])}「<a href="{esc(e["url"])}" target="_blank" rel="noopener">'
            f'{esc(e["title"])}</a>」</li>')


def date_of_li(li):
    m = re.search(r'datetime="(\d{4}-\d{2}-\d{2})"', li)
    if m:
        return m.group(1)
    m = re.search(r"(\d{4})年(\d{1,2})月(\d{1,2})日", li)
    return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}" if m else "0000-00-00"


def merge(text, ul_start, new_entries, make_li):
    """ul_start: index of the '<ul...>' tag of the list to merge into."""
    open_end = text.index(">", ul_start) + 1
    close = text.index("</ul>", open_end)
    body = text[open_end:close]
    items = re.findall(r"<li>.*?</li>", body, flags=re.S)
    seen = {norm(h) for li in items for h in re.findall(r'href="(https?://[^"]+)"', li)}
    added = []
    for e in new_entries:
        if norm(e["url"]) in seen:
            continue
        seen.add(norm(e["url"]))
        items.append(make_li(e))
        added.append(e)
    if not added:
        return text, []
    # stable sort, newest first; new entries go before existing ones of the same date
    order = {id(li): i for i, li in enumerate(items)}
    new_set = {make_li(e) for e in added}
    items.sort(key=lambda li: (date_of_li(li), li in new_set, -order[id(li)]), reverse=True)
    return text[:open_end] + "\n" + "\n".join(items) + "\n" + text[close:], added


def main():
    entries = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    for e in entries:
        assert e["app"] in APPS, e
        assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", e["date"]), e
        assert e["url"].startswith(("http://", "https://")), e
    # dedupe within the input itself
    uniq, s = [], set()
    for e in entries:
        if norm(e["url"]) not in s:
            s.add(norm(e["url"]))
            uniq.append(e)

    total = 0
    idx = ROOT / "news-release/index.html"
    t = idx.read_text(encoding="utf-8")
    t, added = merge(t, t.index('<ul class="coverage">'), uniq, index_li)
    idx.write_text(t, encoding="utf-8")
    for e in added:
        print(f"[index] {e['date']} {e['media']} {e['url']}")
    total += len(added)

    for app in APPS:
        mine = [e for e in uniq if e["app"] == app]
        if not mine:
            continue
        p = ROOT / f"news-release/{app}/index.html"
        t = p.read_text(encoding="utf-8")
        h = t.find("<h2>掲載実績</h2>")
        if h < 0:
            # create the section just before the contact box
            anchor = t.index('<div class="contact">')
            t = t[:anchor] + "<h2>掲載実績</h2>\n<ul>\n</ul>\n\n" + t[anchor:]
            h = t.find("<h2>掲載実績</h2>")
        t, added = merge(t, t.index("<ul>", h), mine, app_li)
        p.write_text(t, encoding="utf-8")
        for e in added:
            print(f"[{app}] {e['date']} {e['media']} {e['url']}")
        total += len(added)
    print(f"added {total} line(s)")


if __name__ == "__main__":
    main()
