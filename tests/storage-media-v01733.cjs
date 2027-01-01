const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});

async function verifyMedia(page,id,base64,field){
 const data=await page.evaluate(async({id,field})=>{
   const row=(await dbAll()).find(m=>m.id===id);if(!row)return null;
   const blob=field==='files'?row.files?.[0]?.blob:row.items?.[0]?.imageBlob;
   if(!(blob instanceof Blob))return {decoded:false};
   const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(const b of bytes)binary+=String.fromCharCode(b);
   let db;try{db=await openDB();const raw=await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),rq=tx.objectStore(STORE).get(id);rq.onsuccess=()=>resolve(rq.result);rq.onerror=()=>reject(rq.error)});const v=field==='files'?raw.files[0].blob:raw.items[0].imageBlob;
   return {decoded:true,type:blob.type,bytes:btoa(binary),stored:v instanceof Blob?'blob':v?.format,rawBytes:v?.bytes?.byteLength||null}}finally{db?.close()}
 },{id,field});
 assert.ok(data&&data.decoded,'stored material must decode to a Blob');assert.equal(data.type,'image/png');assert.equal(data.bytes,base64,'PNG bytes preserved');assert.ok(['blob','esaKITs-A5-media-buffer-v1'].includes(data.stored),JSON.stringify(data));return data;
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
 const launch={headless:true,args:['--no-sandbox']};if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME;browser=await chromium.launch(launch);
 for(const viewport of [{width:393,height:852},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,locale:'ja-JP',acceptDownloads:true}),page=await ctx.newPage(),errors=[];page.setDefaultTimeout(35000);page.on('pageerror',e=>errors.push(e.message));await page.goto(url,{waitUntil:'domcontentloaded'});
  const png=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const c=canvas.getContext('2d');c.fillStyle='#eaeaea';c.fillRect(0,0,64,64);c.fillStyle='#333333';c.fillRect(0,0,32,64);return canvas.toDataURL('image/png')});
  const payload=png.split(',')[1],buf=Buffer.from(payload,'base64');
  const ready=()=>page.waitForFunction(()=>current()?.type==='image'&&!openingMaterialView&&!materialBusy&&document.getElementById('imgEl').complete&&document.getElementById('imgEl').naturalWidth===64);
  await page.locator('#fileInput').setInputFiles({name:'native-media.png',mimeType:'image/png',buffer:buf});await ready();
  const first=await page.evaluate(()=>current().materialId);const native=await verifyMedia(page,first,payload,'files');
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!restoringPresentation);await ready();assert.equal(await page.evaluate(()=>current().materialId),first);await verifyMedia(page,first,payload,'files');
  console.log('PASS image upload/reload ('+native.stored+') '+viewport.width+'x'+viewport.height);
  // Test the actual recovery path even on engines that support native Blob.
  // Only the material-store put of Blob data is rejected; all normal IDB operations remain real.
  await page.evaluate(()=>{const original=IDBObjectStore.prototype.put;window.__a5ForcedNativeFailures=0;preferBufferMedia=false;IDBObjectStore.prototype.put=function(v,...args){if(this.name===STORE&&materialHasBlob(v)){window.__a5ForcedNativeFailures++;throw new DOMException('Native Blob storage not supported','DataCloneError')}return original.call(this,v,...args)}});
  const pkg={format:'esaKITs-A5-teacher',formatVersion:1,title:'画像保存検証',cards:[{type:'image',filename:'N001.png',image:png,answer:{kanji:'靴',kana:'くつ',pos:'名詞'}}]};
  await page.locator('#homeBtn').click();await page.locator('#startTeacherOpenBtn').click();await page.locator('#openMaterialFileInput').setInputFiles({name:'teacher-media.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pkg))});
  await page.waitForFunction(()=>current()?.answer.kanji==='靴'&&!openingMaterialView&&!materialBusy);await ready();
  const next=await page.evaluate(()=>current().materialId);assert.notEqual(next,first);
  assert.ok(await page.evaluate(()=>window.__a5ForcedNativeFailures>0),'native Blob failure must be exercised');
  const packed=await verifyMedia(page,next,payload,'items');assert.equal(packed.stored,'esaKITs-A5-media-buffer-v1');assert.equal(packed.rawBytes,buf.length);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!restoringPresentation&&current()?.answer.kanji==='靴');await ready();assert.equal(await page.evaluate(()=>current().materialId),next);await verifyMedia(page,next,payload,'items');await verifyMedia(page,first,payload,'files');
  assert.deepEqual(errors,[]);console.log('PASS explicit native Blob rejection, ArrayBuffer fallback, teacher JSON and two persisted images '+viewport.width+'x'+viewport.height);await ctx.close();
 }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
