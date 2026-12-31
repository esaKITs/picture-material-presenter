(()=>{
function tokens(reading){
 const out=[];let index=0,pause=false,segment=0;
 for(const c of String(reading||'').normalize('NFC')){
  if(/[ぁ-ゖァ-ヺー]/.test(c)){
   if(/[ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ]/.test(c)&&out.at(-1)?.index){out.at(-1).text+=c;continue}
   out.push({text:c,index:++index,pauseBefore:pause,segment});pause=false
  }else{out.push({text:c,index:0});segment++;if(!/^[ \t\u3000]$/.test(c))pause=true}
 }
 return out
}
const mora=s=>tokens(s).filter(t=>t.index).map(t=>t.text);

function validPhrases(reading,phrases){const n=mora(reading).length;if(!Array.isArray(phrases)||!phrases.length)return null;let next=1;for(const p of phrases){if(!p||p.start!==next||!Number.isInteger(p.end)||p.end<p.start||p.end>n||!Number.isInteger(p.drop)||p.drop<0||p.drop>p.end-p.start+1)return null;next=p.end+1}return next===n+1?phrases:null}
function nuclei(reading,phrases,drop){return validPhrases(reading,phrases)?phrases.filter(p=>p.drop).map(p=>p.start+p.drop-1):Number(drop)>0?[Number(drop)]:[]}
function phraseLabel(reading,phrases,format='front'){const ns=nuclei(reading,phrases,0);return ns.length?ns.map(n=>formatAccent(n,reading,format)).join('・'):'0'}
const pitchReading=s=>String(s||'').normalize('NFC').trim().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
// Extend manual heights above the accent bracket without rescaling existing heights.
const pitchMin=-28,pitchMax=40;
function pitchDisplayGeometry(manual){
 const top=manual?Math.min(-8,...manual.values):-8;
 const span=pitchMax-top;
 return {viewBox:'0 '+top+' 100 '+span,extension:(span-48)/48};
}
function validPitchHeights(reading,value){
 const n=mora(reading).length;
 if(!n||!value||pitchReading(value.reading)!==pitchReading(reading)||!Array.isArray(value.values)||value.values.length!==n||value.values.some(y=>typeof y!=='number'||!Number.isFinite(y)||y<pitchMin||y>pitchMax))return null;
 return {reading:pitchReading(reading),values:value.values.slice()};
}
function automaticPitchHeights(reading,drop,style='curve'){
 const n=mora(reading).length;
 const phrases=validPhrases(reading,drop);
 if(!n||!phrases&&(Array.isArray(drop)||drop===''||drop==null||!Number.isInteger(+drop)||+drop<0||+drop>n))return null;
 const levels=(len,d)=>Array.from({length:len},(_,i)=>d===1?(i===0?2:29):i===0?29:d===0||i<d?2:29);
 const heights=phrases?phrases.flatMap(p=>levels(p.end-p.start+1,p.drop)):levels(n,+drop);
 if(style==='straight')return heights;
 // Display-only: start the full-height peaks above the accent bracket, and
 // keep the second and later distinct high regions at 30% of the full rise.
 // This is a display convention only, not a prediction of linguistic downstep.
 // Do not restart the full height on the third peak or compound the factor.
 // Keep accent nuclei, mora timing, low level and the two-level straight display unchanged.
 let peak=0,wasHigh=false;
 for(let i=0;i<n;i++){
   const high=heights[i]===2;
   if(high&&!wasHigh)peak++;
   if(high)heights[i]=peak>=2?14.9:-18; // low=29; second rise=(29-(-18))*0.30
   wasHigh=high;
 }
 return heights;
}
function pitchCurveGeometry(reading,drop,override=null){
 const values=validPitchHeights(reading,override)?.values||automaticPitchHeights(reading,drop);
 return values?pitchDisplayGeometry({values}):null;
}
function shiftPitchHeights(values,indices,delta){
 const selected=indices.map(i=>values[i]);
 if(!selected.length||!Number.isFinite(delta))return values.slice();
 const d=Math.max(pitchMin-Math.min(...selected),Math.min(pitchMax-Math.max(...selected),delta));
 return values.map((y,i)=>indices.includes(i)?Math.round((y+d)*100)/100:y);
}
function path(reading,drop,style='curve',breakAt=[],override=null){
 const manual=style==='curve'?validPitchHeights(reading,override):null;
 const heights=manual?.values||automaticPitchHeights(reading,drop,style);
 if(!heights)return '';
 const n=heights.length;
 if(style==='straight'){
   // Horizontal segments over each mora, vertical changes exactly at its boundary.
   let d='M 0 '+heights[0];
   for(let i=1;i<n;i++)if(heights[i]!==heights[i-1])d+=' H '+(i*100/n)+(breakAt.includes(i)?' M '+(i*100/n)+' '+heights[i]:' V '+heights[i]);
   return d+' H 100';
 }
 if(n===1)return 'M 0 '+heights[0]+' L 100 '+heights[0];
 const pts=heights.map((y,i)=>[(i+.5)*100/n,y]);
 // Teaching-display geometry: accented mora's right shoulder is the start
 // of its pitch fall, independently of the vertical heights. This is a
 // visual anchor, not a measured acoustic time or a new accent rule.
 const shoulder=0.85,moraWidth=100/n;
 const drops=new Set(nuclei(reading,Array.isArray(drop)?drop:null,drop)
   .filter(i=>i>=1&&i<n&&heights[i]>heights[i-1]).map(i=>i-1));
 // Shape-preserving cubic Hermite interpolation. Equal mora spacing lets
 // the interior tangent be the harmonic mean of its adjacent secants.
 // At a genuine extremum or plateau the tangent is zero; on a continuously
 // rising/falling run it is nonzero. No new peaks, valleys or overshoot.
 const slopes=heights.slice(1).map((y,i)=>y-heights[i]);
 const tangents=heights.map((_,i)=>{
   if(i===0||i===n-1||drops.has(i))return 0; // smooth horizontal end caps and nucleus shoulders
   const a=slopes[i-1],b=slopes[i];
   return a*b>0?2*a*b/(a+b):0;
 });
 let d='M 0 '+heights[0]+' L '+pts[0].join(' ');
 for(let i=1;i<n;i++){
   const [x,y]=pts[i],[center,py]=pts[i-1];
   const delayed=drops.has(i-1),px=delayed?(i-1+shoulder)*moraWidth:center;
   if(delayed)d+=' L '+px+' '+py;
   const third=(x-px)/3,ratio=delayed?(x-px)/moraWidth:1;
   d+=' C '+(px+third)+' '+(py+tangents[i-1]*ratio/3)+' '+(x-third)+' '+(y-tangents[i]*ratio/3)+' '+x+' '+y;
 }
 return d+' L 100 '+heights[n-1];
}
const indices=(v,r)=>[...new Set(String(v??'').split(/[;,\s]+/).filter(x=>/^\d+$/.test(x)).map(Number).filter(x=>x>=1&&x<=mora(r).length))].sort((a,b)=>a-b);
// Explicitly exclude long-vowel morae, contracted kana, geminates and moraic nasals.
function devoiceReason(reading,index,romaji=''){
 const all=tokens(reading).filter(t=>t.index),target=all.find(t=>t.index===Number(index));if(!target)return 'モーラの範囲外';const part=all.filter(t=>t.segment===target.segment);const localReading=part.map(t=>t.text).join('');if(part.length!==all.length){reading=localReading;index=part.indexOf(target)+1;romaji=''}const base=mora(reading),i=Number(index)-1,core=window.A5RomajiCore;
 if(i<0||i>=base.length)return 'モーラの範囲外';
 const h=String(base[i]).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 if(h==='っ')return '促音';if(h==='ん')return '撥音';if(h.length>1||/^[ゃゅょぁぃぅぇぉゎ]$/.test(h))return '拗音';
 if(!/^[ぁ-ゖー]$/.test(h))return '母音を持たない記号';
 const pron=mora(core?.pronunciationKana(reading)||reading);
 const aligned=pron.length===base.length?pron:base;
 const vowels=aligned.map(m=>core?.romaji(m,'double').match(/[aeiou]$/)?.[0]||'');
 const known=core?.hasKnownPronunciation(reading);const isLongAt=j=>j>=0&&j<aligned.length&&(aligned[j]==='ー'||!known&&/^[あいうえおアイウエオ]$/.test(aligned[j])&&j>0&&!!vowels[j]&&vowels[j]===vowels[j-1]);
 if(isLongAt(i)||isLongAt(i+1)||base[i]==='ー'||base[i+1]==='ー')return '長音';
 const maybeLongAt=j=>j>0&&j<aligned.length&&((vowels[j-1]==='o'&&/^[うウ]$/.test(aligned[j]))||(vowels[j-1]==='e'&&/^[いイ]$/.test(aligned[j])));
 if(!known&&(maybeLongAt(i)||maybeLongAt(i+1)))return '長音の可能性';
 const groups=romaji&&core?.alignMora(reading,romaji);
 if(groups&&groups.some(g=>g.long&&i+1>=g.start&&i+1<g.start+g.span))return '長音';
 return '';
}
function validDevoice(reading,list,romaji=''){const all=Array.isArray(list)?list:indices(list,reading);return {valid:all.filter(i=>!devoiceReason(reading,i,romaji)),invalid:all.filter(i=>!!devoiceReason(reading,i,romaji))}}
// Canonical storage uses the positive mora index (0 = unaccented).
function parseAccent(value,reading){
 const raw=String(value??'').normalize('NFKC').replace(/[−–]/g,'-').trim(),n=mora(reading).length;
 if(raw==='')return '';if(!/^[+-]?\d+$/.test(raw)||!n)return null;
 const a=Number(raw);if(!Number.isSafeInteger(a)||Math.abs(a)>n)return null;
 return String(a<0?n+a+1:a);
}
function formatAccent(value,reading,format='front'){
 const a=parseAccent(value,reading);if(a===null||a==='')return '';if(a==='0')return '0';
 const back=String(Number(a)-mora(reading).length-1);
 return format==='back'?back:format==='both'?a+' / '+back:a;
}
function accentNumberMode(){try{const v=localStorage.getItem('a5-accent-number-mode');return ['auto','front','back','both'].includes(v)?v:'auto'}catch{return 'auto'}}
function accentFormatFor(pos,mode=accentNumberMode()){return mode==='auto'?/動詞|形容詞|形状詞/.test(pos||'')?'back':'front':mode}
function accentWarning(reading,drop){
 const i=Number(drop)-1,ms=mora(reading);if(!Number.isInteger(i)||i<0||i>=ms.length)return '';
 const h=x=>String(x||'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)),m=h(ms[i]);
 if(m==='ん')return '撥音にアクセント核が指定されています';
 if(m==='っ')return '促音にアクセント核が指定されています';
 const core=window.A5RomajiCore,known=core?.hasKnownPronunciation(reading),pron=mora(core?.pronunciationKana(reading)||reading);
 if(m==='ー'||i>0&&known&&pron.length===ms.length&&pron[i]==='ー')return '長母音の後半にアクセント核が指定されています';
 // Only flag a possible second vowel; spelling alone cannot classify it.
 if(i>0&&/^[あいうえお]$/.test(m)&&!['ん','っ','ー'].includes(h(ms[i-1])))return '連続母音：特殊モーラか確認してください';
 return '';
}
window.A5Phonology={tokens,mora,path,automaticPitchHeights,validPitchHeights,shiftPitchHeights,pitchMin,pitchMax,pitchDisplayGeometry,pitchCurveGeometry,pitchReading,validPhrases,nuclei,phraseLabel,indices,devoiceReason,validDevoice,parseAccent,formatAccent,accentNumberMode,accentFormatFor,accentWarning};
})();
