#!/usr/bin/env python3
"""Build public/pieces.json from the lists in public/index.html.

index.html stays the default record (it is what people without JavaScript
and search engines see). The admin console stores only changes on top of
these defaults. Run this after editing the lists in index.html:

    python3 tools/build-pieces.py
"""
import html, json, os, re

ROOT = os.path.join(os.path.dirname(__file__), '..', 'public')
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
txt = lambda x: html.unescape(re.sub(r'<[^>]+>', '', x)).strip()
pieces = []

def page_desc(href):
    p = os.path.join(ROOT, href)
    if not os.path.exists(p): return ''
    m = re.search(r'<meta name="description" content="([^"]*)"', open(p, encoding='utf-8').read())
    return html.unescape(m.group(1)) if m else ''

works = re.search(r'<div class="works" id="works">(.*?)</div>\s*</section>', s, re.S).group(1)
for a in re.finditer(r'<a class="work" data-slug="([^"]+)" href="([^"]+)">(.*?)</a>', works, re.S):
    slug, href, inner = a.groups()
    im = re.search(r'width="(\d+)" height="(\d+)"', inner)
    pieces.append({'slug': slug, 't': txt(re.search(r'<span class="t">(.*?)</span>', inner).group(1)),
                   'd': page_desc(href), 'w': int(im.group(1)), 'h': int(im.group(2)),
                   'img': 'img/' + slug, 'href': href, 'status': 'available'})

def read_list(list_id, status):
    block = re.search(r'<ol class="sold-list" id="%s">(.*?)</ol>' % list_id, s, re.S).group(1)
    for li in re.finditer(r'<li ([^>]*)>(.*?)</li>', block, re.S):
        attrs = dict(re.findall(r'data-([a-z]+)="([^"]*)"', li.group(1)))
        inner = li.group(2)
        href = re.search(r'<a href="([^"]+)"', inner)
        p = {'slug': attrs['slug'], 't': txt(re.search(r'<b>(.*?)</b>', inner).group(1)),
             'd': txt(re.search(r'<p>(.*?)</p>', inner, re.S).group(1)),
             'w': int(attrs['w']), 'h': int(attrs['h']),
             'img': attrs.get('img', 'img/' + attrs['slug']), 'href': href.group(1) if href else '', 'status': status}
        for f in ('commission', 'next', 'wip'):
            if f in attrs: p[f] = True
        pieces.append(p)

read_list('sold-list', 'sold')
read_list('digital-list', 'digital')
slugs = [p['slug'] for p in pieces]
assert len(slugs) == len(set(slugs)), 'duplicate slug'
json.dump(pieces, open(os.path.join(ROOT, 'pieces.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(pieces), 'pieces:', sum(p['status'] == 'available' for p in pieces), 'available,',
      sum(p['status'] == 'sold' for p in pieces), 'sold,', sum(p['status'] == 'digital' for p in pieces), 'digital')
