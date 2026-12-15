export const grid=[0.05,0.5,0.95];
export const policies=grid.flatMap(a=>grid.flatMap(b=>grid.map(c=>[a,b,c])));
export function values(r,p){return [[(1-p[1])*r[0]+p[1]*r[1],(1-p[2])*r[2]+p[2]*r[3]],r.slice(0,2),r.slice(2)];}
export function expected(r,p){const q=values(r,p);return (1-p[0])*q[0][0]+p[0]*q[0][1];}
export function update(p,q,qm,alpha,gamma){return p.map((prob,s)=>{if(prob===0||prob===1)return prob;const d=q[s][1]-q[s][0]+alpha*(qm[s][1]-qm[s][0]);return 1/(1+Math.exp(-(Math.log(prob/(1-prob))+gamma*d)));});}
export function bounds(old,proposal,q,width){return old.map((v,s)=>{const change=proposal[s]-v;const lo=q[s].map(x=>Math.max(0,x-width[s]));const hi=q[s].map(x=>Math.min(1,x+width[s]));return change>=0?change*(lo[1]-hi[0]):change*(hi[1]-lo[0]);});}
export function inspect(input){
 const {reward,base,prover,alpha,gamma,epsilon,errorCode}=input;
 if(![reward,base,prover].every(Array.isArray)||reward.length!==4||base.length!==3||prover.length!==3)throw Error('Supply four rewards and three probabilities per policy.');
 if(![...reward,...base,...prover,alpha,gamma,epsilon,errorCode].every(Number.isFinite))throw Error('Complete every numeric field.');
 if([...reward,...base,...prover].some(x=>x<0||x>1)||alpha<0||alpha>10||gamma<=0||gamma>5||epsilon<0||epsilon>1||!Number.isInteger(errorCode)||errorCode<0||errorCode>3)throw Error('Probabilities and bounds must be 0–1; weight 0–10; rate above 0 and at most 5.');
 const q=values(reward,base),qm=values(reward,prover),estimated=q.map(row=>[...row]);
 if(epsilon){const signs=[[-1,-1],[-1,1],[1,-1],[1,1]][errorCode];estimated[0]=q[0].map((v,a)=>Math.min(1,Math.max(0,v+signs[a]*epsilon)));}
 const raw=update(base,estimated,qm,alpha,gamma),ordinary=update(base,q,qm,0,gamma),matched=update(base,q,qm,0,(1+alpha)*gamma);
 const margin=bounds(base,raw,estimated,[epsilon,0,0]),pointMargin=bounds(base,raw,estimated,[0,0,0]);
 const pass=margin.every(v=>v>=0),pointPass=pointMargin.every(v=>v>=0),fallback=epsilon?base:ordinary;
 const accepted=pass?raw:fallback,point=pointPass?raw:fallback;
 return {q,qm,estimated,raw,ordinary,matched,accepted,point,margin,pointMargin,pass,pointPass,oldValue:expected(reward,base),proverValue:expected(reward,prover),rawValue:expected(reward,raw),acceptedValue:expected(reward,accepted),ordinaryValue:expected(reward,ordinary),matchedValue:expected(reward,matched),pointValue:expected(reward,point),optimal:Math.max(...reward),scope:'Two-decision authored tree; known or constructed Q bounds; no LLM or empirical guarantee.'};
}
