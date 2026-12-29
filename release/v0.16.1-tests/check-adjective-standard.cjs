const fs=require('fs'),vm=require('vm'),z=require('zlib'),assert=require('node:assert/strict');global.window=global;
for(const f of ['a5-romaji-core.js','a5-morphology.js','a5-reading.js','a5-phonology.js'])vm.runInThisContext(fs.readFileSync('dist/'+f,'utf8'));
const d=JSON.parse(z.gunzipSync(fs.readFileSync('dist/a5-morph-lexicon.json.gz'))),m=z.gunzipSync(fs.readFileSync('dist/a5-morph-matrix.bin.gz'));A5Morph.init(d,new Int16Array(m.buffer,m.byteOffset,m.length/2));
A5Reading.init(...['a5-reading-data.json','a5-pronunciations.json','a5-accent.json','a5-pos.json','a5-inflection-accent.json'].map(x=>JSON.parse(fs.readFileSync('dist/'+x))),JSON.parse(z.gunzipSync(fs.readFileSync('dist/a5-unidic-lexical.json.gz'))));
// Independent expected traditional nuclei; Tagawa & Nakagawa (2014) and
// established teaching rule: ku/kute/katta; special long mora shift.
const keys=['dictionary','masu','renyou','te','ta','conditionalBa','conditionalTara','politePast'];
const cases={'高い':[2,2,1,1,1,1,1,1],'赤い':[0,2,0,2,2,2,2,2],'青い':[2,2,1,1,1,1,1,1],'寒い':[2,2,1,1,1,1,1,1],'大きい':[3,3,1,1,1,1,1,1],'楽しい':[3,3,2,2,2,2,2,2],'いい':[1,1,1,1,1,1,1,1],'低い':[2,2,1,1,1,1,1,1]};
let count=0;
for(const [s,expected] of Object.entries(cases)){
 const r=A5Reading.convert(s).reading,o=A5Reading.conjugationOptions(s,r,'形容詞')[0];assert(o,s);
 for(const [i,key] of keys.entries()){
  const f=o.forms.find(f=>f.key===key),a=A5Reading.formAccent({kind:'word',surface:s,reading:r,pos:'形容詞',accent:''},f,o);assert.equal(A5Reading.selectedAccent(a),expected[i],s+' '+f.surface+' '+JSON.stringify(a));count++;
  if(key==='te'&&s!=='いい'){const direct=A5Reading.accents(f.surface,f.reading,'word','形容詞');assert.equal(A5Reading.selectedAccent(direct),expected[i],f.surface+' direct');}
 }
}
assert.deepEqual(A5Reading.accents('高くて','たかくて','word','形容詞').values,[1,2]);
assert.deepEqual(A5Reading.accents('赤くて','あかくて','word','形容詞').values,[2]);
for(const [a,p,n,b,k,v] of [[1,'P1',2,0,3,0],[1,'P1',2,1,3,3],[1,'P2',2,3,3,3],[1,'P2',2,2,3,4],[1,'P4',2,2,3,1],[1,'P6',2,2,3,0],[1,'P13',2,2,3,1],[1,'P14',2,0,3,1],[1,'P14',2,2,3,4]])assert.equal(A5Morph.prefixCombine(a,p,n,b,k),v,p);
for(const [s,r] of [['非日常','ひにちじょう'],['非母語話者','ひぼごわしゃ']]){const a=A5Morph.analyze(s,r);console.log(s,a);assert.match(a.source,/接頭辞 P2/)}
console.log(count+' traditional adjective-form values tested, plus variants, direct entry and P-rule formulas.');
