"""Independent Decimal/trajectory reconstruction. Never imports study.py."""
import argparse,csv,gzip,hashlib,itertools,json
from decimal import Decimal as D,localcontext
from pathlib import Path

def check(folder):
    manifest=json.loads((folder/'manifest.json').read_text())
    for name,digest in manifest.items():assert hashlib.sha256((folder/name).read_bytes()).hexdigest()==digest,name
    with localcontext() as context:
        context.prec=35
        policies=list(itertools.product(map(D,('0.05','0.5','0.95')),repeat=3))
        seen=set();counts={'exact':0,'bounded':0};near_zero=0;max_error=D(0)
        def expect(rewards,policy):
            return sum(((1-policy[0]) if branch==0 else policy[0])*((1-policy[1+branch]) if action==0 else policy[1+branch])*rewards[2*branch+action] for branch,action in itertools.product(range(2),repeat=2))
        def qs(rewards,policy):
            return [[sum(((1-policy[branch+1]) if action==0 else policy[branch+1])*rewards[2*branch+action] for action in range(2)) for branch in range(2)],list(rewards[:2]),list(rewards[2:])]
        def proposed(policy,q,qm,a,g):
            result=[]
            for state in range(3):
                weights=[((1-policy[state]) if action==0 else policy[state])*(g*(q[state][action]+a*qm[state][action])).exp() for action in range(2)]
                result.append(weights[1]/sum(weights))
            return result
        def close(stored,expected,label):
            nonlocal max_error
            error=abs(D(stored)-expected);max_error=max(max_error,error)
            assert error<=D('1e-12')*max(D(1),abs(expected)),(label,stored,str(expected),str(error))
        with gzip.open(folder/'cases.csv.gz','rt',newline='') as file:
            reader=csv.DictReader(file)
            for row in reader:
                key=row['id'];assert key not in seen;seen.add(key)
                mask,bi,mi=map(int,(row['mask'],row['base'],row['prover']))
                a,g,e=map(D,(row['alpha'],row['gamma'],row['epsilon']));code=int(row['error_code'])
                phase='bounded' if e else 'exact';counts[phase]+=1
                assert 0<=mask<16 and 0<=bi<27 and 0<=mi<27
                assert (a in (1,3) and g in map(D,('0.01','0.1','1')) and code==-1) if not e else (a==3 and g==D('.1') and e in (D('.05'),D('.2')) and 0<=code<4)
                rewards=[D(int(bit)) for bit in f'{mask:04b}'];base,mu=policies[bi],policies[mi]
                q,qm=qs(rewards,base),qs(rewards,mu);est=[list(x) for x in q]
                if e:
                    signs=list(itertools.product((-1,1),repeat=2))[code]
                    est[0]=[max(D(0),min(D(1),q[0][act]+signs[act]*e)) for act in range(2)]
                    assert all(max(D(0),est[0][act]-e)<=q[0][act]<=min(D(1),est[0][act]+e) for act in range(2))
                raw=proposed(base,est,qm,a,g);ordinary=proposed(base,q,qm,D(0),g);matched=proposed(base,q,qm,D(0),(1+a)*g)
                passed=int(row['gate_pass']);point=int(row['point_pass']);assert passed in (0,1) and point in (0,1)
                fallback=base if e else ordinary
                accepted=raw if passed else fallback;point_policy=raw if point else fallback
                for label,p in [('raw_policy',raw),('gate_policy',accepted),('point_policy',point_policy)]:
                    for state in range(3):close(row[f'{label}_{state}'],p[state],(key,label,state))
                for label,val in [('old',expect(rewards,base)),('prover_value',expect(rewards,mu)),('raw',expect(rewards,raw)),('accepted',expect(rewards,accepted)),('ordinary',expect(rewards,ordinary)),('matched_rate',expect(rewards,matched)),('optimal',max(rewards)),('point_value',expect(rewards,point_policy))]:close(row[label],val,(key,label))
                # Reconstruct robust minima using separate interval arithmetic and each recorded proposal.
                for label,widths in [('bound',(e,D(0),D(0))),('point_bound',(D(0),)*3)]:
                    margins=[]
                    for state in range(3):
                        delta=raw[state]-base[state]
                        lower=[max(D(0),est[state][act]-widths[state]) for act in range(2)]
                        upper=[min(D(1),est[state][act]+widths[state]) for act in range(2)]
                        margin=min(-delta*lower[0],-delta*upper[0])+min(delta*lower[1],delta*upper[1]);margins.append(margin)
                        close(row[f'{label}_{state}'],margin,(key,label,state))
                    flag=passed if label=='bound' else point
                    stored=[D(row[f'{label}_{state}']) for state in range(3)]
                    assert flag==int(all(v>=0 for v in stored)),(key,label,'literal decision')
                    if all(abs(v)>D('1e-12') for v in margins):assert flag==int(all(v>=0 for v in margins)),(key,label,'Decimal sign')
                    else:near_zero+=1
                if passed:assert expect(rewards,accepted)>=expect(rewards,base)-D('1e-12'),(key,'accepted return decline')
                if bi==mi and not e:
                    for actual,reference in zip(raw,matched):assert abs(actual-reference)<D('1e-30')
        assert counts=={'exact':69984,'bounded':93312},counts
        # Cohort IDs and independent summary reconstruction from checked rows.
        from collections import defaultdict
        stats=defaultdict(lambda:defaultdict(float));groups=json.loads((folder/'summary.json').read_text())
        with gzip.open(folder/'cases.csv.gz','rt',newline='') as file:
            for r in csv.DictReader(file):
                phase='bounded' if D(r['epsilon']) else 'exact';strength='weaker' if float(r['prover_value'])<float(r['old'])-1e-12 else 'stronger' if float(r['prover_value'])>float(r['old'])+1e-12 else 'equal'
                for key in (phase,f"{phase}/a{r['alpha']}/g{r['gamma']}",f'{phase}/{strength}',f"{phase}/epsilon{r['epsilon']}"):
                    s=stats[key];s['n']+=1;s['gate_accept']+=int(r['gate_pass']);s['point_accept']+=int(r['point_pass'])
                    for label,col in [('raw','raw'),('gate','accepted'),('point','point_value')]:s[label+'_decreases']+=float(r[col])<float(r['old'])-1e-12
                    for label,col in [('gate','accepted'),('raw','raw'),('ordinary','ordinary'),('matched_rate','matched_rate'),('optimal','optimal')]:s[label+'_value_sum']+=float(r[col])
                    delta=float(r['accepted'])-float(r['raw']);s['gate_minus_raw_sum']+=delta
                    for label,col in [('raw','raw'),('ordinary','ordinary'),('matched_rate','matched_rate'),('optimal','optimal')]:
                        diff=float(r['accepted'])-float(r[col]);s['vs_'+label+'_'+str(0 if diff>1e-12 else 2 if diff< -1e-12 else 1)]+=1
        assert set(stats)==set(groups)
        for key,s in stats.items():
            for field in ('n','gate_accept','point_accept','raw_decreases','gate_decreases','point_decreases'):assert s[field]==groups[key][field],(key,field)
            for field in ('gate_value_sum','raw_value_sum','ordinary_value_sum','matched_rate_value_sum','optimal_value_sum','gate_minus_raw_sum'):assert abs(s[field]-groups[key][field])<1e-8,(key,field)
            for label in ('raw','ordinary','matched_rate','optimal'):assert [int(s['vs_'+label+'_'+str(i)]) for i in range(3)]==groups[key]['gate_vs_'+label]
        return {'status':'passed','rows':len(seen),'counts':counts,'decimal_precision':35,'max_numeric_error':str(max_error),'near_zero_margin_checks':near_zero,'near_zero_policy':'literal recorded float sign checked; Decimal signs required away from 1e-12 boundary','summary_groups':len(groups),'scope':'all saved rows independently reconstructed; no model or population inference'}
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('folder',type=Path);parser.add_argument('--receipt',type=Path);args=parser.parse_args();result=check(args.folder)
    if args.receipt:args.receipt.write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result,indent=2))
