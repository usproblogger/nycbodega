"""Fetch NYC bodega news headlines (Google News RSS) into data/news.json: title, source, link, date only."""
import urllib.parse
import json, re, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
QUERIES = ['bodega NYC', 'bodega cat New York', 'bodega owner Bronx OR Brooklyn OR Queens', 'New York bodegas']
seen, items = set(), []
for q in QUERIES:
    url = 'https://news.google.com/rss/search?q=' + urllib.parse.quote(q) + '&hl=en-US&gl=US&ceid=US:en'
    try:
        xml = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 nycbodega.com'}), timeout=30).read()
    except Exception:
        continue
    for it in ET.fromstring(xml).iter('item'):
        title = (it.findtext('title') or '').strip(); link = (it.findtext('link') or '').strip()
        src_el = it.find('source'); src = (src_el.text if src_el is not None else '').strip()
        if src and title.endswith(' - ' + src): title = title[: -len(' - ' + src)]
        if 'bodega' not in title.lower(): continue
        key = re.sub(r'[^a-z0-9]', '', title.lower())[:60]
        if key in seen or not link: continue
        seen.add(key)
        try: d = parsedate_to_datetime(it.findtext('pubDate')).strftime('%Y-%m-%d')
        except Exception: d = ''
        items.append({'title': title, 'source': src, 'link': link, 'date': d})
items.sort(key=lambda x: x['date'], reverse=True)
json.dump({'items': items[:30]}, open('data/news.json', 'w'), indent=1)
print(len(items[:30]))
