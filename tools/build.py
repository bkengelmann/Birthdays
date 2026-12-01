# Builds site/index.html from template.html + handoff.md tables.
import re, json, pathlib
here = pathlib.Path(__file__).parent
M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
data = {}
for line in (here/'handoff.md').read_text().splitlines():
    m = re.match(r'\|\s*([A-Z][a-z]{2}) (\d+)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$', line)
    if not m or m.group(1) not in M: continue
    mo, d, name, hook = m.groups()
    k = f"{M.index(mo)+1:02d}-{int(d):02d}"
    if 'OPEN' in name:
        data[k] = {"n": "", "h": "", "open": True,
                   "alt": ["Adolf Hitler", "Andy Serkis (Gollum)", "Carmen Electra", "Ryan O'Neal", "Joey Lawrence"]}
        continue
    e = {"n": name.replace('**',''), "h": hook}
    data[k] = e
# fixes and notes
data["03-03"]["h"] = "Brunette, action star, Justin Timberlake's wife"
data["02-29"]["h"] = "Gravelly rapper"
data["02-29"]["note"] = "Rare leap-day pick. Swap candidates: Tony Robbins, Dinah Shore."
data["04-30"]["note"] = "Willie celebrates both Apr 29 and Apr 30."
assert len(data) == 31+29+31+30+31+30+31+31+30+31+30+31, len(data)
html = (here/'template.html').read_text().replace('__DATA__', json.dumps(data, ensure_ascii=False, separators=(',',':')))
(here.parent/'index.html' if (here.parent/'manifest.webmanifest').exists() and not (here/'site').exists() else here/'site'/'index.html').write_text(html)
print(len(data), 'dates;', sum(1 for v in data.values() if v['n']), 'filled')
