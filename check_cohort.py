"""Check complete factorial coverage and summary extrema without the runner."""
import csv,gzip,itertools,json
from pathlib import Path

def check(folder):
    expected={(m,b,p,a,g,0,-1) for m,b,p,a,g in itertools.product(range(16),range(27),range(27),(1,3),(.01,.1,1))}
    expected|={(m,b,p,3,.1,e,s) for m,b,p,e,s in itertools.product(range(16),range(27),range(27),(.05,.2),range(4))}
    seen=set();ranges={}
    with gzip.open(folder/'cases.csv.gz','rt') as f:
        for r in csv.DictReader(f):
            key=tuple(float(r[k]) for k in ('mask','base','prover','alpha','gamma','epsilon','error_code'));assert key in expected and key not in seen,key;seen.add(key)
            m,b,p,a,g,e,s=key
            expected_id=f'{int(m):02d}-{int(b):02d}-{int(p):02d}-a{int(a)}-g{int(g) if g==1 else g}-e{0 if not e else e}-s{int(s)}'
            assert r['id']==expected_id,(r['id'],expected_id)
            phase='bounded' if e else 'exact';strength='weaker' if float(r['prover_value'])<float(r['old'])-1e-12 else 'stronger' if float(r['prover_value'])>float(r['old'])+1e-12 else 'equal'
            for group in (phase,f'{phase}/a{int(a)}/g{int(g) if g==1 else g}',f'{phase}/{strength}',f'{phase}/epsilon{0 if not e else e}'):
                delta=float(r['accepted'])-float(r['raw']);lo,hi=ranges.get(group,(1,-1));ranges[group]=(min(lo,delta),max(hi,delta))
    assert seen==expected
    summaries=json.loads((folder/'summary.json').read_text());assert set(ranges)==set(summaries)
    for group,(lo,hi) in ranges.items():assert lo==summaries[group]['gate_minus_raw_min'] and hi==summaries[group]['gate_minus_raw_max'],group
    return {'status':'passed','factorial_cases':len(seen),'all_ids_match_parameters':True,'extrema_groups':len(ranges)}
if __name__=='__main__':
    import sys
    print(json.dumps(check(Path(sys.argv[1] if len(sys.argv)>1 else 'results')),indent=2))
