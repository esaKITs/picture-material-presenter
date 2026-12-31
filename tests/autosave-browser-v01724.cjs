const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const launch={headless:true,args:['--no-sandbox']};if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME;browser=await chromium.launch(launch);
  for(const viewport of [{width:393,height:852},{width:1280,height:900}]){
   const context=await browser.newContext({viewport});const page=await context.newPage();page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const url='http://127.0.0.1:'+server.address().port+'/';await page.goto(url,{waitUntil:'domcontentloaded'});
   const editor=page.locator('#a5VocabDialog'),row=i=>editor.locator('tbody tr').nth(i),surface=i=>row(i).locator('[data-field=surface]'),reading=i=>row(i).locator('[data-field=reading]');
   const ready=()=>page.waitForFunction(()=>document.getElementById('a5VocabDialog').open&&document.getElementById('a5veStatus').textContent==='辞書準備済み',undefined,{timeout:90000});
   const more=async()=>{if(await page.locator('#mobileMoreBtn').isVisible()&&!await page.locator('#secondaryTools').evaluate(el=>el.classList.contains('open')))await page.locator('#mobileMoreBtn').click()};
   await page.locator('#startVocabDirectBtn').click();await ready();
   await surface(0).fill('紅葉');await reading(0).fill('もみじ');await reading(0).press('Tab');
   await editor.locator('[data-act=add]').click();await surface(1).fill('高い');await surface(1).press('Tab');
   // Use real pitch height editing and automatic draft storage before pressing Create.
   await row(1).getByRole('button',{name:'ピッチ曲線の高さを編集',exact:true}).click();const height=page.locator('.a5ve-height-dialog');await height.waitFor();
   await height.getByRole('button',{name:'選択範囲を上へ',exact:true}).click();await height.getByRole('button',{name:'完了',exact:true}).click();
   const initialDraft=await page.evaluate(()=>JSON.parse(localStorage.getItem('a5-input-draft-v1:new')));
   assert.equal(initialDraft.rows[0].data.reading,'もみじ');assert.ok(initialDraft.rows[1].data.pitchHeights?.values?.length);
   await page.reload({waitUntil:'domcontentloaded'});await ready();assert.equal(await surface(0).inputValue(),'紅葉');assert.equal(await reading(0).inputValue(),'もみじ');assert.equal(await surface(1).inputValue(),'高い');
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('a5-input-draft-v1:new')).rows[1].data.pitchHeights),initialDraft.rows[1].data.pitchHeights);
   await editor.locator('[data-act=build]').click();await editor.waitFor({state:'hidden'});await page.waitForFunction(()=>cards.length===2);
   const initialId=await page.evaluate(()=>currentMaterialIds[0]);assert.equal(await page.evaluate(()=>localStorage.getItem('a5-input-draft-v1:new')),null);
   // Existing edit is reflected immediately in the journal, and the editor reopens on refresh.
   await page.locator('#menuBtn').click();await ready();await surface(0).fill('薬');await reading(0).fill('くすり');
   await page.reload({waitUntil:'domcontentloaded'});await ready();assert.equal(await surface(0).inputValue(),'薬');assert.equal(await reading(0).inputValue(),'くすり');
   await editor.locator('[data-act=build]').click();await editor.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>currentMaterialIds[0]),initialId);
   assert.deepEqual(await page.evaluate(()=>cards.map(c=>c.answer.kanji)),['薬','高い']);
   // Presentation resume: shuffled ordering, current card, visibility, writing system and display settings.
   await more();await page.locator('#shuffleBtn').click();await page.locator('#nextBtn').click();if(await page.locator('#answer').evaluate(el=>el.classList.contains('hidden')))await page.locator('#answerBtn').click();
   await page.evaluate(()=>{const m=document.getElementById('answerMode');m.value='kanji';m.dispatchEvent(new Event('input',{bubbles:true}));m.dispatchEvent(new Event('change',{bubbles:true}));const tone=document.getElementById('imageTone');tone.value='color';tone.dispatchEvent(new Event('input',{bubbles:true}))});
   const state=await page.evaluate(()=>({id:current().id,order:order.map(i=>cards[i].id),answerVisible,accentVisible,mode:document.getElementById('answerMode').value,tone:document.getElementById('imageTone').value}));
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!restoringPresentation&&current()?.id&&document.body.classList.contains('has-material'));assert.deepEqual(await page.evaluate(()=>({id:current().id,order:order.map(i=>cards[i].id),answerVisible,accentVisible,mode:document.getElementById('answerMode').value,tone:document.getElementById('imageTone').value})),state);
   // Do not persist a learner's typed response or reopen learner mode.
   await more();await page.locator('#learnerModeBtn').click();const learner=page.locator('#learnerInputBar input');if(await learner.count()&&await learner.isEnabled())await learner.fill('学習者だけの回答');
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!restoringPresentation&&current()?.id);assert.equal(await page.evaluate(()=>learnerMode),false);assert.ok(!(await page.evaluate(()=>Object.values(localStorage).join('|'))).includes('学習者だけの回答'));
   assert.deepEqual(errors,[]);await context.close();
   // Media-only draft and image adjustment use the actual image file and same material IDs.
   const c2=await browser.newContext({viewport}),p2=await c2.newPage();p2.setDefaultTimeout(30000);const e2=[];p2.on('pageerror',e=>e2.push(e.message));await p2.goto(url,{waitUntil:'domcontentloaded'});
   const png=await p2.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').fillRect(0,0,32,64);return c.toDataURL('image/png').split(',')[1]});
   await p2.locator('#fileInput').setInputFiles({name:'image.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await p2.waitForFunction(()=>current()?.type==='image'&&document.body.classList.contains('has-material'));
   const imageId=await p2.evaluate(()=>current().id);await p2.locator('#sourceFollowupAdd').click();const ed=p2.locator('#a5VocabDialog');await p2.waitForFunction(()=>document.getElementById('a5VocabDialog').open&&document.getElementById('a5veStatus').textContent==='辞書準備済み',undefined,{timeout:90000});await ed.locator('tbody [data-field=surface]').fill('奈良');await ed.locator('tbody [data-field=reading]').fill('なら');
   await p2.reload({waitUntil:'domcontentloaded'});await p2.waitForFunction(()=>document.getElementById('a5VocabDialog').open&&document.getElementById('a5veStatus').textContent==='辞書準備済み',undefined,{timeout:90000});assert.equal(await ed.locator('tbody [data-field=surface]').inputValue(),'奈良');assert.equal(await ed.locator('tbody [data-field=reading]').inputValue(),'なら');await ed.locator('[data-act=build]').click();await ed.waitFor({state:'hidden'});assert.equal(await p2.evaluate(()=>current().id),imageId);
   const openMore=async()=>{if(await p2.locator('#mobileMoreBtn').isVisible()&&!await p2.locator('#secondaryTools').evaluate(el=>el.classList.contains('open')))await p2.locator('#mobileMoreBtn').click()};
   await openMore();await p2.locator('#imageEditBtn').click();const adjust=p2.locator('#imageAdjustment');await adjust.waitFor();await p2.waitForFunction(()=>!document.getElementById('cropApply').disabled);await p2.locator('#cropZoom').fill('150');await p2.locator('#cropApply').click();await adjust.waitFor({state:'hidden'});
   assert.equal(await p2.evaluate(()=>current().imageEdit.zoom),1.5);
   await p2.reload({waitUntil:'domcontentloaded'});await p2.waitForFunction(()=>!restoringPresentation&&current()?.type==='image'&&document.body.classList.contains('has-material'));assert.equal(await p2.evaluate(()=>current().imageEdit.zoom),1.5);assert.equal(await p2.evaluate(()=>current().answer.kanji),'奈良');assert.equal(await p2.evaluate(()=>current().id),imageId);
   assert.deepEqual(e2,[]);await c2.close();console.log('PASS AUTOSAVE '+viewport.width+'×'+viewport.height+': uncreated text/media draft, manual pitch, existing edit journal, order/current card/visibility/settings, learner privacy, image adjustment');
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
