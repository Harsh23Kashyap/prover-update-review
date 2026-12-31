import {inspect,policies} from './math.mjs';
const $=id=>document.getElementById(id);const names=['Root','Left route','Right route'];
const fmt=(x,d=4)=>Number(x).toFixed(d);const count=x=>Number(x).toLocaleString('en-US');
let study=null,current=null,phase='exact',step=0,timer=null,undo=null;
const initial={reward:[0,1,0,1],base:policies[11],prover:policies[6],alpha:3,gamma:.01,epsilon:0,errorCode:0};
function inputs(){
 $('reward-inputs').innerHTML=[0,1,2,3].map(i=>`<label>Route ${i+1}<select id="r${i}" aria-label="Route ${i+1} success"><option value="0">0</option><option value="1">1</option></select></label>`).join('');
 $('policy-inputs').innerHTML=names.map((name,i)=>`<div class="policy-row"><span>${name}</span><label><span class="sr">${name} base probability</span><input id="b${i}" aria-label="${name} base probability" type="number" min="0" max="1" step="0.05"></label><label><span class="sr">${name} prover probability</span><input id="m${i}" aria-label="${name} prover probability" type="number" min="0" max="1" step="0.05"></label></div>`).join('');
}
function read(){const number=id=>$(id).value.trim()===''?NaN:Number($(id).value);return {reward:[0,1,2,3].map(i=>number('r'+i)),base:[0,1,2].map(i=>number('b'+i)),prover:[0,1,2].map(i=>number('m'+i)),alpha:number('alpha'),gamma:number('gamma'),epsilon:$('bounded').checked?number('epsilon'):0,errorCode:number('error-code')};}
function setInput(input){for(let i=0;i<4;i++)$('r'+i).value=input.reward[i];for(let i=0;i<3;i++){ $('b'+i).value=input.base[i];$('m'+i).value=input.prover[i];}$('alpha').value=input.alpha;$('gamma').value=input.gamma;$('bounded').checked=!!input.epsilon;$('epsilon').value=input.epsilon||.05;$('error-code').value=input.errorCode;$('error-controls').hidden=!input.epsilon;step=0;stop();render();}
function render(){
 $('error-controls').hidden=!$('bounded').checked;
 try{const input=read(),out=inspect(input);current={input,out};$('error').hidden=true;$('valid-result').hidden=false;$('export').disabled=false;const hold=!out.pass;
 $('verdict').textContent=hold?'Hold this proposal':'The proposal passes each state check';$('verdict').parentElement.classList.toggle('hold',hold);
 $('verdict-detail').textContent=hold?(input.epsilon?'Keep the old policy. At least one state has a negative worst-case margin.':'Use the ordinary update instead. At least one state moves against the old success values.'):'This finite check accepts the proposal. It does not establish a real-model safety guarantee.';
 const announcement = `${$('verdict').textContent}. ${$('verdict-detail').textContent}`;
 const verdictStatus = $('verdict-announcement');
 if (verdictStatus.textContent !== announcement) verdictStatus.textContent = announcement;
 $('values').innerHTML=[['Old success',out.oldValue],['Raw proposal',out.rawValue],['Checked policy',out.acceptedValue]].map(([name,v])=>`<div><span>${name}</span><b>${fmt(v)}</b></div>`).join('');
 $('margins').innerHTML=names.map((name,i)=>`<tr><td>${name}</td><td>${fmt(input.base[i])}</td><td>${fmt(out.raw[i])}</td><td>${Math.abs(out.margin[i])<1e-12?'≈ 0 (rounding scale)':fmt(out.margin[i],6)}</td><td class="${out.margin[i]>=0?'tag-pass':'tag-hold'}">${out.margin[i]>=0?'Pass':'Hold'}</td></tr>`).join('');
 $('all-controls').innerHTML=[['Unchanged policy',out.oldValue],['Raw prover-guided proposal',out.rawValue],['Checked policy',out.acceptedValue],['Point-estimate gate',out.pointValue],['Ordinary · same rate',out.ordinaryValue],['Ordinary · matched rate',out.matchedValue],['Optimal terminal-reward oracle',out.optimal]].map(([name,v])=>`<div class="control-row"><span>${name}</span><b>${fmt(v,6)}</b></div>`).join('')+'<p class="micro">All controls see the same authored tree. The optimal oracle knows terminal rewards. It is not an available learned verifier. Ordinary controls use exact Q-values even in bounded mode, so they are privileged references there.</p>';
 drawTree();}catch(error){current=null;stop();$('verdict-announcement').textContent='';$('step-announcement').textContent='';$('error').textContent=error.message;$('error').hidden=false;$('valid-result').hidden=true;$('export').disabled=true;}
}
function drawTree(){if(!current)return;const {input,out}=current;const positions=[[220,35],[110,115],[330,115],[55,215],[165,215],[275,215],[385,215]];const edges=[[0,1,1-out.raw[0]],[0,2,out.raw[0]],[1,3,1-out.raw[1]],[1,4,out.raw[1]],[2,5,1-out.raw[2]],[2,6,out.raw[2]]];
 $('tree').innerHTML=`<svg viewBox="0 0 440 255" role="img" aria-label="Proposed routing tree with three decision states and four terminal rewards"><title>Proposed branch probabilities and terminal outcomes</title>${edges.map(([a,b,p],i)=>{const [x,y]=positions[a],[xx,yy]=positions[b];return `<path class="tree-path" d="M${x} ${y+16} C${x} ${y+48},${xx} ${yy-50},${xx} ${yy-18}" fill="none" stroke="${step>=(i<2?1:2)?'var(--green)':'var(--line)'}" stroke-width="${2+6*p}"/><text x="${(x+xx)/2+(i%2?16:-16)}" y="${(y+yy)/2+8}" fill="var(--muted)" text-anchor="middle" font-size="16">${fmt(p,2)}</text>`;}).join('')}${positions.map(([x,y],i)=>i<3?`<rect x="${x-38}" y="${y-17}" width="76" height="34" rx="17" fill="var(--surface)" stroke="${step===3?(out.margin[i]>=0?'var(--green)':'var(--red)'):'var(--ink)'}" stroke-width="${step===3?3:1.5}"/><text x="${x}" y="${y+5}" fill="var(--ink)" text-anchor="middle" font-size="16">${['Root','Left','Right'][i]}</text>`:`<circle cx="${x}" cy="${y}" r="20" fill="${input.reward[i-3]?'var(--accent)':'var(--surface)'}" stroke="var(--ink)"/><text x="${x}" y="${y+5}" fill="${input.reward[i-3]?'#17251f':'var(--ink)'}" font-size="18" font-weight="bold" text-anchor="middle">${input.reward[i-3]}</text>`).join('')}</svg>`;
 const labels=['Begin with the old policy','Propose the root decision','Propose the second decisions','Check the margin at every state'];$('step-label').textContent=`${step+1} / 4 · ${labels[step]}`;$('next').disabled=step===3;
}
function stop(){clearInterval(timer);timer=null;$('stop').disabled=true;$('play').textContent='Play the check';}
function advance(announce) {
  if (!current) return;
  step = Math.min(3, step + 1);
  drawTree();
  if (step === 3) stop();
  if (announce) announceStep();
  else if (step === 3) announceStep('Playback finished. ');
}
function announceStep(prefix = '') {
  $('step-announcement').textContent = prefix + $('step-label').textContent;
}
function next() {
  stop();
  advance(true);
}
function play() {
  if (!current) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $('step-announcement').textContent = 'Reduced motion: use Next step to inspect the four stages.';
    return;
  }
  stop();
  step = 0;
  drawTree();
  $('stop').disabled = false;
  $('play').textContent = 'Restart check';
  timer = setInterval(() => advance(false), 1100);
}
function tab(name){stop();for(const pane of ['inspect','census','source'])$(pane+'-panel').hidden=pane!==name;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===name)));if(name==='census')drawCensus();}
async function load(){study=null;$('retry').hidden=true;$('census-content').hidden=true;$('load-state').textContent='Loading saved census…';try{const response=await fetch('study.json',{cache:'no-store'});if(!response.ok)throw Error(`Census unavailable (${response.status}).`);const data=await response.json();if(data.counts.exact!==69984||data.counts.bounded!==93312||!data.summary.exact)throw Error('Unexpected census data.');study=data;$('load-state').textContent='';$('retry').hidden=true;$('census-content').hidden=false;drawCensus();}catch(error){$('load-state').textContent=error.message+' The standalone inspector still works.';$('retry').hidden=false;$('census-content').hidden=true;}}
function drawCensus(){if(!study)return;const g=study.summary[phase],n=g.n;
 const rows=[['Raw proposal','raw'],['Checked policy','gate'],['Ordinary · same rate','ordinary'],['Ordinary · matched rate','matched_rate'],['Optimal oracle','optimal']];
 $('mean-chart').innerHTML=rows.map(([label,key])=>{const v=g[key+'_value_sum']/n;return `<div class="bar-row"><span>${label}</span><div class="bar-track" aria-hidden="true"><span style="width:${100*v}%"></span></div><b>${fmt(v)}</b></div>`;}).join('')+'<p class="micro">0 to 1 probability. Full-grid means, not a sample estimate.</p>';
 const accepted=g.gate_accept,held=n-accepted;$('accept-chart').innerHTML=`<div class="accept-plot"><svg viewBox="0 0 400 115" role="img" aria-label="${count(accepted)} accepted and ${count(held)} rejected"><rect x="1" y="20" width="398" height="30" fill="var(--paper)" stroke="var(--line)"/><rect x="1" y="20" width="${398*accepted/n}" height="30" fill="var(--green)"/><text x="0" y="82" fill="var(--ink)" font-size="15">${count(accepted)} accepted</text><text x="400" y="106" text-anchor="end" fill="var(--ink)" font-size="15">${count(held)} held back</text></svg></div><p class="micro">Raw decreases: ${count(g.raw_decreases)}. Checked decreases: ${count(g.gate_decreases)}.</p>${phase==='bounded'?`<p>Point gate: ${count(g.point_accept)} accepted, zero accepted losses. The interval gate is more conservative.</p>`:''}`;
 $('census-reading').textContent=phase==='exact'?'The check removes 48 raw losses, but loses to the raw proposal in 2,952 cases. Mean success is 0.35 percentage points lower. A matched-rate ordinary update averages higher than either.':'The interval check rejects 30,348 more proposals than the point gate. Both have zero harmful accepted updates here. That extra caution did not demonstrate a safety benefit on this grid.';
 $('comparison-table').innerHTML=[['Raw proposal','raw'],['Ordinary · same rate','ordinary'],['Ordinary · matched rate','matched_rate'],['Optimal oracle','optimal']].map(([label,key])=>`<tr><td>${label}</td>${g['gate_vs_'+key].map(v=>`<td>${count(v)}</td>`).join('')}</tr>`).join('');
 $('group-table').innerHTML=Object.entries(study.summary).filter(([key])=>key.startsWith(phase+'/')).map(([key,row])=>`<tr><td>${key.replaceAll('/',' / ')}</td><td>${count(row.n)}</td><td>${count(row.gate_accept)}</td><td>${row.raw_decreases}</td><td>${row.gate_decreases}</td><td>${fmt(100*row.gate_minus_raw_sum/row.n,4)} pp</td></tr>`).join('');
 document.querySelectorAll('[data-phase]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.phase===phase)));
}
function snapshot(){return {input:read(),decision:$('decision').value,notes:$('notes').value};}
function restore(value){inspect(value.input);setInput(value.input);$('decision').value=value.decision||'Needs review';$('notes').value=value.notes||'';}
function status(text){$('save-status').textContent=text;}
function download(name,data){const blob=new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function example(key){if(!study){status('Examples are loading. The input fields already work.');return;}const r=study.examples[key];const reward=Array.from({length:4},(_,i)=>(Number(r.mask)>>(3-i))&1);setInput({reward,base:policies[Number(r.base)],prover:policies[Number(r.prover)],alpha:Number(r.alpha),gamma:Number(r.gamma),epsilon:Number(r.epsilon),errorCode:Math.max(0,Number(r.error_code))});status(`Saved census case ${r.id}. First case in this named category; not a representative sample.`);}
document.addEventListener('input',event=>{if(event.target.closest('#controls')){stop();step=0;render();}});
document.addEventListener('change',event=>{if(event.target.closest('#controls')){stop();step=0;render();}});
document.addEventListener('submit',event=>{if(event.target.id==='controls')event.preventDefault();});
document.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;if(b.dataset.tab){tab(b.dataset.tab);return;}if(b.dataset.phase){phase=b.dataset.phase;drawCensus();return;}if(b.dataset.example){example(b.dataset.example);return;}
 try{switch(b.id){case'theme':document.body.classList.toggle('dark');b.setAttribute('aria-pressed',String(document.body.classList.contains('dark')));drawTree();break;case'reset':setInput(initial);status('Reset to the loss-caught example.');break;case'play':play();break;case'next':next();break;case'stop':stop();announceStep('Playback paused. ');break;case'retry':$('load-state').textContent='Retrying saved census…';load();break;case'save':if(!current)throw Error('Fix the input fields before saving.');localStorage.setItem('prover-check-review-v1',JSON.stringify(snapshot()));status('Saved in this browser.');break;case'restore':{const saved=localStorage.getItem('prover-check-review-v1');if(!saved)throw Error('No saved review in this browser.');undo=snapshot();restore(JSON.parse(saved));$('undo').disabled=false;status('Restored saved review. Undo is available.');break;}case'undo':if(undo){restore(undo);undo=null;$('undo').disabled=true;status('Restored the previous working review.');}break;case'clear':localStorage.removeItem('prover-check-review-v1');status('Saved review cleared. Current inputs are unchanged.');break;case'export':if(!current)throw Error('Fix the inputs before exporting.');download('prover-check-review.json',{...snapshot(),result:current.out,source:'https://proceedings.iclr.cc/paper_files/paper/2025/file/98711dea460bdefe0e651ca23ec98ba2-Paper-Conference.pdf',scope:'Authored routing example; not a real-model safety certificate.'});status('Review prepared. Check your browser’s downloads.');break;case'export-census':if(study)download('prover-check-census.json',study);break;case'edit-copy':window.openEditor();break;}}catch(error){status(error.message);}
});
inputs();setInput(initial);load();
const treeObserver=new IntersectionObserver(entries=>{if(entries.some(e=>!e.isIntersecting))stop();},{threshold:0});treeObserver.observe($('tree'));
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches)stop();});
document.addEventListener('focusin',e=>{if(e.target.closest('#controls')||e.target.id==='notes')stop();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
// Presentation edits stay local; re-render controls from the current review after restore.
window.addEventListener('load',()=>{for(const name of ['cancelEdits','saveEdits','saveSource']){const original=window[name];if(typeof original==='function')window[name]=function(...args){const saved=current?snapshot():null;const result=original.apply(this,args);if(saved)restore(saved);treeObserver.disconnect();treeObserver.observe($('tree'));return result;};}});

document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key==='e'){event.preventDefault();window.openEditor();}if(event.key==='Escape'){if(document.getElementById('ui-editor-modal').style.display!=='none')window.closeSourceEditor();else if(document.getElementById('ui-edit-bar').style.display!=='none')window.cancelEdits();}if((event.metaKey||event.ctrlKey)&&event.key==='0'){event.preventDefault();window.adjSize(1-Number(document.documentElement.style.getPropertyValue('--font-scale')||1));}});

window.addEventListener('presentation-edit-open',stop);
