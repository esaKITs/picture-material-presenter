const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),z=require('node:zlib');
const base=process.argv[2], dict=process.env.A5_DICT_DIR||base;
const assert=require('node:assert/strict');
const j=n=>JSON.parse(fs.readFileSync(path.join(dict,n))),gz=n=>z.gunzipSync(fs.readFileSync(path.join(dict,n)));
const ctx={console};ctx.window=ctx;vm.createContext(ctx);
for(const n of ['a5-romaji-core.js','a5-morphology.js','a5-reading.js'])vm.runInContext(fs.readFileSync(path.join(n==='a5-romaji-core.js'?dict:base,n),'utf8'),ctx);
const m=JSON.parse(gz('a5-morph-lexicon.json.gz')),b=gz('a5-morph-matrix.bin.gz');
ctx.A5Morph.init(m,new Int16Array(b.buffer,b.byteOffset,b.byteLength/2));
ctx.A5Reading.init(j('a5-reading-data.json'),j('a5-pronunciations.json'),j('a5-accent.json'),j('a5-pos.json'),j('a5-inflection-accent.json'),JSON.parse(gz('a5-unidic-lexical.json.gz')));
let rows=[];
const A=ctx.A5Reading;
for(const [s,p] of [
['聞く','動詞'],['吹く','動詞'],['書く','動詞'],['歩く','動詞'],['行く','動詞'],['泳ぐ','動詞'],['読む','動詞'],['飲む','動詞'],['話す','動詞'],['待つ','動詞'],['帰る','動詞'],['取る','動詞'],['買う','動詞'],['食べる','動詞'],['捨てる','動詞'],['見る','動詞'],['起きる','動詞'],['寝る','動詞'],['着る','動詞'],['切る','動詞'],['する','動詞'],['来る','動詞'],['勉強する','動詞'],['散歩する','動詞'],['ある','動詞'],['高い','形容詞'],['低い','形容詞'],['安い','形容詞'],['新しい','形容詞'],['赤い','形容詞'],['白い','形容詞'],['重い','形容詞'],['軽い','形容詞'],['いい','形容詞'],['良い','形容詞'],['多い','形容詞'],['広い','形容詞'],['おいしい','形容詞'],['面白い','形容詞'],['静か','形状詞'],['便利','形状詞'],['きれい','形状詞'],['好き','形状詞'],['元気','形状詞'],['簡単','形状詞']]){
 const c=A.convert(s,'double','word'),options=A.conjugationOptions(s,c.reading,p);
 const opts=options.length===1?options[0]:options.find(o=>o.display===s);
 if(s==='良い'){assert.ok(!c.reading,'Two readings require confirmation');continue;}
 assert.ok(opts,s+' has a verified paradigm');
 const a=A.accents(s,c.reading,'word',p,opts);
 const info=A.predicateInfo(s,c.reading,p,opts);
 let rr={s,p,reading:c.reading,group:info.groups,base:opts.base,nucleus:a.values,forms:[]};
 for(const f of opts.forms){
   const a=A.accents(f.surface,f.reading,'word',p,opts);
   const back=A.convert(f.surface,'double','word');
   const os=A.conjugationOptions(f.surface,f.reading,p);
   rr.forms.push({...f,values:a.values,source:a.source,preferred:a.preferred,phrases:a.phrases,back:back.reading,reverse:os.some(o=>o.base===opts.base&&o.display===opts.display)});
 }
 rows.push(rr);
 // console.log(s+' '+c.reading+' '+p+' '+info.groups.join('/')+' '+a.values+' | '+rr.forms.map(f=>f.key+':'+f.surface+':'+(f.values.join('/')||'?')+(f.preferred!=null?'*'+f.preferred:'')+(f.phrases?'('+f.phrases.map(p=>p.drop).join(',')+')':'')+(f.back!==f.reading?'!READ='+f.back:'')+(!f.reverse?'!BASE':'')).join(' '));
}

