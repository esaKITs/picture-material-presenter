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
function analyze(surface,expected='',preferredPrefix=''){
 const s=norm(surface),r=hira(norm(expected)),prefix=hira(norm(preferredPrefix)),key=s+'\t'+r+'\t'+prefix;if(!lex||!s||s.length>60||/[\s、。！？…「」『』,.!?]/.test(s))return null;
 if(cache.has(key))return cache.get(key);
 const dp=Array.from({length:s.length+1},()=>new Map());dp[0].set('start',{cost:0,rr:0,reading:'',path:[]});
 for(let i=0;i<s.length;i++){
  const prior=[...dp[i].values()].sort((a,b)=>a.cost-b.cost).slice(0,100);if(!prior.length)continue;
  for(let j=i+1;j<=Math.min(s.length,i+32);j++){
   const w=s.slice(i,j),rows=Object.hasOwn(lex.entries,w)?lex.entries[w]:null;if(!rows)continue;
   for(const t of rows){const g=tag(t);if(i===0?!root(g):(!follower(g)&&!nounFollower(g))||t[4]<0)continue;if(j===s.length&&!validEnd(g)&&i>0)continue;
    for(const a of prior){if(i>0&&nounFollower(g)&&!nounLike(tag(a.path[a.path.length-1].t)))continue;const reading=a.reading+t[0];if(r&&!r.startsWith(reading)||prefix&&!prefix.startsWith(reading)&&!reading.startsWith(prefix))continue;
     const cost=a.cost+t[6]+(i===0?t[7]:matrix[t[4]*lex.right+a.rr]);
     const state=t[5]+'|'+reading+'|'+t[2],old=dp[j].get(state);
     if(!old||old.cost>cost)dp[j].set(state,{cost,rr:t[5],reading,path:[...a.path,{s:w,t}]});
    }
   }
  }
 }
 const end=[...dp[s.length].values()].filter(a=>(!r||a.reading===r)&&(!prefix||a.reading.startsWith(prefix))&&a.path.length>=2).map(a=>({...a,cost:a.cost+matrix[a.rr]})).sort((a,b)=>a.cost-b.cost);
 let result=null;if(end.length){const best=end[0],near=end.filter(a=>a.cost<=best.cost+80),reads=uniq(near.map(a=>a.reading));
  if(reads.length===1){const paths=near.filter(a=>a.reading===best.reading).map(a=>({...a,...calculate(a.path)})),first=paths[0];let values=uniq(paths.flatMap(a=>a.values));if(!first.values.length)values=[];
   const types=uniq(paths.map(a=>tag(a.path[0].t)[0]));result={reading:best.reading,pron:best.path.map(x=>x.t[1]).join(''),values,positions:types,rootType:tag(best.path[0].t)[3],rootAccents:best.path[0].t[3],trace:first.trace,source:'UniDic（形態素連結・単一アクセント句の算出候補）',cost:best.cost};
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
window.A5Morph={init,load,analyze,combine,modify,properNoun};
})();
