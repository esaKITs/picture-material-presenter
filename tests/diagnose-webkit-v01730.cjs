const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await webkit.launch(),url='http://127.0.0.1:'+server.address().port+'/';
 try{
  const fresh=async()=>{const ctx=await browser.newContext({...devices['iPhone 13'],viewport:{width:393,height:852},locale:'ja-JP'}),p=await ctx.newPage();p.on('console',m=>console.log('CONSOLE',m.type(),m.text()));p.on('pageerror',m=>console.log('PAGEERROR',m.message));await p.goto(url,{waitUntil:'domcontentloaded'});return {ctx,p}};
  const status=p=>p.evaluate(async()=>({openStatus:document.getElementById('materialOpenStatus').textContent,toast:document.getElementById('toast').textContent,busy:materialBusy,cards:cards.length,materials:materials.map(m=>({id:m.id,kind:m.kind})),db:(await dbAll()).map(m=>({id:m.id,kind:m.kind,blob:m.items?.[0]?.imageBlob?.size,file:m.files?.[0]?.blob?.size})),editor:document.getElementById('a5VocabDialog').open,session:localStorage.getItem('a5-editor-session-v1'),resume:localStorage.getItem(PRESENTATION_RESUME),draftKeys:Object.keys(localStorage).filter(k=>k.startsWith('a5-input-draft'))}));
  const a=await fresh(),p=a.p;
  const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').fillRect(0,0,32,64);return c.toDataURL('image/png')});
  const pkg={format:'esaKITs-A5-teacher',formatVersion:1,title:'診断',cards:[{type:'image',filename:'001-N.png',image:png,answer:{kanji:'靴',kana:'くつ',pos:'名詞'}}]};
  await p.locator('#startTeacherOpenBtn').click();await p.locator('#openMaterialFileInput').setInputFiles({name:'diagnose.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pkg))});
  await p.waitForTimeout(2000);console.log('IMPORT UI',JSON.stringify(await status(p)));
  // Distinguish file input reset/decoding from downstream IDB storage.
  console.log('DIRECT SAME PAYLOAD',JSON.stringify(await p.evaluate(async json=>{try{return {ok:await openTeacherMaterial(new File([json],'synthetic.json',{type:'application/json'}))}}catch(e){return {error:e.message,stack:e.stack}}},JSON.stringify(pkg))));console.log('AFTER DIRECT',JSON.stringify(await status(p)));await a.ctx.close();
  const b=await fresh(),q=b.p;
  await q.locator('#fileInput').setInputFiles({name:'image.png',mimeType:'image/png',buffer:Buffer.from(png.split(',')[1],'base64')});
  await q.waitForFunction(()=>current()?.type==='image');console.log('AFTER MEDIA',JSON.stringify(await status(q)));
  await q.locator('#sourceFollowupAdd').click();const ed=q.locator('#a5VocabDialog');await ed.waitFor();await q.waitForFunction(()=>document.getElementById('a5veStatus').textContent==='辞書準備済み',undefined,{timeout:90000});
  await ed.locator('tbody [data-field=surface]').fill('奈良');await ed.locator('tbody [data-field=reading]').fill('なら');await ed.locator('tbody [data-field=reading]').press('Tab');
  console.log('BEFORE RELOAD',JSON.stringify(await status(q)));await q.reload({waitUntil:'domcontentloaded'});await q.waitForTimeout(2500);console.log('AFTER RELOAD',JSON.stringify(await status(q)));
  console.log('SYNTHETIC BLOB IDB',JSON.stringify(await q.evaluate(async()=>{const b=new Blob([new Uint8Array([1,2,3])],{type:'image/png'});const id='diagnostic-only';const ok=await dbPut({id,kind:'imageSet',files:[{name:'test.png',blob:b}]});return {ok,found:(await dbAll()).find(x=>x.id===id)?.files?.[0]?.blob?.size}})));await b.ctx.close();
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});