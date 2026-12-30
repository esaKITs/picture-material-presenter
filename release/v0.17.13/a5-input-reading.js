/* Retain observed Japanese preedit readings, not guessed readings of newly inserted kanji. */
(()=>{
 const han=/\p{Script=Han}/u;
 const kana=/[ぁ-ゖァ-ヺー]/u;
 const literal=/^[ぁ-ゖァ-ヺー\s、。！？…・「」『』（）,.!?／/]*$/u;
 const hira=s=>String(s||'').normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const literalReading=s=>literal.test(String(s).normalize('NFKC'))?hira(s):null;
 function valid(surface,spans){
  const a=Array.isArray(spans)?spans:[];let end=0;
  return a.filter(x=>x&&Number.isInteger(x.start)&&Number.isInteger(x.end)&&x.start>=0&&x.end>x.start&&x.end<=surface.length&&surface.slice(x.start,x.end)===x.surface&&han.test(x.surface)&&kana.test(x.reading||'')&&literalReading(x.reading)!=null).sort((x,y)=>x.start-y.start).filter(x=>{if(x.start<end)return false;end=x.end;return true}).map(x=>({start:x.start,end:x.end,surface:x.surface,reading:hira(x.reading)}))
 }
 function diff(a,b){let start=0;while(start<Math.min(a.length,b.length)&&a[start]===b[start])start++;let end=a.length,newEnd=b.length;while(end>start&&newEnd>start&&a[end-1]===b[newEnd-1]){end--;newEnd--}return {start,end,newEnd}}
 function known(surface,spans){let read='',pos=0;for(const v of valid(surface,spans)){const part=literalReading(surface.slice(pos,v.start));if(part===null)return null;read+=part+v.reading;pos=v.end}const tail=literalReading(surface.slice(pos));return tail===null?null:read+tail}
 function transition(oldText,newText,spans=[],conversion=false){
  const old=valid(oldText,spans);if(oldText===newText)return old;
  const {start,end,newEnd}=diff(oldText,newText),delta=newEnd-end;
  // Insertion within an evidenced word invalidates it. Outside edits only shift it.
  const retained=old.filter(x=>x.end<=start||x.start>=end).map(x=>x.start>=end?{...x,start:x.start+delta,end:x.end+delta}:x);
  const before=oldText.slice(start,end),after=newText.slice(start,newEnd);
  if(conversion&&before&&han.test(after)){
   const complete=old.filter(x=>x.start>=start&&x.end<=end).map(x=>({...x,start:x.start-start,end:x.end-start}));
   const cross=old.some(x=>x.start<end&&x.end>start&&(x.start<start||x.end>end));
   const observed=!cross?known(before,complete):null;
   if(observed&&kana.test(observed))retained.push({start,end:newEnd,surface:after,reading:observed});
  }
  return valid(newText,retained)
 }
 // A keyboard may replace already committed kana with kanji using insertText.
 // Accept this only when an exact dictionary entry confirms the observed reading.
 function verifiedReplacement(oldText,newText,spans,candidates){
  const kept=transition(oldText,newText,spans,false),proposed=transition(oldText,newText,spans,true);
  return valid(newText,[...kept,...proposed.filter(x=>!kept.some(y=>y.start===x.start&&y.end===x.end)&&candidates(x.surface).includes(x.reading))]);
 }
 function begin(surface,spans,start,end){return {base:surface,previous:surface,spans:valid(surface,spans),originalSpans:valid(surface,spans),start:Number.isInteger(start)?start:surface.length,end:Number.isInteger(end)?end:surface.length,raw:null,hadObservedConversion:false}}
 function update(session,value){
  if(value===session.previous)return;
  const next=transition(session.previous,value,session.spans,true);
  if(next.some(x=>!session.spans.some(y=>x.surface===y.surface&&x.reading===y.reading)))session.hadObservedConversion=true;
  session.previous=value;session.spans=next;
 }
 function preedit(session,data){if(typeof data==='string'&&kana.test(data)&&literalReading(data)!==null)session.raw=data}
 function finish(session,value){
  // Some engines report the kana in compositionupdate but emit only the final
  // surface as input. Use the recorded selection only if the surrounding text matches.
  const prefix=session.base.slice(0,session.start),suffix=session.base.slice(session.end);
  if(!session.hadObservedConversion&&session.raw&&value.startsWith(prefix)&&value.endsWith(suffix)&&value.length>=prefix.length+suffix.length){
   const final=value.slice(prefix.length,value.length-suffix.length);
   if(han.test(final)){
    const rawValue=prefix+session.raw+suffix;
    const baseSpans=transition(session.base,rawValue,session.originalSpans||[],false);
    return transition(rawValue,value,baseSpans,true);
   }
  }
  update(session,value);return valid(value,session.spans)
 }
 function resolve(surface,spans,convert,romajiFromReading,kind,mode){
  const v=valid(surface,spans);
  // Do not reinterpret explicitly entered kana as a differently read dictionary entry.
  if(!v.length){
   const k=literalReading(surface);
   if(k===null||!kana.test(k))return convert(surface,mode,kind);
   const conventional=convert(surface,mode,kind);
   return {...conventional,reading:k,romaji:conventional.reading===k?conventional.romaji:romajiFromReading(k,mode),status:conventional.reading===k?conventional.status:'かな入力'};
  }
  let reading='',pos=0,unknown=false,dict=false,alternatives=[];
  const append=s=>{if(!s)return;const raw=literalReading(s);if(raw!==null){reading+=raw;return}dict=true;const part=convert(s,mode,kind);if(!part.reading)unknown=true;else{for(const a of part.alternatives||[])alternatives.push({...a,start:a.start+reading.length,end:a.end+reading.length});reading+=part.reading}};
  for(const x of v){append(surface.slice(pos,x.start));reading+=x.reading;pos=x.end}
  append(surface.slice(pos));
  if(unknown)return {reading:'',romaji:'',status:'読みを確認（入力時のかなを保持）'};
  const original=convert(surface,mode,kind);const conventional=original.reading===reading?original:convert(reading,mode,kind);
  return {reading,romaji:conventional.reading===reading?conventional.romaji:romajiFromReading(reading,mode),status:dict?'入力時のかな＋辞書':'入力時のかな',alternatives};
 }
 const api={valid,transition,verifiedReplacement,begin,update,preedit,finish,resolve,literalReading};
 if(typeof module==='object'&&module.exports)module.exports=api;else window.A5InputReading=api;
})();
