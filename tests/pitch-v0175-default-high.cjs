const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const [old,dir]=process.argv.slice(2);
function load(p){const c=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(p+'/a5-phonology.js','utf8'),c);return c.window.A5Phonology}
const a=load(old),b=load(dir);let count=0;
function compare(r,d){
 const prev=Array.from(a.automaticPitchHeights(r,d)),current=Array.from(b.automaticPitchHeights(r,d));
 assert.deepEqual(current,prev.map(y=>y===2?-18:y===20.9?14.9:y));
 assert.equal(b.path(r,d,'straight'),a.path(r,d,'straight'));
 const manual={reading:r,values:prev};assert.equal(b.path(r,d,'curve',[],manual),a.path(r,d,'curve',[],manual));
 assert.equal(b.path(r,d,'curve'),b.path(r,d,'curve',[],{reading:r,values:current}));
 const geo=b.pitchCurveGeometry(r,d),expectedTop=Math.min(-8,...current);
 assert.equal(geo.viewBox,'0 '+expectedTop+' 100 '+(40-expectedTop));
 count++;
}
function cases(n,start=1,ps=[]){if(start>n){compare('あ'.repeat(n),ps);return}for(let end=start;end<=n;end++)for(let drop=0;drop<=end-start+1;drop++)cases(n,end+1,[...ps,{start,end,drop}])}
for(let n=1;n<=6;n++){for(let d=0;d<=n;d++)compare('あ'.repeat(n),d);cases(n)}
const reading='たかくなります',p=[{start:1,end:3,drop:1},{start:4,end:7,drop:3}];
const base=Array.from(b.automaticPitchHeights(reading,p));
assert.deepEqual(base,[-18,29,29,29,14.9,14.9,29]);assert.ok(Math.abs((29-base[4])/(29-base[0])-.3)<1e-12);
assert.deepEqual(Array.from(b.shiftPitchHeights(base,[0],-100)),[-28,...base.slice(1)]);
assert.equal(b.pitchCurveGeometry(reading,''),null);
assert.equal(b.path(reading,'','curve'),'');
const manual={reading,values:[-28,8,20,40,19,17,36]};assert.equal(b.path(reading,p,'curve',[],manual),a.path(reading,p,'curve',[],manual));
assert.equal(b.pitchCurveGeometry(reading,p,manual).viewBox,'0 -28 100 68');
const html=fs.readFileSync(dir+'/index.html','utf8'),editor=fs.readFileSync(dir+'/a5-vocab-editor.js','utf8');
for(const [_,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))if(!/src\s*=|type\s*=\s*["'](?:application\/(?:json|ld\+json)|module)/i.test(attrs)&&body.trim())new vm.Script(body);new vm.Script(editor);
assert.equal((html.match(/const geometry=curve&&lineStyle==='curve'\?A5Phonology\.pitchCurveGeometry/g)||[]).length,2);
assert.ok(editor.includes("A5Phonology.pitchCurveGeometry(r.reading,r.accentPhrases||r.accent,manual)"));
console.log('PASS: '+count+' automatic contours with higher first/full peaks and 30% second peak; original manual paths and straight mode retained; no invented contour, consistent geometry and syntax.');
