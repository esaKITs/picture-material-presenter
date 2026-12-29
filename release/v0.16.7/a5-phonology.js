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
function phraseLabel(reading,phrases,format='front'){const ns=nuclei(reading,phrases,0);if(!ns.length)return '0';const group=f=>ns.map(n=>formatAccent(n,reading,f)).join('・');return format==='both'?group('front')+' / '+group('back'):group(format)}
// Fujisaki & Sudo (1971), JASJ 27(9), DOI 10.20697/jasj.27.9_445.
// Voicing and accent step responses. The parameter set is a teaching-oriented
// calibration against approximate readings of Fig. 3, not an F0 measurement.
// See tests/pitch-v0167-reference.cjs and release/v0.16.7-pitch-notes.md.
const pitchDefaults={range:1,downstep:.65,phraseGain:{},moraOffsets:{}};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function pitchParams(reading,data){
 const n=mora(reading).length,d=data&&typeof data==='object'?data:{};
 const validMap=(obj,min,max)=>Object.fromEntries(Object.entries(obj||{}).filter(([k,v])=>/^\d+$/.test(k)&&+k>=1&&+k<=n&&Number.isFinite(+v)).map(([k,v])=>[k,clamp(+v,min,max)]));
 return {range:clamp(Number.isFinite(+d.range)?+d.range:1,.25,1.5),downstep:clamp(Number.isFinite(+d.downstep)?+d.downstep:.65,.15,1),phraseGain:validMap(d.phraseGain,.1,1.6),moraOffsets:validMap(d.moraOffsets,-4,4)};
}
// 0.12 s per mora is the normalization used in Fujisaki & Sudo (1971).
// The shared parameters were adjusted on 5-mora types 0,1,2,5 only, with
// a teaching constraint on the relative heights at mora centres.
// Types 3 and 4 were held out. Tail-high offset is calibrated separately.
const pitchCalibration=Object.freeze({dt:.12,Av:4.487,Aa:.226,alpha:5.289,beta:40.81,voiceOn:-.034,accentOn:.030,headOn:-.008,nucleusOff:.002,tailOff:-.015});
function fujisaki(reading,drop,params){
 const n=mora(reading).length,phrases=validPhrases(reading,drop)||((drop!==''&&drop!=null&&Number.isInteger(+drop)&&+drop>=0&&+drop<=n)?[{start:1,end:n,drop:+drop}]:null);
 if(!n||!phrases)return null;
 const settings=pitchParams(reading,params),{dt,Av,Aa,alpha,beta,voiceOn,accentOn,headOn,nucleusOff,tailOff}=pitchCalibration,fb=110,duration=n*dt;
 const gv=t=>t<0?0:Av*t*Math.exp(-alpha*t);
 const ga=t=>t<0?0:1-(1+beta*t)*Math.exp(-beta*t);
 let step=0;
 const commands=phrases.map(p=>{
  const start=(p.start-1)*dt,len=p.end-p.start+1;
  const on=start+(p.drop===1?headOn:dt+accentOn);
  const end=p.drop?start+p.drop*dt+(p.drop===len?tailOff:nucleusOff):p.end*dt;
  const a=Aa*Math.pow(settings.downstep,step)*(settings.phraseGain[p.start]??1);
  if(p.drop)step++;
  return {on,end,a,start:p.start};
 }).filter(c=>c.end>c.on);
 const at=t=>{
  const signal=gv(t-voiceOn)-gv(t-duration)+commands.reduce((sum,c)=>sum+c.a*(ga(t-c.on)-ga(t-c.end)),0);
  // Optional teacher corrections, in semitones, smoothly interpolated.
  const u=clamp(t/dt-.5,0,n-1),i=Math.floor(u),v=u-i,w=v*v*(3-2*v);
  const correction=((1-w)*(settings.moraOffsets[i+1]||0)+w*(settings.moraOffsets[Math.min(n,i+2)]||0))*Math.log(2)/12;
  return fb*Math.exp(settings.range*signal+correction);
 };
 return {duration,at,commands,settings,fb};
}
function pitchPoints(reading,drop,params){
 const model=fujisaki(reading,drop,params);if(!model)return [];
 const count=Math.min(1600,Math.max(40,Math.ceil(model.duration/.006)));
 // Fixed log-F0 scale on every card (2.6 SVG units per semitone).
 // Do not independently centre or expand individual traces. Only extreme
 // teacher adjustments are clipped to the same common display limits.
 return Array.from({length:count+1},(_,i)=>{
   const t=model.duration*i/count,st=12*Math.log2(model.at(t)/model.fb);
   return [100*i/count,clamp(29-2.6*st,1,31)];
 });
}
function path(reading,drop,style='curve',breakAt=[],params=null){
 const n=mora(reading).length;
 const phrases=validPhrases(reading,drop);
 if(!n||!phrases&&(drop===''||drop==null||!Number.isInteger(+drop)||+drop<0||+drop>n))return '';
 const levels=(len,d)=>Array.from({length:len},(_,i)=>d===1?(i===0?4:27):i===0?27:d===0||i<d?4:27);
 const heights=phrases?phrases.flatMap(p=>levels(p.end-p.start+1,p.drop)):levels(n,+drop);
 if(style==='straight'){
   // Horizontal segments over each mora, vertical changes exactly at its boundary.
   let d='M 0 '+heights[0];
   for(let i=1;i<n;i++)if(heights[i]!==heights[i-1])d+=' H '+(i*100/n)+(breakAt.includes(i)?' M '+(i*100/n)+' '+heights[i]:' V '+heights[i]);
   return d+' H 100';
 }
 const pts=pitchPoints(reading,drop,params);return pts.map((p,i)=>(i?'L ':'M ')+p.map(v=>Number(v.toFixed(3))).join(' ')).join(' ');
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
window.A5Phonology={tokens,mora,path,fujisaki,pitchPoints,pitchParams,validPhrases,nuclei,phraseLabel,indices,devoiceReason,validDevoice,parseAccent,formatAccent,accentNumberMode,accentFormatFor,accentWarning};
})();
