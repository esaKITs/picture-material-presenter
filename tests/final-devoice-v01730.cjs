const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
 const launch={headless:true,args:['--no-sandbox']};browser=await chromium.launch(launch);
 for(const viewport of [{width:393,height:852},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,locale:'ja-JP',acceptDownloads:true}),page=await ctx.newPage(),errors=[];page.setDefaultTimeout(35000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#startVocabDirectBtn').click();const ed=page.locator('#a5VocabDialog'),row=ed.locator('tbody tr').first();
  const ready=()=>page.waitForFunction(()=>document.getElementById('a5VocabDialog').open&&document.getElementById('a5veStatus').textContent==='辞書準備済み',undefined,{timeout:90000});
  await ready();await row.locator('[data-field=surface]').fill('汚い');await row.locator('[data-field=surface]').press('Tab');assert.equal(await row.locator('[data-field=reading]').inputValue(),'きたない');
  const open=()=>row.getByRole('button',{name:'母音無声化を編集',exact:true}).click();const d=page.locator('.a5ve-devoice-dialog');
  const ki=()=>d.getByRole('button',{name:/^1モーラ目 き/});const back=()=>d.getByRole('button',{name:'戻る',exact:true}).click();
  await open();assert.equal(await ki().getAttribute('aria-pressed'),'true');await ki().click();assert.equal(await ki().getAttribute('aria-pressed'),'false');assert.match(await ki().getAttribute('aria-label'),/手動解除/);await back();
  await ed.locator('[data-act=build]').click();await ed.waitFor({state:'hidden'});await page.waitForFunction(()=>current()?.answer.kanji==='汚い'&&!openingMaterialView);
  assert.deepEqual(await page.evaluate(()=>A5Devoicing.selected(current().answer.devoiceAnalysis)),[]);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!restoringPresentation&&current()?.answer.kanji==='汚い');assert.deepEqual(await page.evaluate(()=>A5Devoicing.selected(current().answer.devoiceAnalysis)),[]);
  await page.locator('#menuBtn').click();await ready();await open();assert.equal(await ki().getAttribute('aria-pressed'),'false');await d.getByRole('button',{name:'自動判定に戻す',exact:true}).click();assert.equal(await ki().getAttribute('aria-pressed'),'true');await back();
  await ed.locator('[data-act=build]').click();await ed.waitFor({state:'hidden'});await page.waitForFunction(()=>A5Devoicing.selected(current()?.answer.devoiceAnalysis).includes(1));
  if(await page.locator('#answer').evaluate(el=>el.classList.contains('hidden')))await page.locator('#answerBtn').click();
  assert.equal(await page.locator('#answer .devoice-target').count(),1);assert.equal(await page.evaluate(()=>current().answer.devoiceMora),'き');
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!restoringPresentation&&current()?.answer.kanji==='汚い');
  assert.deepEqual(await page.evaluate(()=>A5Devoicing.selected(current().answer.devoiceAnalysis)),[1]);
  assert.deepEqual(errors,[]);console.log('PASS DEVOICE '+viewport.width+'×'+viewport.height+': actual automatic selection, manual removal, reload, return to automatic, presentation, second reload');
  await ctx.close();
 }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
