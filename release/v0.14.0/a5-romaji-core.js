/* Adapted from esaKITs Kana → Romaji Camera romanization-controller.js (MIT). */
(()=>{
let longVowelMode='double', pronunciationLexicon={}, classroomData={pronunciations:{}},katakanaLexicon=new Set(),textbookFixedExpressions=new Map();
const map={あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'o',ん:'n',が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do',ば:'ba',び:'bi',ぶ:'be',べ:'be',ぼ:'bo',ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po'};map['ぶ']='bu';const pairs={きゃ:'kya',きゅ:'kyu',きょ:'kyo',しゃ:'sha',しゅ:'shu',しょ:'sho',ちゃ:'cha',ちゅ:'chu',ちょ:'cho',にゃ:'nya',にゅ:'nyu',にょ:'nyo',ひゃ:'hya',ひゅ:'hyu',ひょ:'hyo',みゃ:'mya',みゅ:'myu',みょ:'myo',りゃ:'rya',りゅ:'ryu',りょ:'ryo',ぎゃ:'gya',ぎゅ:'gyu',ぎょ:'gyo',じゃ:'ja',じゅ:'ju',じょ:'jo',びゃ:'bya',びゅ:'byu',びょ:'byo',ぴゃ:'pya',ぴゅ:'pyu',ぴょ:'pyo'};
Object.assign(pairs,{ふぁ:'fa',ふぃ:'fi',ふぇ:'fe',ふぉ:'fo',てぃ:'ti',でぃ:'di',とぅ:'tu',どぅ:'du',うぃ:'wi',うぇ:'we',うぉ:'wo',しぇ:'she',じぇ:'je',ちぇ:'che',つぁ:'tsa',つぃ:'tsi',つぇ:'tse',つぉ:'tso',すぃ:'si',ずぃ:'zi',てゅ:'tyu',でゅ:'dyu',ふゅ:'fyu',ゔぁ:'va',ゔぃ:'vi',ゔぇ:'ve',ゔぉ:'vo',ゔゅ:'vyu'});

const toHiragana=text=>String(text).normalize('NFC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const vowelMacrons={a:'ā',i:'ī',u:'ū',e:'ē',o:'ō'};
// Explicit classroom conventions. UniDic has alternatives for some readings,
// and テイクアウト is intentionally kept as teikuauto, matching Irodori.
const pronunciationOverrides=new Map(Object.entries({
 'おばあさん':'おばーさん','おじいさん':'おじーさん','おねえさん':'おねーさん',
 'こおり':'こーり','いい':'いー','いいえ':'いーえ','おもう':'おもう',
 'おもいます':'おもいます','おもいました':'おもいました','おもって':'おもって',
 'ていくあうと':'ていくあうと','おうかがいします':'おうかがいします',
 'おうかがい':'おうかがい','たいいく':'たいいく'
}));
const pronunciationTails=['ではありませんでした','ではありません','じゃありません','ませんでした','ございました','ございます','でした','でしょう','ですね','ですよ','ですか','です','でしたか','ました','ません','ます','ください','します','しました','して','する','しない','ね','よ','か','も','に','の','が','を','と','は','へ'];
const pronunciationCache=new Map();
let invariantPronunciationWords=null;
function invariantWords(){
 if(!invariantPronunciationWords){
  // Existing, reviewed kana vocabulary supplies boundaries without importing
  // kanji readings into OCR. No guesses for unmatched characters are allowed.
  invariantPronunciationWords=new Set([...Object.keys(classroomData.pronunciations),...katakanaLexicon,...textbookFixedExpressions.keys(),...pronunciationTails,
   'ている','ています','ていました','ない','なかった','から','まで','より','けれど','けど','おねがいします'].map(toHiragana).filter(t=>/^[ぁ-ゖー]+$/.test(t)));
 }
 return invariantPronunciationWords;
}
function knownPronunciation(kana){
 if(pronunciationOverrides.has(kana))return pronunciationOverrides.get(kana);
 if(Object.hasOwn(classroomData.pronunciations,kana))return classroomData.pronunciations[kana];
 if(Object.hasOwn(pronunciationLexicon,kana))return pronunciationLexicon[kana];
 return null;
}
function pronounceKanaRun(kana){
 if(pronunciationCache.has(kana))return pronunciationCache.get(kana);
 // Match a complete lexical reading first. Never replace ei/ou substrings.
 let result=knownPronunciation(kana);
 if(result===null&&kana.length<=128){
  for(const tail of pronunciationTails){
   if(kana.length<=tail.length||!kana.endsWith(tail))continue;
   const head=kana.slice(0,-tail.length),pron=knownPronunciation(head);
   if(pron!==null){result=pron+(knownPronunciation(tail)??tail);break}
  }
  if(result===null){
   // Conservative complete-coverage segmentation. A partial dictionary hit
   // never changes an otherwise unknown word. Prefer complete longer words;
   // conflicting best segmentations retain the original vowel sequence.
   const dp=Array(kana.length+1).fill(null);dp[0]={score:0,text:'',ambiguous:false};
   const invariant=invariantWords();
   for(let end=1;end<=kana.length;end++)for(let start=0;start<end;start++){
    if(!dp[start])continue;
    const word=kana.slice(start,end),pron=knownPronunciation(word)??(invariant.has(word)?word:null);
    if(pron===null)continue;
    const score=dp[start].score+word.length*word.length,text=dp[start].text+pron;
    if(!dp[end]||score>dp[end].score)dp[end]={score,text,ambiguous:dp[start].ambiguous};
    else if(score===dp[end].score&&(text!==dp[end].text||dp[start].ambiguous))dp[end].ambiguous=true;
   }
   const best=dp[kana.length];if(best&&!best.ambiguous)result=best.text;
  }
 }
 result??=kana; // Uncertain readings, including unknown names, keep their vowels.
 if(pronunciationCache.size>=512)pronunciationCache.clear();
 pronunciationCache.set(kana,result);return result;
}
function pronunciationKana(text){
 return toHiragana(text).replace(/[ぁ-ゑん-ゖー]+/g,pronounceKanaRun);
}
function romanizeUnits(text,mode=longVowelMode,usePronunciation=true){
 const kana=usePronunciation?pronunciationKana(text):toHiragana(text),units=[];
 for(let i=0;i<kana.length;i++){
  const c=kana[i],pair=kana.slice(i,i+2),next=kana[i+1]==='を'?'':(pairs[kana.slice(i+1,i+3)]||map[kana[i+1]]||'');
  if(c==='ー'){
   const last=units[units.length-1],v=last?.text.match(/[aeiou]$/)?.[0];
   if(v){if(mode==='macron')last.text=last.text.slice(0,-1)+vowelMacrons[v];else units.push({start:i,end:i+1,text:v})}
   continue;
  }
  if(c==='っ'){units.push({start:i,end:i+1,text:next.startsWith('ch')?'t':/^[bcdfghjklmpqrstvwxyz]/.test(next)?next[0]:''});continue}
  if(c==='ん'){units.push({start:i,end:i+1,text:/^[bmp]/.test(next)?'m':/^[aeiouy]/.test(next)?'n’':'n'});continue}
  if(pairs[pair]){units.push({start:i,end:i+2,text:pairs[pair]});i++;continue}
  units.push({start:i,end:i+1,text:map[c]??({'ぁ':'a','ぃ':'i','ぅ':'u','ぇ':'e','ぉ':'o','ゔ':'vu'}[c]??c)});
 }
 return units;
}
// Match the actual saved spelling, not the number of Latin characters.
function alignMora(reading,display,allowParticles=false){
 const kana=toHiragana(String(reading||'').trim()),text=String(display||'').trim().normalize('NFC');
 if(kana.length>256||! /^[ぁ-ゖー]+$/.test(kana)||!/^[a-zāīūēō'’]+$/i.test(text))return null;
 const count=kana.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'').length;
 const normalized=x=>x.toLowerCase().replace(/’/g,"'");
 for(const src of [...new Set([pronunciationKana(kana),kana])]){
  const units=romanizeUnits(src,'double',false);if(units.length!==count||units.some(x=>!x.text||!/^[a-z'’]+$/i.test(x.text)))continue;
  const memo=new Map();
  function solve(i,p){
   if(i===units.length)return p===text.length?[]:null;
   const key=i+':'+p;if(memo.has(key))return memo.get(key);
   const a=units[i].text,b=units[i+1]?.text||'',v=a.match(/[aeiou]$/)?.[0],choices=[{s:a,n:1}];
   if(allowParticles&&src[units[i].start]==='は')choices.push({s:'wa',n:1});
   if(allowParticles&&src[units[i].start]==='へ')choices.push({s:'e',n:1});
   if(src[units[i].start]==='ん')choices.push({s:'n',n:1},{s:'m',n:1},{s:"n'",n:1});
   if(v&&/^[aeiou]$/.test(b)&&(v===b||v==='o'&&b==='u'||v==='e'&&b==='i')){
    choices.push({s:a.slice(0,-1)+vowelMacrons[v],n:2,long:true},{s:a+v,n:2,long:true});
   }
   for(const choice of choices){if(normalized(text.slice(p,p+choice.s.length))!==normalized(choice.s))continue;const rest=solve(i+choice.n,p+choice.s.length);if(rest){const result=[{text:text.slice(p,p+choice.s.length),start:i+1,span:choice.n,long:!!choice.long},...rest];memo.set(key,result);return result}}
   memo.set(key,null);return null;
  }
  const result=solve(0,0);if(result)return result.flatMap(g=>g.span===2&&/[aeiou]{2}$/i.test(g.text)?[{text:g.text.slice(0,-1),start:g.start,span:1,long:true},{text:g.text.slice(-1),start:g.start+1,span:1,long:true}]:[g]);
 }
 return null;
}
function alignText(reading,display){
 const text=String(display||'').normalize('NFC'),latin=/[a-zāīūēō'’]/i;
 const kana=toHiragana(String(reading||'')).replace(/[^ぁ-ゖー]/g,'');
 const groups=alignMora(kana,[...text].filter(c=>latin.test(c)).join(''),true);
 if(!groups)return null;
 let p=0;const out=[];
 for(const g of groups){
  let sep='';while(p<text.length&&!latin.test(text[p]))sep+=text[p++];
  if(sep)out.push({text:sep,start:0,span:0});
  if(text.slice(p,p+g.text.length)!==g.text)return null;
  out.push(g);p+=g.text.length;
 }
 if(p<text.length)out.push({text:text.slice(p),start:0,span:0});
 return out;
}
function romaji(text,mode=longVowelMode){return romanizeUnits(text,mode).map(x=>x.text).join('')}
function rubyPronunciationKana(text){return pronunciationKana(text);}
function rubyKanjiRomaji(text,mode=longVowelMode){return romaji(text,mode);}


window.A5RomajiCore={hira:toHiragana,romaji,pronunciationKana,alignMora,alignText,hasKnownPronunciation:k=>knownPronunciation(toHiragana(k))!==null,init(lex,reviewed){pronunciationLexicon=lex;classroomData.pronunciations=reviewed;pronunciationCache.clear();invariantPronunciationWords=null;}};
})();

