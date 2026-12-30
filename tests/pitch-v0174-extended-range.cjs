const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const [old,dir]=process.argv.slice(2);
function load(p){const c=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(p+'/a5-phonology.js','utf8'),c);return c.window.A5Phonology}
const a=load(old),b=load(dir);let count=0;
function compare(r,d){for(const style of ['curve','straight'])assert.equal(b.path(r,d,style),a.path(r,d,style));count++}
function cases(n,start=1,ps=[]){if(start>n){compare('あ'.repeat(n),ps);return}for(let end=start;end<=n;end++)for(let drop=0;drop<=end-start+1;drop++)cases(n,end+1,[...ps,{start,end,drop}])}
for(let n=1;n<=6;n++){for(let d=0;d<=n;d++)compare('あ'.repeat(n),d);cases(n)}
const reading='たかくなります',p=[{start:1,end:3,drop:1},{start:4,end:7,drop:3}],base=Array.from(b.automaticPitchHeights(reading,p));
assert.deepEqual(base,[2,29,29,29,20.9,20.9,29]);
const previous={reading,values:[-8,14,28,40,19,17,36]};
assert.equal(a.path(reading,p,'curve',[],previous),b.path(reading,p,'curve',[],previous));
const selected=Array.from(b.shiftPitchHeights(previous.values,[0],-100));
assert.deepEqual(selected,[-28,14,28,40,19,17,36]);
assert.ok(b.validPitchHeights(reading,{reading,values:selected}));
assert.equal(b.validPitchHeights(reading,{reading,values:[-29,...selected.slice(1)]}),null);
const g=b.pitchDisplayGeometry({reading,values:selected});
assert.equal(g.viewBox,'0 -28 100 68');assert.equal(g.extension,20/48);
assert.equal(b.pitchDisplayGeometry(previous).viewBox,'0 -8 100 48');
assert.equal(b.pitchDisplayGeometry(previous).extension,0);
for(const height of [1.41,1.62,1.65])for(const y of [2,14,28,40,-8]){
 const oldDistance=height*(40-y)/48;
 const newDistance=height*(1+g.extension)*(40-y)/68;
 assert.ok(Math.abs(oldDistance-newDistance)<1e-9);
}
assert.equal(b.path(reading,p,'straight',[],{reading,values:selected}),a.path(reading,p,'straight'));
assert.ok(b.path(reading,p,'curve',[],{reading,values:selected}).startsWith('M 0 -28'));
const html=fs.readFileSync(dir+'/index.html','utf8'),editor=fs.readFileSync(dir+'/a5-vocab-editor.js','utf8');
for(const [_,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))if(!/src\s*=|type\s*=\s*["'](?:application\/(?:json|ld\+json)|module)/i.test(attrs)&&body.trim())new vm.Script(body);new vm.Script(editor);
assert.ok(editor.includes('P.pitchMin-3,editSpan=P.pitchMax-P.pitchMin+6'));assert.ok(editor.includes('editSpan/drag.height'));
assert.equal((html.match(/A5Phonology\.pitchDisplayGeometry\(manual\)\.viewBox/g)||[]).length,2);
console.log('PASS: '+count+' unchanged automatic paths, existing manual paths, extended height, unchanged relative scale, straight mode, syntax.');
