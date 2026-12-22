"""Verify locally mirrored product photos by slug, option and gallery position."""
from pathlib import Path
from json import loads
from urllib.parse import urlsplit
import sys
root=Path('gallery')
manifest=loads(Path('earrings.json').read_text())
catalog={p['slug']:p for p in loads(Path('catalog.json').read_text())}
expected={}
for key, groups in manifest.items():
    p=catalog[key]
    assert list(groups)==(p['options'] or [''])
    for j, urls in enumerate(groups.values()):
        for k, url in enumerate(urls):
            ext=Path(urlsplit(url).path).suffix
            assert ext=='.'+p['photoSets'][j][k]
            stem=f'{key}-{j}-{k}'
            expected[root/(stem+ext)]=b'\xff\xd8' if ext=='.jpg' else b'\x89PNG'
            if k<2:
                expected[root/(stem+'.webp')]=b'RIFF'
missing=[]
for f, magic in expected.items():
    if not f.is_file() or f.stat().st_size<100:
        missing.append(f)
        continue
    with f.open('rb') as h:
        header=h.read(4)
        # The CDN serves JPEG bytes for some .png paths. Check the actual signature.
        if magic==b'\x89PNG' and header.startswith(b'\xff\xd8'):
            magic=b'\xff\xd8'
        if not header.startswith(magic):
            missing.append(f)
        elif magic==b'\xff\xd8':
            h.seek(-2,2)
            if h.read()!=b'\xff\xd9':
                missing.append(f)
print(len(expected)-len(missing),'of',len(expected),'gallery files verified')
if missing:
    print(missing[:10])
    sys.exit(1)
