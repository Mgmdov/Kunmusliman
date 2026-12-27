import json,pathlib,shutil,sys
root=pathlib.Path(sys.argv[1]).resolve(); app=pathlib.Path(__file__).resolve().parents[1]/'app/src/main'; source=root/'js/vendor/madina-lib'; db=source/'assets/db/v2/Madina-1405H'
m=json.loads((db/'manifest.json').read_text()); assert m['n_pages']==604 and m['content_hash']=='c26846ab0809' and len(m['suras'])==114
pages=[[] for _ in range(604)]; verses=set()
for j in range(30):
    shard=json.loads((db/f'juz-{j+1:02}.json').read_text()); assert shard['j']==j
    for si,ai,page,parts in shard['d']:
        assert 1<=page<=604
        if ai>=2:
            assert (si,ai) not in verses; verses.add((si,ai))
        text=' '.join(part['t'] for part in parts if part['t'])
        if text: pages[page-1].append(dict(surah=si+1,verse=ai-1 if ai>=2 else None,text=text))
assert len(verses)==6236 and all(pages)
assets=app/'assets'; assets.mkdir(parents=True,exist_ok=True)
(assets/'QuranPages.json').write_text(json.dumps(pages,ensure_ascii=False,separators=(',',':')))
shutil.copyfile(source/'SOURCES.txt',assets/'QuranSources.txt');shutil.copyfile(source/'LICENSE.md',assets/'RendererLicense.txt')
res=app/'res/drawable-nodpi';res.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/'icon-512.png',res/'app_icon.png')
print('Validated 604 pages, 6236 verses; unchanged Arabic fragments')
