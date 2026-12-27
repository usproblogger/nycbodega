"""Fetch NYC bodega news headlines (Google News RSS) into data/news.json.
Each item: id, title, source, link, date, and a short excerpt (the publisher's own share description, max ~300 chars) when it can be read."""
import urllib.parse, hashlib, html, time
import json, re, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'}
QUERIES = ['bodega NYC', 'bodega cat New York', 'bodega owner Bronx OR Brooklyn OR Queens', 'New York bodegas']

def get(url, data=None, headers=None, limit=None):
    req = urllib.request.Request(url, data=data, headers={**UA, **(headers or {})})
    r = urllib.request.urlopen(req, timeout=25)
    return (r.read(limit) if limit else r.read()).decode('utf8', 'ignore'), r.geturl()

def real_url(link):
    """Google News RSS links point to news.google.com; ask Google for the publisher URL."""
    aid = urllib.parse.urlparse(link).path.split('/')[-1]
    h, _ = get('https://news.google.com/articles/' + aid)
    sg = re.search(r'data-n-a-sg="([^"]+)"', h).group(1); ts = re.search(r'data-n-a-ts="([^"]+)"', h).group(1)
    req = ["Fbv4je", f'["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],"{aid}",{ts},"{sg}"]']
    body = 'f.req=' + urllib.parse.quote(json.dumps([[req]]))
    r, _ = get('https://news.google.com/_/DotsSplashUi/data/batchexecute', data=body.encode(), headers={'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'})
    return json.loads(json.loads(r.split('\n\n')[1])[0][2])[1]

def excerpt(url):
    h, _ = get(url, limit=500000)
    for p in [r'<meta[^>]+property=["\']og:description["\'][^>]+content=["\']([^"\']*)', r'<meta[^>]+content=["\']([^"\']*)["\'][^>]+property=["\']og:description',
              r'<meta[^>]+name=["\']description["\'][^>]+content=["\']([^"\']*)', r'<meta[^>]+content=["\']([^"\']*)["\'][^>]+name=["\']description']:
        m = re.search(p, h, re.I)
        if m and len(m.group(1).strip()) > 40:
            t = re.sub(r'\s+', ' ', html.unescape(m.group(1))).strip()
            return t if len(t) <= 300 else t[:297].rsplit(' ', 1)[0] + '…'
    return ''

try: old = {i.get('id'): i for i in json.load(open('data/news.json')).get('items', []) if i.get('id')}
except Exception: old = {}

seen, items = set(), []
for q in QUERIES:
    url = 'https://news.google.com/rss/search?q=' + urllib.parse.quote(q) + '&hl=en-US&gl=US&ceid=US:en'
    try: xml, _ = get(url)
    except Exception: continue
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
        items.append({'id': hashlib.md5(key.encode()).hexdigest()[:10], 'title': title, 'source': src, 'link': link, 'date': d})
items.sort(key=lambda x: x['date'], reverse=True)
items = items[:30]
got = 0
for i in items:
    o = old.get(i['id'])
    if o and o.get('url'):
        i['url'] = o['url']; i['excerpt'] = o.get('excerpt', ''); continue
    try:
        u = real_url(i['link']); i['url'] = u; i['link'] = u
        i['excerpt'] = excerpt(u); got += bool(i['excerpt'])
    except Exception as e:
        print('skip', i['title'][:50], e)
    time.sleep(1.5)
json.dump({'items': items}, open('data/news.json', 'w'), indent=1)
print(len(items), 'items,', got, 'new excerpts')
