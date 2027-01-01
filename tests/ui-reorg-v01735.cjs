const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
const wait=async(page,fn)=>page.waitForFunction(fn);
async function bounds(page,id){const box=await page.locator(id).boundingBox();assert.ok(box,id+' visible');return box}
async function assertFits(page,id){const r=await bounds(page,id),v=page.viewportSize();assert.ok(r.x>=-1&&r.y>=-1&&r.x+r.width<=v.width+1&&r.y+r.height<=v.height+1,id+' inside viewport: '+JSON.stringify(r));assert.ok(r.width>=43.5&&r.height>=43.5,id+' target >=44px '+JSON.stringify(r))}
async function openDisplay(page){await page.locator('#answerSettingsBtn').click();await page.locator('#answerQuickDialog[open]').waitFor();assert.equal(await page.locator('#answerQuickTitle').innerText(),'表示設定');assert.equal(await page.locator('#answerQuickDialog .quick-category').count(),5);assert.equal(await page.locator('#quick-answerFont').count(),0);assert.equal(await page.locator('#answerQuickDialog .preset-choice').count(),0)}
async function category(page,name){await page.locator('#answerQuickDialog .quick-category').filter({hasText:name}).click();assert.equal(await page.locator('#answerQuickTitle').innerText(),name);await assertFits(page,'#answerQuickDialog .quick-back');await assertFits(page,'#answerQuickDialog .quick-return')}
async function back(page,bottom=false){await page.locator(bottom?'#answerQuickDialog .quick-back-bottom':'#answerQuickDialog .quick-back').click();assert.equal(await page.locator('#answerQuickTitle').innerText(),'表示設定')}
async function close(page){await page.locator('#answerQuickDialog .quick-return').click();await page.locator('#answerQuickDialog').waitFor({state:'hidden'})}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
 const launch={headless:true};if(profile==='chromium'){launch.args=['--no-sandbox'];if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME}
 browser=await (profile==='chromium'?chromium:webkit).launch(launch);
 const contexts=profile==='chromium'?[{viewport:{width:1280,height:900}},{viewport:{width:393,height:852}},{viewport:{width:320,height:640}}]:profile==='iphone-landscape'?[{...devices['iPhone 13 landscape']}]:profile==='ipad'?[devices['iPad (gen 7)']]:[devices['iPhone 13']];
 for(const opts of contexts){
  const ctx=await browser.newContext({...opts,locale:'ja-JP',acceptDownloads:true}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});page.setDefaultTimeout(30000);
  await page.goto(url,{waitUntil:'domcontentloaded'});await wait(page,()=>typeof openBetaLesson==='function'&&!document.body.classList.contains('has-material'));
  assert.ok(await page.locator('#presentationDock').isHidden());assert.ok(await page.locator('#homeBtn').isHidden());
  await page.locator('#startDemoBtn').click();await wait(page,()=>cards.length===10&&!materialBusy&&!openingMaterialView);
  await page.locator('#imgEl:not(.hidden)').waitFor();
  await page.waitForTimeout(350);
  console.log('HEADER '+JSON.stringify(await page.locator('#menuBtn').evaluate(e=>({rect:e.getBoundingClientRect().toJSON(),html:e.outerHTML,styles:{w:getComputedStyle(e).width,h:getComputedStyle(e).height,display:getComputedStyle(e).display},viewport:[innerWidth,innerHeight]}))));
  if(page.viewportSize().width<=400)console.log('SCREEN_DOCK:'+ (await page.screenshot({type:'jpeg',quality:60})).toString('base64'));
  for(const id of ['#menuBtn','#homeBtn','#practiceSettingsBtn','#answerSettingsBtn','#mobileMoreBtn','#prevBtn','#answerBtn','#nextBtn'])await assertFits(page,id);
  const buttons=await Promise.all(['#practiceSettingsBtn','#answerSettingsBtn','#mobileMoreBtn'].map(id=>bounds(page,id)));assert.ok(Math.max(...buttons.map(b=>b.width))-Math.min(...buttons.map(b=>b.width))<=1.5,'three equal option buttons');assert.ok(Math.abs(buttons[1].x-buttons[0].x-buttons[0].width-(buttons[2].x-buttons[1].x-buttons[1].width))<2,'equal option gaps');
  const stage=await bounds(page,'#stageWrap'),dock=await bounds(page,'#presentationDock'),head=await bounds(page,'#app>header');assert.ok(dock.y>=stage.y+stage.height-1&&stage.y>=head.y+head.height-1,'stage must be between header and bottom dock');
  assert.ok(await page.locator('#pageCounter').isHidden(),'only one page count outside fullscreen');assert.equal(await page.locator('#counter').innerText(),'1 / 10');assert.equal(await page.locator('#answerBtn').innerText(),'答えを見る');
  await page.locator('#answerBtn').click();await page.locator('#answer').waitFor();assert.equal(await page.locator('#answerBtn').innerText(),'答えを隠す');
  await page.locator('#nextBtn').click();await wait(page,()=>idx===1);await page.locator('#prevBtn').click();await wait(page,()=>idx===0);
  await openDisplay(page);
  if(page.viewportSize().width<=400)console.log('SCREEN_SETTINGS:'+(await page.screenshot({type:'jpeg',quality:60})).toString('base64'));
  await category(page,'答えの表記');await page.locator('#quick-setAnswerMode').selectOption('romaji');assert.equal(await page.locator('#answerMode').inputValue(),'romaji');await back(page,true);
  await category(page,'音声情報');assert.ok(await page.locator('#answerQuickDialog .accent-timing-options').isVisible());
  await page.locator('#answerQuickDialog .accent-timing-choice').filter({hasText:'文字と同時に表示'}).click();assert.equal(await page.locator('#accentAutoMode').inputValue(),'withAnswer');
  await back(page);
  await category(page,'文字の見た目');assert.ok(await page.locator('#quick-fontSize').isVisible());assert.ok(await page.locator('#answerQuickDialog .quick-font-advanced').isVisible());assert.ok(await page.locator('#loadLocalFontsBtn').isHidden());
  await page.locator('#answerQuickDialog .quick-font-advanced summary').click();assert.ok(await page.locator('#loadLocalFontsBtn').isVisible());assert.ok(await page.locator('#fontSearch').isVisible());
  await page.locator('#quick-fontWeight').selectOption('700');assert.equal(await page.locator('#fontWeight').inputValue(),'700');assert.ok(await page.locator('#loadLocalFontsBtn').isVisible());
  await back(page);await category(page,'答えの配置');assert.ok(await page.locator('#quick-answerPos').isVisible());await back(page,true);
  await category(page,'画像の表示');await page.locator('#quick-imageTone').selectOption('color');assert.ok(await page.locator('#stageWrap').evaluate(e=>e.classList.contains('tone-color')));await page.locator('#quick-imageTone').selectOption('mono');await close(page);
  assert.match(await page.locator('#notationSummary').innerText(),/ローマ字/);
  await page.locator('#answerBtn').click();await page.locator('#answer').waitFor();assert.equal(await page.locator('#answer .romaji-phonology .phonology-mora-row').textContent(),'kutsu');
  await page.locator('#practiceSettingsBtn').click();assert.equal(await page.locator('#answerQuickTitle').innerText(),'練習方法');assert.ok(await page.locator('#answerQuickDialog .preset-choice').filter({hasText:'て形変換練習'}).isVisible());assert.equal(await page.locator('#quick-answerFont').count(),0);
  await page.locator('#answerQuickDialog .preset-choice').filter({hasText:'て形変換練習'}).click();await page.locator('#answerQuickDialog').waitFor({state:'hidden'});assert.equal(await page.locator('#lessonPreset').inputValue(),'te');assert.match(await page.locator('#practiceSummary').innerText(),/て形変換/);
  await page.locator('#practiceSettingsBtn').click();await page.getByRole('button',{name:'学習者モードを開始'}).click();assert.ok(await page.locator('#learnerInputBar').isVisible());assert.ok(await page.locator('#answerMode').isVisible());assert.match(await page.locator('#answerSettingsBtn').innerText(),/教師に戻る/);await assertFits(page,'#answerSettingsBtn');await page.locator('#answerSettingsBtn').click();assert.ok(await page.locator('#learnerInputBar').isHidden());
  await page.locator('#mobileMoreBtn').click();assert.ok(await page.locator('#secondaryTools').isVisible());assert.ok(await page.locator('#shuffleBtn').isVisible());assert.ok(await page.locator('#drawModeBtn').isVisible());assert.ok(await page.locator('#imageEditBtn').isVisible());assert.ok(await page.locator('#fullscreenBtn').isVisible());assert.ok(await page.locator('#secondaryTools #colorModeBtn').isHidden());
  await page.locator('#toolsSettingsBtn').click();assert.equal(await page.locator('#answerQuickTitle').innerText(),'書き込み・操作設定');await page.locator('#quick-penMode').selectOption('eraser');assert.equal(await page.locator('#penMode').inputValue(),'eraser');await close(page);
  await page.locator('#mobileMoreBtn').click();await page.locator('#drawModeBtn').click();assert.ok(await page.locator('#floatingTools').isVisible());await page.locator('#stopDrawingBtn').click();assert.ok(await page.locator('#floatingTools').isHidden());
  await page.locator('#menuBtn').click();await page.locator('#a5VocabDialog[open]').waitFor();assert.ok(await page.locator('.a5ve-manage').isVisible());await page.locator('.a5ve-manage').click();await page.locator('#a5VocabDialog').waitFor({state:'hidden'});await page.locator('#sidePanel.open').waitFor();assert.equal(await page.locator('[data-tab-target=teach]').count(),0);assert.ok(await page.locator('[data-tab-target=distribute]').isVisible());assert.ok(await page.locator('[data-tab-target=quiz]').isVisible());await page.locator('[data-tab-target=distribute]').click();assert.ok(await page.locator('#previewLearnerBtn').isVisible());await page.locator('[data-tab-target=quiz]').click();assert.ok(await page.locator('#createQuizPrintBtn').isVisible());await page.locator('#backToPresentationBtn').click();await page.locator('#sidePanel:not(.open)').waitFor();await page.locator('#homeBtn').click();await wait(page,()=>!document.body.classList.contains('has-material'));assert.ok(await page.locator('#presentationDock').isHidden());assert.ok(await page.locator('#startDemoBtn').isVisible());
  assert.deepEqual(errors,[]);console.log('PASS UI reorg '+profile+' '+JSON.stringify(page.viewportSize())+': header/dock, answer and paging, all five settings routes, font details, visual tone, presets, learner mode, tools, ink, editor, management/distribution/quiz, home');await ctx.close();
 }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
