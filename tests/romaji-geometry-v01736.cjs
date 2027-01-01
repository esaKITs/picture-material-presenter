const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
const near=(a,b,label,epsilon=1.6)=>assert.ok(Math.abs(a-b)<=epsilon,label+': '+a+' vs '+b);
async function actual(page,label,nucleus=1){
 const result=await page.locator('#answer .romaji-phonology').first().evaluate((word,n)=>{
  const svg=word.querySelector('svg'),r=svg.getBoundingClientRect(),row=word.querySelector('.phonology-mora-row'),g=[...row.children];let i=0,expected,bracket;
  for(const el of g){const span=Number(el.style.gridColumn.match(/span (\d+)/)[1]);if(n>i&&n<=i+span){const b=el.getBoundingClientRect();expected=b.left+(n-i-1+.85)*b.width/span;const right=parseFloat(getComputedStyle(el,'::after').right);bracket=b.right-right}i+=span}
  const d=svg.querySelector('path').getAttribute('d'),m=[...d.matchAll(/L\s+([-\d.]+)\s+([-\d.]+)\s+C/g)];
  // Shoulders are L commands immediately before a downward cubic; for first-nucleus card it is the last L before the first C.
  const shoulderX=Number(m[0]?.[1]);return {expected,bracket,shoulder:r.left+r.width*shoulderX/100,svgWidth:r.width,shoulderX,d,text:row.textContent,groups:g.map(el=>el.textContent)};
 },nucleus);
 assert.ok(result.svgWidth>0);near(result.shoulder,result.expected,label+' curve shoulder');near(result.bracket,result.expected,label+' nucleus marker');
 console.log('PASS '+label+' '+result.groups.join('|')+' shoulder '+result.shoulderX.toFixed(2)+'%');
 return result;
}
async function pick(page,id,value){await page.locator('#'+id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},value)}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
 const launch={headless:true};if(profile==='chromium'){launch.args=['--no-sandbox'];if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME}
 browser=await (profile==='chromium'?chromium:webkit).launch(launch);
 const contexts=profile==='chromium'?[{viewport:{width:1280,height:900}},{viewport:{width:393,height:852}}]:[devices['iPhone 13']];
 for(const opts of contexts){
  const ctx=await browser.newContext({...opts,locale:'ja-JP'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.body.classList.contains('has-material')&&typeof materialEditWrites!=='undefined');
  const image=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=400;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,400,400);x.fillStyle='#76536e';x.fillRect(120,70,140,260);return c.toDataURL('image/png')});
  const teacher={format:'esaKITs-A5-teacher',formatVersion:1,title:'ローマ字確認',settings:{imageTone:'mono',accentStyle:'both',accentAutoMode:'withAnswer',accentPatternVisible:'back',fontSize:'68',fontWeight:'500',setAnswerMode:'romaji',answerMode:'romaji'},cards:[{type:'image',filename:'wine.png',image,answer:{materialKind:'word',kanji:'ワイン',kana:'わいん',romaji:'wain',pos:'名詞',accentSource:'教師指定',accentDrop:'1',accentReading:'わいん'}}]};
  await page.locator('#startTeacherOpenBtn').click();await page.locator('#openMaterialFileInput').setInputFiles({name:'teacher.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(teacher))});await page.waitForFunction(()=>!materialBusy&&cards.length===1);
  await page.waitForFunction(()=>answerVisible===true);await pick(page,'answerMode','romaji');await page.locator('#answer .romaji-phonology').waitFor();
  const first=await actual(page,profile+' actual teacher wain');assert.equal(first.text,'wain');assert.deepEqual(first.groups,['wa','i','n']);assert.ok(first.shoulderX>35,'old equal-mora curve would be 28.33%');assert.equal((await page.locator('#answer .inline-accent-pattern').innerText()).trim(),'−3');
  await pick(page,'fontSize','46');await actual(page,profile+' resized font');
  const pkg=await page.evaluate(()=>createLearnerPackage('ローマ字確認'));
  await pick(page,'answerMode','kana');const kana=await page.locator('#answer .phonology-curve-svg path').getAttribute('d');assert.equal(kana,await page.evaluate(()=>A5Phonology.path('わいん',1)));
  await pick(page,'answerMode','romaji');await actual(page,profile+' returned from kana');
  // Directly exercise the same production renderer for difficult spans and manual heights.
  for(const [reading,roman,drop] of [['いち','ichi',1],['きっぷ','kippu',1],['きょう','kyō',1],['しんぶん','shinbun',1],['ふきます','fukimasu',1],['とうきょう','tōkyō',1]]){
   const source=await page.evaluate(({reading,roman,drop})=>{const e=document.getElementById('answer');e.innerHTML=romanPhonologyHtml(reading,roman,{drop,nucleus:true,curve:true});const original=e.querySelector('path')?.getAttribute('d');fitAnswerText();return original},{reading,roman,drop});
   assert.ok(source,roman);
   const a=await actual(page,profile+' '+roman,drop);
   await page.evaluate(()=>{fitAnswerText();fitAnswerText()});const b=await actual(page,profile+' '+roman+' reflow',drop);assert.equal(a.d,b.d,'idempotent');
   assert.equal(a.d.match(/[MLC][^MLC]*/g).map(c=>c.trim().split(/\s+/).slice(2).filter((v,i)=>i%2===0).join(',')).join('|'),source.match(/[MLC][^MLC]*/g).map(c=>c.trim().split(/\s+/).slice(2).filter((v,i)=>i%2===0).join(',')).join('|'),'vertical geometry unchanged');
  }
  const lc=await browser.newContext({...opts,locale:'ja-JP'}),student=await lc.newPage();student.on('pageerror',e=>errors.push(e.message));await student.goto(url+'learner.html');await student.locator('#file').setInputFiles({name:'lesson.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pkg))});await student.locator('#practiceApp').waitFor();await student.locator('#mode').selectOption('romaji');await student.locator('#ansBtn').click();const learned=await actual(student,profile+' independent learner wain');assert.equal(learned.text,'wain');
  await student.locator('#mode').selectOption('kana');await student.locator('#mode').selectOption('romaji');await actual(student,profile+' learner mode round trip');await lc.close();
  const exported=await page.evaluate(pkg=>A5Learner.html(pkg),pkg);const off=await ctx.newPage();off.on('pageerror',e=>errors.push(e.message));await off.setContent(exported);await off.locator('#practiceApp').waitFor();await off.locator('#mode').selectOption('romaji');await off.locator('#ansBtn').click();await actual(off,profile+' standalone learner wain');
  assert.deepEqual(errors,[]);await ctx.close();
 }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
