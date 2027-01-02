const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium';
const {chromium,webkit,devices}=require('playwright');
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await (profile==='chromium'?chromium:webkit).launch(profile==='chromium'?{headless:true,executablePath:process.env.A5_CHROME||undefined,args:['--no-sandbox']}:{headless:true});
for(const opts of (profile==='chromium'?[{viewport:{width:1365,height:900}},{viewport:{width:393,height:852}}]:[devices['iPhone 13']])){
const ctx=await browser.newContext({...opts,locale:'ja-JP'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
await p.locator('#startVocabDirectBtn').click();
await p.waitForFunction(()=>document.querySelector('#a5veStatus')?.textContent==='辞書準備済み',null,{timeout:120000});
assert.equal(await p.evaluate(()=>A5UniDic.ready),true);
const cases=[['机','つくえ',[0]],['桜','さくら',[0]],['橋','はし',[2]],['山','やま',[2]],['北','きた',[0,2]],['卵','たまご',[0,2]],['寿司','すし',[1,2]],['仕事机','しごとづくえ',[4]],['大机','おおづくえ',[3]],['日本','にほん',[]],['はし','はし',[0,1,2]]];
const data=await p.evaluate(c=>c.map(([s,r])=>({s,r,a:A5Reading.accents(s,r,'word','名詞'),pos:A5Reading.partsOfSpeech(s,r),e:A5Morph.nounAccentEvidence(s,r)})),cases);
console.log(JSON.stringify(data));for(let i=0;i<cases.length;i++)assert.deepEqual(data[i].a.values,cases[i][2],cases[i][0]);
assert.deepEqual(await p.evaluate(()=>A5Reading.accents('日本','にほん','word','固有名詞').values),[2]);
const inp=p.locator('[data-field=surface]').first();
await inp.evaluate((n,words)=>{const dt=new DataTransfer();dt.setData('text/plain',words.join('\n'));n.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));},cases.slice(0,7).map(x=>x[0]));
const row=(i)=>p.locator('tr[data-index="'+i+'"]');
const get=async(i)=>row(i).locator('[data-accent-format=front]').evaluate(n=>({tag:n.tagName,value:n.value,options:[...n.options||[]].map(o=>o.value)}));
for(let i=0;i<7;i++){const a=await get(i);console.log('UI',cases[i][0],a);if(cases[i][2].length===1){assert.equal(a.tag,'INPUT');assert.equal(a.value,String(cases[i][2][0]));}else{assert.equal(a.tag,'SELECT');assert.deepEqual(a.options.filter(v=>v!==''&&v!=='manual').map(Number),cases[i][2]);}}
await p.locator('#a5veColumnJump').selectOption('7');
await row(0).locator('[data-field=pos]').selectOption('固有名詞');
assert.equal((await get(0)).value,'1');
await row(0).locator('[data-field=pos]').selectOption('名詞');
assert.equal((await get(0)).value,'0');
assert.deepEqual(errors,[]);console.log('PASS standalone noun extraction, true variants, compound separation, explicit proper noun switch',p.viewportSize());
await ctx.close();
}
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
