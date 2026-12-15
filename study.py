"""Exhaustive authored two-decision update study. No model dependencies."""
import argparse, csv, gzip, hashlib, io, itertools, json, math, subprocess
from pathlib import Path

GRID = (0.05, 0.5, 0.95)
POLICIES = tuple(itertools.product(GRID, repeat=3))
HEADER = ['id','mask','base','prover','alpha','gamma','epsilon','error_code','old','prover_value','raw','accepted','ordinary','matched_rate','optimal','gate_pass','point_pass','point_value'] + [f'{name}_{state}' for name in ('raw_policy','gate_policy','point_policy') for state in range(3)] + [f'{name}_{state}' for name in ('bound','point_bound') for state in range(3)]

def value(reward, p):
    left = (1-p[1])*reward[0]+p[1]*reward[1]
    right = (1-p[2])*reward[2]+p[2]*reward[3]
    return (1-p[0])*left+p[0]*right

def qvalues(reward, p):
    return (((1-p[1])*reward[0]+p[1]*reward[1], (1-p[2])*reward[2]+p[2]*reward[3]), tuple(reward[:2]), tuple(reward[2:]))

def update(p, q, qm, alpha, gamma):
    # Subtracting a state constant does not change these normalized weights.
    result=[]
    for state in range(3):
        score_difference=q[state][1]-q[state][0]+alpha*(qm[state][1]-qm[state][0])
        log_odds=math.log(p[state]/(1-p[state]))+gamma*score_difference
        result.append(1/(1+math.exp(-log_odds)))
    return tuple(result)

def bounds(old, proposed, estimated, widths):
    out=[]
    for state in range(3):
        change=proposed[state]-old[state]
        lo=[max(0, q-widths[state]) for q in estimated[state]]
        hi=[min(1, q+widths[state]) for q in estimated[state]]
        out.append(change*(lo[1]-hi[0]) if change>=0 else change*(hi[1]-lo[0]))
    return out

def case(mask, bi, mi, alpha, gamma, epsilon=0, error_code=-1):
    reward=tuple((mask>>(3-i))&1 for i in range(4))
    base, prover=POLICIES[bi],POLICIES[mi]
    q,qm=qvalues(reward,base),qvalues(reward,prover)
    estimated=list(q)
    if epsilon:
        signs=tuple(itertools.product((-1,1),repeat=2))[error_code]
        estimated[0]=tuple(min(1,max(0,q[0][a]+signs[a]*epsilon)) for a in range(2))
        assert all(max(0,estimated[0][a]-epsilon)-1e-15<=q[0][a]<=min(1,estimated[0][a]+epsilon)+1e-15 for a in range(2))
    proposed=update(base,estimated,qm,alpha,gamma)
    ordinary=update(base,q,qm,0,gamma)
    matched=update(base,q,qm,0,(1+alpha)*gamma)
    robust=bounds(base,proposed,estimated,(epsilon,0,0))
    point=bounds(base,proposed,estimated,(0,0,0))
    passed=all(x>=0 for x in robust); point_passed=all(x>=0 for x in point)
    fallback=base if epsilon else ordinary
    accepted=proposed if passed else fallback
    point_policy=proposed if point_passed else fallback
    # All-action offset and equal-prover matched-rate identities.
    for state in range(3):
        vmu=sum(((1-prover[state]),prover[state])[a]*qm[state][a] for a in range(2))
        scores=[q[state][a]+alpha*(qm[state][a]-vmu) for a in range(2)]
        weights=[((1-base[state]),base[state])[a]*math.exp(gamma*scores[a]) for a in range(2)]
        reference=weights[1]/sum(weights)
        under_base=(1-base[state])*(qm[state][0]-vmu)+base[state]*(qm[state][1]-vmu)
        centered=[((1-base[state]),base[state])[a]*math.exp(gamma*(scores[a]-alpha*under_base)) for a in range(2)]
        assert abs(centered[1]/sum(centered)-reference)<=1e-12
        assert abs(reference-update(base,q,qm,alpha,gamma)[state])<=1e-12
    if bi==mi and not epsilon:
        assert max(abs(x-y) for x,y in zip(proposed,matched))<=1e-12
    identity=f'{mask:02d}-{bi:02d}-{mi:02d}-a{alpha}-g{gamma}-e{epsilon}-s{error_code}'
    return [identity,mask,bi,mi,alpha,gamma,epsilon,error_code,value(reward,base),value(reward,prover),value(reward,proposed),value(reward,accepted),value(reward,ordinary),value(reward,matched),max(reward),int(passed),int(point_passed),value(reward,point_policy),*proposed,*accepted,*point_policy,*robust,*point]

