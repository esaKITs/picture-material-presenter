const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(process.argv[2]);
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
const server = http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 const target=fs.existsSync(file)&&fs.statSync(file).isDirectory()?path.join(file,'index.html'):file;
 if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'});
 fs.createReadStream(target).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  const launch={headless:true,args:['--no-sandbox']};
  if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME;
  browser=await chromium.launch(launch);
  for(const viewport of [{width:320,height:640},{width:393,height:852},{width:844,height:390},{width:1280,height:900}]){
   const context=await browser.newContext({viewport});
   const page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
   const panel=page.locator('#sidePanel'),back=page.locator('#backToPresentationBtn');
   const insideViewport=async(locator,label)=>{
    const b=await locator.boundingBox();assert.ok(b,label+' visible');
    assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=viewport.width+1&&b.y+b.height<=viewport.height+1,label+' viewport '+JSON.stringify(b));
    assert.ok(b.height>=44,label+' touch target');
   };
   const checkBack=async(text)=>{
    await panel.locator('#panelContent').evaluate(el=>el.scrollTop=0);
    await back.waitFor();await page.waitForFunction(()=>{const el=document.getElementById('backToPresentationBtn');const b=el.getBoundingClientRect();const tx=new DOMMatrixReadOnly(getComputedStyle(document.getElementById('sidePanel')).transform).m41;return b.left>=0&&b.right<=innerWidth+1&&Math.abs(tx)<.1});
    const a=await back.boundingBox();assert.ok((await back.innerText()).includes(text));await insideViewport(back,text);
    const scrolled=await panel.locator('#panelContent').evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop;});
    assert.ok(scrolled>0||await panel.locator('#panelContent').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'settings content scrolls when needed');
    const b=await back.boundingBox();for(const k of ['x','y','width','height'])assert.ok(Math.abs(b[k]-a[k])<=1,'return button stays fixed while content scrolls: '+k);
    await insideViewport(back,text);
   };
   // From the initial screen, the settings panel can always return home.
   await page.locator('#menuBtn').click();
   await panel.waitFor();
   await checkBack('ホームに戻る');
   await back.click();
   await page.waitForFunction(()=>!document.getElementById('sidePanel').classList.contains('open'));
   await page.locator('#startTeacherOpenBtn').click();
   await page.locator('#openMaterialDialog').waitFor();
   await insideViewport(page.locator('#openMaterialBack'),'教材を開く：戻る');
   await page.locator('#openMaterialBack').click();
   await page.locator('#openMaterialDialog').waitFor({state:'hidden'});
   // Use the existing spreadsheet and direct column navigator.
   await page.locator('#startVocabDirectBtn').click();
   const d=page.locator('#a5VocabDialog');await d.waitFor();
   await page.waitForFunction(()=>document.getElementById('a5veStatus')?.textContent==='辞書準備済み',undefined,{timeout:90000});
   const row=d.locator('tbody tr').first(),surface=row.locator('[data-field=surface]');
   await surface.fill('高い');await surface.press('Tab');
   const jump=d.locator('#a5veColumnJump');
   for(const i of [1,2,3,4,5,6,7,8,9,10,11,12,0]){
    await jump.selectOption(String(i));
    const bounds=await d.locator('.a5ve-scroll').evaluate((sc,j)=>{
      const hs=[...sc.querySelectorAll('thead th')],s=sc.getBoundingClientRect(),t=hs[j].getBoundingClientRect(),f=hs[0].getBoundingClientRect();
      return {left:t.left,right:t.right,visible:Math.min(s.right,t.right)-Math.max(j===0?s.left:f.right,t.left),scroll:sc.scrollLeft,client:s.width};
    },i);
    assert.ok(bounds.visible>Math.min(52,bounds.client/5),'column '+i+' visible '+JSON.stringify(bounds));
    if(i===0)assert.equal(bounds.scroll,0);
   }
   assert.equal(await surface.inputValue(),'高い');
   assert.equal(await row.locator('[data-field=reading]').inputValue(),'たかい');
   // Lower navigation for image instructions, height editing and devoicing.
   await row.locator('.a5ve-prompt-extra').click();
   const opts=page.locator('.a5ve-prompt-options');await opts.waitFor();
   const optsBack=opts.getByRole('button',{name:'戻る',exact:true});
   await opts.locator('.a5ve-phon-main').evaluate(el=>el.scrollTop=el.scrollHeight);
   await insideViewport(optsBack,'画像の追加指定：戻る');await optsBack.click();
   await jump.selectOption('4');
   await row.getByRole('button',{name:'母音無声化を編集',exact:true}).click();
   const dv=page.locator('.a5ve-devoice-dialog');await dv.waitFor();
   const dvBack=dv.getByRole('button',{name:'戻る',exact:true});
   await dv.locator('.a5ve-phon-main').evaluate(el=>el.scrollTop=el.scrollHeight);
   await insideViewport(dvBack,'母音無声化：戻る');await dvBack.click();
   await jump.selectOption('5');
   await row.getByRole('button',{name:'ピッチ曲線の高さを編集',exact:true}).click();
   const height=page.locator('.a5ve-height-dialog');await height.waitFor();
   const done=height.getByRole('button',{name:'完了',exact:true});
   const cancel=height.getByRole('button',{name:'キャンセル',exact:true});
   await height.locator('.a5ve-phon-main').evaluate(el=>el.scrollTop=el.scrollHeight);
   await insideViewport(done,'高さ編集：完了');await insideViewport(cancel,'高さ編集：キャンセル');await done.click();
   await height.waitFor({state:'hidden'});
   await d.locator('[data-act=build]').click();await d.waitFor({state:'hidden'});
   await page.waitForFunction(()=>document.body.classList.contains('has-material'));
   if(await page.locator('#answer').evaluate(el=>el.classList.contains('hidden')))await page.locator('#answerBtn').click();
   const id=await page.evaluate(()=>current().id);
   const openOperations=async()=>{if(await page.locator('#mobileMoreBtn').isVisible()&&!await page.locator('#secondaryTools').evaluate(el=>el.classList.contains('open')))await page.locator('#mobileMoreBtn').click()};
   await openOperations();await page.locator('#materialMenuBtn').click();await checkBack('教材に戻る');
   await panel.locator('[data-tab-target=teach]').click();
   const label=await panel.locator('[data-tab-target=teach]').innerText();assert.ok(label.includes('表示設定'));
   await checkBack('教材に戻る');await back.click();
   assert.equal(await page.evaluate(()=>current().id),id);assert.equal(await page.locator('#answer').evaluate(el=>el.classList.contains('hidden')),false);
   // Quick settings: text first, and an accessible bottom return.
   await page.locator('#answerSettingsBtn').click();
   const quick=page.locator('#answerQuickDialog');await quick.waitFor();
   assert.equal(await quick.locator('.quick-section h3').first().innerText(),'文字');
   const quickBack=quick.getByRole('button',{name:'教材に戻る',exact:true});
   await quick.locator('.quick-body').evaluate(el=>el.scrollTop=el.scrollHeight);
   await insideViewport(quickBack,'表示設定：教材に戻る');await quickBack.click();
   // Teacher/learner state transition uses explicit labels and the existing input.
   await openOperations();await page.locator('#learnerModeBtn').click();
   await page.locator('#learnerInputBar').waitFor();
   assert.equal(await page.locator('#answerSettingsBtn').innerText(),'教師に戻る');
   await page.locator('#answerSettingsBtn').click();
   await page.locator('#learnerInputBar').waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>current().id),id);
   assert.deepEqual(errors,[],'Unexpected JS errors');
   console.log('PASS UI '+viewport.width+'×'+viewport.height+': anchored panel return, all 13 column jumps, bottom controls, presentation state, quick settings, learner transition');
   await context.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
