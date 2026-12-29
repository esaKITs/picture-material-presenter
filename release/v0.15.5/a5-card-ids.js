/* Shared card-ID policy for prompt, saved cards, and image matching. */
(()=>{
 const prefixes={'名詞':'N','固有名詞':'PN','定型表現':'E','動詞':'V','形容詞':'A','形状詞':'A','副詞':'ADV','感動詞':'E','連体詞':'DET','代名詞':'PR','接続詞':'CONJ','助詞':'P','助動詞':'AUX','接頭辞':'PRE','接尾辞':'SUF','その他':'O'};
 const all=[...new Set([...Object.values(prefixes),'S','D','X'])].sort((a,b)=>b.length-a.length);
 const source=all.join('|'),idSource='(?:[0-9]{3,6}-(?:'+source+')|(?:'+source+')[0-9]{1,6})';
 const fileRE=new RegExp('(?:^|[^A-Z0-9])('+idSource+')(?=[^A-Z0-9]|$)','i');
 const tagRE=new RegExp('(?:^|[^A-Z0-9])(?:(\\d{3,6})\\s*-\\s*('+source+')|('+source+')\\s*(\\d{1,6}))(?=[^A-Z0-9]|$)','i');
 function prefix(pos,kind='word'){return (kind==='sentence'||kind==='phrase')?'S':kind==='dialogue'?'D':prefixes[pos]||'X'}
 function format(n,p){return String(n).padStart(3,'0')+'-'+p}
 function valid(code){return new RegExp('^'+idSource+'$','i').test(code)}
 function number(code){const m=String(code).match(/^(\d+)-/);return m?Number(m[1]):0}
 function lessonCode(value){return String(value??'').normalize('NFKC').trim().toUpperCase().replace(/\s+/g,'-').replace(/[^A-Z0-9-]/g,'').slice(0,24)}
 function includeLesson(value){return value===true||value===1||/^(1|true|on|yes|はい)$/i.test(String(value??'').trim())}
 function labelLayout(value){return ['split','combined','none'].includes(value)?value:'combined'}
 function labels(cardCode,lesson='',layout='combined'){const code=String(cardCode||'').toUpperCase(),group=lessonCode(lesson),mode=labelLayout(layout);return mode==='none'?{left:'',right:''}:mode==='combined'?{left:'',right:fileStem(code,group,true)}:{left:group,right:code}}
 function fileStem(cardCode,lesson='',include=false){const code=String(cardCode||'').toUpperCase(),group=lessonCode(lesson);return includeLesson(include)&&group&&code?group+'_'+code:code}
 function parse(name){const n=String(name||'').split(/[\\/]/).pop(),pref=n.match(new RegExp('^[A-Z0-9-]+_('+idSource+')(?=[^A-Z0-9]|$)','i'));return (pref?.[1]||n.match(fileRE)?.[1]||'').toUpperCase()}
 function tag(text){const m=String(text||'').match(tagRE);return m?{type:(m[2]||m[3]).toUpperCase(),code:m[1]?m[1]+'-'+m[2].toUpperCase():m[3].toUpperCase()+m[4]}:{type:'',code:''}}
 function assign(rows,materials=[],options={}){
  // Numbers are local to the list; never reserve other lessons' IDs.
  const used=new Set(),numbers=new Set(),filled=rows.filter(r=>String(r.surface||'').trim());
  for(const r of rows)if(!String(r.surface||'').trim()&&!r.cardCodeLocked)r.cardCode='';
  for(const r of filled){const code=String(r.cardCode||'').toUpperCase(),n=number(code);if(r.cardCodeLocked&&valid(code)){r.cardCode=code;used.add(code);if(n)numbers.add(n)}else if(!options.renumber&&n&&!numbers.has(n)){r.cardCode=format(n,prefix(r.pos,r.kind));used.add(r.cardCode);numbers.add(n)}else r.cardCode=''}
  filled.forEach((r,i)=>{if(r.cardCode)return;let n=i+1;while(numbers.has(n)||used.has(format(n,prefix(r.pos,r.kind))))n++;r.cardCode=format(n,prefix(r.pos,r.kind));used.add(r.cardCode);numbers.add(n)});
  return rows;
 }
 function matchImage(filename,materials,activeIds=[]){const id=parse(filename);if(!id)return null;const stem=String(filename).split(/[\\/]/).pop().replace(/\.[^.]+$/,'').toUpperCase();let hits=materials.filter(m=>m.kind==='vocabSet').flatMap(m=>(m.items||[]).filter(it=>String(it.cardCode||it.answer?.cardCode||'').toUpperCase()===id).map(it=>({m,it})));const explicit=stem.startsWith(id+'_')||stem===id?null:stem.match(new RegExp('^([A-Z0-9-]+)_'+id+'(?:_|$)','i'))?.[1];if(explicit)hits=hits.filter(({it})=>lessonCode(it.answer?.lessonCode||it.lessonCode)===explicit);const active=hits.filter(({m})=>activeIds.includes(m.id));return active.length===1?active[0]:active.length>1?null:hits.length===1?hits[0]:null}
 window.A5CardIds={prefix,format,parse,tag,assign,matchImage,lessonCode,includeLesson,fileStem,labelLayout,labels};
})();
