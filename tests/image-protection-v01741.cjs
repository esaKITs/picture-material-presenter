const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium',mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
const protect=require(path.join(root,'a5-image-protection.js'));assert.deepEqual(protect.policy('strong','author'),{width:320,height:240,quality:.38,mode:'strong',credit:'author'});assert.equal(protect.unpack(protect.pack('data:image/jpeg;base64,AAAA')),'data:image/jpeg;base64,AAAA');assert.throws(()=>protect.unpack(['AAA!']));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
try{
 const launch={headless:true};if(profile==='chromium'){launch.args=['--no-sandbox'];if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME}
 browser=await (profile==='chromium'?chromium:webkit).launch(launch);
 const views=profile==='chromium'?[{viewport:{width:1280,height:900}},{viewport:{width:393,height:852}}]:[devices['iPhone 13']];
 for(const config of views){
  const ctx=await browser.newContext({...config,locale:'ja-JP',acceptDownloads:true}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.A5ImageProtection&&window.A5Workspace&&typeof startMaterials==='function');
  const original=await p.evaluate(()=>{const cv=document.createElement('canvas');cv.width=1600;cv.height=1200;const g=cv.getContext('2d');g.fillStyle='#f2f2f2';g.fillRect(0,0,1600,1200);g.fillStyle='#666';g.fillRect(200,200,1200,800);g.fillStyle='#99aaff';g.fillRect(700,410,300,320);return cv.toDataURL('image/png')});
  const pkg={format:'esaKITs-A5-teacher',formatVersion:1,title:'画像配布確認',settings:{imageTone:'color'},cards:[{type:'image',filename:'own.png',image:original,answer:{kanji:'靴',kana:'くつ',romaji:'kutsu',pos:'名詞'},imageEdit:{crop:{x:.25,y:.25,w:.5,h:.5},zoom:1.2}}]};
  const open=async x=>{await p.locator('#startTeacherOpenBtn').click();await p.locator('#openMaterialFileInput').setInputFiles({name:'own.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(x))});await p.waitForFunction(()=>!materialBusy&&cards.length===1);await p.locator('#imgEl:not(.hidden)').waitFor()};
  await open(pkg);
  const dimensions=async data=>p.evaluate(async data=>{const im=new Image();im.src=data;await im.decode();return [im.naturalWidth,im.naturalHeight]},data);
  const exportJSON=async button=>{const [d]=await Promise.all([p.waitForEvent('download'),p.locator(button).click()]);return JSON.parse(fs.readFileSync(await d.path(),'utf8'))};
  await p.locator('#a5Tab-output').click();await p.locator('#a5Action-output-0').click();await p.locator('#learnerProtection').selectOption('strong');await p.locator('#learnerCredit').fill('TEST AUTHOR');
  assert.ok(await p.locator('#exportLearnerBtn').isDisabled());await p.locator('#rightsConfirm').check();
  const learner=await exportJSON('#exportLearnerBtn');assert.equal(learner.formatVersion,2);assert.equal(learner.imageProtection,'strong');assert.equal(learner.cards[0].image,undefined);assert.equal(learner.credit,'TEST AUTHOR');
  assert.deepEqual(await dimensions(protect.unpack(learner.cards[0].imageParts)),[320,240]);
  const pixels=await p.evaluate(async data=>{const c=current(),policy=A5ImageProtection.policy('strong');const plain=await cardToLowResData(c,policy.width,policy.height,policy.quality,'');return {diff:plain!==data,crop:normalizeImageEdit(c.imageEdit).crop};},protect.unpack(learner.cards[0].imageParts));assert.ok(pixels.diff);assert.equal(pixels.crop.x,.25);
  const student=await ctx.newPage();student.on('pageerror',e=>errors.push(e.message));await student.goto(url+'learner.html');await student.locator('#file').setInputFiles({name:'learner.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(learner))});await student.locator('#practiceApp').waitFor();await student.locator('canvas#im:not([hidden])').waitFor();
  assert.deepEqual(await student.locator('#im').evaluate(c=>[c.width,c.height]),[320,240]);assert.equal(await student.locator('#stage img').count(),0);assert.equal(await student.locator('#im').evaluate(c=>c.dispatchEvent(new MouseEvent('contextmenu',{cancelable:true,bubbles:true}))),false);
  const off=await ctx.newPage();off.on('pageerror',e=>errors.push(e.message));await off.setContent(await p.evaluate(x=>A5Learner.html(x),learner));await off.locator('canvas#im:not([hidden])').waitFor();assert.deepEqual(await off.locator('#im').evaluate(c=>[c.width,c.height]),[320,240]);await off.close();await student.close();
  // Legacy learner package still displays.
  const legacy={...learner,formatVersion:1,cards:learner.cards.map(c=>({...c,image:protect.unpack(c.imageParts),imageParts:undefined}))};const old=await ctx.newPage();await old.setContent(await p.evaluate(x=>A5Learner.html(x),legacy));await old.locator('canvas#im:not([hidden])').waitFor();await old.close();
  await p.locator('#panelCloseBtn').click();
  // Protected teacher sharing defaults to reduced/cropped image; no original, editable answer remains.
  await p.locator('#a5Tab-output').click();await p.locator('#a5Action-output-1').click();assert.equal(await p.locator('#teacherProtection').inputValue(),'protect');assert.ok(await p.locator('#materialNameDone').isDisabled());await p.locator('#teacherCredit').fill('TEST AUTHOR');await p.locator('#teacherRights').check();const teacher=await exportJSON('#materialNameDone');
  assert.equal(teacher.formatVersion,2);assert.equal(teacher.cards[0].image,undefined);assert.deepEqual(await dimensions(protect.unpack(teacher.cards[0].imageParts)),[480,360]);assert.equal(teacher.cards[0].imageEdit.crop.x,0);assert.equal(teacher.cards[0].answer.kanji,'靴');
  // Original backup retains source resolution and crop information.
  await p.locator('#a5Tab-file').click();await p.locator('#a5Action-file-2').click();assert.ok(await p.locator('#teacherShareOptions').isHidden());const backup=await exportJSON('#materialNameDone');assert.equal(backup.formatVersion,1);assert.equal(backup.cards[0].image,original);assert.equal(backup.cards[0].imageEdit.crop.x,.25);
  // Protected Google Form and quiz image generation uses the selected resolution.
  await p.locator('#a5Tab-output').click();await p.locator('#a5Action-output-2').click();await p.locator('#quizProtection').selectOption('strong');const quiz=await p.evaluate(async()=>[await quizImageData(current()),await googleQuizImage(current(),true)]);for(const im of quiz)assert.deepEqual(await dimensions(im),[320,240]);
  await p.locator('#panelCloseBtn').click();
  // Protected PowerPoint output also contains only the reduced, cropped image.
  await p.locator('#a5Tab-output').click();await p.locator('#a5Action-output-3').click();await p.locator('#pptxProtection').selectOption('strong');await p.locator('#pptxCredit').fill('TEST AUTHOR');await p.locator('#pptxMode').selectOption('static');const [ppt]=await Promise.all([p.waitForEvent('download'),p.locator('#pptxGo').click()]);
  const data=await p.evaluate(async b64=>{const zip=await JSZip.loadAsync(b64,{base64:true});const img=Object.values(zip.files).filter(x=>/^ppt\/media\/.*\.jpe?g$/i.test(x.name)&&!x.dir);const out=[];for(const f of img){const im=new Image();im.src='data:image/jpeg;base64,'+await f.async('base64');await im.decode();out.push([im.naturalWidth,im.naturalHeight])}return out},fs.readFileSync(await ppt.path()).toString('base64'));assert.ok(data.some(v=>v[0]===320&&v[1]===240),JSON.stringify(data));
  await p.locator('#brandHomeBtn').click();await p.locator('#startDemoBtn').waitFor();await open(teacher);assert.equal(await p.evaluate(()=>current().answer.kanji),'靴');assert.equal(await p.evaluate(()=>normalizeImageEdit(current().imageEdit).crop.x),0);assert.deepEqual(await p.locator('#imgEl').evaluate(async im=>{await im.decode();return [im.naturalWidth,im.naturalHeight]}),[480,360]);
  assert.deepEqual(errors,[]);console.log('PASS protected learner JSON/HTML, legacy import, canvas, teacher share/reopen, original backup, quiz limits',profile,JSON.stringify(p.viewportSize()));await ctx.close();
 }
}finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
