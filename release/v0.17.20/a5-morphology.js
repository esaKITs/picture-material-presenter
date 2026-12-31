/* UniDic Lite compact morphology and sequential accent connection engine.
 * Uses dictionary token costs & a reduced MeCab transition matrix. This is
 * a constrained analyzer for a single lexical/grammatical accent phrase,
 * not a full sentence tokenizer or an acoustic pitch predictor. */
(()=> {
let lex=null,matrix=null,cache=new Map(),pending;
const hira=s=>String(s||'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const norm=s=>String(s||'').normalize('NFKC').trim();
const mora=s=>[...hira(s).replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length;
const uniq=a=>[...new Set(a)].sort((a,b)=>a-b);
function init(d,m){lex=d;matrix=m instanceof Int16Array?m:new Int16Array(m);if(matrix.length!==d.left*d.right)throw Error('UniDic connection matrix mismatch');cache.clear();return true}
async function data(url){let r=await fetch(url);if(!r.ok)throw Error('UniDic morphology download');let bytes=await r.arrayBuffer();const a=new Uint8Array(bytes);return a[0]===31&&a[1]===139?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes}
function load(){return pending??=Promise.all([data('a5-morph-lexicon.json.gz'),data('a5-morph-matrix.bin.gz')]).then(([d,m])=>init(JSON.parse(new TextDecoder().decode(d)),m)).catch(e=>{pending=null;throw e})}
const tag=t=>lex.tags[t[2]];
function modify(a,rule,n){if(rule==='*')return a;const m=rule.match(/^M([124])@(-?\d+)$/);if(!m)return null;const [q,v]=[+m[1],+m[2]];return q===1||q===2&&a===0?n-v:q===4&&a>1?a-v:a}
function combine(a,rule,n,b){const m=rule.match(/^F([1-6])(?:@(-?\d+)(?:,(-?\d+))?)?$/);
 if(m){const q=+m[1],v=+(m[2]||0),w=+m[3];return q===1?a:q===2?(a===0?n+v:a):q===3?(a===0?a:n+v):q===4?n+v:q===5?0:q===6&&Number.isFinite(w)?n+(a===0?v:w):null}
 return rule==='C1'?(b==null?null:n+b):rule==='C2'?n+1:rule==='C3'?n:rule==='C4'?0:rule==='C5'?a:null
}
const root=t=>['名詞','動詞','形容詞','形状詞','代名詞'].includes(t[0])&&t[1]!=='助動詞語幹';
const nounFollower=t=>t[0]==='名詞'&&/^C[1-5]$/.test(t[5]);
const nounLike=t=>t[0]==='名詞'||t[0]==='接尾辞'&&t[1]==='名詞的';
const follower=t=>['助動詞','助詞','接尾辞'].includes(t[0])||['非自立可能','助動詞語幹'].includes(t[1]);
const validEnd=t=>!(/未然形|語幹-一般|連用形/.test(t[4]))||t[0]==='助詞';
function POS(t,prev){if(t[0]==='形状詞'||t[0]==='代名詞')return '名詞';if(t[0]==='助詞')return prev;
 if(t[0]==='助動詞'){if(/タイ|ナイ|ラシイ/.test(t[3]))return '形容詞';if(/ダ$|デス/.test(t[3]))return '名詞';return '動詞'}
 return t[0]}
function calculate(path){
 let prefix='',values=[],pos='',trace=[];
 for(let i=0;i<path.length;i++){
  const {s,t}=path[i],g=tag(t),[p,, ,ctype,cform,con,mod]=g,reading=t[0],n=mora(prefix),k=mora(reading),aa=t[3],next=[];
  if(i===0){for(const v of aa){const z=modify(v,mod,k);if(z!=null)next.push(z)}}
  else{
   let rules=Array.from(con.matchAll(/(動詞|形容詞|名詞|形状詞|助動詞)%((?:F[1-6])(?:@-?\d+(?:,-?\d+)?)?)/g)).filter(x=>x[1]===pos).map(x=>x[2]);
   // Some dictionary auxiliary continuations are marked as verb only,
   // even when another auxiliary immediately precedes them.
   if(!rules.length&&tag(path[i-1].t)[0]==='助動詞')rules=Array.from(con.matchAll(/動詞%((?:F[1-6])(?:@-?\d+(?:,-?\d+)?)?)/g)).map(x=>x[1]);
   if(/^C[1-5]$/.test(con))rules=[con];
   for(const a of values)for(const rule of rules){
    if(rule.startsWith('C')){
     for(const b of aa.length?aa:[null]){const q=b==null?null:modify(b,mod,k),z=combine(a,rule,n,q);if(z!=null)next.push(z)}
    }else{
     let z=combine(a,rule,n,null);if(z==null)continue;
     // Educational plain-past treatment remains consistent with reviewed forms.
     if(ctype==='助動詞-タ'&&cform.includes('終止形')&&a===0&&pos==='動詞')z=0;
     // M rules apply to this morpheme's own span; retain an established earlier nucleus.
     if(mod!=='*'){if(z===0){const q=modify(0,mod,k);z=q==null?null:q?n+q:0}else if(z>n){const q=modify(z-n,mod,k);z=q==null?null:q?n+q:0}}
     if(z!=null)next.push(z)
    }
   }
  }
  prefix+=reading;values=uniq(next.filter(v=>v>=0&&v<=mora(prefix)));pos=POS(g,pos);trace.push({surface:s,reading,pos:p,con:i===0?'辞書型':con,mod,values:[...values]});
  if(!values.length)return {values:[],trace};
 }
 return {values,trace}
}
// UniDic manual Table 11. P rules operate on the entire right constituent,
// not the first noun of a left-to-right sequence.
function prefixCombine(a,rule,n,b,k){
 if(b==null)return null;const edge=b===0||b===k;
 switch(rule){case 'P1':return edge?0:n+b;case 'P2':return edge?n+1:n+b;
 case 'P4':return edge?n+1:a;case 'P6':return 0;case 'P13':return a;
 case 'P14':return edge?a:n+b;default:return null;}
}
function prefixAnalysis(s,r,preferred){
 const hits=[];
 for(let i=1;i<s.length;i++){
  const left=s.slice(0,i),right=s.slice(i),ls=lex.entries[left]||[];
  for(const t of ls){
   const g=tag(t),rule=g[5],pr=t[0];if(g[0]!=='接頭辞'||!/^P(?:1|2|4|6|13|14)$/.test(rule)||r&&!r.startsWith(pr))continue;
   // A longer established noun root (e.g. 母語) takes precedence over
   // an artificial split into prefix 母 + 語, for a matching reading.
   if(Array.from({length:s.length-i-1},(_,j)=>s.slice(0,i+j+1)).some(w=>(lex.entries[w]||[]).some(v=>tag(v)[0]==='名詞'&&v[3].length&&(r?r.startsWith(v[0]):v[0].startsWith(pr)))))continue;
   const tail=r?r.slice(pr.length):'',rs=(lex.entries[right]||[]).filter(v=>tag(v)[0]==='名詞'&&v[3].length&&(!tail||v[0]===tail));
   // Prefer lexical entries; recurse only into a nominal compound when needed.
   const candidates=rs.length?rs.map(v=>({reading:v[0],pron:v[1],values:v[3],trace:[{surface:right,reading:v[0],pos:'名詞',con:'辞書型',mod:'*',values:v[3]}]})):[analyze(right,tail)].filter(v=>v?.positions.includes('名詞'));
   for(const b of candidates){
    const reading=pr+b.reading;if(r&&r!==reading||preferred&&!reading.startsWith(preferred))continue;
    // Lexical prefix rows often lack aType. Do not invent a nucleus.
    const own=t[3],values=uniq(b.values.flatMap(v=>(own.length?own:[null]).map(a=>prefixCombine(a,rule,mora(pr),v,mora(b.reading)))).filter(v=>v!=null&&v>=0&&v<=mora(reading)));
    if(!values.length)continue;
    hits.push({reading,pron:t[1]+b.pron,values,positions:['名詞'],rootType:'*',rootAccents:[],trace:[{surface:left,reading:pr,pos:'接頭辞',con:rule,mod:'*',values:own},...b.trace,{surface:s,reading,pos:'名詞',con:rule,mod:'*',values}],source:'UniDic（接頭辞 '+rule+'・単一アクセント句の算出候補）'});
   }
  }
 }
 if(!hits.length||new Set(hits.map(v=>v.reading)).size!==1)return null;
 return {...hits[0],values:uniq(hits.flatMap(v=>v.values))};
}
function rootPredicate(path){
 const t=path[0]?.t,g=t&&tag(t),second=path[1]?.t,h=second&&tag(second);
 const compound=g?.[0]==='名詞'&&/サ変可能/.test(g[2])&&h?.[0]==='動詞'&&h[3]==='サ行変格';
 return {pos:compound?'動詞':g?.[0],type:compound?h[3]:g?.[3],accents:t?.[3]||[]};
}
// A separate, stricter path for a predicate and its grammatical continuations.
 // Restrict noun starts to noun + suru, and disallow arbitrary noun/prefix
 // segmentation inside a predicate. Keep the token types for inverse inflection.
function chainFollower(g,prev,w,isEnd){
 if(/仮定形|已然形/.test(prev[4]))return isEnd&&g[0]==='助詞'&&w==='ば';
 if(prev[0]==='名詞')return g[0]==='動詞'&&g[3]==='サ行変格';
 if(g[0]==='助動詞')return true;
 if(g[0]==='助詞')return g[1]==='接続助詞'&&['て','で'].includes(w);
 return ['動詞','形容詞','形状詞'].includes(g[0])&&['非自立可能','助動詞語幹'].includes(g[1]);
}
const tokenInfo=({s,t})=>{const g=tag(t);return {surface:s,reading:t[0],pos:g[0],subtype:g[1],type:g[3],form:g[4],connection:g[5],modification:g[6],values:t[3]}};
function analyze(surface,expected='',preferredPrefix='',readingOnly=false,chainOnly=false){
 const s=norm(surface),r=hira(norm(expected)),prefix=hira(norm(preferredPrefix)),key=s+'\t'+r+'\t'+prefix+'\t'+(readingOnly?'reading':chainOnly?'chain':'accent');if(!lex||!s||s.length>60||/[\s、。！？…「」『』,.!?]/.test(s))return null;
 if(cache.has(key))return cache.get(key);
 const pref=readingOnly||chainOnly?null:prefixAnalysis(s,r,prefix);if(pref){cache.set(key,pref);return pref;}
 const dp=Array.from({length:s.length+1},()=>new Map());dp[0].set('start',{cost:0,rr:0,reading:'',path:[]});
 for(let i=0;i<s.length;i++){
  const prior=[...dp[i].values()].sort((a,b)=>a.cost-b.cost).slice(0,100);if(!prior.length)continue;
  for(let j=i+1;j<=Math.min(s.length,i+32);j++){
   const w=s.slice(i,j),rows=Object.hasOwn(lex.entries,w)?lex.entries[w]:null;if(!rows)continue;
   for(const t of rows){const g=tag(t);if(i===0?chainOnly?!['動詞','形容詞','形状詞','名詞'].includes(g[0])||!root(g):!root(g):chainOnly?t[4]<0:(!follower(g)&&!nounFollower(g))||t[4]<0)continue;
    if(j===s.length&&!validEnd(g)&&i>0&&!(chainOnly&&g[4].startsWith('連用形')))continue;
    for(const a of prior){if(chainOnly&&i>0&&!chainFollower(g,tag(a.path.at(-1).t),w,j===s.length))continue;if(!chainOnly&&i>0&&nounFollower(g)&&!nounLike(tag(a.path[a.path.length-1].t)))continue;const reading=a.reading+t[0];if(r&&!r.startsWith(reading)||prefix&&!prefix.startsWith(reading)&&!reading.startsWith(prefix))continue;
     const cost=a.cost+t[6]+(i===0?t[7]:matrix[t[4]*lex.right+a.rr]);
     const state=t[5]+'|'+reading+'|'+t[2],old=dp[j].get(state);
     if(!old||old.cost>cost)dp[j].set(state,{cost,rr:t[5],reading,path:[...a.path,{s:w,t}]});
    }
   }
  }
 }
 const end=[...dp[s.length].values()].filter(a=>(!r||a.reading===r)&&(!prefix||a.reading.startsWith(prefix))&&a.path.length>=2&&(!chainOnly||a.path.some((v,i)=>i>0&&['動詞','形容詞','助動詞','形状詞'].includes(tag(v.t)[0])))).map(a=>({...a,cost:a.cost+matrix[a.rr]})).sort((a,b)=>a.cost-b.cost);
 let result=null;if(end.length){const best=end[0],near=end.filter(a=>a.cost<=best.cost+80),reads=uniq(near.map(a=>a.reading));
  if(reads.length===1&&readingOnly){result={reading:best.reading,pron:best.path.map(x=>x.t[1]).join(''),positions:[rootPredicate(best.path).pos],source:'UniDic（形態素辞書・読み）'};}
  else if(reads.length===1){const paths=near.filter(a=>a.reading===best.reading).map(a=>({...a,...calculate(a.path)})),first=paths[0];let values=uniq(paths.flatMap(a=>a.values));if(!first.values.length)values=[];
   const types=uniq(paths.map(a=>rootPredicate(a.path).pos)),root=rootPredicate(best.path);result={reading:best.reading,pron:best.path.map(x=>x.t[1]).join(''),values,positions:types,rootType:root.type,rootAccents:root.accents,trace:first.trace,source:'UniDic（形態素連結・単一アクセント句の算出候補）',cost:best.cost,tokens:best.path.map(tokenInfo)};
  }
 }
 if(cache.size>=300)cache.clear();cache.set(key,result);return result
}
// Prefer a reading-matched proper noun; allow a place name plus a named facility suffix.
function properNoun(surface,reading=''){
 const s=norm(surface),r=hira(norm(reading));if(!lex||!s)return false;
 const proper=(w,read,asPrefix=false)=>{const list=(lex.entries[w]||[]).filter(t=>!read||(asPrefix?read.startsWith(t[0]):read===t[0])).filter(t=>tag(t)[0]==='名詞').sort((a,b)=>a[6]-b[6]);return !!list.length&&tag(list[0])[1]==='固有名詞'};
 if(proper(s,r))return true;
 const suffix=/(?:駅|空港|港|市|町|村|県|府|都|区|大学|大学院|高校|中学校|小学校|病院|美術館|博物館|図書館|公園|神社|寺|城|タワー|山|川|湖|島)$/;
 const m=s.match(suffix);return !!m&&m.index>0&&proper(s.slice(0,m.index),r,true);
}
// Exact dictionary-form entries, separated by UniDic conjugation class.
function lemmaProfiles(surface,reading){
 if(!lex)return [];
 const rows=(lex.entries[norm(surface)]||[]).filter(t=>t[0]===hira(reading)&&tag(t)[0]==='動詞'&&['終止形-一般','連体形-一般'].includes(tag(t)[4]));
 const profiles={};
 for(const t of rows){const c=tag(t)[3],g=/^五段/.test(c)?'I':/^[上下]一段/.test(c)?'II':/^[カサ]行変格/.test(c)?'III':'';if(g)profiles[g]=uniq([...(profiles[g]||[]),...t[3]])}
 return Object.entries(profiles).map(([group,values])=>({group,values}));
}
// Exact morphological dictionary evidence; distinguish dictionary forms
// from homophonous inflected forms and sahen-capable nominal stems.
function dictionaryFormPositions(surface,reading){
 if(!lex)return [];
 const rows=(lex.entries[norm(surface)]||[]).filter(t=>t[0]===hira(reading));
 return [...new Set(rows.filter(t=>['動詞','形容詞'].includes(tag(t)[0])&&['終止形-一般','連体形-一般'].includes(tag(t)[4])).map(t=>tag(t)[0]))];
}
function sahenNoun(surface,reading){
 if(!lex||!surface||!reading)return false;
 return (lex.entries[norm(surface)]||[]).some(t=>t[0]===hira(reading)&&tag(t)[0]==='名詞'&&/サ変可能/.test(tag(t)[2]));
}
// Structural nominal evidence is independent of aType and accent rules.
// Match the whole surface and reading. Permit prefix(es), nouns and nominal
// suffixes, but never particles, auxiliaries or independent predicates.
// Do not re-segment a known non-nominal lexical item into accidental nouns.
function nominalStem(surface,reading){
 const s=norm(surface),r=hira(norm(reading));if(!lex||!s||!r||s.length>40||/[\s、。！？…「」『』,.!?]/.test(s))return '';
 const rows=(lex.entries[s]||[]).filter(t=>t[0]===r);
 const noun=g=>g[0]==='名詞'&&g[1]!=='助動詞語幹';
 if(rows.some(t=>noun(tag(t))&&/サ変可能/.test(tag(t)[2])))return 'sahen';
 if(rows.some(t=>noun(tag(t))))return 'noun';
 if(rows.length)return 'other';
 // Each state records the reading consumed and whether a nominal head exists.
 const dp=Array.from({length:s.length+1},()=>new Map());dp[0].set('0|0',[0,false]);
 for(let i=0;i<s.length;i++)for(const [offset,hasNoun] of dp[i].values()){
  for(let j=i+1;j<=Math.min(s.length,i+32);j++)for(const t of lex.entries[s.slice(i,j)]||[]){
   const g=tag(t),isNoun=noun(g),isPrefix=g[0]==='接頭辞'&&!hasNoun,isSuffix=g[0]==='接尾辞'&&g[1]==='名詞的'&&hasNoun;
   if(!(isNoun||isPrefix||isSuffix)||!t[0]||!r.startsWith(t[0],offset))continue;
   const n=offset+t[0].length,head=hasNoun||isNoun;dp[j].set(n+'|'+Number(head),[n,head]);
  }
 }
 return dp[s.length].has(r.length+'|1')?'compound':'';
}
// Accent evidence for the nominal constituent: use a complete nominal
// dictionary entry first, then a unique prefix + attested nominal entry.
// Never use an accidental division of an attested word into shorter nouns.
function nominalAccents(surface,reading){
 if(!lex)return [];
 const s=norm(surface),r=hira(norm(reading));
 const rows=(lex.entries[s]||[]).filter(t=>t[0]===r);
 const noun=t=>tag(t)[0]==='名詞'&&tag(t)[1]!=='助動詞語幹';
 if(rows.length)return uniq(rows.filter(noun).flatMap(t=>t[3]));
 const vals=[];
 for(let i=1;i<s.length;i++){
  for(const pre of lex.entries[s.slice(0,i)]||[]){
   const g=tag(pre),pr=pre[0];if(g[0]!=='接頭辞'||!/^P(?:1|2|4|6|13|14)$/.test(g[5])||!r.startsWith(pr))continue;
   const rest=r.slice(pr.length);
   for(const t of lex.entries[s.slice(i)]||[]){
    if(!noun(t)||t[0]!==rest)continue;
    for(const a of pre[3].length?pre[3]:[null])for(const b of t[3]){
     const v=prefixCombine(a,g[5],mora(pr),b,mora(rest));if(v!=null&&v>=0&&v<=mora(r))vals.push(v);
    }
   }
  }
 }
 return uniq(vals);
}
// Preserve the dictionary's distinction between a prefix and a homographic
// nominal or suffix, and between an ordinary noun and a predicate-capable
// nominal. These are morphological observations, not semantic dependencies.
// Reading-constrained nominal segmentation including INTERNAL prefixes.
 // This finds dictionary morpheme boundaries, not accent phrase boundaries.
function nominalMorphemes(surface,reading){
 const s=norm(surface),r=hira(norm(reading));if(!lex||!s||!r||s.length>40)return null;
 const dp=Array.from({length:s.length+1},()=>new Map());dp[0].set('start',{cost:0,rr:0,offset:0,head:false,path:[]});
 for(let i=0;i<s.length;i++)for(const a of [...dp[i].values()].sort((x,y)=>x.cost-y.cost).slice(0,100)){
  for(let j=i+1;j<=Math.min(s.length,i+32);j++)for(const t of lex.entries[s.slice(i,j)]||[]){
   const g=tag(t),noun=g[0]==='名詞'&&g[1]!=='助動詞語幹',prefix=g[0]==='接頭辞',suffix=g[0]==='接尾辞'&&g[1]==='名詞的';
   if(!(noun||prefix||suffix&&a.head)||!t[0]||!r.startsWith(t[0],a.offset)||i>0&&t[4]<0&&!prefix)continue;
   const offset=a.offset+t[0].length,head=!!(noun||suffix&&a.head),cost=a.cost+t[6]+(i===0?t[7]:t[4]<0?t[7]+matrix[a.rr]:matrix[t[4]*lex.right+a.rr]);
   if(j===s.length&&(!head||offset!==r.length))continue;
   const key=t[5]+'|'+t[2]+'|'+offset+'|'+Number(head),old=dp[j].get(key);
   if(!old||old.cost>cost)dp[j].set(key,{cost,rr:t[5],offset,head,path:[...a.path,{s:s.slice(i,j),t}]});
  }
 }
 const best=[...dp[s.length].values()].filter(a=>a.head&&a.offset===r.length).sort((a,b)=>a.cost+matrix[a.rr]-b.cost-matrix[b.rr])[0];
 return best?best.path.map(tokenInfo):null;
}
function nominalRoles(surface,reading){
 if(!lex)return {prefix:false,other:false,predicate:false};
 const gs=(lex.entries[norm(surface)]||[]).filter(t=>t[0]===hira(reading)).map(tag);
 return {prefix:gs.some(g=>g[0]==='接頭辞'),other:gs.some(g=>g[0]==='名詞'||g[0]==='接尾辞'),suffix:gs.some(g=>g[0]==='接尾辞'),predicate:gs.some(g=>g[0]==='名詞'&&/サ変可能|形状詞可能/.test(g[2]))};
}
function nominalPrefixes(surface,reading){
 if(!lex)return [];
 const s=norm(surface),r=hira(norm(reading)),out=[];
 for(let i=1;i<s.length;i++)for(const t of lex.entries[s.slice(0,i)]||[]){
  const g=tag(t),pr=t[0];if(g[0]!=='接頭辞'||!/^P(?:1|2|4|6|13|14)$/.test(g[5])||!r.startsWith(pr))continue;
  const rest=r.slice(pr.length),bs=(lex.entries[s.slice(i)]||[]).filter(v=>v[0]===rest&&tag(v)[0]==='名詞'&&tag(v)[1]!=='助動詞語幹');
  const values=uniq(bs.flatMap(v=>v[3].flatMap(b=>(t[3].length?t[3]:[null]).map(a=>prefixCombine(a,g[5],mora(pr),b,mora(rest))))).filter(v=>v!=null&&v>=0&&v<=mora(r)));
  if(values.length)out.push({surface:s.slice(0,i),reading:pr,values,exclusive:!nominalRoles(s.slice(0,i),pr).other});
 }
 return out;
}
function predicateTokens(surface,reading,includeAuxiliary=false){
 if(!lex)return [];
 const hits=(lex.entries[norm(surface)]||[]).filter(t=>t[0]===hira(reading)&&(includeAuxiliary?['動詞','形容詞','助動詞']:['動詞','形容詞']).includes(tag(t)[0]));
 const out=new Map();
 for(const t of hits){const g=tag(t),key=g[0]+'|'+g[3]+'|'+g[4],prev=out.get(key);out.set(key,{pos:g[0],type:g[3],form:g[4],values:uniq([...(prev?.values||[]),...t[3]])})}
 return [...out.values()];
}
const predicateChain=(s,r)=>analyze(s,r,'',false,true);
window.A5Morph={init,load,analyze,predicateChain,combine,modify,prefixCombine,properNoun,lemmaProfiles,dictionaryFormPositions,sahenNoun,nominalStem,nominalAccents,nominalRoles,nominalMorphemes,nominalPrefixes,predicateTokens};
})();
