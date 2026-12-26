'use strict';
const assert=require('node:assert/strict');
const A=require('./model.js');
const bias=[.36,-.13], reverse=[-.42,.16];
const train=seed=>A.fit(A.samples(seed,18,bias,.18));
const fitted=train(41);
assert.equal(A.fit([]),null);
assert.equal(A.fit(Array(18).fill({label:0,at:[0,0]})),null);
const exact=A.fit(A.sites.map((at,label)=>({at,label})));
assert.ok(exact.det>0);
for(const [key,at] of A.sites.entries())assert.equal(A.predict(exact,at).pick,key);
assert.equal(A.predict(fitted,[2.06,1.38]).raw,5);
assert.equal(A.predict(fitted,[2.06,1.38]).pick,4);
assert.equal(A.predict(fitted,[8,-50]).reason,'outside fitted range');
assert.equal(A.predict(exact,[1,1.5]).pick,null);
assert.equal(A.predict(null,[2,2]).pick,null);
const moved=A.sites.map(([x,y],label)=>({at:[x+.6,y],label}));
assert.equal(A.shifted(exact,moved.slice(0,7)),false);
assert.equal(A.shifted(exact,moved.slice(0,8)),true);
const r=A.run(exact,moved);
assert.equal(r.halt,8);
assert.equal(A.run(exact,moved,0).ask,9);
const summary=A.replay().map(([name,row])=>({name,...row}));
console.table(summary);
assert.deepEqual(summary.map(r=>[r.raw,r.right,r.wrong,r.ask,r.halt,r.ungated]),
  [[25,177,0,3,null,0],[50,121,19,40,null,19],[40,88,3,89,96,43]]);
let prev;
for(let t=50;t<=99;t++){
  const rows=A.replay(t/100);
  rows.forEach(([,r],i)=>{
    assert.equal(r.n,r.wrong+r.right+r.ask);
    assert.ok(r.wrong<=r.ungated);
    if(t>50)assert.ok(r.ask>=prev[i]);
  });
  prev=rows.map(([,r])=>r.ask);
}
// The interface scenarios informed development. Use distinct seeds below.
const totals=[...summary,{name:'Smaller change'}].map(({name})=>({name,n:0,raw:0,offset:0,right:0,wrong:0,ask:0,ungated:0,pauses:0,early:0}));
const tuning=[0,0];
for(let i=0;i<100;i++){
  const dev=10000+i*7;
  const noisy=A.samples(dev+2,180,bias,.32);
  [.34,.5].forEach((limit,j)=>{if(A.run(train(dev),noisy,.9,limit).halt)tuning[j]++;});
  const k=90000+i*11;
  const m=train(k);
  const trials=[A.samples(k+1,180,bias,.18),A.samples(k+2,180,bias,.32),
    A.samples(k+3,90,bias,.18).concat(A.samples(k+4,90,reverse,.18)),
    A.samples(k+5,90,bias,.18).concat(A.samples(k+6,90,[.04,-.13],.18))];
  trials.forEach((rows,j)=>{
    const r=A.run(m,rows);
    assert.equal(r.n,r.wrong+r.right+r.ask);
    for(const key of ['n','raw','offset','right','wrong','ask','ungated'])totals[j][key]+=r[key];
    if(r.halt!==null){
      totals[j].pauses++;
      if(j>=2 && r.halt<=90)totals[j].early++;
    }
  });
}
assert.deepEqual(tuning,[34,3]);
console.log('Tuning set, false pauses per 100 with limits 0.34 and 0.50',tuning);
console.table(totals);
