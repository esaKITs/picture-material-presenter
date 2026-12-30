const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const old=process.argv[2],dir=process.argv[3];
function load(p){const c=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(p+'/a5-phonology.js','utf8'),c);return c.window.A5Phonology;}
const a=load(old),b=load(dir);let count=0;
function same(r,d){for(const s of ['curve','straight'])assert.equal(b.path(r,d,s),a.path(r,d,s));count++}
function cases(n,start=1,ps=[]){if(start>n){same('あ'.repeat(n),ps);return}for(let end=start;end<=n;end++)for(let drop=0;drop<=end-start+1;drop++)cases(n,end+1,[...ps,{start,end,drop}])}
for(let n=1;n<=6;n++){for(let d=0;d<=n;d++)same('あ'.repeat(n),d);cases(n)}
const r='たかくなります。',p=[{start:1,end:3,drop:2},{start:4,end:7,drop:3}],base=Array.from(b.automaticPitchHeights(r,p));
assert.equal(base[1],2);assert.equal(base[4],20.9);
const one=b.shiftPitchHeights(base,[0],-3),range=b.shiftPitchHeights(base,[4,5],-4),all=b.shiftPitchHeights(base,[0,1,2,3,4,5,6],5);
assert.deepEqual(Array.from(one),[26,...base.slice(1)]);
assert.deepEqual(Array.from(range),[...base.slice(0,4),16.9,16.9,base[6]]);
assert.deepEqual(Array.from(all),base.map(y=>Math.round((y+5)*100)/100));
const v={reading:r,values:range};
assert.ok(b.path(r,p,'curve',[],v).includes('16.9'));assert.equal(b.path(r,p,'straight',[],v),a.path(r,p,'straight'));
assert.equal(b.path(r,'','curve',[],v),b.path(r,p,'curve',[],v));assert.equal(b.path(r,'','curve'),'');
assert.equal(b.validPitchHeights('たかくなった。',v),null);assert.equal(b.validPitchHeights(r,{...v,values:[NaN]}),null);
assert.ok(b.validPitchHeights('タカクナリマス。',v));assert.deepEqual(Array.from(b.shiftPitchHeights([2,29],[0,1],100)),[13,40]);
const html=fs.readFileSync(dir+'/index.html','utf8'),editor=fs.readFileSync(dir+'/a5-vocab-editor.js','utf8');
for(const [_,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))if(!/src\s*=|type\s*=\s*["'](?:application\/(?:json|ld\+json)|module)/i.test(attrs)&&body.trim())new vm.Script(body);new vm.Script(editor);
assert.ok(html.includes("pitchHeights:['pitchheights','pitch_heights']"));assert.ok(html.includes("a.pitchHeights=A5Phonology.validPitchHeights"));assert.ok(html.includes("pitchHeights:parseStoredObject(a.pitchHeights)"));
console.log('PASS: '+count+' unchanged automatic paths; point, range and whole height edits; unchanged straight mode; matching reading only; serialization and syntax.');
