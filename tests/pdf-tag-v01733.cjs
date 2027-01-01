const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
function pdf(){
 const parts=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [4 0 R 6 0 R 8 0 R] /Count 3 >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 for(const [i,labels] of [[0,[[30,'N901'],[480,'A102']]],[1,[[30,'V101']]],[2,[[480,'N103']]]]){
  const obj=5+i*2;parts.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents '+obj+' 0 R >>');
  const stream='q 0.9 g 50 200 480 400 re f Q\n'+labels.map(([x,t])=>'BT /F1 18 Tf '+x+' 780 Td ('+t+') Tj ET').join('\n')+'\n';parts.push('<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'endstream');
 }
 let out='%PDF-1.4\n',offsets=[0];for(let i=0;i<parts.length;i++){offsets.push(Buffer.byteLength(out));out+=(i+1)+' 0 obj\n'+parts[i]+'\nendobj\n'}const x=Buffer.byteLength(out);out+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n';return Buffer.from(out)
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
 const launch={headless:true,args:['--no-sandbox']};if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME;browser=await chromium.launch(launch);
 for(const viewport of [{width:393,height:852},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,locale:'ja-JP'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#fileInput').setInputFiles({name:'tag-regression.pdf',mimeType:'application/pdf',buffer:pdf()});
  try{await page.waitForFunction(()=>cards.length===3&&current()?.type==='pdf'&&!openingMaterialView,undefined,{timeout:90000})}catch(e){console.error('PDF import failed',await page.locator('body').innerText(),errors);throw e}
  const codes=()=>page.evaluate(()=>cards.map(c=>c.tagCode));
  assert.deepEqual(await codes(),['A102','','N103'],'no fallback to a tag outside the selected area');
  assert.deepEqual(await page.evaluate(()=>materials.find(m=>m.id===currentMaterialIds[0]).tagCounts),{A:1,N:1});
  const menu=async()=>{if(await page.locator('#mobileMoreBtn').isVisible()&&!await page.locator('#secondaryTools').evaluate(el=>el.classList.contains('open')))await page.locator('#mobileMoreBtn').click();if(!await page.locator('#sidePanel').evaluate(el=>el.classList.contains('open')))await page.locator('#materialMenuBtn').click();await page.locator('[data-tab-target=build]').click()};
  await menu();
  const preset=page.locator('#tagRegionPreset');await preset.selectOption('left-top');await page.locator('#previewTagRegionBtn').click();await page.waitForFunction(()=>document.getElementById('tagReadPreview').textContent.includes('V101'));
  assert.match(await page.locator('#tagReadPreview').innerText(),/N901.*V101/);
  await page.locator('#applyTagRegionAllBtn').click();await page.waitForFunction(()=>cards[1]?.tagCode==='V101'&&document.getElementById('toast').textContent.includes('タグを更新しました'));
  assert.deepEqual(await codes(),['N901','V101','']);
  await page.locator('#tagFilter').selectOption('V');await page.locator('#applyTagBtn').click();await page.waitForFunction(()=>order.length===1&&current()?.pageNo===2);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!restoringPresentation&&cards.length===3&&current()?.type==='pdf');
  assert.deepEqual(await codes(),['N901','V101','']);assert.equal(await preset.inputValue(),'left-top');
  await menu();await preset.selectOption('right-top');await page.locator('#previewTagRegionBtn').click();await page.waitForFunction(()=>document.getElementById('tagReadPreview').textContent.includes('A102'));
  await page.locator('#tagFilter').selectOption('all');await page.locator('#applyTagBtn').click();await page.waitForFunction(()=>order.length===3);
  // Selecting a different preset must be performed after rendering a card, then applied.
  await preset.selectOption('right-top');await page.locator('#applyTagRegionAllBtn').click();try{await page.waitForFunction(()=>cards[0]?.tagCode==='A102'&&document.getElementById('toast').textContent.includes('タグを更新しました'));}catch(e){console.error('SECOND UPDATE STATE',await page.evaluate(()=>({codes:cards.map(c=>c.tagCode),preset:document.getElementById('tagRegionPreset').value,toast:document.getElementById('toast').textContent,region:materials.find(m=>m.id===currentMaterialIds[0]).tagRegion,filter:document.getElementById('tagFilter').value})));throw e}
  assert.deepEqual(await codes(),['A102','','N103']);assert.equal(await preset.inputValue(),'right-top');
  // Rapidly supersede a render with navigation and resize: only the latest page may win.
  await page.evaluate(async()=>{const tasks=[];for(const p of [0,1,2,0,2,1]){idx=p;tasks.push(renderCard())}await Promise.all(tasks)});
  assert.equal(await page.evaluate(()=>current()?.pageNo),2);assert.ok(await page.locator('#mediaCanvas').isVisible());
  assert.deepEqual(errors,[]);console.log('PASS PDF TAG '+viewport.width+'x'+viewport.height+': real three-page PDF, strict region, preview, update, filter, reopen, change again');await ctx.close();
 }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
