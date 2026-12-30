const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const [before,after]=process.argv.slice(2);
function load(dir){const ctx=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(dir+'/a5-phonology.js','utf8'),ctx);return ctx.window.A5Phonology}
const a=load(before),b=load(after);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
let count=0;
function checkPath(reading,drop,heights,override=null){
  const n=heights.length;
  const d=b.path(reading,drop,'curve',[],override);
  if(n===1){assert.equal(d,'M 0 '+heights[0]+' L 100 '+heights[0]);return}
  const segs=[...d.matchAll(/C ([^CLM]+)/g)].map(m=>m[1].trim().split(/\s+/).map(Number));
  assert.equal(segs.length,n-1);
  let previousSlope=0;
  for(let i=0;i<n-1;i++){
    const [x1,y1,x2,y2,x3,y3]=segs[i],x0=(i+.5)*100/n,y0=heights[i],expected=heights[i+1];
    near(x3,(i+1.5)*100/n);near(y3,expected);
    near(x1,x0+(x3-x0)/3);near(x2,x0+2*(x3-x0)/3);
    near((y1-y0)/(x1-x0),previousSlope);
    previousSlope=(y3-y2)/(x3-x2);
    const delta=expected-y0;
    let last=y0;
    for(let j=1;j<=40;j++){
      let t=j/40,u=1-t,y=u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3;
      assert.ok(y>=Math.min(y0,expected)-1e-8&&y<=Math.max(y0,expected)+1e-8,'overshoot');
      assert.ok(delta>=0?y>=last-1e-8:y<=last+1e-8,'non-monotone');
      last=y;
    }
    if(i+1<n-1){
      const next=heights[i+2]-expected;
      if(delta*next>0)assert.ok(previousSlope*delta>0,'artificial horizontal tangent');
      else near(previousSlope,0);
    }else near(previousSlope,0);
  }
  count++;
}
function unchanged(r,d){
  const heights=Array.from(a.automaticPitchHeights(r,d));
  assert.deepEqual(Array.from(b.automaticPitchHeights(r,d)),heights);
  assert.equal(a.path(r,d,'straight'),b.path(r,d,'straight'));
  checkPath(r,d,heights);
}
function cases(n,start=1,ps=[]){if(start>n){unchanged('あ'.repeat(n),ps);return}for(let end=start;end<=n;end++)for(let d=0;d<=end-start+1;d++)cases(n,end+1,[...ps,{start,end,drop:d}])}
for(let n=1;n<=6;n++){for(let d=0;d<=n;d++)unchanged('あ'.repeat(n),d);cases(n)}
const r='たかくなります',ps=[{start:1,end:3,drop:2},{start:4,end:7,drop:3}];
assert.equal(b.path(r,'','curve'),'');
assert.deepEqual(Array.from(b.automaticPitchHeights(r,ps)),[29,2,29,29,20.9,20.9,29]);
const manuallyEdited=[3,14,28,40,19,17,36];
checkPath(r,ps,manuallyEdited,{reading:r,values:manuallyEdited});
checkPath(r,'',manuallyEdited,{reading:r,values:manuallyEdited});
let seed=42;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
for(let i=0;i<1000;i++){
  const n=2+Math.floor(rand()*25),r='あ'.repeat(n),heights=Array.from({length:n},()=>Math.round((rand()*48-8)*100)/100);
  checkPath(r,'',heights,{reading:r,values:heights});
}
assert.deepEqual(Array.from(b.shiftPitchHeights([2,29],[0,1],100)),[13,40]);
const html=fs.readFileSync(after+'/index.html','utf8'),editor=fs.readFileSync(after+'/a5-vocab-editor.js','utf8');
for(const [_,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))if(!/src\s*=|type\s*=\s*["'](?:application\/(?:json|ld\+json)|module)/i.test(attrs)&&body.trim())new vm.Script(body);new vm.Script(editor);
assert.ok(editor.includes('editSpan/drag.height'));assert.ok(html.includes('.a5ve-height-dot.selected{fill:#2563eb;stroke:#2563eb}'));
console.log('PASS: '+count+' pitch contours (exact mora heights, continuous tangents, no overshoot or new extrema); automatic heights, straight mode, drag range and syntax unchanged/valid.');
