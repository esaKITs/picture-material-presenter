const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
async function pick(page,id,value){await page.locator('#'+id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},value)}
async function geometry(page){return page.locator('#answer .pitch-positioned.has-nucleus').first().evaluate(word=>{
 const group=word.querySelector('.accent-drop'),marker=getComputedStyle(group,'::after'),p=word.querySelector('svg path'),row=word.querySelector('.phonology-mora-row'),font=parseFloat(getComputedStyle(word).fontSize);
 const bracket=group.getBoundingClientRect().top+parseFloat(marker.top),curve=p.getBoundingClientRect().top,low=p.getBoundingClientRect().bottom;
 return {gap:(bracket-curve-parseFloat(getComputedStyle(p).strokeWidth)/2)/font,centerGap:(bracket-curve)/font,low:(low-row.getBoundingClientRect().bottom)/font,height:parseFloat(getComputedStyle(word.querySelector('svg')).height)/font,padding:parseFloat(getComputedStyle(word).paddingTop)/font,d:p.getAttribute('d'),text:row.textContent,cls:word.className};
})}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const launch={headless:true};if(profile==='chromium'){launch.args=['--no-sandbox'];if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME}
 const browser=await (profile==='chromium'?chromium:webkit).launch(launch);
 try{
 for(const opts of profile==='chromium'?[{viewport:{width:1280,height:900}},{viewport:{width:393,height:852}}]:[devices['iPhone 13']]){
  const ctx=await browser.newContext({...opts,locale:'ja-JP'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.locator('#startDemoBtn').click();await page.waitForFunction(()=>cards.length===10&&!openingMaterialView);
  await pick(page,'setAnswerMode','kana');await pick(page,'answerMode','kana');await pick(page,'accentStyle','both');await pick(page,'accentAutoMode','withAnswer');
  await page.locator('#a5PresentCurrent').click();await page.locator('#a5PresentExit').waitFor();
  for(let i=1;i<6;i++)await page.locator('#nextBtn').click();
  if(!await page.evaluate(()=>answerVisible))await page.locator('#answerBtn').click();
  for(const mode of ['kana','katakana','romaji']){
   await pick(page,'answerMode',mode);
   await page.locator('#answer .accent-drop').first().waitFor();
   const g=await geometry(page);
   console.log(profile,opts.viewport.width,mode,JSON.stringify(g));
   // Compare with the exact previous layout, without touching data or curve path.
   const reset=await page.addStyleTag({content:`:is(#answer,.phonology-preview) .phonology-word.pitch-positioned.has-nucleus:not(.romaji-phonology):not(.pitch-manual){padding-top:calc(.59em + 1.62em * var(--pitch-extension,0))}:is(#answer,.phonology-preview) .pitch-positioned.has-nucleus:not(.romaji-phonology):not(.pitch-manual) .phonology-curve-svg{height:calc(1.62em + 1.62em * var(--pitch-extension,0));bottom:.08em}`});
   const old=await geometry(page);await reset.evaluate(el=>el.remove());
   console.log('before',JSON.stringify(old));
   assert.equal(g.d,old.d,'curve path unchanged');
   if(mode==='romaji'){assert.deepEqual(g,old,'romaji unchanged');}
   else{assert.ok(g.gap>.015&&g.gap<.23,'small positive hook clearance: '+g.gap);assert.ok(g.gap-old.gap>.10&&g.gap-old.gap<.16,'raised by approximately .13em');assert.ok(Math.abs(g.low-old.low)<.015,'low curve anchor unchanged');}
   if(process.env.A5_PITCH_SCREENSHOT)await page.screenshot({path:process.env.A5_PITCH_SCREENSHOT+'-'+opts.viewport.width+'-'+mode+'.png'});
  }
  assert.deepEqual(errors,[]);await ctx.close();
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
