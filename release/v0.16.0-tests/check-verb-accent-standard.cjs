const fs=require('fs'),vm=require('vm'),zlib=require('zlib'),assert=require('node:assert/strict');global.window=global;
for(const f of ['a5-romaji-core.js','a5-reading.js','a5-phonology.js'])vm.runInThisContext(fs.readFileSync('dist/'+f,'utf8'));
A5Reading.init(...['a5-reading-data.json','a5-pronunciations.json','a5-accent.json','a5-pos.json','a5-inflection-accent.json'].map(x=>JSON.parse(fs.readFileSync('dist/'+x))),JSON.parse(zlib.gunzipSync(fs.readFileSync('dist/a5-unidic-lexical.json.gz'))));
// Expected standard nuclear positions in the pedagogical pronunciation.
// Sources: TUFS 2.8/2.9 and Yamashita (2019), table 1.
const keys=['dictionary','masu','te','nai','ta','negativePast','politePast','politeNegative','politeNegativePast','conditionalBa','conditionalTara','volitional','potential','passive','causative'];
const cases={
'食べる':[2,3,1,2,1,2,3,4,4,2,1,3,4,4,4],
'起きる':[2,3,1,2,1,2,3,4,4,2,1,3,4,4,4],
'見る':[1,2,1,1,1,1,2,3,3,1,1,2,3,3,3],
'帰る':[1,4,1,3,1,3,4,5,5,1,1,3,3,4,4],
'書く':[1,3,1,2,1,2,3,4,4,1,1,2,2,3,3],
'読む':[1,3,1,2,1,2,3,4,4,1,1,2,2,3,3],
'泳ぐ':[2,4,2,3,2,3,4,5,5,2,2,3,3,4,4],
'行く':[0,3,0,0,0,3,3,4,4,2,3,2,0,0,0],
'寝る':[0,2,0,0,0,2,2,3,3,2,2,2,0,0,0],
'忘れる':[0,4,0,0,0,4,4,5,5,4,4,4,0,0,0],
'来る':[1,2,1,1,1,1,2,3,3,1,1,2,3,3,3],
'勉強する':[0,6,0,0,0,6,6,7,7,6,6,6,6,0,0]
};
let count=0;
for(const [s,expected] of Object.entries(cases)){
 const r=A5Reading.convert(s).reading,o=A5Reading.conjugationOptions(s,r,'動詞')[0];assert(o,s);
 for(const [i,key] of keys.entries()){
  const f=o.forms.find(f=>f.key===key);assert(f,s+key);
  const a=A5Reading.formAccent({kind:'word',surface:s,reading:r,pos:'動詞',accent:''},f,o);
  assert.deepEqual(a.values,[expected[i]],s+' '+f.surface);count++;
  if(['食べる','起きる'].includes(s)&&['te','ta','conditionalTara'].includes(key)){
   assert.deepEqual(A5Reading.accents(f.surface,f.reading,'word','動詞').values,[1],f.surface+' direct');
   assert.equal(A5Phonology.path(f.reading,1,'straight').startsWith('M 0 4 H '),true);
   assert.deepEqual(A5Reading.formAccent({kind:'word',surface:f.surface,reading:f.reading,pos:'動詞',accent:2,manualAccent:true},f,o).values,[2]);
  }
 }
}
// input masu/dictionary/te all invoke the same form engine
for(const surface of ['食べる','食べます','食べて','起きる','起きます','起きて']){
 const reading=A5Reading.convert(surface).reading,o=A5Reading.conjugationOptions(surface,reading,'動詞')[0],f=o.forms.find(f=>f.key==='te');
 assert.deepEqual(A5Reading.formAccent({kind:'word',surface,reading,pos:'動詞',accent:''},f,o).values,[1]);
}
console.log(count+' expected form positions checked, plus direct entry, masu-to-te conversion and teacher override.');
