const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]),profile=process.argv[3]||'chromium',server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.gz':'application/gzip','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/',launch={headless:true};if(profile==='chromium'){launch.executablePath=process.env.A5_CHROME||undefined;launch.args=['--no-sandbox']}let browser;
try{browser=await (profile==='chromium'?chromium:webkit).launch(launch);
const profiles=profile==='chromium'?[{viewport:{width:1365,height:900}},{viewport:{width:393,height:852}}]:[devices['iPhone 13']];
for(const opts of profiles){
 const ctx=await browser.newContext({...opts,locale:'ja-JP',acceptDownloads:true}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});
 const loc=s=>p.locator(s),btn=t=>loc('#a5CardLibrary').getByRole('button',{name:t,exact:true}),click=s=>loc(s).click(),wait=f=>p.waitForFunction(f),count=n=>wait(()=>document.getElementById('cl-count').textContent.endsWith('全'+arguments[0]+'件'));
 const expectCount=async n=>{await p.waitForFunction(n=>document.getElementById('cl-count').textContent.endsWith('全'+n+'件')&&!document.getElementById('a5CardLibrary').hasAttribute('aria-busy'),n)};
 const upload=async (button,data)=>{const [fc]=await Promise.all([p.waitForEvent('filechooser'),button.click()]);await fc.setFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})};
 const readBackup=async()=>{const [d]=await Promise.all([p.waitForEvent('download'),click('#cl-backup')]);assert.match(d.suggestedFilename(),/^教材ライブラリ_\d{4}-\d{2}-\d{2}\.json$/);await p.waitForFunction(name=>document.getElementById('cl-status').textContent.includes(name)&&document.getElementById('cl-status').textContent.includes('ダウンロードを開始'),d.suggestedFilename());return JSON.parse(fs.readFileSync(await d.path(),'utf8'))};
 await p.goto(url,{waitUntil:'domcontentloaded'});await wait(()=>window.A5CardLibrary&&window.A5Workspace);
 await click('#startCardLibraryBtn');await expectCount(0);
 const saveLocation=loc('#cl-save-location');assert.ok(await saveLocation.isVisible());assert.match(await saveLocation.innerText(),/自動保存先.*ブラウザ内/);assert.match(await saveLocation.innerText(),/バックアップの保存先.*ダウンロード/);
 await click('#cl-save-location summary');assert.match(await saveLocation.innerText(),/IndexedDB/);await click('#cl-save-location summary');
 const colors=await p.evaluate(()=>{const probe=document.createElement('span');probe.style.color='var(--accent)';document.body.append(probe);const theme=getComputedStyle(probe).color;probe.remove();return {theme,primary:getComputedStyle(document.getElementById('cl-add')).backgroundColor,entry:getComputedStyle(document.getElementById('startCardLibraryBtn')).borderColor}});assert.equal(colors.primary,colors.theme);assert.equal(colors.entry,colors.theme);assert.equal(colors.theme,'rgb(118, 83, 110)');
 assert.ok(await saveLocation.evaluate(e=>e.scrollWidth<=e.clientWidth+1));

 const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=8;c.height=8;return c.toDataURL('image/png')});
 const answer={kanji:'聞きます',kana:'ききます',romaji:'kikimasu',pos:'動詞',accentDrop:2,accentSource:'教師指定',devoiceIndex:'0',devoiceSource:'教師指定',forms:{'辞書形':'聞く'},formsKana:{'辞書形':'きく'},formsRomaji:{'辞書形':'kiku'},lessonCode:'L01'};
 const fixture={format:'esaKITs-A5-teacher',formatVersion:1,title:'既存教材',cards:[{answer,image:png,filename:'a.png'},{answer:{kanji:'靴',kana:'くつ',romaji:'kutsu',pos:'名詞',lessonCode:'L02'},image:png,filename:'b.png'}]};
 await upload(loc('#cl-import'),fixture);await loc('#cl-add-textbook').fill('教科書A');await loc('#cl-add-edition').fill('第3版');await loc('#cl-add-tags').fill('復習,初級');await btn('選択した教材を登録').click();await expectCount(2);
 let backup=await readBackup();assert.equal(backup.cards.length,2);assert.deepEqual(backup.cards.find(x=>x.answer.kanji==='聞きます').answer,answer);
 await loc('#cl-search').fill('kikimasu');assert.equal(await loc('.cl-card').count(),1);await loc('.cl-pick input').check();await loc('#cl-search').fill('靴');await loc('.cl-pick input').check();assert.equal(await loc('#cl-selected').innerText(),'2件選択');await loc('#cl-search').fill('');await loc('#cl-filter-pos').selectOption('動詞');assert.equal(await loc('.cl-card').count(),1);await loc('#cl-filter-pos').selectOption('');
 await loc('.cl-card').filter({hasText:'聞きます'}).getByRole('button',{name:'編集',exact:true}).click();assert.match(await loc('.cl-save-hint').innerText(),/保存先：このブラウザ内/);await loc('#cl-edit-lesson').fill('第5課');await btn('保存').click();await expectCount(2);await loc('#cl-filter-lesson').selectOption('第5課');assert.equal(await loc('.cl-card').count(),1);await loc('#cl-filter-lesson').selectOption('');
 await loc('.cl-card').filter({hasText:'靴'}).getByRole('button',{name:'複製',exact:true}).click();await expectCount(3);p.once('dialog',d=>d.accept());await loc('.cl-card').filter({hasText:'靴'}).first().getByRole('button',{name:'削除',exact:true}).click();await expectCount(2);
 await click('#cl-close');await p.reload({waitUntil:'domcontentloaded'});await wait(()=>window.A5CardLibrary);await click('#startCardLibraryBtn');await expectCount(2);
 await upload(loc('#cl-restore'),{format:'bad'});await wait(()=>document.getElementById('cl-status').textContent.includes('バックアップ'));await expectCount(2);
 await upload(loc('#cl-restore'),backup);await btn('現在の教材に追加（同じIDは保持）').click();await expectCount(2);
 await upload(loc('#cl-restore'),backup);p.once('dialog',d=>d.accept());await btn('現在のライブラリを置き換える').click();await expectCount(2);
 await loc('#cl-select-all').click();await click('#cl-create');await loc('#cl-set-title').fill('横断セット');await btn('教材セットを作成して開く').click();await wait(()=>cards.length===2&&!document.getElementById('a5CardLibrary').open);
 const result=await p.evaluate(()=>({cards:cards.map(c=>({a:c.answer,id:c.id})),set:materials.find(m=>m.displayName==='横断セット')?.items.map(it=>({answer:it.answer,meta:it.libraryMetadata,image:it.imageBlob.size}))}));assert.equal(result.set.length,2);assert.deepEqual(result.set.find(x=>x.answer.kanji==='聞きます').answer,answer);assert.ok(result.set.every(x=>x.meta.textbook==='教科書A'&&x.image>0));
 await click('#a5Tab-file');await loc('#a5WorkRibbon').getByRole('button',{name:'教材ライブラリ',exact:true}).click();await expectCount(2);
 const geo=await loc('#a5CardLibrary').boundingBox();assert.ok(geo.x>=0&&geo.x+geo.width<=p.viewportSize().width+1);
 await click('#cl-close');assert.deepEqual(errors,[]);console.log('PASS card library',profile,JSON.stringify(p.viewportSize()));await ctx.close();
}
}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
