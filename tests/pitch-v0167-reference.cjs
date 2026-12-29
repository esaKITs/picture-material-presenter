// Reproducible comparison to approximate values read from Fig. 3 of
// Fujisaki & Sudo (1971), JASJ 27(9), p.447. These are not raw acoustic data.
// 0,1,2,5: calibration; 3,4: held-out types. Exclude the forced 110 Hz t=0.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const load=dir=>{const w={};new Function('window',fs.readFileSync(path.join(dir,'a5-phonology.js'),'utf8'))(w);return w.A5Phonology};
const P=load(process.argv[2]),old=load(process.argv[3]);
const reference=[[110,128,149,151,148,143,138],[110,159,149,128,115,109,104],[110,132,156,141,126,114,104],[110,127,150,150,140,126,105],[110,126,145,150,147,138,116],[110,123,144,149,146,139,130]],times=[0,.1,.2,.3,.4,.5,.6];
function compare(P,types){let sum=0,abs=0,n=0;for(const d of types){const m=P.fujisaki('あああああ',d);for(let i=1;i<times.length;i++){const hz=110*m.at(times[i]/.6*m.duration)/m.at(0),ref=reference[d][i];sum+=(1200*Math.log2(hz/ref))**2;abs+=Math.abs(hz-ref);n++}}return {rmseCents:Math.sqrt(sum/n),maeHz:abs/n,n}}
const training=[0,1,2,5],heldOut=[3,4];
const results={oldTraining:compare(old,training),newTraining:compare(P,training),oldHeldOut:compare(old,heldOut),newHeldOut:compare(P,heldOut)};
assert.ok(results.newHeldOut.rmseCents<100 && results.newHeldOut.rmseCents<results.oldHeldOut.rmseCents*.25);
assert.ok(results.newTraining.rmseCents<100 && results.newTraining.rmseCents<results.oldTraining.rmseCents*.25);
function st(m,t){return 12*Math.log2(m.at(t)/m.fb)}
function centers(r,d){const m=P.fujisaki(r,d),n=P.mora(r).length;return Array.from({length:n},(_,i)=>st(m,(i+.5)*m.duration/n))}
for(const r of ['きく','きいて','きいた','きかない','きき']){
 const y=centers(r,0);assert.ok(y[1]>y[0]+1 && y.at(-1)>y[0]+1,r+' flat curve must rise and retain high register');
}
for(const [r,d] of [['ききます',3],['ききました',3],['きかなかった',3],['たかい',2],['ひくい',2],['たかくて',1]]){
 const y=centers(r,d);assert.ok(y[d-1]>y[d]+.7,r+' pitch fall must correspond to nucleus: '+y);
 if(d>1)assert.ok(y[1]>y[0]+1,r+' initial rise');
}
for(let n=2;n<=6;n++){for(let d=0;d<=n;d++){
 const r='あ'.repeat(n), y=centers(r,d);
 assert.ok(d===1?y[0]>y[1]+.7:y[1]>y[0]+1,'initial rise/fall '+n+'/'+d);
 if(d>1&&d<n)assert.ok(y[d-1]>y[d]+.7,'nucleus '+n+'/'+d);
 if(d===0)assert.ok(y.at(-1)>y[0]+.7,'flat '+n);
}}
for(const [r,first] of [['ひくくない',1],['たかくない',1],['すきじゃない',2],['たかくなかった',1]]){
 const n=P.mora(r).length,m=P.fujisaki(r,[{start:1,end:3,drop:first},{start:4,end:n,drop:1}]);
 const max=(lo,hi)=>Math.max(...Array.from({length:101},(_,i)=>st(m,lo+(hi-lo)*i/100)));
 const trough=st(m,.35),peak1=max(0,.34),peak2=max(.37,.48),post=st(m,.55);
 assert.ok(peak1>peak2+1 && peak2>trough+.7 && peak2>post+1,r+' downstepped second peak: '+[peak1,trough,peak2,post]);
}
const m=P.fujisaki('きかない',0),q=P.pitchPoints('きかない',0);
for(const [x,y] of q)assert.ok(Math.abs(y-Math.max(1,Math.min(31,29-2.6*st(m,x/100*m.duration))))<1e-7,'fixed common scale');
// Tail-high vs unaccented must not be collapsed; final difference is naturally small in isolation.
const tail=P.fujisaki('あああああ',5),flat=P.fujisaki('あああああ',0);
assert.ok(flat.at(flat.duration)>tail.at(tail.duration));
console.log(JSON.stringify(results,null,2));console.log('Basic mora-aligned profiles, activation timing, multi-peak downstep, fixed scale passed.');
