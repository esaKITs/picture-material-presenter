const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium',server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
try{
 const launch={headless:true};if(profile==='chromium'){launch.args=['--no-sandbox'];if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME}
 browser=await (profile==='chromium'?chromium:webkit).launch(launch);
 const views=profile==='chromium'?[{viewport:{width:1365,height:900}},{viewport:{width:393,height:852}}]:[devices[profile==='iphone-landscape'?'iPhone 13 landscape':'iPhone 13']];
 for(const view of views){
 const ctx=await browser.newContext({...view,locale:'ja-JP'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});p.setDefaultTimeout(30000);
 await p.goto(url,{waitUntil:'domcontentloaded'});
 // Use the user's exact lexical item; the public beta sample has since changed to 汚い.
 const low={format:'esaKITs-A5-teacher',formatVersion:1,title:'ピッチ曲線の編集',settings:{setAnswerMode:'kana',answerMode:'kana'},cards:[{type:'vocab',filename:'001-A',answer:{materialKind:'word',kanji:'低い',kana:'ひくい',romaji:'hikui',pos:'形容詞',accentSource:'教師指定',accentDrop:'2',accentReading:'ひくい',pitchHeights:{reading:'ひくい',values:[29,2,27]}}}]};
 await p.locator('#startTeacherOpenBtn').click();await p.locator('#openMaterialFileInput').setInputFiles({name:'low.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(low))});await p.waitForFunction(()=>!materialBusy&&cards.length===1&&current()?.answer?.kanji==='低い');
 await p.locator('#a5WorkEdit').click();await p.locator('#a5VocabDialog[open]').waitFor();await p.locator('#a5veColumnJump').selectOption('5');
 const edit=p.locator('#a5VocabDialog .a5ve-current-row .a5ve-height-entry');await edit.click();
 const d=p.locator('.a5ve-height-dialog[open]'),labels=d.locator('.a5ve-height-labels button'),selector=d.getByLabel('ピッチ曲線の文字表記'),path=d.locator('.a5ve-height-path'),dots=d.locator('.a5ve-height-dot');await d.waitFor();
 await d.locator('.a5ve-height-title strong').waitFor({state:'visible'});await p.waitForTimeout(300);assert.equal(await d.locator('.a5ve-height-title strong').textContent(),'低い');await selector.selectOption('kana');assert.deepEqual(await labels.allTextContents(),['ひ','く','い']);
 // Label row must never be clipped inside the horizontally scrollable plot.
 const geometry=await d.evaluate(el=>{
 const box=el.querySelector('.a5ve-height-scroll'),g=el.querySelector('svg'),main=el.querySelector('.a5ve-phon-main'),labels=[...el.querySelectorAll('.a5ve-height-labels button')];const b=box.getBoundingClientRect(),r=g.getBoundingClientRect(),m=main.getBoundingClientRect();
 return {view:[innerWidth,innerHeight],box:b.toJSON(),main:m.toJSON(),plot:r.toJSON(),labels:labels.map(e=>e.getBoundingClientRect().toJSON()),scrollHeight:box.scrollHeight,clientHeight:box.clientHeight}
 });
 console.log('GEOMETRY '+JSON.stringify(geometry));
 assert.ok(geometry.main.height>=100,'dialog scroll area collapsed');
 assert.ok(geometry.scrollHeight<=geometry.clientHeight+1,'labels clipped inside graph');
 assert.ok(geometry.labels.every((l,i)=>Math.abs(l.left+l.width/2-(geometry.plot.left+(i+.5)*geometry.plot.width/3))<2),'mora center mismatch');
 assert.ok(geometry.labels.every(l=>l.bottom<=geometry.box.bottom+1&&l.top>=geometry.plot.bottom-1&&l.height>=40),'labels hidden or not tappable');
 if(geometry.view[1]>=600)assert.ok(geometry.labels.every(l=>l.bottom<=geometry.main.bottom+1),'labels below initial viewport');else{await d.locator('.a5ve-height-graph').scrollIntoViewIfNeeded();const fit=await d.evaluate(el=>{const main=el.querySelector('.a5ve-phon-main').getBoundingClientRect(),graph=el.querySelector('.a5ve-height-graph').getBoundingClientRect();return graph.height<=main.height+2&&graph.top>=main.top-4&&graph.bottom<=main.bottom+4});assert.ok(fit,'landscape plot and letters cannot be seen together')}
 await labels.nth(2).click();assert.equal(await dots.nth(2).getAttribute('class'),'a5ve-height-dot selected');
 const auto=await path.getAttribute('d'),coords=await dots.evaluateAll(es=>es.map(e=>e.getAttribute('cy')));
 await selector.selectOption('romaji');assert.deepEqual(await labels.allTextContents(),['hi','ku','i']);assert.equal(await path.getAttribute('d'),auto);assert.match(await d.locator('[role=status]').textContent(),/3モーラ目 i（い）/);
 console.log('SCREEN_ROMAJI:'+(await p.screenshot({type:'jpeg',quality:55})).toString('base64'));
 await d.getByRole('button',{name:'選択範囲を上へ'}).click();const changed=await dots.evaluateAll(es=>es.map(e=>e.getAttribute('cy')));assert.equal(changed[0],coords[0]);assert.equal(changed[1],coords[1]);assert.ok(Number(changed[2])<Number(coords[2]));assert.notEqual(await path.getAttribute('d'),auto);await d.getByRole('button',{name:'キャンセル',exact:true}).click();await d.waitFor({state:'hidden'});
 await edit.click();await d.waitFor();assert.equal(await path.getAttribute('d'),auto,'cancel must preserve previous curve');
 await d.getByRole('button',{name:'完了',exact:true}).click();await d.waitFor({state:'hidden'});
 await p.locator('#a5VocabDialog [data-act=build]').click();await p.locator('#a5VocabDialog').waitFor({state:'hidden'});assert.equal(await p.evaluate(()=>current().answer.kanji),'低い');assert.deepEqual(errors,[]);console.log('PASS pitch height labels '+profile+' '+JSON.stringify(geometry.view));await ctx.close();
 }
 // A single written long-vowel group may cover multiple mora positions. Do not invent a split.
 const ctx=await browser.newContext({...views[0],locale:'ja-JP'}),p=await ctx.newPage();p.setDefaultTimeout(30000);
 await p.goto(url,{waitUntil:'domcontentloaded'});
 const teacher={format:'esaKITs-A5-teacher',formatVersion:1,title:'長音の確認',settings:{setAnswerMode:'romaji',answerMode:'romaji'},cards:[{type:'vocab',filename:'001-N',answer:{materialKind:'word',kanji:'今日',kana:'きょう',romaji:'kyō',pos:'名詞',accentSource:'教師指定',accentDrop:'1',accentReading:'きょう'}}]};
 await p.locator('#startTeacherOpenBtn').click();await p.locator('#openMaterialFileInput').setInputFiles({name:'teacher.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(teacher))});await p.waitForFunction(()=>!materialBusy&&cards.length===1);await p.locator('#a5WorkEdit').click();await p.locator('#a5VocabDialog[open]').waitFor();await p.locator('#a5veColumnJump').selectOption('5');
 await p.locator('#a5VocabDialog .a5ve-current-row .a5ve-height-entry').click();const d=p.locator('.a5ve-height-dialog[open]');await d.waitFor();await d.getByLabel('ピッチ曲線の文字表記').selectOption('romaji');assert.equal(await d.locator('.a5ve-height-roman-groups').textContent(),'kyō');await d.locator('.a5ve-height-roman-groups').waitFor({state:'visible'});assert.deepEqual(await d.locator('.a5ve-height-labels button').allTextContents(),['きょ','う']);console.log('PASS long vowel group '+profile);await ctx.close();
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
