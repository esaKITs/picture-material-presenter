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

const cases=[
 ['春休み','はるやすみ',3],['夏休み','なつやすみ',3],
 ['東京大学','とうきょうだいがく',5],['秋田沖地震','あきたおきじしん',6],
 ['国際問題','こくさいもんだい',5],['電話番号','でんわばんごう',4],
 ['方法','ほうほう',0],['大震災','だいしんさい',3]
];
const plain=(a)=>JSON.parse(JSON.stringify(a));
for(const [s,r,value] of cases){
 assert.equal(A.convert(s,'double','word').reading,r,s);
 const a=A.accents(s,r,'word','名詞');assert.deepEqual(plain(a.values),[value],s);
 assert.ok(!a.phrases,s+' not arbitrarily multiple phrases');
}
const unresolved=[
 ['阪神大震災','はんしんだいしんさい','阪神｜大震災',[1,3]],
 ['東京大空襲','とうきょうだいくうしゅう','東京｜大空襲',[0,3]],
 ['関東大震災','かんとうだいしんさい','関東｜大震災',[1,3]],
 ['日本新記録','にほんしんきろく','日本｜新記録',[2,3]],
 ['留学生相談','りゅうがくせいそうだん','留学生｜相談',[4,0]],
 ['憲法改正','けんぽうかいせい','憲法｜改正',[1,0]],
 ['自画自賛','じがじさん','自画｜自賛',[1,0]],
 ['国際交流','こくさいこうりゅう','国際｜交流',[0,0]]
];
for(const [s,r,label,nuclei] of unresolved){
 assert.equal(A.convert(s,'double','word').reading,r,s);
 const a=A.accents(s,r,'word','名詞');assert.deepEqual(plain(a.values),[],s+' not forced');
 const partitions=A.compoundPhraseOptions(s,r),p=partitions.find(p=>p.label===label);assert.ok(p,s+' candidate');
 assert.deepEqual(plain(p.phrases.map(v=>v.drop)),nuclei,s);
 assert.ok(A.compoundSingleOption(s,r)?.phrases.length===1,s+' one-phrase alternative');
}
assert.ok(A.compoundPhraseOptions('留学生相談','りゅうがくせいそうだん').every(p=>p.label!=='留学｜生相談'),'reviewed noun not split');
const auto=[
 ['企業再調査','きぎょうさいちょうさ',[1,3]],['実験再測定','じっけんさいそくてい',[0,3]],
 ['関東低気圧','かんとうていきあつ',[1,3]]
];
for(const [s,r,values] of auto){
 assert.equal(pos(s,r),'名詞',s);
 const a=A.accents(s,r,'word','名詞');assert.deepEqual(plain(a.phrases?.map(v=>v.drop)),values,s);
 assert.equal(a.phrases.length,2);assert.ok(a.source.includes('算出候補'));
}
// Arbitrary numbers of teacher-specified phrase boundaries use the same
// reading-aligned constituent lookup. No segmentation between 日本 and 語.
const s='日本語教育方法研究会',r='にほんごきょういくほうほうけんきゅうかい';
const p=A.compoundPhraseOptions(s,r,[8,12])[0];
assert.equal(p.label,'日本語教育｜方法｜研究会');assert.deepEqual(plain(p.phrases.map(v=>[v.start,v.end,v.drop])),[[1,8,5],[9,12,0],[13,18,4]]);
assert.equal(A.compoundPhraseOptions(s,r,[3,12]).length,0);
assert.equal(A.compoundPhraseOptions('阪神大震災','はんじんだいしんさい').length,0);
assert.equal(A.compoundPhraseOptions('食べていました','たべていました').length,0);
assert.equal(A.compoundPhraseOptions('本を読む','ほんをよむ').length,0);
const q=A.compoundPhraseOptions('国際化推進センター','こくさいかすいしんせんたー',[5,9])[0];
assert.equal(q.label,'国際化｜推進｜センター');assert.equal(q.phrases.length,3);
console.log('PASS: '+(cases.length+unresolved.length+auto.length+2)+' compound cases, verified single phrases, separately selectable constituent accents, protected lexical spans, exclusive prefixes, three or more phrase boundaries, and rejected mismatched readings/predicates');
