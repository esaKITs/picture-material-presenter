const assert=require('node:assert/strict'), fs=require('fs'),vm=require('vm'),zlib=require('zlib');global.window=global;
for(const f of ['a5-romaji-core.js','a5-reading.js','a5-phonology.js'])vm.runInThisContext(fs.readFileSync('dist/'+f,'utf8'));
A5Reading.init(...['a5-reading-data.json','a5-pronunciations.json','a5-accent.json','a5-pos.json','a5-inflection-accent.json'].map(x=>JSON.parse(fs.readFileSync('dist/'+x))),JSON.parse(zlib.gunzipSync(fs.readFileSync('dist/a5-unidic-lexical.json.gz'))));
const p=A5Phonology;
for(const [w,reading,a,b] of [['食べる','たべる',2,-2],['申す','もうす',1,-3],['通る','とおる',1,-3],['入る','はいる',1,-3],['帰る','かえる',1,-3],['帰って','かえって',1,-4],['切った','きった',1,-3],['飲んだ','のんだ',1,-3]]){
 const q=A5Reading.convert(w);assert.equal(q.reading,reading);assert(A5Reading.accents(w,reading).values.includes(a),w);assert.equal(p.parseAccent(b,reading),String(a));assert.equal(p.formatAccent(a,reading,'back'),String(b));assert.equal(p.formatAccent(a,reading,'both'),a+' / '+b);assert.equal(p.path(reading,String(a)),p.path(reading,p.parseAccent(b,reading)));
}
assert.equal(p.parseAccent('－２','きょう'), '1');assert.equal(p.parseAccent('−4','かえって'),'1');assert.equal(p.parseAccent('0','くつ'),'0');assert.equal(p.formatAccent(0,'くつ','both'),'0');assert.equal(p.parseAccent('','くつ'),'');assert.equal(p.parseAccent('-3','くつ'),null);assert.equal(p.parseAccent('3','くつ'),null);assert.equal(p.parseAccent('-','くつ'),null);
assert.equal(p.accentFormatFor('形状詞','auto'),'back');assert.equal(p.accentFormatFor('名詞','auto'),'front');assert.match(p.accentWarning('ほん',2),/撥音/);assert.match(p.accentWarning('きった',2),/促音/);assert.match(p.accentWarning('ケーキ',2),/長母音/);assert.match(p.accentWarning('かえる',2),/連続母音/);assert.equal(p.accentWarning('きょう',1),'');assert.equal(p.accentWarning('きった',1),'');
const h=fs.readFileSync('dist/index.html','utf8');const js=h.slice(h.indexOf('function accentDropForReading('),h.indexOf('function phonologyWordHtml('));const ctx={A5Phonology:p,splitMora:p.mora,accentVariantForCurrent:()=>({variant:{pattern:'-4',drop:0}})};vm.createContext(ctx);vm.runInContext(js,ctx);
assert.equal(ctx.accentDropForReading({pattern:'-4'},'かえって'),1);assert.equal(ctx.accentDropForReading({pattern:'-3'},'もうす'),1);assert.equal(ctx.accentDropForReading({pattern:'-2',drop:1},'もうす'),1);assert.equal(ctx.accentDropForReading({pattern:'0'},'くつ'),0);assert.equal(ctx.predicatePatternLabel({answer:{kana:'かえって',pos:'動詞'}},'input'),'−4');
const editor=fs.readFileSync('dist/a5-vocab-editor.js','utf8');assert(editor.includes('data-act="add" type="button" aria-label="行を追加"'));assert(editor.includes('if(!mediaMode)moves.append(b)'));assert(editor.includes('Excel（.xlsx）・CSV・PDF・TXT対応'));assert(editor.includes("if(n!==e.target)n.value=accentLabel"));console.log('Signed accents, special mora cautions, UniDic exceptions, presentation, linked controls passed');
for(const [word,reading,base,masu,te] of [['帰って','かえって','帰る','帰ります','帰って'],['変える','かえる','変える','変えます','変えて']]){
 const opt=A5Reading.conjugationOptions(word,reading,'動詞').find(x=>x.display===base);assert(opt,word);assert.deepEqual(opt.forms.filter(f=>f.key==='masu').map(f=>f.surface),[masu]);assert.deepEqual(opt.forms.filter(f=>f.key==='te').map(f=>f.surface),[te]);
}
assert(h.includes('#mediaLayer{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;filter:grayscale(1)'));
assert(!h.includes('transition:filter .16s ease'));assert(h.includes('++currentRenderToken;applyImageTone();'));assert(h.includes('imgEl.onload=reveal;'));
assert(editor.includes('アクセント<small>前から（＋）</small></th><th scope="col" class="a5ve-accent-head">アクセント<small>後ろから（−）</small>'));
assert(editor.includes("fillAccent(tr.children[2],r,'front');fillAccent(tr.children[3],r,'back')"));
assert(editor.includes("tr.querySelectorAll('input[data-accent-format]')"));
const css=fs.readFileSync('dist/a5-vocab-editor.css','utf8');
assert(css.includes('tbody td:not(:first-child){position:relative;z-index:0;overflow:hidden}'));
assert(css.includes('tbody td:first-child{z-index:5;background:#fbfafb;isolation:isolate}'));
for(const [s,r,te,expected] of [['帰ります','かえります','帰って',1],['返します','かえします','返して',1],['食べます','たべます','食べて',1],['聞きます','ききます','聞いて',0]]){
 const opt=A5Reading.conjugationOptions(s,r,'動詞').find(o=>o.forms.some(f=>f.surface===te));assert(opt,s);
 const f=opt.forms.find(f=>f.surface===te),row={surface:s,reading:r,pos:'動詞',kind:'word',accent:'',manualAccent:false};
 assert.deepEqual(A5Reading.formAccent(row,f,opt).values,[expected],te);
 assert(p.path(f.reading,String(expected),'curve'),te);
 assert.deepEqual(A5Reading.formAccent({...row,reading:f.reading,accent:'0',manualAccent:true},f,opt).values,[0]);
 assert.deepEqual(A5Reading.formAccent({...row,reading:f.reading,accent:'',manualAccent:true},f,opt).values,[]);
}
assert(editor.includes('A5Reading.formAccent(r,f,picked)'));assert(h.includes('A5Reading.selectedAccent(A5Reading.formAccent(r,f,picked))'));

for(const [format,label] of [['front','1'],['back','−4'],['both','1 / −4']])assert.equal(ctx.predicatePatternLabel({answer:{kana:'かえって',pos:'動詞'}},'input',format),label);
