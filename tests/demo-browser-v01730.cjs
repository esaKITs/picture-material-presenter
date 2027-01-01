const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
 const launch={headless:true,args:['--no-sandbox']};if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME;browser=await chromium.launch(launch);
 for(const viewport of [{width:393,height:852},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,locale:'ja-JP'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await ctx.addInitScript(()=>{if(window.top!==window)return;localStorage.setItem('epresenter_v02_answers',JSON.stringify({'A102.webp::':{filename:'A102.webp',page:'',cardCode:'A102',kana:'ひくい',kanji:'低い',ruby:'低[ひく]い',accentDrop:'2',devoiceMora:'ひ',pos:'形容詞'}}));});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof openBetaLesson==='function'&&!document.body.classList.contains('has-material'));
  await page.locator('#startDemoBtn').click();await page.waitForFunction(()=>cards.length===10&&!materialBusy&&!openingMaterialView);
  assert.deepEqual(await page.evaluate(()=>{const c=cards.find(x=>x.tagCode==='A102');return {text:c.answer.kanji,reading:c.answer.kana,drop:c.answer.accentDrop,devoice:c.answer.devoiceIndex,url:c.url}}),{text:'汚い',reading:'きたない',drop:'3',devoice:'1',url:'demo/A102-v01730.webp'});
  for(let i=0;i<10;i++){if(await page.evaluate(()=>current()?.tagCode==='A102'))break;await page.locator('#nextBtn').click();}
  await page.waitForFunction(()=>current()?.tagCode==='A102'&&document.getElementById('imgEl').complete&&document.getElementById('imgEl').naturalWidth===600&&document.getElementById('imgEl').src.endsWith('/demo/A102-v01730.webp'));
  assert.ok(await page.locator('#imgEl').isVisible());
  assert.ok(await page.locator('#stageWrap').evaluate(e=>e.classList.contains('tone-mono')));
  const color=page.locator('#colorModeBtn');if(await color.isVisible()){await color.click();assert.ok(await page.locator('#stageWrap').evaluate(e=>e.classList.contains('tone-color')));await color.click();assert.ok(await page.locator('#stageWrap').evaluate(e=>e.classList.contains('tone-mono')))}
  await page.locator('#answerBtn').click();
  assert.ok(await page.evaluate(()=>answerVisible));
  assert.equal(await page.evaluate(()=>current().answer.ruby),'汚[きたな]い');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('epresenter_v02_answers'))['A102.webp::'].kanji),'低い');
  await page.locator('#homeBtn').click();await page.locator('#startVocabDirectBtn').click();await page.waitForFunction(()=>document.getElementById('a5VocabDialog').open&&document.getElementById('a5veStatus').textContent==='辞書準備済み',undefined,{timeout:90000});
  await page.locator('#a5VocabDialog input[data-field=surface]').first().fill('汚い');await page.locator('#a5VocabDialog input[data-field=surface]').first().press('Tab');
  await page.locator('[data-act=prompts]').click();let text=await page.locator('#a5vePromptText').inputValue();assert.ok(text.includes('学習項目は「汚い」')&&text.includes('必ずその対象全体だけを細い黒色の四角い枠1個')&&text.includes('グレースケールに変換しても'));await page.locator('[data-act=oneprompt]').click();text=await page.locator('#a5vePromptText').inputValue();assert.ok(text.includes('学習項目は「汚い」')&&text.includes('対象の性質や状態が伝わるようにしてください。'));
  assert.deepEqual(errors,[]);console.log('PASS v0.17.30 sample, image, mono/color, home and prompts '+viewport.width+'×'+viewport.height);await ctx.close();
 }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});