/* The same learner reader is embedded in standalone HTML and served as learner.html.
   The package contains JPEGs and presentation snapshots, not source files or editable teacher records. */
(function(root){
'use strict';
function runtime(){
 const $=id=>document.getElementById(id), modes=['kana','katakana','kanji','ruby','romaji'];
 const labels={kana:'ひらがな',katakana:'カタカナ',kanji:'漢字',ruby:'漢字＋ルビ',romaji:'ローマ字'};
 let pkg=null,order=[],idx=0,show=false,accent=false,variant=0,mode='kana';
 const norm=s=>String(s??'').normalize('NFKC').replace(/\s+/g,'').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const validImage=s=>typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s);
 const clamp=(n,min,max,d)=>Number.isFinite(+n)?Math.max(min,Math.min(max,+n)):d;
 const col=(v,d)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:d;
 // Never directly insert imported markup. Copy only known text/presentation elements and constrained attributes.
 const tags=new Set(['SPAN','DIV','RUBY','RT','RP','SVG','PATH','B','STRONG','EM','BR']);
 function safeMarkup(html){
  const t=document.createElement('template');t.innerHTML=typeof html==='string'?html:'';
  function copy(node){
   if(node.nodeType===3)return document.createTextNode(node.textContent);
   if(node.nodeType!==1||!tags.has(node.tagName.toUpperCase()))return null;
   const tag=node.tagName.toLowerCase(),svg=tag==='svg'||tag==='path',el=svg?document.createElementNS('http://www.w3.org/2000/svg',tag):document.createElement(tag);
   const cls=node.getAttribute('class');if(cls&&/^[a-zA-Z0-9 _-]+$/.test(cls))el.setAttribute('class',cls);
   for(const k of ['aria-hidden','aria-label'])if(node.hasAttribute(k))el.setAttribute(k,node.getAttribute(k));
   if(tag==='svg'){const vb=node.getAttribute('viewBox');if(vb&&/^-?[\d.]+(?: +-?[\d.]+){3}$/.test(vb))el.setAttribute('viewBox',vb);el.setAttribute('preserveAspectRatio','none')}
   if(tag==='path'){const d=node.getAttribute('d');if(d&&/^[MmLlHhVvCcSsQqTtAaZzEe0-9.,+\-\s]+$/.test(d))el.setAttribute('d',d)}
   for(const key of ['--pitch-extension','--mora-count','grid-column']){
    const v=node.style?.getPropertyValue(key).trim();if(v&&(/^-?\d+(?:\.\d+)?$/.test(v)||key==='grid-column'&&/^span \d+$/.test(v)))el.style.setProperty(key,v);
   }
   for(const child of node.childNodes){const out=copy(child);if(out)el.append(out)}
   return el;
  }
  const f=document.createDocumentFragment();for(const n of t.content.childNodes){const el=copy(n);if(el)f.append(el)}return f;
 }
 function checkPackage(p){
  if(!p||p.format!=='esaKITs-A5-learner'||p.formatVersion!==1||!Array.isArray(p.cards)||!p.cards.length||p.cards.length>1000)throw Error('学習者用教材ファイル（JSON）を選択してください。');
  for(const c of p.cards){if(!c||!Array.isArray(c.values)||!c.values.every(v=>typeof v==='string')||!c.views||typeof c.views!=='object'||(c.image&&!validImage(c.image)))throw Error('教材の一部を読み込めません。');
   for(const m of modes){const v=c.views[m];if(v&&(!Array.isArray(v.variants)||!v.variants.length||!v.variants.every(x=>x&&typeof x.answer==='string'&&typeof x.plain==='string'&&typeof x.prompt==='string'&&typeof x.promptPlain==='string')))throw Error('教材の表示データが正しくありません。')}
  }return p;
 }
 const cur=()=>pkg?.cards[order[idx]];
 function fit(){
  const box=$('answer'),content=$('answerContent');if(box.hidden)return;
  const max=Math.max(16,Math.min(76,clamp(pkg?.display?.fontSize,18,96,64),window.innerWidth*.12));content.style.fontSize=max+'px';
  let n=max;while(n>9&&(content.scrollWidth>box.clientWidth-20||content.scrollHeight>box.clientHeight-12)){n-=1;content.style.fontSize=n+'px'}
 }
 function renderAnswer(){
  const c=cur(),v=c?.views?.[mode],set=v?.variants||[],a=set[Math.min(variant,Math.max(0,set.length-1))],want=show?!!a?.answer:!!a?.prompt;
  $('answer').hidden=!want;const content=$('answerContent');content.replaceChildren();if(want)content.append(safeMarkup(show?(accent?a.answer:a.plain):(accent?a.prompt:a.promptPlain)));
  $('ansBtn').textContent=show?'答えを隠す':'答えを見る';$('ansBtn').disabled=!a?.answer;
  $('accentBtn').hidden=!(want&&a&&(show?a.answer!==a.plain:a.prompt!==a.promptPlain));$('accentBtn').textContent=accent?'アクセントを隠す':'アクセントを表示';
  $('variantBtn').hidden=!(want&&accent&&set.length>1);$('variantBtn').textContent='別のアクセント '+(variant+1)+'/'+set.length;
  fit();
 }
 function render(){
  const c=cur();if(!c)return;show=false;variant=0;accent=pkg.display?.accentMode==='withAnswer';
  $('count').textContent=(idx+1)+' / '+order.length;$('prev').disabled=order.length<2;$('next').disabled=order.length<2;$('shuffle').disabled=order.length<2;
  const img=$('im');img.hidden=!c.image;if(c.image)img.src=c.image;else img.removeAttribute('src');img.alt='教材画像';img.style.transform='scale('+clamp(c.zoom,.5,3,1)+')';
  $('missing').hidden=!!c.image;$('response').value='';const has=c.values.some(v=>norm(v));$('response').disabled=!has;$('check').disabled=!has;
  $('response').placeholder=typeof c.promptLabel==='string'?c.promptLabel:'答えを入力';$('response').setAttribute('aria-label',$('response').placeholder);
  $('feedback').textContent=has?$('response').placeholder+'してください。':'このカードには解答がありません。';$('feedback').dataset.result='';
  const available=modes.filter(m=>c.views[m]?.variants?.length);$('mode').replaceChildren(...available.map(m=>new Option(labels[m],m)));if(!available.includes(mode))mode=available.includes(pkg.display?.mode)?pkg.display.mode:available[0]||'kana';$('mode').value=mode;$('mode').disabled=available.length<2;
  renderAnswer();
 }
 function load(p){
  pkg=checkPackage(p);order=pkg.cards.map((_,i)=>i);idx=0;mode=pkg.display?.mode||'kana';$('title').textContent=String(pkg.title||'絵教材').slice(0,150);document.title=$('title').textContent+' — esaKITs';
  $('welcome').hidden=true;$('practiceApp').hidden=false;const s=pkg.display||{},a=$('answer');
  a.style.setProperty('--accent-curve-color',col(s.curveColor,'#355cdb'));a.style.setProperty('--accent-nucleus-color',col(s.nucleusColor,'#111111'));a.style.setProperty('--devoice-mark-color',col(s.devoiceColor,'#444444'));a.style.setProperty('--hl',col(s.highlightColor,'#76536e'));
  a.style.setProperty('--pitch-line-scale',clamp(s.lineWeight,20,300,100)/100);a.style.setProperty('--pitch-line-opacity',clamp(s.lineOpacity,0,100,50)/100);
  a.style.color=col(s.fontColor,'#111111');a.style.fontWeight=String(clamp(s.fontWeight,100,900,500));a.classList.toggle('dark',s.background==='dark');if(s.background==='dark'&&s.fontColor==='#111111')a.style.color='#fff';
  $('im').classList.toggle('mono',s.tone!=='color');render();
 }
 $('file').onchange=async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;$('loadStatus').textContent='読み込み中…';try{if(f.size>100*1024*1024)throw Error('教材ファイルが大きすぎます。');load(JSON.parse(await f.text()));$('loadStatus').textContent=''}catch(err){$('loadStatus').textContent=err.message||'教材を読み込めませんでした。'}};
 $('openFile').onclick=()=>$('file').click();$('another').onclick=()=>{pkg=null;$('practiceApp').hidden=true;$('welcome').hidden=false;$('loadStatus').textContent='';$('response').value='';$('im').removeAttribute('src');$('answerContent').replaceChildren()};
 $('ansBtn').onclick=()=>{show=!show;renderAnswer()};$('accentBtn').onclick=()=>{accent=!accent;renderAnswer()};$('variantBtn').onclick=()=>{variant=(variant+1)%(cur().views[mode].variants.length);renderAnswer()};
 $('mode').onchange=e=>{mode=e.target.value;variant=0;renderAnswer()};$('prev').onclick=()=>{idx=(idx-1+order.length)%order.length;render()};$('next').onclick=()=>{idx=(idx+1)%order.length;render()};
 $('shuffle').onclick=()=>{for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}idx=0;render()};
 $('practice').onsubmit=e=>{e.preventDefault();const v=norm($('response').value);if(!v){$('feedback').textContent='答えを入力してください。';return}const correct=cur().values.some(a=>norm(a)===v);$('feedback').dataset.result=correct?'correct':'incorrect';$('feedback').textContent=correct?'正解です。次のカードへ進めます。':'登録された答えと一致しません。もう一度入力するか、答えを確認してください。';if(correct){show=true;$('response').blur();renderAnswer()}};
 window.addEventListener('resize',fit);if(typeof ResizeObserver!=='undefined')new ResizeObserver(fit).observe($('stage'));
 const raw=$('embedded').textContent.trim();if(raw){try{load(JSON.parse(raw));$('another').hidden=true}catch(e){$('loadStatus').textContent=e.message}}
}
const css=`
*{box-sizing:border-box}html,body{margin:0;height:100%;font-family:system-ui,-apple-system,sans-serif;color:#242126;background:#f6f5f7}body{min-height:100dvh}[hidden]{display:none!important}button,select,input{font:inherit}button,select{min-height:44px;border:1px solid #d8d4da;background:white;border-radius:10px;padding:8px 12px;color:inherit;cursor:pointer}button:disabled{opacity:.4;cursor:default}.primary{background:#6c5169;color:white;border-color:#6c5169;font-weight:650}#welcome{margin:auto;width:min(95%,520px);padding:28px 18px;text-align:center}#welcome h1{font-size:25px;margin:20px 0 12px}#welcome p{line-height:1.6;color:#625a66}#welcome button{width:100%;margin-top:12px}#loadStatus{color:#934142;overflow-wrap:anywhere}.brand{font-weight:800;color:#6c5169;font-size:17px}
#practiceApp{height:100vh;height:100dvh;display:grid;grid-template-rows:auto minmax(0,1fr) auto}header{padding:8px max(10px,env(safe-area-inset-right)) 8px max(10px,env(safe-area-inset-left));background:#fff;border-bottom:1px solid #d8d4da}#top{display:flex;align-items:center;gap:8px;justify-content:space-between;margin-bottom:6px}#title{font-weight:750;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#count{white-space:nowrap;color:#6e6e73}#another{font-size:13px;min-height:36px;padding:5px 9px}.controls{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.controls button{flex:0 1 auto}#ansBtn{flex:1 1 104px}#mode{flex:0 1 110px;max-width:132px}#stage{display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;background:#1c1c1e}#im{max-width:100%;max-height:100%;object-fit:contain}.mono{filter:grayscale(1)}#missing{color:#f3f3f3}#answer{position:absolute;bottom:5%;left:50%;width:max-content;max-width:94%;max-height:92%;transform:translateX(-50%);padding:6px 12px;border-radius:14px;background:rgba(255,255,255,.88);display:flex;align-items:center;justify-content:center;text-align:center;box-shadow:0 4px 18px #0002}#answer.dark{background:rgba(28,28,30,.85)}#answerContent{white-space:nowrap;line-height:1.2;max-width:100%;max-height:100%;overflow:visible}#answer .hl{color:var(--hl)}ruby rt{font-size:.46em}.predicate-answer{display:grid;gap:.14em;text-align:center}.predicate-line{display:flex;justify-content:center;align-items:center;gap:.16em}.predicate-line.secondary{font-size:.72em;opacity:.82}#practice{padding:9px max(12px,env(safe-area-inset-right)) max(9px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:#fff}#practiceRow{display:flex;gap:8px;max-width:700px;margin:auto}#response{flex:1;min-width:0;font-size:16px;min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid #d8d4da}#feedback{margin:6px auto 0;max-width:700px;min-height:20px;font-size:14px;color:#6e6e73}#feedback[data-result=correct]{color:#216b45;font-weight:650}#feedback[data-result=incorrect]{color:#94512e}
@media(max-width:480px){.controls button,.controls select{font-size:14px;padding:8px 9px}#answer{max-width:96%}}
:is(#answer,.phonology-preview) .phonology-word{position:relative;display:inline-flex;align-items:flex-end;padding:.08em .07em .08em;isolation:isolate}
:is(#answer,.phonology-preview) .phonology-mora-row{display:inline-flex;align-items:flex-end;position:relative;z-index:2}
:is(#answer,.phonology-preview) .phonology-mora{position:relative;display:inline-block;padding:.04em .035em .07em;border:.035em solid transparent;border-radius:999px;line-height:1.04}
:is(#answer,.phonology-preview) .phonology-mora.devoice-target{border-style:dotted;border-color:var(--devoice-mark-color,#444);padding:.04em .12em .08em;margin:0 .018em}
:is(#answer,.phonology-preview) .phonology-mora.accent-drop::after{content:"";position:absolute;right:-.11em;top:-.18em;width:.68em;height:.34em;border-top:2px solid var(--accent-nucleus-color,#111111);border-right:2px solid var(--accent-nucleus-color,#111111);border-radius:0 2px 0 0;pointer-events:none}
:is(#answer,.phonology-preview) .phonology-word.has-nucleus{padding-top:.34em}
:is(#answer,.phonology-preview) .phonology-word.pitch-overlay .phonology-mora-row,:is(#answer,.phonology-preview) .phonology-word.pitch-stair .phonology-mora-row{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;text-align:center}
:is(#answer,.phonology-preview) .phonology-curve-svg{position:absolute;z-index:3;left:.07em;bottom:.10em;width:calc(100% - .14em);height:1.08em;overflow:visible;pointer-events:none;opacity:var(--pitch-line-opacity,.36)}
:is(#answer,.phonology-preview) .phonology-curve-svg path{fill:none;stroke:var(--accent-curve-color,#2563eb);stroke-width:calc(clamp(1.5px,.045em,6px) * var(--pitch-line-scale,1));vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round}
:is(#answer,.phonology-preview) .phonology-word.pitch-stair{padding:.42em 0 .42em}
:is(#answer,.phonology-preview) .pitch-stair .phonology-mora{padding-left:.12em;padding-right:.12em}
:is(#answer,.phonology-preview) .pitch-stair .phonology-curve-svg{left:0;bottom:0;width:100%;height:100%;opacity:var(--pitch-line-opacity,.65);z-index:1}
:is(#answer,.phonology-preview) .pitch-stair .phonology-curve-svg path{stroke-linejoin:miter;stroke-linecap:butt}
:is(#answer,.phonology-preview) .romaji-phonology .phonology-mora{padding:0;border:0;border-radius:0}
:is(#answer,.phonology-preview) .romaji-phonology.mora-aligned .phonology-mora-row{display:grid;grid-template-columns:repeat(var(--mora-count),1fr);grid-auto-flow:column;grid-auto-columns:unset;text-align:center}
:is(#answer,.phonology-preview) .romaji-phonology.pitch-stair .phonology-mora{padding:0 .10em}
:is(#answer,.phonology-preview) .romaji-phonology .accent-drop-inner::after{right:calc(50% - .35em)}
:is(#answer,.phonology-preview) .romaji-vowel-devoiced{-webkit-text-fill-color:transparent;-webkit-text-stroke:.025em var(--devoice-mark-color,#444444);paint-order:stroke fill}
:is(#answer,.phonology-preview) .kana-text-devoiced{display:inline-block;border:.035em dotted var(--devoice-mark-color,#444);border-radius:999px;padding:0 .035em}
#answer .answer-with-accent{display:inline-flex;align-items:center;justify-content:center;gap:.18em;max-width:none}
:is(#answer,.phonology-preview) .inline-accent-pattern{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;box-sizing:border-box;width:2em;height:2em;border-radius:50%;border:1px solid #e1dce2;background:#fff;color:#39343b;font:700 .34em/1 system-ui;letter-spacing:-.035em;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.08)}
:is(#answer,.phonology-preview) .inline-accent-pattern.dual{font-size:.26em;width:2.65em;height:2.65em;flex-direction:column;gap:.12em}
:is(#answer,.phonology-preview) .phonology-word.pitch-overlay:not(.has-nucleus) .phonology-curve-svg{height:.94em}
:is(#answer,.phonology-preview) .phonology-word.pitch-stair:not(.has-nucleus){padding-top:.31em}
:is(#answer,.phonology-preview) .phonology-word.pitch-stair:not(.has-nucleus) .phonology-curve-svg{height:calc(100% - .07em)}
:is(#answer,.phonology-preview) .phonology-word.pitch-positioned{padding-top:calc(.33em + 1.41em * var(--pitch-extension,0));padding-bottom:.33em}
:is(#answer,.phonology-preview) .pitch-positioned.pitch-overlay:not(.has-nucleus) .phonology-curve-svg{height:calc(1.41em + 1.41em * var(--pitch-extension,0));bottom:.115em}
:is(#answer,.phonology-preview) .phonology-word.pitch-positioned.has-nucleus{padding-top:calc(.59em + 1.62em * var(--pitch-extension,0))}
:is(#answer,.phonology-preview) .pitch-positioned.has-nucleus .phonology-curve-svg{height:calc(1.62em + 1.62em * var(--pitch-extension,0));bottom:.08em}
`;
function html(pkg=null){
 const data=pkg?JSON.stringify(pkg).replace(/</g,'\\u003c'):'';
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>esaKITs 絵教材プレゼンター — 学習者用</title><style>'+css+'</style></head><body><section id="welcome"><div class="brand">esaKITs</div><h1>絵教材プレゼンター</h1><p>先生から受け取った学習者用教材ファイルを開いてください。</p><input id="file" type="file" accept=".json,application/json" hidden><button id="openFile" type="button" class="primary">学習者用教材を開く</button><p id="loadStatus" role="status"></p><p>解答は送信・保存されません。</p></section><main id="practiceApp" hidden><header><div id="top"><span id="title"></span><span id="count"></span><button id="another" type="button">別の教材</button></div><div class="controls"><button id="prev" aria-label="前へ">‹</button><button id="ansBtn" class="primary">答えを見る</button><button id="next" aria-label="次へ">›</button><select id="mode" aria-label="答えの表記"></select><button id="shuffle" aria-label="シャッフル">⇄</button><button id="accentBtn" hidden>アクセントを表示</button><button id="variantBtn" hidden>別のアクセント</button></div></header><div id="stage"><img id="im" hidden><span id="missing">画像なし</span><div id="answer" hidden><div id="answerContent"></div></div></div><form id="practice"><div id="practiceRow"><input id="response" aria-label="答えを入力" autocomplete="off" autocapitalize="off" spellcheck="false"><button id="check" class="primary" type="submit">答え合わせ</button></div><div id="feedback" role="status" aria-live="polite"></div></form></main><script type="application/json" id="embedded">'+data+'</script><script>('+runtime.toString()+')();</script></body></html>';
}
const api={html};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.A5Learner=api;
})(typeof window!=='undefined'?window:globalThis);
