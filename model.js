/* AimKind: a shared-covariance Gaussian classifier on a normalized 3 x 3 board.
   The public predict function cannot access the intended target. */
'use strict';
const Aim = (() => {
  const sites = Array.from({length:9},(_,i)=>[i%3+.5, Math.floor(i/3)+.5]);
  const average = a => a.reduce((s,x)=>s+x,0)/a.length;
  const delta = ({at,label}) => at.map((x,i)=>x-sites[label][i]);
  const center = a => [0,1].map(k=>average(a.map(x=>x[k])));
  const sq = x => x*x;
  function fit(rows) {
    if (rows.length<9 || new Set(rows.map(x=>x.label)).size!==9) return null;
    const errors=rows.map(delta), bias=center(errors);
    const v=errors.map(([x,y])=>[x-bias[0], y-bias[1]]);
    // Regularization keeps the inverse defined even for identical samples.
    const xx=average(v.map(([x])=>x*x))+.01;
    const yy=average(v.map(([,y])=>y*y))+.01;
    const xy=average(v.map(([x,y])=>x*y));
    const det=xx*yy-xy*xy;
    return {bias,xx,yy,xy,det};
  }
  function nearest(at) {
    const d=sites.map(([x,y])=>sq(at[0]-x)+sq(at[1]-y));
    return d.indexOf(Math.min(...d));
  }
  function predict(m,at,threshold=.9) {
    const raw=nearest(at);
    if(!m)return {raw,pick:null,reason:'not trained'};
    const d=sites.map(([x,y])=>{
      const u=at[0]-x-m.bias[0], v=at[1]-y-m.bias[1];
      return (u*u*m.yy+v*v*m.xx-2*u*v*m.xy)/m.det;
    });
    const low=Math.min(...d), id=d.indexOf(low);
    const score=1/d.reduce((total,z)=>total+Math.exp(-.5*(z-low)),0);
    const reason=low>9?'outside fitted range':score<threshold?'close alternatives':'suggest';
    return {raw,pick:reason==='suggest'?id:null,reason,score};
  }
  // Use only labels supplied AFTER each attempt. Freeze the fitted parameters.
  function shifted(m,confirmed,limit=.5) {
    if(!m || confirmed.length<8)return false;
    const residual=chunk=>center(chunk.map(delta)).map((x,i)=>x-m.bias[i]);
    const [x,y]=residual(confirmed.slice(-8,-4));
    const [u,v]=residual(confirmed.slice(-4));
    const a=Math.hypot(x,y), b=Math.hypot(u,v);
    return Math.min(a,b)>limit && x*u+y*v>.75*a*b;
  }
  function run(m,rows,t=.9,limit=.5) {
    const history=[], result={n:rows.length,raw:0,offset:0,wrong:0,right:0,ask:0,ungated:0,halt:null};
    for (const r of rows) {
      const a=predict(m,r.at,t);
      result.raw+=Number(a.raw!==r.label);
      const corrected=r.at.map((x,i)=>x-m.bias[i]);
      result.offset+=Number(nearest(corrected)!==r.label);
      result.ungated+=Number(a.pick!==null&&a.pick!==r.label);
      if (result.halt!==null || a.pick===null)result.ask++;
      else if (a.pick===r.label)result.right++;
      else result.wrong++;
      history.push(r);
      if(result.halt===null && shifted(m,history,limit))result.halt=history.length;
    }
    return result;
  }
  function samples(seed,count,bias,noise) {
    let s=seed>>>0;
    const rnd=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)+.5)/4294967296;
    const normal=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
    return Array.from({length:count},(_,i)=>{
      const label=(i*5+seed)%9;
      const at=sites[label].map((x,j)=>x+bias[j]+noise*normal());
      return {label,at};
    });
  }
  function replay(t=.9){
    const m=fit(samples(41,18,[.36,-.13],.18));
    return [
      ['Stable offset',run(m,samples(71,180,[.36,-.13],.18),t)],
      ['Wider scatter',run(m,samples(83,180,[.36,-.13],.32),t)],
      ['Direction flips',run(m,samples(97,90,[.36,-.13],.18).concat(samples(103,90,[-.42,.16],.18)),t)]
    ];
  }
  return {sites,fit,nearest,predict,shifted,run,samples,replay};
})();
if(typeof module!=='undefined')module.exports=Aim;
