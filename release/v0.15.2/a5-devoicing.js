/* Environmental corpus rates: Maekawa & Kikuchi (2005), Tables 6–8.
   Thresholds, adjacency suppression and polite-final rule are esaKITs teaching policy. */
(()=>{
 const AUTO=80,CANDIDATE=50,VERSION=1;
 const I={affricate:{affricate:81.1,fricative:33.3,stop:89.4},fricative:{affricate:96.3,fricative:38.1,stop:98.4},stop:{affricate:80.2,fricative:51.5,stop:89.3}};
 const U={affricate:{affricate:77.2,fricative:48.1,stop:94.5},fricative:{affricate:95.1,fricative:61.2,stop:97.5},stop:{affricate:80.8,fricative:74,stop:80.1}};
 const Q={affricate:62.8,fricative:61.8,stop:23.6};
 const hira=s=>String(s||'').normalize('NFC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const labels={affricate:'破擦音',fricative:'摩擦音',stop:'破裂音',geminate:'促音',voiced:'有声音',vowel:'母音',unknown:'不明'};
 function classify(m){
  m=hira(m);if(!m)return {onset:'unknown',vowel:''};
  if(m==='っ')return {onset:'geminate',vowel:''};
  if(m==='ん')return {onset:'voiced',vowel:''};
  const c=m[0],last=m[m.length-1];
  let vowel='';for(const [v,k] of Object.entries({a:'あかさたなはまやらわがざだばぱぁゃゎ',i:'いきしちにひみりぎじぢびぴぃ',u:'うくすつぬふむゆるぐずづぶぷぅゅゔ',e:'えけせてねへめれげぜでべぺぇ',o:'おこそとのほもよろをごぞどぼぽぉょ'}))if(k.includes(last))vowel=v;
  let onset='unknown';
  if('ちつ'.includes(c))onset='affricate';
  else if('さしすせそはひふへほ'.includes(c))onset='fricative';
  else if('かきくけこたてとぱぴぷぺぽ'.includes(c))onset='stop';
  else if('なにぬねのまみむめもやゆよらりるれろわがぎぐげござじずぜぞだぢづでどばびぶべぼゔ'.includes(c))onset='voiced';
  else if('あいうえおぁぃぅぇぉ'.includes(c))onset='vowel';
  // Loanword onsets such as ティ, ファ, ツァ are classified by the initial kana.
  return {onset,vowel};
 }
 const key=r=>hira(r).trim();
 function politeFinal(reading,opts){
  const r=key(reading).replace(/[\s。！？!?…」』）)]+$/g,'');
  const surface=key(opts.surface||'').replace(/[\s。！？!?…」』）)]+$/g,'');
  if(!/(?:です|ます)$/.test(r))return false;
  if(r==='です'||r==='ます')return !surface||surface===r||opts.pos==='助動詞';
  if(!surface)return false;
  if(surface.endsWith('です'))return true;
  if(!surface.endsWith('ます'))return false;
  if(key(opts.masuReading)===r)return true;
  // Reject lexical "ます" endings in isolated words unless the polite form is known.
  if(opts.kind==='word'||!opts.kind)return /[一-龯々].*ます$/.test(surface)&&!['名詞','副詞'].includes(opts.pos);
  return true;
 }
 function analyze(reading,opts={}){
  const tokens=window.A5Phonology.tokens(reading),ms=tokens.filter(t=>t.index),last=ms.at(-1),polite=politeFinal(reading,opts);
  const recs=ms.map((t,j)=>{
   const next=ms[j+1],f=classify(t.text),n=next?classify(next.text):{onset:'unknown'};
   const blocked=window.A5Phonology.devoiceReason(reading,t.index,opts.romaji||'');
   const rec={index:t.index,mora:t.text,vowel:f.vowel,preceding:f.onset,following:next&&!next.pauseBefore?n.onset:'pause',rate:null,reason:'',decision:'unknown',automatic:false,manual:null,final:false,blocked};
   if(blocked){rec.decision='excluded';rec.reason=blocked+'は指定対象外';return rec}
   if(!['i','u'].includes(f.vowel)){rec.decision='excluded';rec.reason='/a, e, o/ 等は自動判定対象外';return rec}
   if(!Object.hasOwn(Q,f.onset)){rec.decision='excluded';rec.reason='先行子音が無声子音ではない';return rec}
   if(!next||next.pauseBefore){
    if(t===last&&polite&&hira(t.text)==='す'){rec.decision='auto';rec.automatic=true;rec.reason='丁寧形式の発話末（教材独自規則）';return rec}
    rec.reason='発話末・休止前：参照表の対象外';return rec;
   }
   if(n.onset==='voiced'){rec.decision='excluded';rec.reason='有声子音前は自動判定対象外';return rec}
   if(n.onset==='geminate'){rec.rate=Q[f.onset];rec.reason='Table 8：'+labels[f.onset]+'→促音（/i, u/ 合算）'}
   else if(Object.hasOwn(Q,n.onset)){rec.rate=(f.vowel==='i'?I:U)[f.onset][n.onset];rec.reason=(f.vowel==='i'?'Table 6':'Table 7')+'：'+labels[f.onset]+'→'+labels[n.onset]}
   else{rec.reason='参照表に該当する環境なし';return rec}
   rec.decision=rec.rate>=AUTO?'auto':rec.rate>=CANDIDATE?'candidate':'below';rec.automatic=rec.decision==='auto';return rec
  });
  const winners=new Set();
  for(const r of recs.filter(x=>x.automatic).sort((a,b)=>(b.rate??101)-(a.rate??101)||a.index-b.index)){
   const adjacent=(x,y)=>Math.abs(x-y)===1&&!ms[Math.max(x,y)-1]?.pauseBefore;
   if([...winners].some(i=>adjacent(i,r.index))){r.automatic=false;r.decision='suppressed';r.reason+='；隣接する高率の拍を優先'}else winners.add(r.index);
  }
  return recs;
 }
 function reconcile(reading,opts={},prior=null,legacy=[]){
  const k=key(reading),recs=analyze(reading,opts);
  const overrides=prior&&prior.reading===k&&typeof prior.overrides==='object'?prior.overrides:!prior?Object.fromEntries(legacy.map(i=>[i,true])):{};
  const kept={};
  for(const r of recs){const v=overrides[r.index];if(!r.blocked&&typeof v==='boolean'){r.manual=v;kept[r.index]=v}r.final=!r.blocked&&(r.manual===null?r.automatic:r.manual)}
  return {version:VERSION,reading:k,overrides:kept,records:recs};
 }
 function selected(state){return (state?.records||[]).filter(r=>r.final).map(r=>r.index)}
 function edit(state,index,value){const r=state?.records?.find(x=>x.index===index);if(!r||r.blocked)return false;if(value===null){delete state.overrides[index];r.manual=null}else{state.overrides[index]=!!value;r.manual=!!value}r.final=r.manual===null?r.automatic:r.manual;return true}
 window.A5Devoicing={AUTO,CANDIDATE,VERSION,I,U,Q,classify,key,politeFinal,analyze,reconcile,selected,edit};
})();
