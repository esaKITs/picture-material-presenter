const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const old=process.argv[2],dir=process.argv[3];
const html=fs.readFileSync(dir+'/index.html','utf8'),editor=fs.readFileSync(dir+'/a5-vocab-editor.js','utf8');
assert.equal(fs.readFileSync(dir+'/a5-phonology.js','utf8'),fs.readFileSync(old+'/a5-phonology.js','utf8'));
const c=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(dir+'/a5-phonology.js','utf8'),c);c.A5Phonology=c.window.A5Phonology;
for(const name of ['manualSentenceAccent','attachPhonologySeparators']){
 const line=html.split('\n').find(s=>s.startsWith('function '+name+'('));assert.ok(line);vm.runInContext(line,c);
}
const kana='たかくなります。',a={materialKind:'sentence',accentSource:'教師指定',accentDrop:'2'};
assert.equal(c.manualSentenceAccent(a,kana),true);
assert.equal(c.manualSentenceAccent({...a,accentSource:''},kana),false);
assert.equal(c.manualSentenceAccent({...a,accentDrop:''},kana),false);
assert.equal(c.manualSentenceAccent({...a,accentDrop:'8'},kana),false);
assert.equal(c.manualSentenceAccent({...a,accentDrop:'0'},kana),true);
const p=[{start:1,end:3,drop:2},{start:4,end:7,drop:2}];
assert.equal(c.manualSentenceAccent({...a,accentDrop:'5',accentPhrases:p},kana),true);
const groups=c.attachPhonologySeparators(c.A5Phonology.tokens('「たかく、なります。」').map(t=>({text:t.text,span:t.index?1:0})));
assert.equal(groups.map(g=>g.text).join(''),'「たかく、なります。」');
assert.equal(groups.length,7);
assert.ok(editor.includes('function showSentencePitch'));
assert.ok(editor.includes('if(type===\'pitch\'&&manualSentencePitch(r))'));
assert.ok(editor.includes('apply.disabled=!complete'));
assert.ok(editor.includes('r.accentPhrases=draft.length>1'));
assert.ok(html.includes('a5-vocab-editor.js?v=0.17.0'));
console.log('PASS: manual sentence gating, punctuation, invalid/no assignment, unchanged pitch generator.');
