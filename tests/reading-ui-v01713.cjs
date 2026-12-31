const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),z=require('node:zlib');
const [base,target]=process.argv.slice(2);
const file=n=>path.resolve(target,n),old=n=>path.resolve(base,n);
const I=require(file('a5-input-reading.js'));
const bad=(s)=>({reading:s.includes('奈良')?'なりょうの':s.includes('高')?'こうくなります':s,romaji:'mock',status:'辞書'});
const read=(s,e)=>I.resolve(s,e,bad,s=>s,'word','double').reading;
let c=I.begin('',[],0,0);
I.preedit(c,'ならの');I.update(c,'ならの');I.update(c,'奈良の');
let evidence=I.finish(c,'奈良の');assert.equal(read('奈良の',evidence),'ならの');
assert.equal(read('奈良の',[]),'なりょうの','Without observed input, dictionary fallback only');
assert.equal(read('奈良の。',I.transition('奈良の','奈良の。',evidence)),'ならの。');
assert.equal(read('奈良の街',I.transition('奈良の','奈良の街',evidence)),'ならの街');
assert.deepEqual(I.transition('奈良の','大良の',evidence),[],'Editing kanji invalidates its old reading');
assert.deepEqual(I.transition('奈良の','京都の',evidence),[],'Pasted replacement is not assumed to be an IME conversion');
c=I.begin('',[],0,0);I.preedit(c,'たかくなります');I.update(c,'たかくなります');evidence=I.finish(c,'高くなります');assert.equal(read('高くなります',evidence),'たかくなります');
c=I.begin('',[],0,0);I.preedit(c,'ならの');evidence=I.finish(c,'奈良の');assert.equal(read('奈良の',evidence),'ならの','compositionupdate-only');
c=I.begin('',[],0,0);evidence=I.finish(c,'奈良の');assert.deepEqual(evidence,[]);
c=I.begin('奈良の',I.transition('ならの','奈良の',[],true),3,3);I.preedit(c,'もみじ');I.update(c,'奈良のもみじ');evidence=I.finish(c,'奈良の紅葉');assert.equal(read('奈良の紅葉',evidence),'ならのもみじ');
assert.equal(read('紅葉',I.transition('もみじ','紅葉',[],true)),'もみじ');
assert.equal(read('紅葉',I.transition('こうよう','紅葉',[],true)),'こうよう');
assert.equal(read('ならの',[]),'ならの');
// A separately tested intentional pitch update may change the source file.
if(process.argv[4]!=='--intentional-pitch-update')assert.equal(fs.readFileSync(old('a5-phonology.js'),'utf8'),fs.readFileSync(file('a5-phonology.js'),'utf8'));
const index=fs.readFileSync(file('index.html'),'utf8'),editor=fs.readFileSync(file('a5-vocab-editor.js'),'utf8');
assert.match(editor,/compositionstart/);assert.match(editor,/compositionend/);assert.match(editor,/compositionupdate/);assert.match(editor,/inputReadingEvidence/);assert.ok(index.indexOf('src="a5-input-reading.js')<index.indexOf('src="a5-vocab-editor.js'));
assert.match(index,/function editorAnswer\(r\)\{[^\n]*inputReadingEvidence/);
console.log('PASS: observed kana survives kanji conversion, later edits, multiple conversions, missing preedit fallback, distinct readings of same kanji, saved evidence');
// Real dictionaries, not mocks, when shipped alongside the build.
const dict=process.env.A5_DICT_DIR||target;
if(fs.existsSync(path.join(dict,'a5-morph-lexicon.json.gz'))){
 const j=n=>JSON.parse(fs.readFileSync(path.join(dict,n))),gz=n=>z.gunzipSync(fs.readFileSync(path.join(dict,n)));
 const ctx={console};ctx.window=ctx;vm.createContext(ctx);
 for(const n of ['a5-romaji-core.js','a5-morphology.js','a5-reading.js'])vm.runInContext(fs.readFileSync(n==='a5-romaji-core.js'?path.join(dict,n):file(n),'utf8'),ctx);
 const m=JSON.parse(gz('a5-morph-lexicon.json.gz')),b=gz('a5-morph-matrix.bin.gz');
 ctx.A5Morph.init(m,new Int16Array(b.buffer,b.byteOffset,b.byteLength/2));
 ctx.A5Reading.init(j('a5-reading-data.json'),j('a5-pronunciations.json'),j('a5-accent.json'),j('a5-pos.json'),j('a5-inflection-accent.json'),JSON.parse(gz('a5-unidic-lexical.json.gz')));
 for(const [s,r] of [['高くなります','たかくなります'],['高くなります。','たかくなります。'],['奈良の','ならの'],['高い','たかい'],['高く','たかく'],['聞きます','ききます'],['聞いて','きいて'],['食べます','たべます'],['靴下','くつした'],['高くない','たかくない'],['京都駅','きょうとえき'],['飲みました','のみました']]){
  for(const kind of ['word','sentence'])assert.equal(ctx.A5Reading.convert(s,'double',kind).reading,r,s+' / '+kind)
 }
 // The legacy accent analysis still uses the same calculation branch, whereas the
 // unconstrained reading path cannot pick a false prefix just for an accent value.
 assert.equal(ctx.A5Morph.analyze('高くなります','','',true).reading,'たかくなります');
 const sentence='去年奈良の紅葉を由美と見た。',converted=ctx.A5Reading.convert(sentence,'double','sentence');
 console.log('sentence',JSON.stringify(converted));
 const a=converted.alternatives.find(x=>x.surface==='紅葉');
 assert.ok(a.choices.includes('もみじ')&&a.choices.includes('こうよう'));
 assert.equal(converted.reading.slice(0,a.start)+'もみじ'+converted.reading.slice(a.end),'きょねんならのもみじをゆみとみた。');
 const candidates=ctx.A5Reading.readingCandidates;
 for(const [old,surface,expected] of [['もみじ','紅葉','もみじ'],['こうよう','紅葉','こうよう'],['ならの','奈良の','ならの'],['たかくなります','高くなります','たかくなります']]){
 const ev=I.verifiedReplacement(old,surface,[],candidates);
 console.log('verified',old,surface,JSON.stringify(ev));
 assert.equal(I.resolve(surface,ev,ctx.A5Reading.convert,ctx.A5Reading.fromReading,'sentence','double').reading,expected);
 }
 assert.deepEqual(I.verifiedReplacement('もみじ','奈良',[],candidates),[]);
 const mixed=I.resolve(sentence,I.transition('きょねん奈良の紅葉を由美と見た。',sentence,[],true),ctx.A5Reading.convert,ctx.A5Reading.fromReading,'sentence','double');
 assert.ok(mixed.alternatives.some(x=>x.surface==='紅葉'));
 console.log('PASS: real UniDic + reviewed dictionaries, 24 word/sentence reading cases');
}
