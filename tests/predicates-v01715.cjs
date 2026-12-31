const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),z=require('node:zlib');
const base=process.argv[2], dict=process.env.A5_DICT_DIR||base;
const assert=require('node:assert/strict');
const j=n=>JSON.parse(fs.readFileSync(path.join(dict,n))),gz=n=>z.gunzipSync(fs.readFileSync(path.join(dict,n)));
const ctx={console};ctx.window=ctx;vm.createContext(ctx);
for(const n of ['a5-romaji-core.js','a5-morphology.js','a5-reading.js'])vm.runInContext(fs.readFileSync(path.join(n==='a5-romaji-core.js'?dict:base,n),'utf8'),ctx);
const m=JSON.parse(gz('a5-morph-lexicon.json.gz')),b=gz('a5-morph-matrix.bin.gz');
ctx.A5Morph.init(m,new Int16Array(b.buffer,b.byteOffset,b.byteLength/2));
ctx.A5Reading.init(j('a5-reading-data.json'),j('a5-pronunciations.json'),j('a5-accent.json'),j('a5-pos.json'),j('a5-inflection-accent.json'),JSON.parse(gz('a5-unidic-lexical.json.gz')));
const A=ctx.A5Reading;
const get=(s,r,p)=>A.conjugationOptions(s,r,p);
const pos=(s,r)=>{const p=A.partsOfSpeech(s,r,'word');return p.preferred||(p.values.length===1?p.values[0]:'')};
let total=0;
const cases=[
 ['コピーする','こぴーする','動詞','III','コピーします','コピーして','コピーしない','コピーした'],
 ['テストする','てすとする','動詞','III','テストします','テストして','テストしない','テストした'],
 ['印刷する','いんさつする','動詞','III','印刷します','印刷して','印刷しない','印刷した'],
 ['ダウンロードする','だうんろーどする','動詞','III','ダウンロードします','ダウンロードして','ダウンロードしない','ダウンロードした'],
 ['チェックする','ちぇっくする','動詞','III','チェックします','チェックして','チェックしない','チェックした'],
 ['勉強する','べんきょうする','動詞','III','勉強します','勉強して','勉強しない','勉強した'],
 ['確認する','かくにんする','動詞','III','確認します','確認して','確認しない','確認した'],
 ['料理する','りょうりする','動詞','III','料理します','料理して','料理しない','料理した'],
 ['いい','いい','形容詞','','いいです','よくて','よくない','よかった'],
 ['よい','よい','形容詞','','よいです','よくて','よくない','よかった'],
 ['思いやる','おもいやる','動詞','I','思いやります','思いやって','思いやらない','思いやった'],
 ['営む','いとなむ','動詞','I','営みます','営んで','営まない','営んだ'],
 ['あます','あます','動詞','I','あまします','あまして','あまさない','あました'],
 ['あやまつ','あやまつ','動詞','I','あやまちます','あやまって','あやまたない','あやまった'],
 ['あおむく','あおむく','動詞','I','あおむきます','あおむいて','あおむかない','あおむいた'],
 ['植える','うえる','動詞','II','植えます','植えて','植えない','植えた'],
 ['憂える','うれえる','動詞','II','憂えます','憂えて','憂えない','憂えた'],
 ['あいくるしい','あいくるしい','形容詞','','あいくるしいです','あいくるしくて','あいくるしくない','あいくるしかった'],
 ['痛ましい','いたましい','形容詞','','痛ましいです','痛ましくて','痛ましくない','痛ましかった'],
 ['かわいらしい','かわいらしい','形容詞','','かわいらしいです','かわいらしくて','かわいらしくない','かわいらしかった']
];
for(const [s,r,p,group,...expected] of cases){
 const c=A.convert(s,'double','word');
 assert.equal(c.reading,r,s+' reading');
 assert.equal(A.classifyItem(s).kind,'word',s+' classification');
 assert.equal(pos(s,r),p,s+' automatic POS');
 const opts=get(s,r,p);
 const o=opts.find(x=>x.display===s&&x.base===r)||opts.find(x=>x.display===s)||opts[0];
 assert.ok(o,s+' paradigm');
 if(group)assert.equal(A.predicateInfo(s,r,p,o).groups.join(),group,s+' verb group');
 for(const e of expected)assert.ok(o.forms.some(f=>f.surface===e),s+' missing '+e);
 for(const f of o.forms){
  const a=A.accents(f.surface,f.reading,'word',p,o);
  const n=[...f.reading.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length;
  assert.ok(a.values.every(v=>Number.isInteger(v)&&v>=0&&v<=n),f.surface+' accent bounds');
  assert.ok(get(f.surface,f.reading,p).some(x=>x.base===o.base&&x.display===o.display),s+' reverse '+f.surface);
  total++;
 }
}
for(const [s,r,p] of [['コピーします','こぴーします','動詞'],['コピーして','こぴーして','動詞'],['いいです','いいです','形容詞']])assert.equal(pos(s,r),p,s+' inflected POS');
assert.ok(!get('机する','つくえする','動詞').some(o=>o.display==='机する'),'non-sahen noun');
assert.notEqual(pos('コピー','こぴー'),'動詞');
assert.ok(get('いい','いい','動詞').every(o=>o.base!=='いい'),'no invented いい verb');
console.log('PASS: '+cases.length+' additional paradigms, '+total+' generated forms; automatic POS, compound verbs, exact lemma priority, reverse lookup, accent bounds');
