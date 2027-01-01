const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jJp0AAAAASUVORK5CYII=';
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const launch={headless:true,args:['--no-sandbox']};if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME;browser=await chromium.launch(launch);
  for(const viewport of [{width:320,height:640},{width:844,height:390},{width:1280,height:900}]){
   const context=await browser.newContext({viewport,acceptDownloads:true});const page=await context.newPage();page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const url='http://127.0.0.1:'+server.address().port+'/';await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof dbPut==='function'&&typeof materialEditWrites!=='undefined');
   assert.match(await page.title(),/v0\.17\.34/);assert.match(await page.locator('#localDataNotice').textContent(),/ブラウザー内で処理・保存/);assert.equal(await page.locator('#openBetaLessonBtn').textContent(),'サンプルを見る');
   // Store two records in the old, unchanged IndexedDB format, then load through the actual app.
   await page.evaluate(async()=>{for(const [id,name,word] of [['old-a','語彙セット 1','高い'],['old-b','語彙セット 2','奈良']]){await dbPut({id,name,kind:'vocabSet',items:[{surface:word,cardCode:'001-N',answer:{kanji:word,kana:word==='高い'?'たかい':'なら',cardCode:'001-N'}}],pageCount:1,selected:true,addedAt:Date.now()})}});
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>materials.length===2);
   const open=page.locator('#openMaterialDialog'),list=page.locator('#libraryList'),search=page.locator('#materialSearch'),nameDialog=page.locator('#materialNameDialog');
   const visible=async sel=>{const b=await page.locator(sel).boundingBox();assert.ok(b&&b.y>=-1&&b.y+b.height<=viewport.height+1&&b.height>=44,sel+' accessible '+JSON.stringify(b))};
   await page.locator('#startTeacherOpenBtn').click();await open.waitFor();assert.equal(await list.locator('.recent-material-row').count(),2);await visible('#openMaterialBack');await visible('#openMaterialFile');
   await search.fill('奈良');assert.equal(await list.locator('.recent-material-row').count(),1);assert.equal(await list.locator('.saved-material-item').getAttribute('data-material-id'),'old-b');assert.equal(await list.locator('.recent-material-row strong').textContent(),'語彙セット 2');await search.fill(''); 
   await page.locator('#openMaterialManage').click();assert.equal(await list.locator(':checked').count(),0,'do not preselect previously selected legacy rows');assert.ok(await page.locator('#deleteSelectedBtn').isDisabled());
   await list.locator('[data-material-id=old-b] input').check();await page.locator('#renameSelectedBtn').click();await nameDialog.waitFor();await page.locator('#materialNameInput').fill('奈良の教材');await visible('#materialNameDone');await page.locator('#materialNameDone').click();await nameDialog.waitFor({state:'hidden'});
   assert.equal(await page.evaluate(async()=>{const m=(await dbAll()).find(m=>m.id==='old-b');return m.displayName+'|'+m.name}),'奈良の教材|語彙セット 2','rename only display name');
   // Cancel destructive action, then return to the normal list.
   page.once('dialog',d=>d.dismiss());await page.locator('#deleteSelectedBtn').click();assert.equal(await page.evaluate(async()=>(await dbAll()).length),2);
   await page.locator('#openMaterialBack').click();assert.equal(await list.locator('.recent-material-row').count(),2);assert.equal(await page.locator('#openMaterialTitle').innerText(),'教材を開く');
   // Invalid import preserves list and shows an inline error instead of closing.
   await page.locator('#openMaterialFileInput').setInputFiles({name:'wrong.json',mimeType:'application/json',buffer:Buffer.from('{}')});
   await page.waitForFunction(()=>document.getElementById('materialOpenStatus').textContent.includes('ではありません'));assert.ok(await open.isVisible());
   // Import a real legacy v1 file with a picture, settings, phrase and manual curve.
   const legacy={format:'esaKITs-A5-teacher',formatVersion:1,appVersion:'0.16.0',settings:{imageTone:'color',accentStyle:'both',accentAutoMode:'withAnswer',fontSize:'64',fileInput:'unexpected-setting'},cards:[
    {type:'image',filename:'001-S.png',name:'文1',tagType:'',tagCode:'001-S',image:'data:image/png;base64,'+png,imageEdit:{zoom:1.2},answer:{kanji:'高くなります',kana:'たかくなります',cardCode:'001-S',accentPhrases:[{start:1,end:3,drop:1},{start:4,end:7,drop:3}],pitchHeights:{reading:'たかくなります',values:[2,25,29,29,17,17,29]}}},
    {type:'vocab',filename:'002-N.png',name:'語2',tagCode:'002-N',image:'',answer:{kanji:'薬',kana:'くすり',cardCode:'002-N'}}
   ]};
   await page.locator('#openMaterialFileInput').setInputFiles({name:'以前の教材.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))});await open.waitFor({state:'hidden'});await page.waitForFunction(()=>current()?.answer.kanji==='高くなります'&&!materialBusy);
   const result=await page.evaluate(()=>({n:cards.length,phrases:current().answer.accentPhrases,values:current().answer.pitchHeights?.values,zoom:current().imageEdit.zoom,tone:document.getElementById('imageTone').value}));
   assert.equal(result.n,2);assert.equal(result.phrases.length,2);assert.deepEqual(result.values,[2,25,29,29,17,17,29]);assert.equal(result.zoom,1.2);assert.equal(result.tone,'color');
   const materialPanel=async()=>{if(await page.locator('#mobileMoreBtn').isVisible()&&!await page.locator('#secondaryTools').evaluate(el=>el.classList.contains('open')))await page.locator('#mobileMoreBtn').click();await page.locator('#materialMenuBtn').click();await page.locator('#sidePanel').waitFor();await page.locator('[data-tab-target=build]').click()};
   await materialPanel();await page.locator('#saveTeacherBtn').click();await nameDialog.waitFor();assert.equal(await page.locator('#materialNameInput').inputValue(),'以前の教材');
   await page.locator('#materialNameInput').fill('授業用バックアップ');await visible('#materialNameCancel');await visible('#materialNameDone');
   const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#materialNameDone').click()]);await nameDialog.waitFor({state:'hidden'});assert.equal(download.suggestedFilename(),'授業用バックアップ.json');const file=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
   assert.equal(file.title,'授業用バックアップ');assert.equal(file.formatVersion,1);assert.equal(file.appVersion,'0.17.34');assert.equal(file.settings.fileInput,undefined);assert.equal(file.cards.length,2);assert.deepEqual(file.cards[0].answer.pitchHeights.values,result.values);assert.equal(file.cards[0].imageEdit.zoom,1.2);assert.ok(file.cards[0].image.startsWith('data:image/png'));assert.equal(file.settings.imageTone,'color');
   // Reopen exported data, verify no old answers are lost after a local reopen.
   await page.locator('#openTeacherBtn').click();await page.locator('#openMaterialFileInput').setInputFiles({name:'renamed-on-disk.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))});await page.waitForFunction(()=>!document.getElementById('openMaterialDialog').open&&!materialBusy);
   assert.equal(await page.evaluate(()=>materialTitle(materials.find(m=>currentMaterialIds.includes(m.id)))),'授業用バックアップ');
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>materials.length===4&&current()?.answer.kanji==='高くなります');await materialPanel();await page.locator('#openTeacherBtn').click();
   await search.fill('授業用バックアップ');await list.locator('.recent-material-row').click();await page.waitForFunction(()=>!materialBusy&&!document.getElementById('openMaterialDialog').open);
   assert.deepEqual(await page.evaluate(()=>current().answer.pitchHeights.values),result.values);
   // Select and delete a non-active record, with confirmation. Then open two remaining old records together.
   await materialPanel();await page.locator('#openTeacherBtn').click();await page.locator('#openMaterialManage').click();await list.locator('[data-material-id=old-a] input').check();
   page.once('dialog',d=>d.accept());await page.locator('#deleteSelectedBtn').click();await page.waitForFunction(()=>!materialBusy&&materials.length===3);assert.equal(await page.evaluate(async()=>(await dbAll()).some(m=>m.id==='old-a')),false);
   await search.fill('奈良の教材');await list.locator('[data-material-id=old-b] input').check();await search.fill('以前の教材');await list.locator('.manage-entry input').check();assert.ok((await page.locator('#startSelectedBtn').innerText()).includes('2件'));
   await page.locator('#startSelectedBtn').click();await page.waitForFunction(()=>!materialBusy&&currentMaterialIds.length===2);assert.equal(await page.evaluate(()=>cards.length),3);
   assert.deepEqual(errors,[]);console.log('PASS RELEASE READINESS '+viewport.width+'×'+viewport.height+': old IndexedDB records, search, rename, cancel/delete, legacy JSON, named download, reimport, reload and multi-open');
   await context.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
