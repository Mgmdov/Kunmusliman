import hashlib,json,pathlib,re,sys
source=pathlib.Path(sys.argv[1]); dest=pathlib.Path(sys.argv[2])
assert (dest/'index.html').is_file(), "native runtime missing bundled web app"
assert '<meta name="kun-release" content="131">' in (dest/'index.html').read_text()
manifest=json.loads((dest/'bundled-content.json').read_text())
assert manifest['webCommit']=='1447ec167a622d21a85956bb9f6a5ac69dd81253'
for path,digest in manifest['files'].items():
 f=dest/path
 assert f.is_file() and hashlib.sha256(f.read_bytes()).hexdigest()==digest, path
 assert not any(part.startswith('_') or part.lower() in {'private','secrets','credentials'} for part in pathlib.PurePosixPath(path).parts)
for name in ['js/modules/prayer-settings-v120.js','js/modules/azan.js','data/prayer-geo/regional-official.json','js/modules/prayer-regional-snapshots.js']:
 assert (dest/name).read_bytes()==(source/name).read_bytes(), name
assert not any(f.is_file() and '/images/collection-illustrations/' in str(f) and '/visible/' not in str(f) for f in dest.rglob('*'))
assert 'http://127.0.0.1' not in (dest/'index.html').read_text() # no hardcoded localhost links in the renderer
print(f'Bundle integrity: {len(manifest["files"])} file hashes; v131 prayer sources exact')
