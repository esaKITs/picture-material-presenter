const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(process.argv[2]);
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
const server = http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 const target=fs.existsSync(file)&&fs.statSync(file).isDirectory()?path.join(file,'index.html'):file;
 if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'});
 fs.createReadStream(target).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  const launch={headless:true,args:['--no-sandbox']};
  if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME;
  browser=await chromium.launch(launch);
  for(const viewport of [{width:393,height:852},{width:1280,height:900}]){
   const context=await browser.newContext({viewport});
   const page=await context.newPage();
   page.setDefaultTimeout(20000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
   await page.locator('#startVocabDirectBtn').click();
   const dialog=page.locator('#a5VocabDialog');
   await page.waitForFunction(()=>document.getElementById('a5veStatus')?.textContent==='辞書準備済み',undefined,{timeout:90000});
   const row=dialog.locator('tbody tr').first(), surface=row.locator('input[data-field=surface]');
   const formText=()=>row.locator('.a5ve-form-text').allTextContents();
   async function enter(word,pos){
    await surface.fill(word);
    await surface.press('Tab');
    const select=row.locator('select[data-field=pos]');
    if(await select.count() && await select.inputValue()!==pos)await select.selectOption(pos);
   }
   await enter('きる','動詞');
   const candidate=row.locator('select[data-field=conjugation]');
   await candidate.waitFor();
   assert.equal(await candidate.locator('option').count(),3);
   await candidate.selectOption('切る|きる');
   let forms=await formText();assert.ok(forms.includes('きって')&&forms.includes('きります')&&!forms.includes('きて'),forms.join(','));
   assert.equal(await row.locator('[data-field=group]').inputValue(),'I');
   await candidate.selectOption('着る|きる');
   forms=await formText();assert.ok(forms.includes('きて')&&forms.includes('きます')&&!forms.includes('きって'),forms.join(','));
   assert.equal(await row.locator('[data-field=group]').inputValue(),'II');
   await enter('する','動詞');assert.equal(await row.locator('[data-field=group]').inputValue(),'III');
   assert.equal(await row.locator('[data-field=predType]').inputValue(),'無核型');
   await enter('良い','形容詞');
   await row.locator('input[data-field=reading]').fill('よい');
   await row.locator('input[data-field=reading]').press('Tab');
   forms=await formText();assert.ok(forms.includes('良くて')&&forms.includes('良くない')&&forms.includes('良かった'),forms.join(','));
   await enter('高い','形容詞');
   const negative=row.locator('.a5ve-form').filter({has:page.getByText('高くない',{exact:true})});
   assert.equal(await negative.count(),1);
   assert.ok(await negative.locator('svg path').count()>0,'高くない pitch curve');
   await enter('おいしい','形容詞');
   const delicious=row.locator('.a5ve-form').filter({has:page.getByText('おいしくない',{exact:true})});
   assert.equal(await delicious.count(),1);
   assert.equal(await delicious.locator('svg path').count(),0);
   assert.ok((await delicious.innerText()).includes('要確認'));
   await row.locator('[data-field=predType]').selectOption('有核型');
   assert.ok(await delicious.locator('svg path').count()>0);
   await row.locator('[data-field=predType]').selectOption('無核型');
   assert.ok(await delicious.locator('svg path').count()>0);
   // These cases must be classified by input alone, without selecting POS.
   for(const [word,pos,group,...expected] of [
    ['コピーする','動詞','III','コピーします','コピーして','コピーしない','コピーした'],
    ['コピーします','動詞','III','コピーする','コピーして','コピーしない'],
    ['テストする','動詞','III','テストします','テストして'],
    ['印刷する','動詞','III','印刷します','印刷して'],
    ['ダウンロードする','動詞','III','ダウンロードします','ダウンロードして'],
    ['いい','形容詞','','よくて','よくない','よかった'],
    ['営む','動詞','I','営みます','営んで'],
    ['植える','動詞','II','植えます','植えて'],
    ['痛ましい','形容詞','','痛ましくて','痛ましくない'],
    ['あいくるしい','形容詞','','あいくるしくて','あいくるしくない']
   ]){
    await surface.fill(word);await surface.press('Tab');
    assert.equal(await row.locator('select[data-field=pos]').inputValue(),pos,word+' automatic POS');
    if(group)assert.equal(await row.locator('[data-field=group]').inputValue(),group,word+' group');
    const fs=await formText();
    for(const f of expected)assert.ok(fs.includes(f),word+' missing '+f+': '+fs.join(','));
   }
   for(const [word,...expected] of [
    ['お茶する','お茶します','お茶して','お茶しない','お茶した','お茶できる'],
    ['お茶します','お茶する','お茶して','お茶しない'],
    ['お茶した','お茶する','お茶します'],
    ['ランチする','ランチします','ランチして'],
    ['ゲームする','ゲームします','ゲームして'],
    ['おしゃべりする','おしゃべりします','おしゃべりして'],
    ['お買い物する','お買い物します','お買い物して'],
    ['お昼ご飯する','お昼ご飯します','お昼ご飯して'],
    ['スマホする','スマホします','スマホして']
   ]){
    await surface.fill(word);await surface.press('Tab');
    assert.equal(await row.locator('select[data-field=pos]').inputValue(),'動詞',word+' automatic POS');
    assert.equal(await row.locator('[data-field=group]').inputValue(),'III',word+' group');
    const fs=await formText();
    for(const f of expected)assert.ok(fs.includes(f),word+' missing '+f+': '+fs.join(','));
    if(['お茶する','お茶します','ランチする','ゲームする','おしゃべりする'].includes(word))assert.ok(await row.locator('.a5ve-form svg path').count()>0,word+' verified nominal accent');
   }
   const phon=page.locator('.a5ve-phon-dialog.a5ve-sentence-dialog');
   await surface.fill('おしゃべりします');await surface.press('Tab');
   assert.ok((await formText()).includes('おしゃべりする'));
   await row.locator('[data-accent-column=front] button').click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),2,'two automatic phrases');
   assert.equal(await phon.getByRole('button',{name:'2モーラ目 しゃ',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await phon.getByRole('button',{name:'6モーラ目 ま',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'完了',exact:true}).click();
   assert.ok((await formText()).includes('おしゃべりする'),'conjugation remains after multi-phrase edit');
   await surface.fill('コピーする');await surface.press('Tab');
   await row.getByRole('button',{name:'コピーします のアクセント句・核を編集',exact:true}).click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),2);
   await phon.getByRole('button',{name:'2モーラ目 ぴ',exact:true}).click();
   await phon.getByRole('button',{name:'完了',exact:true}).click();
   await row.getByRole('button',{name:'コピーします のアクセント句・核を編集',exact:true}).click();
   assert.equal(await phon.getByRole('button',{name:'2モーラ目 ぴ',exact:true}).getAttribute('aria-pressed'),'true','per-form override retained');
   assert.equal(await phon.getByRole('button',{name:'5モーラ目 ま',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'自動判定に戻す',exact:true}).click();
   await row.getByRole('button',{name:'コピーします のアクセント句・核を編集',exact:true}).click();
   assert.equal(await phon.getByRole('button',{name:'1モーラ目 こ',exact:true}).getAttribute('aria-pressed'),'true','auto restore');
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   // Every form with two nuclei retains the independent する nucleus.
   for(const [spelling,idx,mora] of [['コピーしなかった',5,'な'],['コピーしたら',5,'た'],['コピーしよう',5,'よ'],['コピーできる',5,'き']]){
    await row.getByRole('button',{name:spelling+' のアクセント句・核を編集',exact:true}).click();
    assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),2,spelling);
    assert.equal(await phon.getByRole('button',{name:'1モーラ目 こ',exact:true}).getAttribute('aria-pressed'),'true',spelling);
    assert.equal(await phon.getByRole('button',{name:idx+'モーラ目 '+mora,exact:true}).getAttribute('aria-pressed'),'true',spelling);
    await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   }
   // Ambiguous suffix retains both complete accent candidates, and the editor
   // retains the common nominal nucleus even before the choice is made.
   const ba=row.locator('.a5ve-form').filter({has:page.getByText('コピーすれば',{exact:true})});
   assert.equal(await ba.locator('svg path').count(),0);
   await ba.getByRole('button',{name:'コピーすれば のアクセント句・核を編集',exact:true}).click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),2);
   assert.equal(await phon.getByRole('button',{name:'1モーラ目 こ',exact:true}).getAttribute('aria-pressed'),'true');
   assert.ok(await phon.getByRole('button',{name:'完了',exact:true}).isDisabled());
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   const baSelect=ba.getByRole('combobox',{name:'コピーすれば のアクセント候補',exact:true});
   const labels=await baSelect.locator('option').allTextContents();
   assert.ok(labels.slice(1).every(x=>x.includes('・')),labels.join(','));
   await baSelect.selectOption('5');
   await ba.getByRole('button',{name:'コピーすれば のアクセント句・核を編集',exact:true}).click();
   assert.equal(await phon.getByRole('button',{name:'1モーラ目 こ',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await phon.getByRole('button',{name:'5モーラ目 れ',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'自動判定に戻す',exact:true}).click();
   await surface.fill('コピーすれば');await surface.press('Tab');
   const baInput=row.locator('[data-accent-column=front] select');
   assert.equal((await baInput.locator('option[value="4"]').textContent()),'1・4');
   await baInput.selectOption('4');
   assert.ok((await row.locator('[data-accent-column=front]').innerText()).includes('1・4'));
   await row.locator('[data-accent-column=front] button').click();
   assert.equal(await phon.getByRole('button',{name:'1モーラ目 こ',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await phon.getByRole('button',{name:'4モーラ目 す',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   // Arbitrary words can be segmented while remaining words.
   await surface.fill('コピーする');await surface.press('Tab');
   await row.locator('[data-accent-column=front] button').click();
   await phon.getByRole('button',{name:'3モーラ目の後の境界',exact:true}).click();
   await phon.getByRole('button',{name:'4モーラ目 す',exact:true}).click();
   await phon.getByRole('button',{name:'完了',exact:true}).click();
   assert.ok((await formText()).includes('コピーします'),'word retained');
   assert.ok((await row.locator('[data-accent-column=front]').innerText()).includes('1・4'),'two nuclei retained');
   await surface.fill('ゼソピャする');await surface.press('Tab');
   assert.equal(await row.locator('.a5ve-form svg path').count(),0,'unknown nominal accent stays blank');
   await surface.fill('聞きました');await surface.press('Tab');
   assert.ok((await formText()).includes('聞く'),'existing verb must take precedence');
   await surface.fill('コピーする');await surface.press('Tab');
   await row.getByRole('button',{name:'コピーします のアクセント句・核を編集',exact:true}).click();
   await phon.getByRole('button',{name:'2モーラ目 ぴ',exact:true}).click();
   await phon.getByRole('button',{name:'完了',exact:true}).click();
   await dialog.locator('button[data-act=build]').click();
   await dialog.waitFor({state:'hidden'});
   const saved=await page.evaluate(()=>current()?.answer);
   assert.equal(saved.formsAccentPhrases.masu[0].drop,2,'form phrase saved in card');
   assert.equal(saved.formsAccentPhrases.masu[1].drop,2);
   assert.equal(saved.formAccentOverrides.masu.phrases.length,2);
   assert.equal(saved.formsAccentPhrases.negativePast[0].drop,1);
   assert.equal(saved.formsAccentPhrases.negativePast[1].drop,2);
   assert.equal(saved.formsAccentPhrases.potential[1].drop,2);
   assert.ok(!Object.hasOwn(saved.formsAccent,'conditionalBa'),'unresolved variants not guessed');
   await page.locator('#menuBtn').click();await dialog.waitFor();
   assert.ok((await formText()).includes('コピーします'));
   await row.getByRole('button',{name:'コピーします のアクセント句・核を編集',exact:true}).click();
   assert.equal(await phon.getByRole('button',{name:'2モーラ目 ぴ',exact:true}).getAttribute('aria-pressed'),'true','override survives reopening');
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   // A verified inflecting chain keeps its stem, suffixes and separate nuclei.
   for(const [word,lemma] of [['食べさせられなかった','食べさせられる'],['食べていました','食べている'],['お茶していました','お茶している'],['コピーしたくなかった','コピーしたい'],['高くなります','高くなる']]){
    await surface.fill(word);await surface.press('Tab');
    assert.equal(await row.locator('select[data-field=pos]').inputValue(),'動詞',word);
    assert.ok((await formText()).includes(lemma),word+': '+(await formText()).join(','));
   }
   await row.locator('[data-accent-column=front] button').click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),2);
   for(const label of ['1モーラ目 た','6モーラ目 ま'])assert.equal(await phon.getByRole('button',{name:label,exact:true}).getAttribute('aria-pressed'),'true',label);
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   await surface.fill('コピーしたい');await surface.press('Tab');
   await row.getByRole('button',{name:'コピーしたくなかった のアクセント句・核を編集',exact:true}).click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),3);
   for(const label of ['1モーラ目 こ','5モーラ目 た','7モーラ目 な'])assert.equal(await phon.getByRole('button',{name:label,exact:true}).getAttribute('aria-pressed'),'true',label);
   await phon.getByRole('button',{name:'2モーラ目 ぴ',exact:true}).click();
   await phon.getByRole('button',{name:'完了',exact:true}).click();
   await dialog.locator('button[data-act=build]').click();
   await dialog.waitFor({state:'hidden'});
   const chainSaved=await page.evaluate(()=>current()?.answer.formsAccentPhrases.negativePast);
   assert.equal(chainSaved.length,3);
   assert.deepEqual(chainSaved.map(x=>x.drop),[2,2,1]);
   await page.locator('#menuBtn').click();await dialog.waitFor();
   await row.getByRole('button',{name:'コピーしたくなかった のアクセント句・核を編集',exact:true}).click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),3);
   assert.equal(await phon.getByRole('button',{name:'2モーラ目 ぴ',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   // Compounds whose phrase structure cannot be decided from UniDic
   // alone show alternatives, not a plausible-looking default contour.
   await surface.fill('阪神大震災');await surface.press('Tab');
   assert.equal(await row.locator('input[data-field=reading]').inputValue(),'はんしんだいしんさい');
   assert.equal(await row.locator('[data-accent-column=front] input').inputValue(),'');
   await row.locator('[data-accent-column=front] button').click();
   await phon.getByRole('button',{name:'区切り候補：阪神｜大震災',exact:true}).click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),2);
   assert.equal(await phon.getByRole('button',{name:'1モーラ目 は',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await phon.getByRole('button',{name:'7モーラ目 し',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'完了',exact:true}).click();
   assert.ok((await row.locator('[data-accent-column=front]').innerText()).includes('1・7'));
   await surface.fill('留学生相談');await surface.press('Tab');
   await row.locator('[data-accent-column=front] button').click();
   assert.equal(await phon.getByRole('button',{name:'区切り候補：留学｜生相談',exact:true}).count(),0);
   await phon.getByRole('button',{name:'区切り候補：留学生｜相談',exact:true}).click();
   assert.equal(await phon.getByRole('button',{name:'2番目のアクセント句を無核にする',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   // Unambiguous bound prefix has an automatically calculated two-phrase candidate.
   await surface.fill('企業再調査');await surface.press('Tab');
   await row.locator('[data-accent-column=front] button').click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),2);
   assert.equal(await phon.getByRole('button',{name:'1モーラ目 き',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await phon.getByRole('button',{name:'6モーラ目 ちょ',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   // A teacher can choose more than two dictionary-aligned phrases, then
   // store and reopen them exactly as chosen.
   await surface.fill('日本語教育方法研究会');await surface.press('Tab');
   await row.locator('[data-accent-column=front] button').click();
   await phon.getByRole('button',{name:'8モーラ目の後の境界',exact:true}).click();
   await phon.getByRole('button',{name:'12モーラ目の後の境界',exact:true}).click();
   await phon.getByRole('button',{name:'この区切りで辞書の核を入れる',exact:true}).click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),3);
   assert.equal(await phon.getByRole('button',{name:'5モーラ目 きょ',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await phon.getByRole('button',{name:'2番目のアクセント句を無核にする',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await phon.getByRole('button',{name:'16モーラ目 う',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'完了',exact:true}).click();
   await dialog.locator('button[data-act=build]').click();await dialog.waitFor({state:'hidden'});
   const compoundSaved=await page.evaluate(()=>current()?.answer);
   assert.deepEqual(compoundSaved.accentPhrases.map(x=>[x.start,x.end,x.drop]),[[1,8,5],[9,12,0],[13,18,4]]);
   await page.locator('#menuBtn').click();await dialog.waitFor();
   await row.locator('[data-accent-column=front] button').click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),3);
   assert.equal(await phon.getByRole('button',{name:'2番目のアクセント句を無核にする',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   // Sentence: teacher chooses every boundary and nucleus. No inferred
   // dependency structure, no curve while any phrase is incomplete.
   await surface.fill('去年奈良の紅葉を由美と見た。');await surface.press('Tab');
   await row.locator('[data-field=itemKind]').selectOption('sentence');
   await row.locator('[data-field=reading]').fill('きょねんならのもみじをゆみとみた。');
   await row.locator('[data-field=reading]').press('Tab');
   await row.locator('[data-accent-column=front] button').click();
   assert.equal(await phon.locator('.a5ve-sentence-pitch-scroll svg path').count(),0);
   for(const j of [3,6,10,13])await phon.getByRole('button',{name:j+'モーラ目の後の境界',exact:true}).click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),5);
   assert.ok(await phon.getByRole('button',{name:'完了',exact:true}).isDisabled());
   for(const [j,m] of [[1,'きょ'],[4,'な'],[7,'も'],[11,'ゆ']])await phon.getByRole('button',{name:j+'モーラ目 '+m,exact:true}).click();
   assert.equal(await phon.locator('.a5ve-sentence-pitch-scroll svg path').count(),0,'incomplete sentence: no guessed curve');
   await phon.getByRole('button',{name:'14モーラ目 み',exact:true}).click();
   const previewPath=await phon.locator('.a5ve-sentence-pitch-scroll svg path').getAttribute('d');
   assert.equal(await phon.locator('.a5ve-preview-nucleus').count(),5);
   assert.equal(await phon.locator('.a5ve-pitch-labels span').count(),15);
   assert.ok(await phon.locator('.a5ve-sentence-pitch-scroll').evaluate(el=>el.scrollWidth>=el.clientWidth));
   if(viewport.width===393)assert.ok(await phon.locator('.a5ve-sentence-pitch-scroll').evaluate(el=>el.scrollWidth>el.clientWidth),'long mobile preview scrolls instead of compressing morae');
   await phon.getByRole('button',{name:'完了',exact:true}).click();
   await dialog.locator('button[data-act=build]').click();await dialog.waitFor({state:'hidden'});
   const sentenceSaved=await page.evaluate(()=>current()?.answer);
   assert.deepEqual(sentenceSaved.accentPhrases.map(x=>[x.start,x.end,x.drop]),[[1,3,1],[4,6,1],[7,10,1],[11,13,1],[14,15,1]]);
   assert.equal(sentenceSaved.materialKind,'sentence');
   // Show the answer and verify the exact same path and five nuclei.
   if(await page.locator('#answer').evaluate(el=>el.classList.contains('hidden')))await page.locator('#answerBtn').click();
   await page.locator('#answer .phonology-curve-svg path').waitFor();
   assert.equal(await page.locator('#answer .phonology-curve-svg path').getAttribute('d'),previewPath);
   assert.equal(await page.locator('#answer .accent-drop').count(),5);
   assert.equal(await page.locator('#answer .phonology-mora').count(),15);
   assert.ok((await page.locator('#answer').innerText()).includes('。'));
   // Verify actual saved material, not merely transient DOM state.
   await page.locator('#menuBtn').click();await dialog.waitFor();
   await row.locator('[data-accent-column=front] button').click();
   assert.equal(await phon.locator('.a5ve-sentence-phrase').count(),5);
   assert.equal(await phon.locator('.a5ve-sentence-pitch-scroll svg path').getAttribute('d'),previewPath);
   await phon.getByRole('button',{name:'3番目のアクセント句を無核にする',exact:true}).click();
   assert.equal(await phon.locator('.a5ve-preview-nucleus').count(),4);
   const editedPath=await phon.locator('.a5ve-sentence-pitch-scroll svg path').getAttribute('d');
   assert.notEqual(editedPath,previewPath);
   await phon.getByRole('button',{name:'完了',exact:true}).click();
   await page.waitForFunction(()=>document.getElementById('a5veAutoSaveStatus')?.textContent==='保存済み');
   await dialog.locator('button[data-act=build]').click();await dialog.waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>current()?.answer.accentPhrases[2].drop),0);
   await page.locator('#menuBtn').click();await dialog.waitFor();
   await row.locator('[data-accent-column=front] button').click();
   assert.equal(await phon.locator('.a5ve-sentence-pitch-scroll svg path').getAttribute('d'),editedPath);
   assert.equal(await phon.getByRole('button',{name:'3番目のアクセント句を無核にする',exact:true}).getAttribute('aria-pressed'),'true');
   await phon.getByRole('button',{name:'キャンセル',exact:true}).click();
   assert.deepEqual(errors,[],'Unexpected JS errors');
   console.log('PASS browser editor at '+viewport.width+'×'+viewport.height+': dictionary loads; kana homophone selection; verb group; 良い reading; adjective pitch curve; ambiguous accent selection; automatic POS and general conjugation; productive noun+suru expressions; chained auxiliaries and three independently editable nuclei; compound alternatives; five-phrase sentence; incomplete state, identical presentation curve, post-edit autosave and reopen');
   await context.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
