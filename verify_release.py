"""Verify immutable study files and the current website projection."""
import hashlib,json
from pathlib import Path
for record in ('SCIENTIFIC_SEAL.json','WEBSITE_RELEASE.json'):
    entries=json.loads(Path(record).read_text())
    for name,digest in entries.items():
        assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest,(record,name)
study=json.loads(Path('site/study.json').read_text())
assert study['summary']==json.loads(Path('results/summary.json').read_text())
assert study['examples']==json.loads(Path('examples.json').read_text())
assert len(list(Path('site').iterdir()))==6
print('Study seals, six-file website and full summary/example projection match.')
