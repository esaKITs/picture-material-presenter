/* Shared card-ID policy for prompt, saved cards, and image matching. */
(()=>{
 const prefixes={'名詞':'N','動詞':'V','形容詞':'A','形状詞':'A','副詞':'ADV','感動詞':'E','連体詞':'DET','代名詞':'PR','接続詞':'CONJ','助詞':'P','助動詞':'AUX','接頭辞':'PRE','接尾辞':'SUF','その他':'X'};
 const all=[...new Set([...Object.values(prefixes),'S','D'])].sort((a,b)=>b.length-a.length);
 const source=all.join('|'),fileRE=new RegExp('(?:^|[^A-Z0-9])((?:'+source+')\\d{1,6})(?=[^A-Z0-9]|$)','i');
 const tagRE=new RegExp('(?:^|[^A-Z0-9])('+source+')\\s*(\\d{1,6})(?=[^A-Z0-9]|$)','i');
 function prefix(pos,kind='word'){return (kind==='sentence'||kind==='phrase')?'S':kind==='dialogue'?'D':prefixes[pos]||'X'}
 function lessonCode(value){return String(value??'').normalize('NFKC').trim().toUpperCase().replace(/\s+/g,'-').replace(/[^A-Z0-9-]/g,'').slice(0,24)}
 function includeLesson(value){return value===true||value===1||/^(1|true|on|yes|はい)$/i.test(String(value??'').trim())}
 function labelLayout(value){return ['split','combined','none'].includes(value)?value:'combined'}
 function labels(cardCode,lesson='',layout='combined'){const code=String(cardCode||'').toUpperCase(),group=lessonCode(lesson),mode=labelLayout(layout);return mode==='none'?{left:'',right:''}:mode==='combined'?{left:'',right:fileStem(code,group,true)}:{left:group,right:code}}
 function fileStem(cardCode,lesson='',include=false){const code=String(cardCode||'').toUpperCase(),group=lessonCode(lesson);return includeLesson(include)&&group&&code?group+'_'+code:code}
 function parse(name){const n=String(name||'').split(/[\\/]/).pop(),pref=n.match(new RegExp('^[A-Z0-9-]+_((?:'+source+')\\d{1,6})(?=[^A-Z0-9]|$)','i'));return (pref?.[1]||n.match(fileRE)?.[1]||'').toUpperCase()}
 function tag(text){const m=String(text||'').match(tagRE);return m?{type:m[1].toUpperCase(),code:m[1].toUpperCase()+m[2]}:{type:'',code:''}}
 function assign(rows,materials=[]){
  const occupied=new Set(materials.filter(m=>m.kind==='vocabSet').flatMap(m=>(m.items||[]).map(it=>String(it.cardCode||it.answer?.cardCode||'').toUpperCase())).filter(Boolean));
  for(const r of rows){const p=prefix(r.pos,r.kind),code=String(r.cardCode||'').toUpperCase();if(!String(r.surface||'').trim()||!new RegExp('^'+p+'\\d{3,6}$').test(code)||occupied.has(code))r.cardCode='';else{r.cardCode=code;occupied.add(code)}}
  const counters={};
  for(const r of rows){if(!String(r.surface||'').trim()||r.cardCode)continue;const p=prefix(r.pos,r.kind);let n=counters[p]||1,code;do{code=p+String(n++).padStart(3,'0')}while(occupied.has(code));counters[p]=n;r.cardCode=code;occupied.add(code)}
  return rows;
 }
 window.A5CardIds={prefix,parse,tag,assign,lessonCode,includeLesson,fileStem,labelLayout,labels};
})();
