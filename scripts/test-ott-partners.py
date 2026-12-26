from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, parse_qs
import json

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / 'tv/partners/index.html'

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.strict = path == PAGE
        self.ids = set()
        self.links = []
        self.images = []
        self.feed(path.read_text())
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            if self.strict:
                assert a['id'] not in self.ids, f'Duplicate id: {a["id"]}'
            self.ids.add(a['id'])
        if tag == 'a' and 'href' in a:
            self.links.append(a['href'])
        if tag == 'img':
            if self.strict:
                assert a.get('alt'), 'Each new image needs alternative text'
                self.images.append(a['src'])

p = Page(PAGE)
for link in p.links:
    u = urlparse(link)
    if u.scheme == 'mailto':
        assert u.path == 'team@medtells.com'
        assert 'subject' in parse_qs(u.query)
    elif u.scheme == 'tel':
        assert u.path == '+18332633835'
    elif not u.scheme and not u.netloc:
        target = (ROOT / u.path.lstrip('/')) if u.path else PAGE
        if target.is_dir():
            target /= 'index.html'
        assert target.is_file(), f'Broken navigation: {link}'
        if u.fragment:
            assert u.fragment in Page(target).ids, f'Missing anchor: {link}'
        program = parse_qs(u.query).get('program')
        if program:
            catalog = json.loads((ROOT / 'tv/cloud-media/catalog.json').read_text())
            assert any(x['id'] == program[0] and x['approved'] for x in catalog['programs'])
for img in p.images:
    assert (ROOT / img.lstrip('/')).is_file(), f'Missing image: {img}'
assert '/tv/partners/' in Page(ROOT / 'tv/index.html').links
assert '/tv/partners/' in Page(ROOT / 'partners/index.html').links
assert (PAGE.parent / 'partners.css').is_file()
assert 'Partner-specific branding' in PAGE.read_text()
assert 'Do not submit patient records' in PAGE.read_text()
print('OTT partner offering: navigation, approved examples, images, contact destinations and pilot disclosures passed')
