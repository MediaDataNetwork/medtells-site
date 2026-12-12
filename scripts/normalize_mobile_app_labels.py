"""Normalize visible MEDTells public-site terminology, preserving routes and code identifiers."""
import re, subprocess
from pathlib import Path
pattern=re.compile(r'(?<![\w/.-])(?:mobile\s+apps?\s*\(\s*PWAs?\s*\)|mobile\s+PWAs?\b|\bPWAs?\b)(?![\w/])',re.I)
def rename(text):
    def replacement(m):
        word=m.group()
        if not re.search(r'\bPWAs?\b',word):
            return word
        return 'Mobile APP (PWA) applications' if re.search(r'\bPWAs\b',word) else 'Mobile APP (PWA)'
    return pattern.sub(replacement,text)
# Do not edit URLs, routing attributes, JavaScript identifiers, or binary media.
attrs=re.compile(r'\b(?:href|src|id|class|data-[\w-]+|name|for|aria-controls|aria-labelledby|aria-describedby)\s*=\s*(["\x27])(?:(?!\1).)*\1',re.I)
def protected(text):
    return attrs.findall(text)
paths=[Path(p) for p in subprocess.check_output(['git','ls-files','-z']).decode().split('\0') if p]
changed=[]
for p in paths:
    if p.parts[0] in {'.github','scripts','tests','backend','docs'} or p.suffix not in {'.html','.js','.json','.webmanifest'}:
        continue
    if p.name=='sw.js':
        continue
    text=p.read_text(encoding='utf-8')
    new=rename(text)
    if new==text:
        continue
    assert [m.group() for m in attrs.finditer(text)]==[m.group() for m in attrs.finditer(new)],f'Protected HTML attribute changed: {p}'
    assert rename(new)==new,f'Non-idempotent wording: {p}'
    p.write_text(new,encoding='utf-8')
    if p.suffix=='.js':
        subprocess.run(['node','--check',str(p)],check=True)
    if p.suffix in {'.json','.webmanifest'}:
        import json
        json.loads(new)
    changed.append(p)
    print('Updated',p)
# Refresh only existing public application cache version strings, without changing scope.
for p in [Path('app/sw.js'),Path('autism-hub/sw.js'),Path('mobile-apps/sw.js'),Path('practice360/sw.js'),Path('autism-tv/news/sw.js')]:
    text=p.read_text()
    # Cache declaration uses a literal string. Do not alter any other code.
    rx=re.compile(r"((?:const|let)\s+(?:VERSION|CACHE|cacheName|CACHE_NAME)\s*=\s*['\"])([^'\"]+)(['\"])")
    def bump(m):
        return m[0] if m[2].endswith('-mobile-app-label') else m[1]+m[2]+'-mobile-app-label'+m[3]
    new,n=rx.subn(bump,text,count=1)
    if n and new!=text:
        p.write_text(new)
        subprocess.run(['node','--check',str(p)],check=True)
        changed.append(p)
        print('Refreshed cache',p)
print('Terminology update changed',len(changed),'files')
