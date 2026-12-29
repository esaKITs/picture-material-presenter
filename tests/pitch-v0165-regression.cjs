// Regression suite for the assembled verification build. Run with:
// node tests/pitch-v0165-regression.cjs _site/check-v0165
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib'), assert=require('node:assert/strict');
const root=process.argv[2]; if(!root)throw Error('Pass the assembled release directory');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const json=f=>JSON.parse(read(f));
const unpack=f=>{const b=fs.readFileSync(path.join(root,f));return b[0]===31&&b[1]===139?zlib.gunzipSync(b):b};
const w={};
for(const f of ['a5-romaji-core.js','a5-phonology.js','a5-reading.js','a5-form-settings.js','a5-morphology.js'])new Function('window',read(f))(w);
const matrix=unpack('a5-morph-matrix.bin.gz');
w.A5Morph.init(JSON.parse(unpack('a5-morph-lexicon.json.gz').toString('utf8')),new Int16Array(matrix.buffer.slice(matrix.byteOffset,matrix.byteOffset+matrix.byteLength)));
const R=w.A5Reading,P=w.A5Phonology,F=w.A5Forms;
R.init(...['a5-reading-data.json','a5-pronunciations.json','a5-accent.json','a5-pos.json','a5-inflection-accent.json'].map(json),JSON.parse(unpack('a5-unidic-lexical.json.gz').toString('utf8')));
const html=read('index.html'), declaration=html.split('\n').find(l=>l.startsWith('const DEMO_BETA='));
const img=Object.fromEntries(['N101','N102','N103','N104','N105','V101','V102','V103','A101','A102'].map(k=>[k,k]));
const demos=new Function('window',declaration+';return DEMO_BETA')({__BETA_IMAGES:img});
assert.equal(demos.length,10);
const by=s=>demos.find(d=>d.surface===s).answer;
const eq=(a,b,m)=>assert.equal(JSON.stringify(a),JSON.stringify(b),m);
let forms=0, phrases=0, unresolved=0;
function curve(y,d,ps){
 assert.ok(y);assert.ok(Number.isInteger(d)&&d>=0&&d<=P.mora(y).length, y+' invalid drop '+d);
 if(ps){assert.ok(P.validPhrases(y,ps),y+' invalid phrases');assert.equal(P.nuclei(y,ps,0).at(-1)||0,d,y+' inconsistent last nucleus')}
 const pts=P.pitchPoints(y,ps||d);assert.ok(pts.length>20,y+' missing curve');assert.ok(pts.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&y>=0&&y<=32),y+' invalid points');
 assert.ok(P.path(y,ps||d).startsWith('M '));
}
for(const demo of demos){
 const a=demo.answer;
 assert.equal(demo.dataUrl,demo.cardCode);
 if(!a.forms)continue;
 assert.equal(Number(a.accentDrop),a.formsAccent.input,demo.surface+' input accent mismatch');
 const paradigm=R.conjugationOptions(a.forms.dictionary,a.formsKana.dictionary,a.pos).find(o=>o.display===a.forms.dictionary&&o.base===a.formsKana.dictionary);assert.ok(paradigm,demo.surface+' paradigm');
 for(const [k,y] of Object.entries(a.formsKana)){
  assert.ok(a.forms[k],k);assert.ok(w.A5RomajiCore.alignMora(y,a.formsRomaji[k]),'romaji alignment: '+y);
  const result=R.accents(a.forms[k],y,'word',a.pos,paradigm);assert.ok(result.values.includes(a.formsAccent[k]),demo.surface+' '+k+' no longer matches current rules');if(result.phrases)eq(a.formsAccentPhrases[k],result.phrases,demo.surface+' '+k+' phrase drift');
  curve(y,a.formsAccent[k],a.formsAccentPhrases[k]);forms++;if(a.formsAccentPhrases[k])phrases++;
 }
 for(const prefs of [{},{naNegative:'naDeWaNai',naPoliteNegative:'naDeWaArimasen'},{naBasic:'adnominal',naPoliteNegative:'naJaNaiDesu'}]){
  for(const opt of F.groupOptions([{answer:a}],'all',prefs)){
   const [k]=F.selected({answer:a},opt.key,'',prefs);assert.ok(Object.hasOwn(a.formsAccent,k),demo.surface+' '+k+' missing mapping');
  }
 }
}
assert.equal(forms,103);assert.equal(phrases,26);
eq([by('聞きます').accentDrop,by('聞きます').formsAccent.ta],['3',0]);
eq([by('捨てます').accentDrop,by('捨てます').formsAccent.ta],['3',0]);
eq(by('低い').formsAccent.te,1);
eq(P.nuclei('ひくくない',by('低い').formsAccentPhrases.nai,0),[1,4]);
eq(P.nuclei('すきじゃない',by('好き').formsAccentPhrases.naJaNai,0),[2,4]);
eq(P.phraseLabel('ひくくない',by('低い').formsAccentPhrases.nai,'both'),'1・4 / -5・-2');
const model=P.fujisaki('たかくない',by('低い').formsAccentPhrases.nai),centres=Array.from({length:5},(_,i)=>model.at((i+.5)*model.duration/5));assert.ok(centres[0]>centres[3]&&centres[3]>centres[2]&&centres[3]>centres[4],'negative downstep shape');
// A stored legacy reading must not donate its dictionary accent to a different, unanalysed inflected form.
const displayFn=html.split('\n').find(l=>l.startsWith('function accentVariantForDisplayedForm('));
const lookup=new Function('A5Phonology','accentVariantForCurrent','splitMora',displayFn+';return accentVariantForDisplayedForm')(P,()=>({variant:{drop:2,pattern:''}}),P.mora);
assert.equal(lookup({answer:{kana:'ひくい',forms:{nai:'低くない'},formsAccent:{}}},'ひくくない','nai'),null);
assert.equal(lookup({answer:{kana:'ひくい',formsAccent:{nai:99}}},'ひくくない','nai'),null);
assert.equal(lookup({answer:{kana:'ひくい',formsAccent:{nai:0}}},'ひくくない','nai').drop,0);
eq(P.nuclei('ひくくない',lookup({answer:by('低い')},'ひくくない','nai').phrases,0),[1,4]);
// Freshly entered words: exercise the editor's per-form calculation using real dictionary files.
const words=[['高い','たかい','形容詞'],['低い','ひくい','形容詞'],['安い','やすい','形容詞'],['新しい','あたらしい','形容詞'],['古い','ふるい','形容詞'],['いい','いい','形容詞'],['好き','すき','形状詞'],['静か','しずか','形状詞'],['聞く','きく','動詞'],['吹く','ふく','動詞'],['捨てる','すてる','動詞'],['食べる','たべる','動詞'],['起きる','おきる','動詞'],['帰る','かえる','動詞'],['行く','いく','動詞'],['来る','くる','動詞'],['する','する','動詞'],['勉強する','べんきょうする','動詞']];
let generated=0;
for(const [word,y,pos] of words){
 const opt=R.conjugationOptions(word,y,pos).find(c=>c.display===word&&c.base===y);assert.ok(opt,word+' paradigm');
 const a=R.accents(word,y,'word',pos,opt),v=R.selectedAccent(a),row={kind:'word',surface:word,reading:y,pos,accent:v,accentPhrases:a.phrases,accentCandidates:a.values};
 for(const f of opt.forms){
  const res=R.formAccent(row,f,opt),d=R.selectedAccent(res);generated++;
  if(d==null){unresolved++;assert.ok(res.values.length>1,word+' '+f.key+' has no candidate');continue}
  curve(f.reading,d,res.phrases);
 }
}
for(const [word,y,pos,expected] of [['高くて','たかくて','形容詞',[1]],['高くない','たかくない','形容詞',[1,4]],['低くない','ひくくない','形容詞',[1,4]],['高くなかった','たかくなかった','形容詞',[1,4]],['好きじゃない','すきじゃない','形状詞',[2,4]],['静かではありません','しずかではありません','形状詞',[1,9]]]){
 const opt=R.conjugationOptions(word,y,pos),a=R.accents(word,y,'word',pos,opt.length===1?opt[0]:null),d=R.selectedAccent(a);
 eq(P.nuclei(y,a.phrases,d),expected,word);curve(y,d,a.phrases);
}
console.log(JSON.stringify({sampleCards:demos.length,sampleForms:forms,multiPhraseSampleForms:phrases,newInputForms:generated,ambiguousForms:unresolved}));
