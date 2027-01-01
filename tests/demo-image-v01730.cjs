const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.argv[2]||__dirname,h=fs.readFileSync(path.join(root,'index.html'),'utf8');
const ctx=vm.createContext({console});ctx.window=ctx;
for(const f of ['a5-romaji-core.js','a5-phonology.js','a5-devoicing.js','a5-card-ids.js','a5-ruby.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
ctx.__BETA_IMAGES={};
for(const m of h.matchAll(/window\.__BETA_IMAGES\['([^']+)'\]="(data:image\/webp;base64,[A-Za-z0-9+/=]+)";/g))ctx.__BETA_IMAGES[m[1]]=m[2];
const start=h.indexOf('const DEMO_BETA='),end=h.indexOf('const I_TO_U=',start);
vm.runInContext(h.slice(start,end)+';window.demo=DEMO_BETA;',ctx);
const all=ctx.demo,d=all.find(x=>x.cardCode==='A102'),a=d.answer;
assert.equal(all.length,10);assert.equal(all.filter(x=>x.cardCode==='A102').length,1);
assert.equal(d.surface,'汚い');assert.equal(a.kanji,'汚い');assert.equal(a.kana,'きたない');assert.equal(a.romaji,'kitanai');assert.equal(a.ruby,'汚[きたな]い');
assert.equal(a.accentDrop,'3');assert.equal(a.formsAccent.te,2);assert.equal(a.formsAccent.dictionary,3);
assert.equal(a.devoiceEnv,'k＿t');assert.deepEqual([...ctx.A5Devoicing.selected(a.devoiceAnalysis)],[1]);
assert.deepEqual([...ctx.A5Devoicing.selected(a.formsDevoice.te)],[1,4]);
assert.deepEqual([...ctx.A5Devoicing.selected(a.formsDevoice.masu)],[1,6]);
for(const [k,v] of Object.entries(a.formsKana)){
 assert.ok(a.forms[k]&&!a.forms[k].includes('低')&&!v.includes('ひく'),k);
 assert.equal(a.formsRomaji[k],ctx.A5RomajiCore.romaji(v,'double'),k);
 assert.ok(ctx.A5RomajiCore.alignMora(v,a.formsRomaji[k]),k);
 assert.ok(a.formsAccent[k]>=0&&a.formsAccent[k]<=ctx.A5Phonology.mora(v).length,k);
 assert.ok(ctx.A5Devoicing.selected(a.formsDevoice[k]).includes(1),k);
 if(a.formsAccentPhrases[k])assert.ok(ctx.A5Phonology.validPhrases(v,a.formsAccentPhrases[k]),k);
}
assert.equal(d.assetCode,'A102-v01730');
assert.ok(Buffer.from(d.dataUrl.split(',')[1],'base64').equals(fs.readFileSync(path.join(root,'demo/A102-v01730.webp'))));
const legacy=ctx.getDemoImage('A102','A102');assert.notEqual(legacy.dataUrl,d.dataUrl);assert.equal(legacy.assetCode,'A102');
assert.equal(ctx.getDemoImage('A102','A102-v01730').dataUrl,d.dataUrl);
assert.ok(h.includes("demo?'demo/'+(demo.assetCode||demo.cardCode)+'.webp'"));
assert.ok(h.includes('getDemoImage(it.cardCode,it.demoAssetCode||it.cardCode)'));
ctx.answerFromRow=a=>({...a});
ctx.itemEditId=(m,it,i)=>it.editId||m.id+':'+(i+1);
ctx.makeId=()=>'new-demo';ctx.renderLibrary=()=>{};ctx.startMaterials=async x=>{ctx.opened=x[0]};ctx.toast=()=>{};ctx.dbPut=async()=>true;
const oldSample={id:'old-demo',kind:'vocabSet',name:'esaKIT デモ教材 β課',items:[{cardCode:'A102',surface:'低い',answer:{kanji:'低い'}}]};
(async()=>{
 ctx.materials=[oldSample];await ctx.openBetaLesson();
 let it=ctx.opened.items.find(i=>i.cardCode==='A102');
 assert.equal(it.answer.kanji,'汚い');assert.equal(it.surface,'汚い');assert.equal(it.demoAssetCode,'A102-v01730');
 // previously edited canonical demo must not lose its old text or mismatched image
 const oldWithEdits={id:'old-edited',kind:'vocabSet',name:'esaKIT デモ教材 β課',items:[{cardCode:'A102',surface:'低い',answer:{kanji:'低い'}}],editedAnswers:{'old-edited:1':{kanji:'低い'}}};
 ctx.materials=[oldWithEdits];await ctx.openBetaLesson();
 assert.equal(ctx.materials.length,2);assert.equal(oldWithEdits.name,'サンプル教材（旧版・編集済み）');
 assert.equal(oldWithEdits.items[0].answer.kanji,'低い');assert.equal(ctx.opened.items.find(i=>i.cardCode==='A102').answer.kanji,'汚い');
 console.log('PASS: new card, 17 forms, accent/devoicing, embedded and external image byte identity, prior sample compatibility and reopening.');
})().catch(e=>{console.error(e);process.exit(1)});
