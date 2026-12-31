const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
 const launch={headless:true,args:['--no-sandbox']};if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME;browser=await chromium.launch(launch);
 for(const viewport of [{width:320,height:700},{width:393,height:852},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,locale:'ja-JP',acceptDownloads:true}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.body.classList.contains('has-material')&&typeof materialEditWrites!=='undefined');
  assert.ok(await page.locator('#homeBtn').isHidden());
  const image=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=100;c.height=80;const x=c.getContext('2d');x.fillStyle='#764b68';x.fillRect(0,0,100,80);return c.toDataURL('image/png')});
  const pitchHeights={reading:'たかくなります',values:[-22,25,29,29,17,17,29]};
  const pkg={format:'esaKITs-A5-teacher',formatVersion:1,title:'ホーム確認用',settings:{imageTone:'color',accentStyle:'both',accentAutoMode:'withAnswer'},cards:[{type:'image',filename:'001-S.png',tagCode:'001-S',image,imageEdit:{zoom:1.3,crop:{x:.1,y:.1,w:.8,h:.8}},answer:{materialKind:'sentence',kanji:'高くなります',kana:'たかくなります',accentSource:'教師指定',accentPhrases:[{start:1,end:3,drop:1},{start:4,end:7,drop:3}],pitchHeights}}, {type:'vocab',filename:'002-N',tagCode:'002-N',answer:{materialKind:'word',kanji:'奈良',kana:'なら',accentDrop:'1'}}]};
  await page.locator('#startTeacherOpenBtn').click();await page.locator('#openMaterialFileInput').setInputFiles({name:'home.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pkg))});await page.waitForFunction(()=>!materialBusy&&!openingMaterialView&&cards.length===2);
  const id=await page.evaluate(()=>currentMaterialIds[0]);
  const home=page.locator('#homeBtn'),panelHome=page.locator('#panelHomeBtn');
  const checkVisible=async (el)=>{await el.waitFor();const r=await el.boundingBox();assert.ok(r&&r.x>=-1&&r.y>=-1&&r.x+r.width<=viewport.width+1&&r.y+r.height<=viewport.height+1&&r.height>=44,JSON.stringify(r))};
  await checkVisible(home);
  await page.locator('#nextBtn').click();
  await page.locator('#menuBtn').click();const editor=page.locator('#a5VocabDialog');await page.waitForFunction(()=>document.getElementById('a5VocabDialog').open&&document.getElementById('a5veStatus').textContent==='辞書準備済み',undefined,{timeout:90000});
  const row=editor.locator('tbody tr').nth(1);await row.locator('[data-field=surface]').fill('薬');await row.locator('[data-field=reading]').fill('くすり');await row.locator('[data-field=reading]').press('Tab');await editor.locator('[data-act=build]').click();await editor.waitFor({state:'hidden'});await page.waitForFunction(()=>cards[1]?.answer.kanji==='薬');
  // Explicit home is different from a reload of an actively open presentation.
  await home.click();await page.locator('#emptyHint').waitFor();assert.ok(await home.isHidden());assert.equal(await page.evaluate(()=>cards.length),0);
  assert.equal(await page.evaluate(()=>safeStorage.getItem(PRESENTATION_RESUME)),null);
  const persisted=await page.evaluate(async id=>{const m=(await dbAll()).find(m=>m.id===id);return {exists:!!m,words:m.items.map(x=>x.answer?.kanji),image:!!m.items[0].imageBlob}},id);
  assert.deepEqual(persisted,{exists:true,words:['高くなります','薬'],image:true});
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(id=>materials.some(m=>m.id===id)&&!restoringPresentation,id);assert.ok(await page.locator('#emptyHint').isVisible());assert.ok(await home.isHidden());
  // Reopen the same saved material from the home screen; its edits and image are intact.
  await page.locator('#startTeacherOpenBtn').click();await page.locator('#libraryList .recent-material-row').filter({hasText:'ホーム確認用'}).click();await page.waitForFunction(()=>!materialBusy&&!openingMaterialView&&cards.length===2);
  assert.deepEqual(await page.evaluate(()=>({words:cards.map(c=>c.answer.kanji),curve:cards[0].answer.pitchHeights.values,zoom:cards[0].imageEdit.zoom,id:currentMaterialIds[0]})),{words:['高くなります','薬'],curve:pitchHeights.values,zoom:1.3,id});
  const more=page.locator('#mobileMoreBtn');if(await more.isVisible()&&!await page.locator('#secondaryTools').evaluate(el=>el.classList.contains('open')))await more.click();
  await page.locator('#materialMenuBtn').click();await page.waitForFunction(()=>document.getElementById('sidePanel').classList.contains('open'));await page.waitForFunction(()=>{const b=document.getElementById('panelHomeBtn').getBoundingClientRect();return b.x>=0&&b.y>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1});
  await checkVisible(panelHome);await panelHome.click();await page.locator('#emptyHint').waitFor();assert.equal(await page.evaluate(()=>!!document.getElementById('sidePanel').classList.contains('open')),false);assert.equal(await page.evaluate(async()=>(await dbAll()).length),1);
  assert.deepEqual(errors,[]);console.log('PASS HOME '+viewport.width+'×'+viewport.height+': visible home and settings footer, saved edit and crop, home survives reload, reopen without data loss');await ctx.close();
 }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