def all_cases():
    for mask,bi,mi in itertools.product(range(16),range(27),range(27)):
        for alpha,gamma in itertools.product((1,3),(0.01,0.1,1)):
            yield case(mask,bi,mi,alpha,gamma)
        for epsilon,error in itertools.product((0.05,0.2),range(4)):
            yield case(mask,bi,mi,3,0.1,epsilon,error)

def aggregate(rows):
    groups={}
    def tally(group,r):
        g=groups.setdefault(group,{'n':0,'gate_accept':0,'point_accept':0,'raw_decreases':0,'gate_decreases':0,'point_decreases':0,'gate_vs_raw':[0,0,0],'gate_vs_ordinary':[0,0,0],'gate_vs_matched_rate':[0,0,0],'gate_vs_optimal':[0,0,0],'gate_minus_raw_sum':0.,'gate_minus_raw_min':1.,'gate_minus_raw_max':-1.,'gate_value_sum':0.,'raw_value_sum':0.,'ordinary_value_sum':0.,'matched_rate_value_sum':0.,'optimal_value_sum':0.})
        g['n']+=1;g['gate_accept']+=r[15];g['point_accept']+=r[16]
        for name,i in [('raw',10),('gate',11),('point',17)]:g[name+'_decreases']+=int(r[i]<r[8]-1e-12)
        for name,i in [('raw',10),('ordinary',12),('matched_rate',13),('optimal',14)]:
            d=r[11]-r[i];g['gate_vs_'+name][0 if d>1e-12 else 2 if d < -1e-12 else 1]+=1
        delta=r[11]-r[10];g['gate_minus_raw_sum']+=delta;g['gate_minus_raw_min']=min(g['gate_minus_raw_min'],delta);g['gate_minus_raw_max']=max(g['gate_minus_raw_max'],delta)
        for name,i in [('gate',11),('raw',10),('ordinary',12),('matched_rate',13),('optimal',14)]:g[name+'_value_sum']+=r[i]
    for r in rows:
        phase='exact' if not r[6] else 'bounded'
        strength='weaker' if r[9]<r[8]-1e-12 else 'stronger' if r[9]>r[8]+1e-12 else 'equal'
        for key in (phase, f'{phase}/a{r[4]}/g{r[5]}',f'{phase}/{strength}',f'{phase}/epsilon{r[6]}'):
            tally(key,r)
    return groups

def run(out):
    out.mkdir(parents=True,exist_ok=False)
    rows=list(all_cases());assert len(rows)==163296;assert len({r[0] for r in rows})==len(rows)
    text=io.StringIO();writer=csv.writer(text,lineterminator='\n');writer.writerow(HEADER);writer.writerows(rows)
    data=gzip.compress(text.getvalue().encode(),mtime=0)
    (out/'cases.csv.gz').write_bytes(data)
    for name,obj in [('summary.json',aggregate(rows)),('cohort.json',{'policies':POLICIES,'reward_masks':list(range(16)),'exact_rows':69984,'bounded_rows':93312,'header':HEADER,'scope':'authored finite census; no language model inference'})]:
        (out/name).write_text(json.dumps(obj,indent=2,sort_keys=True)+'\n')
    hashes={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(out.iterdir())}
    (out/'manifest.json').write_text(json.dumps(hashes,indent=2)+'\n')
    print(json.dumps({'rows':len(rows),'files':hashes},indent=2))
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--out',type=Path,required=True);run(parser.parse_args().out)
