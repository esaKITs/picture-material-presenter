const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium';
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation'})[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
  const launch={headless:true};if(profile==='chromium'){launch.args=['--no-sandbox'];if(process.env.A5_CHROME)launch.executablePath=process.env.A5_CHROME}
  browser=await (profile==='chromium'?chromium:webkit).launch(launch);
  for(const opts of profile==='chromium'?[{viewport:{width:1280,height:900}},{viewport:{width:393,height:852}}]:[devices['iPhone 13']]){
   const ctx=await browser.newContext({...opts,locale:'ja-JP',acceptDownloads:true}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.A5Workspace&&typeof startMaterials==='function');
   const im=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=450;c.height=300;const x=c.getContext('2d');x.fillStyle='#dddddd';x.fillRect(0,0,450,300);return c.toDataURL('image/png')});
   const words=[['ワイン','わいん','wain','1'],['位置','いち','ichi','1'],['低い','ひくい','hikui','2'],['靴','くつ','kutsu','2'],['今日','きょう','kyō','1']];
   const teacher={format:'esaKITs-A5-teacher',formatVersion:1,title:'PPTX確認',settings:{imageTone:'color',accentStyle:'both',accentAutoMode:'withAnswer',devoiceStyle:'circle',setAnswerMode:'romaji',answerMode:'romaji',fontWeight:'500',fontSize:'64'},cards:words.map(([kanji,kana,romaji,accentDrop],i)=>({type:'image',filename:'case'+i+'.png',image:im,answer:{materialKind:'word',kanji,kana,romaji,pos:i===2?'形容詞':'名詞',accentSource:'教師指定',accentDrop,accentReading:kana,...(i===2?{pitchHeights:{reading:kana,values:[29,2,27]}}:{}),...(i===3?{devoiceIndex:'1',devoiceMora:'く',devoiceReading:kana}: {})}}))};
   const open=async()=>{await p.locator('#startTeacherOpenBtn').click();await p.locator('#openMaterialFileInput').setInputFiles({name:'teacher.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(teacher))});await p.waitForFunction(()=>!materialBusy&&cards.length===5&&!!current());await p.locator('#a5WorkTabs').waitFor()};
   await open();
   const mixed=await p.evaluate(()=>['ワイン|わいん','アメリカ人|あめりかじん','コーヒーを飲みます|こーひーをのみます','位置|いち'].map(v=>A5Ruby.mixedKana(...v.split('|'))));assert.deepEqual(mixed,['ワイン','アメリカじん','コーヒーをのみます','いち']);
   await p.evaluate(()=>{document.getElementById('answerMode').value='kana';document.getElementById('answerMode').dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForFunction(()=>document.getElementById('answer').textContent.includes('ワイン'));
   await p.locator('#a5WorkEdit').click();await p.locator('#a5VocabDialog[open]').waitFor();
   const ed=p.locator('#a5VocabDialog .a5ve-current-row');assert.equal(await ed.locator('[data-field=surface]').inputValue(),'ワイン');assert.equal(await ed.locator('[data-field=reading]').inputValue(),'ワイン');await p.locator('#a5veColumnJump').selectOption('5');await ed.locator('.a5ve-height-entry').click();const pitch=p.locator('.a5ve-height-dialog[open]');await pitch.waitFor();await pitch.getByLabel('ピッチ曲線の文字表記').selectOption('kana');assert.deepEqual(await pitch.locator('.a5ve-height-labels button').allTextContents(),['ワ','イ','ン']);await pitch.getByRole('button',{name:'キャンセル'}).click();await p.locator('#a5VocabDialog [data-act=build]').click();await p.locator('#a5VocabDialog').waitFor({state:'hidden'});
   const ppt=async(script,mode)=>{await p.locator('#a5Tab-output').click();await p.locator('#a5Action-output-3').click();await p.locator('#pptxScript').selectOption(script);await p.locator('#pptxMode').selectOption(mode);const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#pptxGo').click()]);await p.locator('#pptxGo').waitFor({state:'hidden'});assert.match(d.suggestedFilename(),/\.pptx$/);return fs.readFileSync(await d.path()).toString('base64')};
   for(const [script,mode] of [['romaji','static'],['romaji','animation'],['romaji','slides'],['kana','static'],['katakana','static']]){
    const res=await p.evaluate(async({b64,script,mode})=>{
     const zip=await JSZip.loadAsync(b64,{base64:true}),paths=Object.keys(zip.files).filter(x=>/^ppt\/slides\/slide\d+\.xml$/.test(x)),seen=[];
     for(let i=0;i<5;i++){
      const n=mode==='slides'?2*i+2:i+1,raw=await zip.file('ppt/slides/slide'+n+'.xml').async('string'),doc=new DOMParser().parseFromString(raw,'application/xml'),shapes=[...doc.getElementsByTagName('p:sp')],name=s=>s.getElementsByTagName('p:cNvPr')[0]?.getAttribute('name'),curve=shapes.find(s=>name(s)==='ピッチ曲線'),mark=shapes.find(s=>name(s)==='アクセント核');
      const x=s=>Number(s?.getElementsByTagName('a:off')[0]?.getAttribute('x')),w=s=>Number(s?.getElementsByTagName('a:ext')[0]?.getAttribute('cx'));
      const cp=curve?.getElementsByTagName('a:path')[0],ls=cp?[...cp.children].filter((e,j)=>e.tagName==='a:lnTo'&&cp.children[j+1]?.tagName==='a:cubicBezTo'):[],candidate=ls.at(-1)?.firstElementChild;
      const shoulder=candidate?x(curve)+Number(candidate.getAttribute('x')):null;
      seen.push({text:[...doc.getElementsByTagName('a:t')].map(e=>e.textContent).join(''),valid:!doc.querySelector('parsererror'),curve:!!cp,mark:!!mark,aligned:shoulder!==null&&Math.abs(shoulder-x(mark)-w(mark))<3,outline:script==='romaji'?raw.includes('<a:rPr')&&raw.includes('<a:ln w="12700">'):raw.includes('name="母音無声化"'),timing:raw.includes('<p:timing>')});
     }
     return {count:paths.length,seen,firstHidden:!(await zip.file('ppt/slides/slide1.xml').async('string')).includes('ピッチ曲線')};
    },{b64:await ppt(script,mode),script,mode});
    assert.equal(res.count,mode==='slides'?10:5,JSON.stringify(res));
    assert.ok(res.seen.every(x=>x.valid&&x.curve&&x.mark&&x.timing===(mode==='animation')),JSON.stringify(res));
    for(const i of [0,1,2,4])assert.ok(res.seen[i].aligned,JSON.stringify(res.seen[i]));
    assert.ok(res.seen[3].outline,JSON.stringify(res.seen[3]));if(mode==='slides')assert.ok(res.firstHidden);
    if(script==='kana')assert.deepEqual(res.seen.map(x=>x.text),['ワイン','いち','ひくい','くつ','きょう']);
    if(script==='romaji')assert.deepEqual(res.seen.map(x=>x.text),words.map(x=>x[2]));
    console.log('PASS PPTX',profile,script,mode,JSON.stringify(res.seen.map(x=>x.text)));
   }
   const logo=p.locator('#brandHomeBtn');assert.ok(await logo.isVisible());const original=await p.evaluate(()=>currentMaterialIds.slice());
   await logo.click();await p.locator('#startDemoBtn').waitFor();assert.equal(await p.evaluate(()=>cards.length),0);
   assert.ok(await p.evaluate(ids=>ids.every(id=>materials.some(m=>m.id===id)),original));
   await open();await p.locator('#a5PresentCurrent').click();await p.locator('#a5PresentExit').waitFor();assert.ok(await logo.isVisible());await logo.click();await p.locator('#startDemoBtn').waitFor();assert.equal(await p.evaluate(()=>cards.length),0);
   assert.deepEqual(errors,[]);console.log('PASS logo HOME from review and slideshow; saved material retained',profile);await ctx.close();
  }
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
