const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});

// Check actual rendered marks rather than merely checking stored indices.
const cases=[
 ['N101','く','u'],['N102','く','u'],['N103','つ','u'],['N104','ひ','i'],['N105','す','u'],
 ['V101','き,す','i,u'],['V102','ふ,す','u,u'],['V103','す,す','u,u'],['A101','す','u'],['A102','き','i']
];
const modes=['kana','katakana','romaji'];
async function pick(page,id,value){await page.locator('#'+id).evaluate((e,v)=>{if(![...e.options].some(o=>o.value===v))throw Error('Missing option '+e.id+':'+v);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},value)}
async function marks(page){return page.locator('#answer').evaluate(e=>[...e.querySelectorAll('.devoice-target,.kana-text-devoiced,.romaji-vowel-devoiced')].filter(x=>{const r=x.getBoundingClientRect(),s=getComputedStyle(x);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'}).map(x=>x.textContent).join(','))}
const kata=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
async function check(page,kana,roman,label){for(const mode of modes){await pick(page,'answerMode',mode);assert.equal(await marks(page),mode==='romaji'?roman:mode==='katakana'?kata(kana):kana,label+' '+mode)}}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
 const launch={headless:true,args:['--no-sandbox']};if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME;browser=await chromium.launch(launch);
 for(const viewport of [{width:393,height:852},{width:1280,height:900}]){
  const ctx=await browser.newContext({viewport,locale:'ja-JP'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof openBetaLesson==='function'&&!document.body.classList.contains('has-material'));
  await page.locator('#startDemoBtn').click();await page.waitForFunction(()=>cards.length===10&&!materialBusy&&!openingMaterialView);
  for (const [i,[code,kana,roman]] of cases.entries()){
   await page.waitForFunction(c=>current()?.tagCode===c,code);
   if(!await page.locator('#answer').isVisible())await page.locator('#answerBtn').click();
   await check(page,kana,roman,code);
   if(code.startsWith('V')){
    // Select each displayed form through the same controls used by a teacher.
    await pick(page,'predicateScope','all');
    const initial=code==='V101'?'き':code==='V102'?'ふ':'す';
    const initialRoman=code==='V101'?'i':'u';
    await pick(page,'predicateForm1','dictionary');await check(page,initial,initialRoman,code+' dictionary');
    await pick(page,'predicateForm1','te');await check(page,code==='V103'?'す':'',code==='V103'?'u':'',code+' te');
    await pick(page,'predicateForm1','nai');await check(page,initial,initialRoman,code+' nai');
    await pick(page,'predicateForm1','standard');await check(page,kana,roman,code+' masu restored');
    const a=await page.evaluate(()=>current().answer);for(const [key,reading] of Object.entries(a.formsKana)){assert.equal(a.formsDevoice[key].reading,reading,code+' '+key+' form state')}
   }
   if(code==='A101'){await pick(page,'predicateForm1','masu');await check(page,'す,す','u,u','好きです');await pick(page,'predicateForm1','standard');await check(page,kana,roman,'好き restored');}
   await pick(page,'answerMode','kana');
   console.log('PASS '+viewport.width+' '+code+' kana/katakana/romaji: '+kana+' / '+roman);
   if(i<cases.length-1)await page.locator('#nextBtn').click();
  }
  await page.locator('#homeBtn').click();await page.locator('#startDemoBtn').click();await page.waitForFunction(()=>cards.length===10&&!materialBusy&&!openingMaterialView);
  for(let i=0;i<5;i++)await page.locator('#nextBtn').click();await page.waitForFunction(()=>current()?.tagCode==='V101');if(!await page.locator('#answer').isVisible())await page.locator('#answerBtn').click();await check(page,'き,す','i,u','reopened demo');
  assert.deepEqual(errors,[]);console.log('PASS all 10 sample cards, three display modes, changed verb forms, reopened sample '+viewport.width+'×'+viewport.height);await ctx.close();
 }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