const get=(s,r,p='動詞')=>A.conjugationOptions(s,r,p);
const pick=(s,r,p='動詞')=>get(s,r,p).find(x=>x.display===s)||get(s,r,p)[0];
const val=(s,r,p,o)=>JSON.stringify(A.accents(s,r,'word',p,o).values);
const f=(o,k)=>o.forms.find(f=>f.key===k);
for(const [s,r,masu,te,nai,group] of [['切る','きる','切ります','切って','切らない','I'],['着る','きる','着ます','着て','着ない','II'],['帰る','かえる','帰ります','帰って','帰らない','I'],['変える','かえる','変えます','変えて','変えない','II']]){
 const o=pick(s,r);assert.ok(o,s);assert.equal(f(o,'masu').surface,masu);assert.equal(f(o,'te').surface,te);assert.equal(f(o,'nai').surface,nai);assert.equal(A.predicateInfo(s,r,'動詞',o).groups.join(),group);
}
const kiru=get('きる','きる');assert.equal(kiru.length,2);assert.equal(f(kiru.find(x=>x.display==='切る'),'te').surface,'きって');assert.equal(f(kiru.find(x=>x.display==='着る'),'te').surface,'きて');
assert.ok(get('きって','きって').some(o=>o.display==='切る'));assert.ok(!get('きって','きって').some(o=>o.display==='着る'));
for(const [s,r,invalid] of [['着った','きった','着る'],['切ます','きます','切る'],['帰ます','かえます','帰る'],['変りました','かえりました','変える']])assert.ok(!get(s,r).some(o=>o.display===invalid),s);
const suru=pick('する','する');assert.equal(A.predicateInfo('する','する','動詞',suru).groups.join(),'III');assert.equal(val('する','する','動詞',suru),'[0]');
for(const r of ['いい','よい']){const o=pick('良い',r,'形容詞');assert.ok(o);assert.equal(f(o,'dictionary').reading,r);assert.equal(f(o,'te').surface,'良くて');assert.equal(f(o,'nai').surface,'良くない');assert.equal(f(o,'ta').surface,'良かった')}
assert.equal(A.convert('良くない','double','word').reading,'よくない');
assert.ok(get('よくない','よくない','形容詞').some(x=>x.base==='いい'));
assert.ok(get('よくない','よくない','形容詞').some(x=>x.base==='よい'));
const takai=pick('高い','たかい','形容詞');
assert.equal(val('高くて','たかくて','形容詞',takai),'[1,2]');
assert.equal(A.accents('高くて','たかくて','word','形容詞',takai).preferred,1);
assert.equal(A.accents('高くない','たかくない','word','形容詞',takai).phrases.map(x=>x.drop).join(),'1,1');
const ooi=pick('多い','おおい','形容詞');assert.equal(A.accents('多くない','おおくない','word','形容詞',ooi).phrases.map(x=>x.drop).join(),'1,1');
const oishii=pick('おいしい','おいしい','形容詞');assert.equal(val('おいしくない','おいしくない','形容詞',oishii),'[]');
for(const t of ['無核型','有核型'])assert.equal(A.accents('おいしくない','おいしくない','word','形容詞',{...oishii,baseType:t}).phrases[0].drop,t==='無核型'?0:2);
const forms=rows.flatMap(r=>r.forms.map(f=>[r,f]));
for(const [r,f] of forms){const n=[...f.reading.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length;assert.ok(f.romaji,r.s+' '+f.surface+' romaji');assert.ok(f.values.every(v=>Number.isInteger(v)&&v>=0&&v<=n),f.surface+' accent bounds');assert.ok(f.reverse,r.s+' '+f.surface+' inverse lookup');if(f.phrases){assert.equal(f.phrases[0].start,1);assert.equal(f.phrases.at(-1).end,n);for(let i=0;i<f.phrases.length;i++){const p=f.phrases[i];assert.ok(p.drop>=0&&p.drop<=p.end-p.start+1);if(i)assert.equal(p.start,f.phrases[i-1].end+1)}}}
const mismatch=forms.filter(([r,f])=>f.back!==f.reading);for(const [r,f] of mismatch){assert.ok(['行って','行った','行ったら'].includes(f.surface)&&!f.back,'Unexpected reading difference: '+f.surface)}
console.log('PASS: '+rows.length+' paradigms, '+forms.length+' forms, inverse lookup, accent ranges, ambiguous readings, group-specific homophones, adjective variants and confirmed two-phrase contour.');
