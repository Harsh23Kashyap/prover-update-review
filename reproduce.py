"""Fresh execution in a separate folder; original outcomes remain unchanged."""
import argparse,csv,gzip,json,math,subprocess,sys
from pathlib import Path

def compare(original,fresh):
    differences=0;largest=0.;rows=0
    with gzip.open(original/'cases.csv.gz','rt') as a,gzip.open(fresh/'cases.csv.gz','rt') as b:
        ra,rb=csv.DictReader(a),csv.DictReader(b)
        assert ra.fieldnames==rb.fieldnames
        from itertools import zip_longest
        for left,right in zip_longest(ra,rb):
            assert left is not None and right is not None
            assert left['id']==right['id']
            for key in left:
                if key=='id':continue
                x,y=float(left[key]),float(right[key]);assert math.isclose(x,y,rel_tol=1e-12,abs_tol=1e-12),(left['id'],key,x,y)
                if x!=y:differences+=1;largest=max(largest,abs(x-y))
            rows+=1
    assert rows==163296
    return {'status':'passed','cases':rows,'numeric_differences':differences,'max_difference':largest,'tolerance':{'abs':1e-12,'rel':1e-12},'gate_flags':'exact integers compared under same bound; differing 0/1 cannot pass'}
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--out',type=Path,required=True);args=parser.parse_args()
    subprocess.run([sys.executable,'study.py','--out',str(args.out)],check=True)
    result=compare(Path('results'),args.out)
    subprocess.run([sys.executable,'check_cohort.py',str(args.out)],check=True)
    (args.out/'comparison.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
