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
// Distinct stems, bound voice auxiliaries, desired/negative forms,
// aspectual/benefactive auxiliaries, and nominal + suru.
const examples=[
 ['食べさせられました','たべさせられました','食べさせられる',[7]],
 ['食べさせられなかった','たべさせられなかった','食べさせられる',[6]],
 ['聞かせられた','きかせられた','聞かせられる',[0]],
 ['書かせられませんでした','かかせられませんでした','書かせられる',[7]],
 ['歩かされました','あるかされました','歩かされる',[6]],
 ['食べたかった','たべたかった','食べたい',[3]],
 ['食べたくなかった','たべたくなかった','食べたい',[5],[3,5]],
 ['食べていました','たべていました','食べている',[5]],
 ['食べていませんでした','たべていませんでした','食べている',[6]],
 ['読んでおかなかった','よんでおかなかった','読んでおく',[6]],
 ['食べてしまいました','たべてしまいました','食べてしまう',[7]],
 ['食べて来ました','たべてきました','食べて来る',[5]],
 ['食べてくれませんでした','たべてくれませんでした','食べてくれる',[7]],
 ['食べてもらいました','たべてもらいました','食べてもらう',[7]],
 ['食べてみたかった','たべてみたかった','食べてみたい',[5]],
 ['食べさせられてしまいました','たべさせられてしまいました','食べさせられてしまう',[11]],
 ['高くなります','たかくなります','高くなる',[6],[1,6]],
 ['コピーさせられました','こぴーさせられました','コピーさせられる',[8],[1,8]],
 ['コピーしてしまいました','こぴーしてしまいました','コピーしてしまう',[9],[1,9]],
 ['お茶していました','おちゃしていました','お茶している',[6],[2,6]],
 ['おしゃべりしていました','おしゃべりしていました','おしゃべりしている',[8],[2,8]],
 ['コピーしたくなかった','こぴーしたくなかった','コピーしたい',[7],[1,5,7]],
 ['書かせられてしまいたくありませんでした','かかせられてしまいたくありませんでした','書かせられてしまいたい',[15],[10,15]],
 ['読みそうでした','よみそうでした','読みそう',[3]]
];
const mora=r=>[...r.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length;
const nuclei=a=>Array.from(a.phrases||[],p=>p.drop?p.start+p.drop-1:0).filter(Boolean);
let count=0;
for(const [s,r,lemma,expected,ns] of examples){
 assert.equal(A.convert(s,'double','word').reading,r,s+' reading');
 assert.equal(A.classifyItem(s).kind,'word',s+' kind');
 assert.equal(pos(s,r),'動詞',s+' POS');
 const opts=get(s,r,'動詞');assert.equal(opts.length,1,s+' candidate');const o=opts[0];
 assert.equal(o.display,lemma,s+' lemma');assert.ok(o.chain,s+' chain evidence');
 const a=A.accents(s,r,'word','動詞',o);assert.deepEqual(Array.from(a.values),expected,s+' nucleus');
 if(ns)assert.deepEqual(nuclei(a),ns,s+' separate nuclei');
 assert.ok(o.forms.some(f=>f.surface===s&&f.reading===r),s+' present in paradigm');
 for(const f of o.forms){
  const b=A.accents(f.surface,f.reading,'word','動詞',o);
  assert.ok(b.values.length>0,f.surface+' missing accent');
  assert.ok(b.values.every(v=>Number.isInteger(v)&&v>=0&&v<=mora(f.reading)),f.surface+' bounds');
  if(b.phrases){let next=1;for(const p of b.phrases){assert.equal(p.start,next,f.surface+' boundary');assert.ok(p.drop>=0&&p.drop<=p.end-p.start+1);next=p.end+1;}assert.equal(next,mora(f.reading)+1)}
  const inverse=get(f.surface,f.reading,'動詞');
  // A directly attested lexical analysis (e.g. 歩かす→歩かされる)
  // or homophonous forms (もらえ→もらえる) may have another valid analysis.
  assert.ok(inverse.some(x=>x.display===o.display&&x.base===o.base||x.forms.some(y=>y.surface===f.surface&&y.reading===f.reading)),f.surface+' inverse');
  count++;
 }
}
// Transparent split and same existing independent suffix rules, rather
// than a separate table for コピー/お茶/おしゃべり.
for(const [s,sr,n] of [['コピー','こぴー',1],['お茶','おちゃ',2],['おしゃべり','おしゃべり',2]]){
 for(const [tail,r] of [['させられました','させられました'],['していました','していました'],['したくなかった','したくなかった']]){
  const a=A.accents(s+tail,sr+r,'word','動詞'),b=A.accents(tail,r,'word','動詞');
  assert.deepEqual(Array.from(a.values),Array.from(b.values,v=>v?mora(sr)+v:n),s+tail);
  assert.deepEqual(nuclei(a),[n,...(b.phrases?nuclei(b):Array.from(b.values)).filter(Boolean).map(v=>v+mora(sr))],s+tail);
 }
}
// Conditional clause/independent arguments must not become fabricated lemmas.
for(const [s,r] of [['勉強しなければならなかった','べんきょうしなければならなかった'],['本を読んでいました','ほんをよんでいました'],['食べたら帰る','たべたらかえる']]){
 assert.equal(A.classifyItem(s).kind,'sentence',s);
 assert.ok(!get(s,r,'動詞').some(o=>o.chain),s+' no fabricated single predicate');
}
console.log('PASS: '+examples.length+' chained predicate inputs, '+count+' generated forms and reverse lookup; retained independent and nested phrase nuclei; excluded conditional clauses');
