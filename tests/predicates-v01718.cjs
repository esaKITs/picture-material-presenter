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
// Non-sahen nouns are allowed as explicitly entered productive expressions.
assert.ok(get('机する','つくえする','動詞').some(o=>o.display==='机する'&&o.productive));
assert.notEqual(pos('コピー','こぴー'),'動詞');
assert.ok(get('いい','いい','動詞').every(o=>o.base!=='いい'),'no invented いい verb');
console.log('PASS: '+cases.length+' additional paradigms, '+total+' generated forms; automatic POS, compound verbs, exact lemma priority, reverse lookup, accent bounds');

const productive=[
 ['お茶','おちゃ'],['おちゃ','おちゃ'],['ランチ','らんち'],['ゲーム','げーむ'],
 ['おしゃべり','おしゃべり'],['お散歩','おさんぽ'],['お風呂','おふろ'],
 ['お買い物','おかいもの'],['お昼ご飯','おひるごはん'],['朝ご飯','あさごはん'],
 ['写真','しゃしん'],['スマホ','すまほ'],['おやつ','おやつ']
];
let formsTested=0;
for(const [stem,read] of productive){
 const lemma=stem+'する',r=read+'する',kind=A.classifyItem(lemma).kind;
 assert.equal(kind,'word',lemma);
 assert.equal(A.convert(lemma,'double','word').reading,r,lemma+' reading');
 assert.equal(pos(lemma,r),'動詞',lemma+' automatic POS');
 const os=get(lemma,r,'動詞');assert.equal(os.length,1,lemma+' candidate count');
 const o=os[0];assert.equal(o.display,lemma);assert.equal(o.productive,true,lemma+' productive');
 assert.equal(o.forms.length,17,lemma+' form count');
 assert.equal(A.predicateInfo(lemma,r,'動詞',o).groups.join(),'III',lemma+' group');
 for(const [key,suffix] of [['dictionary','する'],['masu','します'],['te','して'],['nai','しない'],['ta','した'],['renyou','し'],['negativePast','しなかった'],['politePast','しました'],['politeNegative','しません'],['politeNegativePast','しませんでした'],['conditionalBa','すれば'],['conditionalTara','したら'],['volitional','しよう'],['potential','できる'],['passive','される'],['causative','させる'],['imperative','しろ']]){
  const f=o.forms.find(f=>f.key===key);
  assert.equal(f.surface,stem+suffix,lemma+' '+key+' surface');
  assert.equal(f.reading,read+suffix,lemma+' '+key+' reading');
  assert.ok(f.romaji);
  const reverse=get(f.surface,f.reading,'動詞');
  assert.ok(reverse.some(x=>x.display===lemma&&x.base===r&&x.productive),f.surface+' inverse');
  assert.equal(A.convert(f.surface,'double','word').reading,f.reading,f.surface+' automatic reading');
  const a=A.accents(f.surface,f.reading,'word','動詞',o);
  const aa=ctx.A5Morph.nominalAccents(stem,read);if(aa.length!==1)assert.deepEqual(Array.from(a.values),[],f.surface+' unverified accent must remain unspecified');if(a.phrases)assert.ok(a.phrases.length===2&&a.phrases[0].end===[...read.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length,f.surface+' phrase boundary');
  formsTested++;
 }
 // Without a suru suffix, the stem should not be made into a verb by this rule.
 assert.ok(!get(stem,read,'動詞').some(o=>o.productive),stem+' plain noun');
}
for(const [s,r] of [['聞きました','ききました'],['読みました','よみました'],['貸し','かし'],['返し','かえし'],['高くする','たかくする'],['静かにする','しずかにする'],['電話をする','でんわをする'],['お茶をする','おちゃをする'],['すぐする','すぐする']]){
 assert.ok(!get(s,r,'動詞').some(o=>o.productive),s+' not a new noun+suru expression');
}
for(const [s,r] of [['愛する','あいする'],['欲する','ほっする'],['達する','たっする'],['コピーする','こぴーする'],['勉強する','べんきょうする']]){
 assert.ok(get(s,r,'動詞').some(o=>!o.productive),s+' keep lexical paradigm');
}
console.log('PASS: '+productive.length+' productive nominal predicates, '+formsTested+' forms; input spelling, reading, group, reverse lookup, no fabricated accent, existing lexical forms preserved');

const cases17=[
 ['コピー','こぴー',1],['チェック','ちぇっく',1],['キャンセル','きゃんせる',1],
 ['料理','りょうり',1],['おしゃべり','おしゃべり',2],['ランチ','らんち',1],['お茶','おちゃ',2],['勉強','べんきょう',0]
];
const mora=r=>[...r.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length;
for(const [stem,r,nucleus] of cases17){
 const a=A.accents(stem+'する',r+'する','word','動詞'),b=A.accents(stem+'します',r+'します','word','動詞');
 assert.deepEqual(Array.from(a.values),[nucleus],stem+' base');
 assert.deepEqual(Array.from(b.values),[mora(r)+2],stem+' masu');
 if(nucleus)assert.deepEqual(JSON.parse(JSON.stringify(b.phrases)),[{start:1,end:mora(r),drop:nucleus},{start:mora(r)+1,end:mora(r)+3,drop:2}],stem+' two phrases');
 else assert.ok(!b.phrases,stem+' one phrase');
}
for(const tail of ['する','します','して','しました'])assert.deepEqual(Array.from(A.accents('ゼソピャ'+tail,'ぜそぴゃ'+tail,'word','動詞').values),[]);
const o=A.conjugationOptions('コピーする','こぴーする','動詞')[0],f=o.forms.find(f=>f.key==='masu');
const row={kind:'word',pos:'動詞',reading:'こぴーする',accent:'1',formAccentOverrides:{masu:{phrases:[{start:1,end:3,drop:2},{start:4,end:6,drop:2}]}}};
const a=A.formAccent(row,f,o);assert.equal(a.phrases[0].drop,2);assert.equal(a.source,'教師指定');
row.formAccentOverrides.masu={clear:true};assert.equal(A.formAccent(row,f,o).values.length,0);
row.formAccentOverrides.masu=5;assert.equal(A.formAccent(row,f,o).phrases,null);
console.log('PASS: nominal evidence; known nucleus vs no nucleus; two accents in polite forms; independent manual phrase overrides; unknown data remains unspecified');
// Every form uses the independent する paradigm, with its alternatives intact.
const plain=get('する','する','動詞').find(o=>o.base==='する');
let checked=0;
for(const [stem,r,first] of cases17){
 const opt=get(stem+'する',r+'する','動詞').find(o=>o.base===r+'する');
 assert.ok(opt,stem);
 for(const f of opt.forms){
  const tail=plain.forms.find(p=>p.key===f.key&&f.reading===r+p.reading);
  assert.ok(tail,stem+' '+f.key);
  const b=A.accents(tail.surface,tail.reading,'word','動詞',plain),a=A.accents(f.surface,f.reading,'word','動詞',opt);
  const n=mora(r),expected=Array.from(b.values,x=>x?n+x:first).sort((a,b)=>a-b);
  assert.deepEqual(Array.from(a.values),expected,f.surface+' follows standalone する');
  for(const v of b.values){
   const pp=a.phraseCandidates?.[v?n+v:first];
   if(first&&v)assert.deepEqual(JSON.parse(JSON.stringify(pp)),[{start:1,end:n,drop:first},{start:n+1,end:mora(f.reading),drop:v}],f.surface+' two nuclei');
   else assert.ok(!pp,f.surface+' one or no nucleus');
  }
  const selected=A.selectedAccent(b);
  assert.equal(A.selectedAccent(a),selected==null?null:selected?n+selected:first,f.surface+' selected');
  if(selected&&first)assert.deepEqual(JSON.parse(JSON.stringify(a.phrases)),JSON.parse(JSON.stringify(a.phraseCandidates[n+selected])));
  else assert.ok(!a.phrases,f.surface+' no guessed contour');
  checked++;
 }
}
const ba=o.forms.find(f=>f.key==='conditionalBa'),baAccent=A.accents(ba.surface,ba.reading,'word','動詞',o);
assert.deepEqual(Array.from(baAccent.values),[4,5]);assert.equal(baAccent.phraseCandidates[4][0].drop,1);assert.equal(baAccent.phraseCandidates[5][1].drop,2);
const baRow={kind:'word',pos:'動詞',reading:ba.reading,accent:'',accentCandidates:baAccent.values,accentPhraseCandidates:baAccent.phraseCandidates};
assert.equal(A.formAccent(baRow,ba,o).phraseCandidates[4][0].drop,1);
console.log('PASS: '+checked+' noun + suru forms, all suffix nuclei/alternatives identical to standalone suru; both nuclei retained when present');
