import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {inspect,policies} from './site/math.mjs';
const text=gunzipSync(readFileSync('results/cases.csv.gz')).toString().trim().split('\n');const header=text.shift().split(',');let n=0,maxError=0,roundingDecisionDifferences=0,checked=0;
for(const line of text){const fields=line.split(',');const row=Object.fromEntries(header.map((k,i)=>[k,i===0?fields[i]:Number(fields[i])]));const reward=Array.from({length:4},(_,i)=>(row.mask>>(3-i))&1);const got=inspect({reward,base:policies[row.base],prover:policies[row.prover],alpha:row.alpha,gamma:row.gamma,epsilon:row.epsilon,errorCode:Math.max(0,row.error_code)});
 for(const [name,value] of Object.entries({old:got.oldValue,prover_value:got.proverValue,raw:got.rawValue,ordinary:got.ordinaryValue,matched_rate:got.matchedValue,optimal:got.optimal})){const e=Math.abs(row[name]-value);maxError=Math.max(maxError,e);checked++;if(e>1e-12)throw Error(`${row.id}/${name}: ${e}`);}
 for(let s=0;s<3;s++){for(const [name,v] of [['raw_policy',got.raw[s]],['bound',got.margin[s]],['point_bound',got.pointMargin[s]],['gate_policy',got.accepted[s]],['point_policy',got.point[s]]]){const e=Math.abs(row[name+'_'+s]-v);maxError=Math.max(maxError,e);checked++;if(e>1e-12)throw Error(`${row.id}/${name}/${s}`);}}
 const changed=Number(got.pass)!==row.gate_pass||Number(got.pointPass)!==row.point_pass;
 if(changed){if(![...got.margin,...got.pointMargin].some(x=>Math.abs(x)<=1e-12))throw Error('Decision disagreement away from zero');roundingDecisionDifferences++;}else for(const [name,value] of Object.entries({accepted:got.acceptedValue,point_value:got.pointValue})){if(Math.abs(row[name]-value)>1e-12)throw Error(`${row.id}/${name}`);checked++;}
 n++;
}
if(n!==163296)throw Error('Cohort mismatch');let invalid=0;for(const patch of [{base:[NaN,.5,.5]},{alpha:-1},{gamma:0},{epsilon:2},{reward:[]},{prover:[.2,.3]},{errorCode:9}]){try{inspect({reward:[0,1,1,0],base:[.5,.5,.5],prover:[.5,.5,.5],alpha:1,gamma:.1,epsilon:0,errorCode:0,...patch});}catch{invalid++;}}
if(invalid!==7)throw Error('Input guards failed');const receipt={rows:n,numericFieldsChecked:checked,maxError,roundingDecisionDifferences,invalidInputsRejected:invalid,scope:'All saved case inputs, three policy vectors, return values and per-state margins checked. Literal gate decision differences are explicitly counted; saved census statistics remain source-of-truth.'};writeFileSync('browser-math-validation.json',JSON.stringify(receipt,null,2)+'\n');console.log(receipt);
