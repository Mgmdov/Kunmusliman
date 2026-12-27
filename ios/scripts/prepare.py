#!/usr/bin/env python3
import json, pathlib, shutil, sys
root=pathlib.Path(sys.argv[1]).resolve(); ios=pathlib.Path(__file__).resolve().parents[1]
source=root/'js/vendor/madina-lib'; db=source/'assets/db/v2/Madina-1405H'
manifest=json.loads((db/'manifest.json').read_text())
assert manifest['n_pages']==604 and manifest['content_hash']=='c26846ab0809' and len(manifest['suras'])==114
pages=[[] for _ in range(604)]; verses=set()
for j in range(30):
    shard=json.loads((db/f'juz-{j+1:02}.json').read_text()); assert shard['j']==j
    for si, ai, page, parts in shard['d']:
        assert 1<=page<=604
        if ai>=2:
            assert (si,ai) not in verses; verses.add((si,ai))
        # Preserve text verbatim, separate original layout fragments only by a space.
        text=' '.join(part['t'] for part in parts if part['t'])
        if text: pages[page-1].append(dict(surah=si+1, verse=ai-1 if ai>=2 else None,text=text))
assert len(verses)==6236 and all(pages)
resources=ios/'App/Resources'; resources.mkdir(exist_ok=True)
(resources/'QuranPages.json').write_text(json.dumps(pages,ensure_ascii=False,separators=(',',':')))
shutil.copyfile(source/'SOURCES.txt',resources/'QuranSources.txt');shutil.copyfile(source/'LICENSE.md',resources/'RendererLicense.txt')
print(f'Validated {len(pages)} pages, {len(verses)} verses; unchanged Arabic fragments')
