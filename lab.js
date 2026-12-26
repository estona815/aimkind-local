'use strict';
const el=id=>document.getElementById(id);
const order=[4,0,8,2,6,1,7,3,5,6,2,3,7,4,1,8,0,5];
let samples,confirmed,model,target,paused,historyKind;
const cell=(tag,txt,cl='')=>{const n=document.createElement(tag);n.textContent=txt;n.className=cl;return n;};
function board(at,last){
  const grid=el('pad');
  grid.replaceChildren();
  Aim.sites.forEach((s,i)=>grid.append(cell('div',String(i+1),'cell'+(i===target?' target':''))));
  if(last!==undefined && last!==target)grid.children[last].classList.add('previous');
  grid.setAttribute('aria-label','Practice board. Intended key '+(target+1)+'.');
  if(at){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');
    const dot=document.createElementNS(svg.namespaceURI,'circle');
    dot.setAttribute('cx',8+28*at[0]);dot.setAttribute('cy',8+28*at[1]);
    dot.setAttribute('r',1.9);dot.setAttribute('stroke','white');dot.setAttribute('stroke-width','.6');
    dot.setAttribute('fill','#dd3819');svg.append(dot);grid.append(svg);
  }
  el('step').textContent=paused?'PAUSED':model?historyKind+' • PRACTICE':'TRAINING • '+samples.length+' / 18';
  el('prompt').textContent=paused?'Recalibrate before continuing':'Aim for '+(target+1);
}
function show(msg,raw,ai,note){
  el('notice').textContent=msg;el('raw').textContent=raw;el('ai').textContent=ai;el('decision').textContent=note;
}
function clear(){
  samples=[];confirmed=[];model=null;target=order[0];paused=false;historyKind='PERSONAL';
  show('Start with 18 prompted taps. Each key appears twice.','—','—','No tap data saved. Prefer a keyboard? Use the example buttons below.');
  board();
}
function practice(at){
  const intended=target;
  const a=Aim.predict(model,at);
  confirmed.push({at,label:intended});
  paused=Aim.shifted(model,confirmed);
  const feedback=a.pick===null?'No suggestion. '+(a.reason==='outside fitted range'?'The tap was far from the learned pattern.':'More than one target fits.') :
    (a.pick===intended?'Suggestion matches the prompt.':'Suggestion missed. You keep control.');
  target=order[(confirmed.length+4)%18];
  show('Last prompt: '+(intended+1)+'. '+feedback,a.raw+1,a.pick===null?'Ask':a.pick+1,
       paused?'Persistent change detected. Suggestions paused. Clear & restart to fit a new offset.':
       'Red dot = last tap. '+(intended===target?'Same target again.':'Dashed = last prompt. Green = next target.')+' Model fit '+(a.score>.999?'>99.9':(100*a.score).toFixed(1))+'%. Practice only.');
  board(at,intended);
}
let down=null;
function tap(ev){
  const started=down===ev.pointerId;
  if(ev.isPrimary)down=null;
  if(!started || paused || ev.button!==0 || !ev.isPrimary)return;
  const rect=el('pad').getBoundingClientRect();
  if(ev.clientX<rect.left || ev.clientX>rect.right || ev.clientY<rect.top || ev.clientY>rect.bottom)return;
  const at=[(ev.clientX-rect.left)/rect.width,(ev.clientY-rect.top)/rect.height].map(v=>(v-.08)/.28);
  if(model){practice(at);return;}
  const prev=target;
  samples.push({at,label:target});
  model=Aim.fit(samples.length===18?samples:[]);
  target=model?4:order[samples.length];
  show(model?'Ready. Try another tap to compare the two methods.':'Recorded prompt '+(prev+1)+'. '+(18-samples.length)+' taps left.',Aim.nearest(at)+1,'—',
       model?'New taps are scored before the intended key is used for feedback.':'The dot shows your previous tap. Aim at the next highlighted key.');
  board(at);
}
function example(){
  clear();samples=Aim.samples(41,18,[.36,-.13],.18);
  model=Aim.fit(samples);historyKind='EXAMPLE';target=4;
}
el('demo').onclick=()=>{example();practice([2.06,1.38]);};
el('shift').onclick=()=>{
  example();
  const rows=Aim.samples(97,90,[.36,-.13],.18).concat(Aim.samples(103,90,[-.42,.16],.18));
  const r=Aim.run(model,rows);
  confirmed=rows.slice(0,r.halt||rows.length);paused=!!r.halt;
  const last=confirmed[confirmed.length-1];target=last.label;
  const a=Aim.predict(model,last.at);
  show('Simulated reversal after tap 90. Paused after tap '+r.halt+'. Last prompt: '+(target+1)+'.',
       a.raw+1,a.pick===null?'Ask':a.pick+1,
       'Without pausing: '+r.ungated+' wrong suggestions. With pausing: '+r.wrong+' wrong, '+r.ask+' requests to choose. Clear to restart.');
  board(last.at);
};
document.addEventListener('pointerdown',ev=>{
  if(ev.isPrimary)down=ev.target===el('pad')?ev.pointerId:null;
});
document.addEventListener('pointercancel',ev=>{if(ev.isPrimary)down=null;});
el('pad').addEventListener('pointerup',tap);
el('reset').onclick=clear;
function replay(){
  const t=+el('threshold').value;
  el('pct').textContent=t+'%';
  const bucket=el('results');bucket.replaceChildren();
  const scenarios=Aim.replay(t/100);
  for(const [name,r] of scenarios){
    const card=cell('article',''),head=cell('div','','split');
    head.append(cell('h3',name),cell('span','Wrong picks • Nearest '+r.raw+' • Offset only '+r.offset));
    const bar=cell('div','','bar');bar.setAttribute('aria-hidden','true');
    const counts=cell('div','','counts');
    for(const [n,k,cl] of [[r.right,'correct',''],[r.wrong,'wrong','bad'],[r.ask,'ask','ask']]){
      const part=cell('i','',cl);part.style.width=(100*n/r.n)+'%';bar.append(part);
      const label=cell('span','');label.append(cell('b',String(n),k==='wrong'?'warn':''),' '+k);counts.append(label);
    }
    card.append(head,bar,counts);
    if(r.halt)card.append(cell('p','Suggestions paused after tap '+r.halt+'. Without the shift detector: '+r.ungated+' wrong suggestions.'));
    bucket.append(card);
  }
  const r=scenarios[2][1];
  el('insight').textContent='On reversal, the model makes '+r.wrong+' wrong suggestions and asks '+r.ask+' times. If a manual choice costs as much as fixing a wrong suggestion, this costs '+(r.wrong+r.ask)+' interventions versus '+r.raw+' for nearest key. Fewer errors can still mean more work.';
}
el('threshold').oninput=replay;
clear();replay();
