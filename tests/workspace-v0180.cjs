const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium',server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/',launch={headless:true};if(profile==='chromium'){launch.executablePath=process.env.A5_CHROME||undefined;launch.args=['--no-sandbox']}let browser;
try{browser=await (profile==='chromium'?chromium:webkit).launch(launch);
const profiles=profile==='chromium'?[{viewport:{width:1365,height:900}},{viewport:{width:393,height:852}}]:[devices[profile==='iphone-landscape'?'iPhone 13 landscape':profile==='ipad'?'iPad (gen 7)':'iPhone 13']];
for(const opts of profiles){
 const ctx=await browser.newContext({...opts,locale:'ja-JP',acceptDownloads:true}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});p.setDefaultTimeout(30000);
 const click=s=>p.locator(s).click(),visible=s=>p.locator(s).waitFor({state:'visible'}),hidden=s=>p.locator(s).waitFor({state:'hidden'}),state=f=>p.waitForFunction(f),tab=key=>click('#a5Tab-'+key),action=(key,n)=>click('#a5Action-'+key+'-'+n);
 await p.goto(url,{waitUntil:'domcontentloaded'});await state(()=>window.A5Workspace&&typeof startMaterials==='function');
 await click('#startDemoBtn');await state(()=>cards.length===10&&!openingMaterialView);await visible('#a5WorkTabs');await visible('#imgEl:not(.hidden)');await visible('#answer');await p.waitForTimeout(250);
 assert.equal(await p.locator('#a5ModeStatus').innerText(),'教材編集・確認');
 assert.equal(await p.locator('#a5WorkTabs button').count(),6);assert.ok(await p.locator('#a5PresentCurrent').isVisible());assert.ok(await p.locator('#practiceSettingsBtn').isHidden());
 console.log('CHECK workspace',profile,JSON.stringify(p.viewportSize()));
 // Check viewport boundaries and minimum visible stage area, including 6 tabs.
 const geometry=await p.evaluate(()=>({head:document.querySelector('#app>header').getBoundingClientRect().toJSON(),stage:document.querySelector('#stageWrap').getBoundingClientRect().toJSON(),dock:document.querySelector('#presentationDock').getBoundingClientRect().toJSON(),tabs:[...document.querySelectorAll('#a5WorkTabs button')].map(b=>b.getBoundingClientRect().toJSON()),width:innerWidth,height:innerHeight}));
 assert.ok(geometry.stage.height>100,JSON.stringify(geometry));for(const b of geometry.tabs)assert.ok(b.left>=-1&&b.right<=geometry.width+1&&b.width>=40&&b.height>=35,JSON.stringify(b));
 console.log('GEOMETRY '+JSON.stringify(geometry));if(profile!=='chromium'||p.viewportSize().width>1000)console.log('SCREEN_WORK:'+ (await p.screenshot({type:'jpeg',quality:55})).toString('base64'));
 // Navigate in check, start from current, switch to slide mode and verify card identity.
 await click('#nextBtn');await state(()=>idx===1);const cardId=await p.evaluate(()=>current().id);
 await click('#a5PresentCurrent');await visible('#a5PresentExit');await hidden('#a5WorkTabs');assert.equal(await p.locator('#a5ModeStatus').innerText(),'授業提示中');assert.equal(await p.evaluate(()=>current().id),cardId);
 await click('#answerBtn');await visible('#answer');assert.equal(await p.locator('#answerBtn').innerText(),'答えを隠す');
 if(profile!=='chromium'||p.viewportSize().width>1000)console.log('SCREEN_PRESENT:'+ (await p.screenshot({type:'jpeg',quality:55})).toString('base64'));
 await click('#a5PresentEdit');await visible('#a5VocabDialog[open]');assert.equal((await p.locator('#a5VocabDialog [data-act=build]').innerText()).trim(),'修正して提示に戻る');await click('#a5VocabDialog [data-act=build]');await hidden('#a5VocabDialog');await visible('#a5PresentExit');assert.equal(await p.evaluate(()=>current().id),cardId);
 await click('#a5PresentExit');await visible('#a5WorkTabs');assert.equal(await p.evaluate(()=>current().id),cardId);
 // All tabs, direct display settings and actual learner package preview.
 await tab('view');await action('view',0);await visible('#answerQuickDialog[open]');assert.equal(await p.locator('#answerQuickTitle').innerText(),'答えの表記');await p.locator('#quick-setAnswerMode').selectOption('romaji');await click('#answerQuickDialog .quick-return');
 await tab('output');await action('output',0);await visible('#sidePanel.open');await visible('#previewLearnerBtn');await click('#previewLearnerBtn');await visible('#learnerPreviewDialog[open]');
 const f=p.frameLocator('#learnerPreviewFrame');await f.locator('#practiceApp').waitFor({state:'visible'});await f.locator('#next').click();assert.equal(await f.locator('#count').innerText(),'2 / 10');await f.locator('#ansBtn').click();await f.locator('#answer:not([hidden])').waitFor({state:'visible'});await click('#editLearnerPreview');await visible('#a5VocabDialog[open]');await click('#a5VocabDialog [data-act=build]');await hidden('#a5VocabDialog');await visible('#a5WorkTabs');assert.equal(await p.evaluate(()=>idx),1);
 // Teacher copy and backup are independently named functions, not conflated.
 await tab('output');await action('output',1);await visible('#materialNameDialog[open]');assert.equal(await p.locator('#materialNameTitle').innerText(),'教師に配る教材');await p.locator('#materialNameInput').fill('テスト');assert.ok(await p.locator('#materialNameDone').isDisabled());await p.locator('#teacherRights').check();const [d]=await Promise.all([p.waitForEvent('download'),click('#materialNameDone')]);assert.equal(d.suggestedFilename(),'テスト_教師用.json');await hidden('#materialNameDialog');const saved=JSON.parse(fs.readFileSync(await d.path(),'utf8'));assert.equal(saved.cards.length,10);assert.equal(saved.appVersion,process.argv[4]||'0.18.0');assert.ok(saved.cards[0].answer.devoiceIndex);assert.equal(saved.formatVersion,2);assert.ok(saved.cards[0].imageParts?.length);assert.equal(saved.cards[0].image,undefined);
 await tab('file');await action('file',2);await visible('#materialNameDialog');assert.equal(await p.locator('#materialNameTitle').innerText(),'教材をバックアップ');await click('#materialNameCancel');
 // Label confirmation shows actual names and IDs.
 await tab('insert');await action('insert',3);await visible('#a5LabelDialog[open]');assert.equal(await p.locator('#a5LabelDialog .label-record').count(),10);await click('#a5ApplyLabels');await hidden('#a5LabelDialog');
 // Mobile picker and explicit first-slide entry.
 if(p.viewportSize().width<900){await click('#a5WorkCardList');await visible('#a5CardPicker');await p.locator('#a5CardPicker .a5-work-card').nth(3).click();await state(()=>idx===3)}
 await tab('slide');await action('slide',0);await state(()=>idx===0);await visible('#a5PresentExit');await click('#a5PresentExit');
 await tab('file');await action('file',0);await visible('#startDemoBtn');await hidden('#a5WorkTabs');
 assert.deepEqual(errors,[]);console.log('PASS workspace '+profile+' '+JSON.stringify(p.viewportSize()));await ctx.close()
}
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
