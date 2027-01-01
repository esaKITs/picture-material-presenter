const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
try {
 const launch={headless:true};if(profile==='chromium'){launch.args=['--no-sandbox'];if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME}
 browser=await (profile==='chromium'?chromium:webkit).launch(launch);
 const profiles=profile==='chromium'?[{viewport:{width:393,height:852}},{viewport:{width:1280,height:900}}]:[devices['iPhone 13']];
 for(const config of profiles){
  const ctx=await browser.newContext({...config,locale:'ja-JP',acceptDownloads:true}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.A5Workspace&&typeof startMaterials==='function');await p.locator('#startDemoBtn').click();await p.waitForFunction(()=>cards.length===10&&!openingMaterialView);await p.locator('#a5WorkTabs').waitFor();
  await p.locator('#a5Tab-output').click();await p.locator('#a5Action-output-2').click();await p.locator('#createQuizPrintBtn').waitFor();
  assert.equal(await p.locator('#quizTitle').inputValue(),'小テスト / Quiz');assert.match(await p.locator('label:has([data-quiz-pos=verb])').innerText(),/動詞\s*\/\s*Verbs/);
  const make=async()=>{const [pop]=await Promise.all([p.waitForEvent('popup'),p.locator('#createQuizPrintBtn').click()]);pop.on('pageerror',e=>errors.push(e.message));await pop.locator('.q').first().waitFor();await pop.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));return pop};
  const check=async(pop,count,grouped,label)=>{
   const result=await pop.evaluate(()=>{const mm=96/25.4;return {title:[...document.querySelectorAll('.quiz-title')].map(x=>x.textContent),ruby:[...document.querySelectorAll('.student ruby rt')].map(x=>x.textContent),answers:[...document.querySelectorAll('.answer-box')].map(e=>({text:e.textContent,aria:e.getAttribute('aria-label'),height:e.getBoundingClientRect().height,border:getComputedStyle(e).borderTopStyle})),heads:[...document.querySelectorAll('.group-head')].map(x=>x.textContent),num:[...document.querySelectorAll('.qtop b')].map(x=>x.textContent),pages:[...document.querySelectorAll('.quiz-page')].map(pg=>{const r=pg.getBoundingClientRect();return {width:r.width,height:r.height,wrapperWidth:pg.parentElement.getBoundingClientRect().width,wrapperHeight:pg.parentElement.getBoundingClientRect().height,foot:pg.querySelector('.page-no').getBoundingClientRect().top,questions:pg.querySelector('.questions').getBoundingClientRect().bottom,inside:[...pg.querySelectorAll('.q')].every(q=>{const box=q.querySelector('.answer-box').getBoundingClientRect(),pic=q.querySelector('.pic').getBoundingClientRect(),b=q.getBoundingClientRect();return box.top>=pic.bottom-.5&&box.bottom<=b.bottom+.5&&box.left>=b.left-.5&&box.right<=b.right+.5}),orphan:[...pg.querySelectorAll('.group-head')].some(h=>!h.nextElementSibling?.classList.contains('question-row'))}}),viewport:innerWidth}});
   assert.equal(result.answers.length,count,label);assert.deepEqual(result.num,Array.from({length:count},(_,i)=>(i+1)+'.'));assert.ok(result.title.every(t=>t==='小テスト / Quiz'));assert.ok(result.ruby.every(t=>t==='なまえ'));
   assert.ok(result.answers.every(a=>a.text===''&&a.aria&&a.border==='solid'&&a.height>15),JSON.stringify(result.answers));
   assert.ok(result.pages.every(x=>x.inside&&!x.orphan&&x.questions<=x.foot+1&&x.width<=result.viewport+1&&Math.abs(x.width-x.wrapperWidth)<=1&&Math.abs(x.height-x.wrapperHeight)<=1),JSON.stringify(result.pages));
   if(!grouped)assert.equal(result.heads.length,0);
   if(profile==='chromium'){
    await pop.emulateMedia({media:'print'});
    const print=await pop.evaluate(()=>({boxes:[...document.querySelectorAll('.answer-box')].map(e=>e.getBoundingClientRect().height),pageFit:[...document.querySelectorAll('.quiz-page')].map(pg=>pg.querySelector('.questions').getBoundingClientRect().bottom<=pg.querySelector('.page-no').getBoundingClientRect().top+1),toolbar:getComputedStyle(document.querySelector('.toolbar')).display}));
    assert.ok(print.boxes.every(h=>h>=12.9*96/25.4),JSON.stringify(print));assert.ok(print.pageFit.every(Boolean));assert.equal(print.toolbar,'none');
    const pdf=await pop.pdf({preferCSSPageSize:true,printBackground:true});const pdfPages=(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
    assert.equal(pdfPages,result.pages.length,'No extra/empty print pages');
    if(process.env.QUIZ_DEV_ARTIFACTS&&label==='demo grouped'){fs.writeFileSync(path.join(process.env.QUIZ_DEV_ARTIFACTS,'quiz39-'+p.viewportSize().width+'.pdf'),pdf)}
    await pop.emulateMedia({media:'screen'});
   }
   if(label==='demo grouped')console.log('QUIZ39_SCREEN_'+p.viewportSize().width+':'+(await pop.locator('.quiz-page').first().screenshot({type:'jpeg',quality:68})).toString('base64'));
   if(process.env.QUIZ_DEV_ARTIFACTS&&label==='demo grouped')await pop.screenshot({path:path.join(process.env.QUIZ_DEV_ARTIFACTS,'quiz39-'+p.viewportSize().width+'.png'),fullPage:true});
   console.log('PASS',profile,label,JSON.stringify({pages:result.pages.length,heads:result.heads,num:result.num.length,box:result.answers[0].height}));return result
  };
  let quiz=await make();const demo=await check(quiz,10,true,'demo grouped');assert.deepEqual([...new Set(demo.heads)],['動詞 / Verbs','い形容詞 / i-adjectives','な形容詞 / na-adjectives','名詞 / Nouns']);assert.equal(await quiz.locator('.group-head').first().textContent(),'動詞 / Verbs');await quiz.close();
  // Test class detection for existing legacy spellings and UniDic labels.
  const pos=await p.evaluate(()=>['動詞I','動詞II','動詞Ⅲ','動詞-一般','動詞（五段）','動詞1','い形容詞','形状詞','固有名詞','副詞'].map(v=>quizPosInfo({answer:{pos:v}}).key));
  assert.deepEqual(pos,['verb','verb','verb','verb','verb','verb','i-adj','na-adj','noun','other']);
  await p.locator('#quizOrder').selectOption('current');quiz=await make();const ungrouped=await check(quiz,10,false,'current order');assert.equal(ungrouped.pages.length,1);await quiz.close();
  await p.locator('#quizOrder').selectOption('pos');await p.locator('#quizPosHeading').selectOption('off');quiz=await make();await check(quiz,10,false,'headings off');await quiz.close();
  await p.locator('#quizPosHeading').selectOption('on');for(const k of ['i-adj','na-adj','noun','other'])await p.locator('[data-quiz-pos="'+k+'"]').uncheck();quiz=await make();await check(quiz,3,true,'verb filter');await quiz.close();
  // Choose arbitrary cards through the real picker, including zero-state, and use exactly the same subset for the Google export.
  for(const k of ['i-adj','na-adj','noun','other'])await p.locator('[data-quiz-pos="'+k+'"]').check();
  await p.locator('#quizOrder').selectOption('current');
  await p.locator('#quizChooseCards').click();await p.locator('#quizClearAll').click();
  await p.locator('#quizPickerList input').nth(0).check();await p.locator('#quizPickerList input').nth(3).check();await p.locator('#quizPickerApply').click();
  const expected=await p.evaluate(()=>chooseQuizCards().map(c=>({kanji:c.answer.kanji,kana:c.answer.kana,romaji:c.answer.romaji})));assert.equal(expected.length,2);
  quiz=await make();await check(quiz,2,false,'arbitrary selection');await quiz.close();
  await p.locator('#createGoogleQuizBtn').click();await p.locator('#googleQuizFlags').waitFor();
  assert.equal(await p.locator('#googleQuizAnswers [data-answer-preview]').count(),2);
  await p.locator('#googleQuizFlags input[value=romaji]').uncheck();
  await p.locator('#googleQuizAnswers textarea').first().fill('別解テスト');
  assert.match(await p.locator('#googleQuizAnswers [data-answer-preview]').first().innerText(),/別解テスト/);
  await p.locator('#googleQuizPrepare').click();await p.locator('#googleQuizDownload').waitFor();
  const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#googleQuizDownload').click()]);const raw=fs.readFileSync(await download.path(),'utf8');
  const data=JSON.parse(raw.match(/const QUIZ = (.+);\n/)[1]);assert.equal(data.items.length,2);assert.ok(data.items.every(x=>x.image.length>100&&x.answers.length));assert.ok(data.items[0].answers.includes('別解テスト'));for(let i=0;i<2;i++)if(expected[i].romaji)assert.ok(!data.items[i].answers.includes(expected[i].romaji));
  require('node:vm').createScript(raw);console.log('PASS Google Form script download, selected cards and accepted answer forms',profile);
  await p.locator('dialog[open]').getByRole('button',{name:'閉じる',exact:true}).click();
  await p.locator('#quizChooseCards').click();await p.locator('#quizClearAll').click();await p.locator('#quizPickerApply').click();assert.ok(await p.locator('#createQuizPrintBtn').isDisabled());assert.ok(await p.locator('#createGoogleQuizBtn').isDisabled());
  assert.deepEqual(errors,[]);await ctx.close();
 }
} finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
