/* Shared kana-to-romaji engine. A-5 adaptation of the esaKITs reviewed dictionary. */
(()=>{
const core=window.A5RomajiCore, norm=s=>String(s??'').normalize('NFKC').trim(), kana=s=>/^[ぁ-ゖァ-ヺー\s、。！？…・「」『』（）,.!?]+$/.test(s), hira=core.hira;
let lexical={};
const supplemental={'皮膚科':['ひふか','ひふか',['名詞'],[],0]};
let inflectionAccent={}, inflectionByReading=new Map();
let data, promise, accentData={exact:{},reading:{}}, posData={exact:{},reading:{}}, surface=new Map(), numeric=new Map(), conjug=new Map(), units=[], reviewed={}, verifiedRomaji=new Map(), paradigms=new Map(), byForm=new Map(), entriesByReading=new Map();
const put=(m,k,v)=>{if(k){let a=m.get(k);if(!a)m.set(k,a=[]);if(!a.some(x=>x.reading===v.reading&&x.aa===v.aa&&x.scope===v.scope))a.push(v)}};
function digits(s){const char={'〇':0,'零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};return s.replace(/[〇零一二三四五六七八九十百千万]+/g,w=>{if(!/[十百千万]/.test(w))return [...w].map(c=>char[c]).join('');let total=0,block=0,n=0;for(const c of w){if(c in char)n=char[c];else if(c==='万'){total+=(block+n||1)*10000;block=n=0}else{block+=(n||1)*({'十':10,'百':100,'千':1000}[c]||0);n=0}}return String(total+block+n)})}
const numberKey=s=>digits(norm(s));
function record(reading,pron,aa,mac,source,scope='word'){return {reading:hira(reading),pron:hira(pron||reading),aa,mac,source,scope}}
function init(d,lex,acc={exact:{},reading:{}},pos={exact:{},reading:{}},inf={},full={}){lexical=full;inflectionAccent=inf;for(const [key,values] of Object.entries(inf)){const [,base,pos,r]=key.split('\t'),k=base+'\t'+pos+'\t'+r;inflectionByReading.set(k,[...new Set([...(inflectionByReading.get(k)||[]),...values])].sort((a,b)=>a-b))}data=d;accentData=acc;posData=pos;let byKana=new Map();for(const [s,r,scope,p,a,m] of d.entries){const v=record(r,p,a,m,'語彙辞書',scope);put(surface,norm(s),v);put(byKana,hira(r),v);if(scope==='word'){const list=entriesByReading.get(hira(r))||[];if(!list.includes(s))list.push(s);entriesByReading.set(hira(r),list)}}
 for(const [k,b,p,a,m,status] of d.conjugations){let v=record(k,p,a,m,'活用辞書');put(conjug,hira(k),v);if(status!=='要確認'){put(byKana,hira(k),v);for(const spec of b.split(' / ')){const at=spec.indexOf('（');if(at<0)continue;const base=hira(spec.slice(0,at)),label=spec.slice(at+1,-1),key=formKey(label);if(!key)continue;const list=paradigms.get(base)||[];if(!list.some(x=>x.key===key&&x.reading===hira(k)))list.push({...v,key,label:formNames[key]||label});paradigms.set(base,list);const bs=byForm.get(hira(k))||[];if(!bs.includes(base))bs.push(base);byForm.set(hira(k),bs)}}}
 // Generate surface variants only when the unchanged reading prefix and written suffix align.
 const bases=new Map();for(const [s,r,scope] of d.entries){if(scope!=='word'||!/[\u3400-\u9fff]/.test(s))continue;const suffix=s.match(/[ぁ-ゖァ-ヺー]+$/)?.[0]||'';if(!suffix||!hira(r).endsWith(hira(suffix)))continue;const head=hira(r).slice(0,-suffix.length),written=s.slice(0,-suffix.length);if(head&&written)put(bases,hira(r),{reading:head,aa:written,scope:'word'})}
 for(const [k,b,p,a,m,status] of d.conjugations){if(status==='要確認')continue;for(const base of b.split(' / ')){const bkey=hira(base.split('（')[0]);for(const x of bases.get(bkey)||[]){if(k.startsWith(x.reading)&&k.length>x.reading.length)put(surface,norm(x.aa+k.slice(x.reading.length)),record(k,p,a,m,'活用辞書'));else if(bkey==='くる'&&x.aa==='来'&&/^[きこく]/.test(k))put(surface,norm('来'+k.slice(1)),record(k,p,a,m,'活用辞書'))}}}
 for(const v of d.numeric.examples){if(!v.reading)continue;const r=record(v.reading,v.pronunciation,v.romajiAA,v.romajiMacron,'数詞・助数詞');for(const s of [v.targetSurface||v.surface])if(s)put(numeric,numberKey(s),r);put(byKana,r.reading,r)}
 units=d.numeric.units.flatMap(u=>(u.aliases||[u.unit]).map(a=>[norm(a),u])).sort((a,b)=>b[0].length-a[0].length);
 for(const [k,rs] of byKana){const p=new Set(rs.map(v=>v.pron));if(p.size===1){reviewed[k]=rs[0].pron;const r=new Set(rs.map(v=>v.aa+'|'+v.mac));if(r.size===1)verifiedRomaji.set(k,rs[0])}}
 core.init(lex,reviewed);
 return {entries:d.entries.length,conjugations:d.conjugations.length,units:d.numeric.units.length,examples:d.numeric.examples.length,pronunciations:Object.keys(lex).length};
}
const formNames={dictionary:'辞書形',masu:'ます／丁寧形',te:'て形',nai:'ない形',ta:'た形',renyou:'連用形',negativePast:'なかった形',politePast:'丁寧過去',politeNegative:'丁寧否定',politeNegativePast:'丁寧否定過去',conditionalBa:'条件（ば）',conditionalTara:'条件（たら）',volitional:'意向形',potential:'可能形',passive:'受身形',causative:'使役形',imperative:'命令形',adnominal:'連体形（な）'};
const formOrder=Object.keys(formNames);
function formKey(label){if(label==='辞書形')return 'dictionary';if(label.startsWith('ます形'))return 'masu';if(label.startsWith('て形'))return 'te';if(label.startsWith('ない形'))return 'nai';if(label.startsWith('た形'))return 'ta';if(label.startsWith('連用形'))return 'renyou';if(label.startsWith('なかった形'))return 'negativePast';if(label.startsWith('ました形'))return 'politePast';if(label.startsWith('ませんでした'))return 'politeNegativePast';if(label.startsWith('ません形'))return 'politeNegative';if(label.includes('条件形（ば）'))return 'conditionalBa';if(label.includes('条件形（たら）'))return 'conditionalTara';if(label.includes('意向形'))return 'volitional';if(label.includes('可能形'))return 'potential';if(label.includes('受身形'))return 'passive';if(label.includes('使役形'))return 'causative';if(label.includes('命令形'))return 'imperative';if(label.includes('連体形（な）'))return 'adnominal';return ''}
function writtenForm(surface,base,form){
 if(hira(surface)===base)return form;
 if(surface==='来る'&&base==='くる'&&/^[きこく]/.test(form))return '来'+form.slice(1);
 const suffix=surface.match(/[ぁ-ゖァ-ヺー]+$/)?.[0]||'';
 // 形状詞 base with no kana suffix is a whole Sino-Japanese stem.
 if(!suffix&&form.startsWith(base))return surface+form.slice(base.length);
 if(suffix&&base.endsWith(hira(suffix))){const head=base.slice(0,-suffix.length);if(head&&form.startsWith(head))return surface.slice(0,-suffix.length)+form.slice(head.length)}
 return form; // confirmed kana reading, not guessed written form
}
function conjugationOptions(s,r,pos,kind='word',mode='double'){
 if(kind!=='word'||!['動詞','形容詞','形状詞'].includes(pos)||!r)return [];
 const reading=hira(norm(r)),word=norm(s),bases=byForm.get(reading)||[],hits=[];
 for(const base of bases){const list=paradigms.get(base)||[];if(!list.length)continue;
  const matchingPos=(entriesByReading.get(base)||[]).filter(x=>(posData.exact[norm(x)+'\t'+base]||[]).includes(pos));
  const basePos=posData.reading[base]||[];
  if(!matchingPos.length&&!basePos.includes(pos)&&basePos.length)continue;
  if(kana(word)){hits.push({base,display:base,list,matched:true});continue;}
  const candidates=matchingPos.filter(x=>!kana(x)&&norm(writtenForm(x,base,reading))===word);
  if(candidates.length){for(const x of candidates)hits.push({base,display:x,list,matched:true})}else if(!matchingPos.length||!matchingPos.some(x=>!kana(x)))hits.push({base,display:base,list,matched:false});
 }
 const matched=hits.some(x=>x.matched),results=matched?hits.filter(x=>x.matched):hits;
 return results.map(x=>({id:x.display+'|'+x.base,base:x.base,display:x.display,forms:x.list.slice().sort((a,b)=>formOrder.indexOf(a.key)-formOrder.indexOf(b.key)).map(v=>({key:v.key,label:v.key==='masu'&&pos==='動詞'?'ます形':v.label,reading:v.reading,surface:writtenForm(x.display,x.base,v.reading),romaji:(mode==='macron'?v.mac:v.aa)||fromReading(v.reading,mode)}))}));
}

async function loadLexical(){
 const response=await fetch('a5-unidic-lexical.json.gz');if(!response.ok)throw Error('一般語彙辞書を読み込めません');
 const bytes=await response.arrayBuffer();const magic=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));if(magic[0]!==31||magic[1]!==139)return JSON.parse(new TextDecoder().decode(bytes));const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return JSON.parse(await new Response(stream).text());
}
function load(){return promise??=(Promise.all([...['a5-reading-data.json','a5-pronunciations.json','a5-accent.json','a5-pos.json','a5-inflection-accent.json'].map(p=>fetch(p).then(r=>{if(!r.ok)throw Error('辞書を読み込めません');return r.json()})),loadLexical()]).then(([d,l,a,p,i,f])=>init(d,l,a,p,i,f)).catch(e=>{promise=null;throw e}))}
function lexicalRows(s){const k=norm(s);if(Object.hasOwn(supplemental,k))return [supplemental[k]];return Object.hasOwn(lexical,k)?lexical[k]:[]}
function lexicalChoice(s,suffix){
 let rows=lexicalRows(s).filter(v=>suffix||v[2].some(p=>p!=='接尾辞'&&p!=='接頭辞'));if(!rows.length)return null;
 if(rows.some(x=>x[4]===0))rows=rows.filter(x=>x[4]===0);
 const reads=[...new Set(rows.map(x=>x[0]))];if(reads.length!==1)return {ambiguous:true,readings:reads};
 const r=reads[0],prons=[...new Set(rows.map(x=>x[1]))],p=prons.length===1?prons[0]:r;
 return record(r,p,core.romaji(p,'double'),core.romaji(p,'macron'),Object.hasOwn(supplemental,norm(s))?'補足語彙（確認済み）':'UniDic（一般語彙）');
}
function choose(s,left='',right='',suffix=false){const k=norm(s),n=numberKey(k),policy=data?.resolution?.[k]||data?.resolution?.[n];let rs=[...(numeric.get(n)||[]),...(surface.get(k)||[])].filter(x=>suffix||x.scope!=='suffix');if(!rs.length&&kana(k))rs=conjug.get(hira(k))||[];
 if(!rs.length)return lexicalChoice(k,suffix);
 if(policy){let preferred=policy.preferred;for(const rule of policy.rules||[]){try{if((!rule.leftRegex||new RegExp(rule.leftRegex).test(left))&&(!rule.rightRegex||new RegExp(rule.rightRegex).test(right))){preferred=rule.reading;break}}catch{}}
 if(preferred){const hit=rs.find(v=>v.reading===hira(preferred));if(hit)return hit}
 if(policy.mode==='context')return {ambiguous:true};}
 const options=new Set(rs.map(v=>v.reading+'|'+v.aa));return options.size===1?rs[0]:{ambiguous:true};
}
function integer(n){if(!Number.isSafeInteger(n)||n<0||n>=1e8)return '';const names=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'];if(n===0)return 'れい';function four(z){let h=Math.floor(z/1000),c=Math.floor(z/100)%10,t=Math.floor(z/10)%10,u=z%10;return (h?({1:'せん',3:'さんぜん',8:'はっせん'}[h]||names[h]+'せん'):'')+(c?({1:'ひゃく',3:'さんびゃく',6:'ろっぴゃく',8:'はっぴゃく'}[c]||names[c]+'ひゃく'):'')+(t?(t===1?'じゅう':names[t]+'じゅう'):'')+names[u]}return (n>=10000?four(Math.floor(n/10000))+'まん':'')+four(n%10000)}
function numericFallback(s){let k=numberKey(s),m=k.match(/^(\d+)(?:\.(\d+))?(.*)$/);if(!m)return null;const n=Number(m[1]),r=integer(n);if(!r)return null;const dec=m[2],unit=m[3];let read=r+(dec?'てん'+[...dec].map(c=>integer(+c)).join(''):'');if(!unit)return record(read,read,null,null,'数詞規則');
 if(unit==='%')return record(read+'ぱーせんと',null,null,null,'数詞規則');
 // Safely compose only the verified regular units. Irregular unlisted forms remain manual.
 const u=units.find(x=>x[0]===unit)?.[1];if(!u)return null;
 if(dec&&['m','cm','km','g','kg','L','mL'].includes(unit))read+=u.baseReading;
 else if(/^(円|万円|枚|台|年|年間|件|時間|秒|秒間)$/.test(unit))read+=u.baseReading;
 else if(unit==='時半'){const v=choose(m[1]+'時');if(!v||v.ambiguous)return null;read=v.reading+'はん'}
 else if(unit==='人目'){const v=choose(m[1]+'人');if(!v||v.ambiguous)return null;read=v.reading+'め'}
 else return null;
 return record(read,null,null,null,'数詞規則');
}
function fromReading(r,mode='double'){const k=hira(norm(r));if(!k||!kana(k))return '';const hit=verifiedRomaji.get(k);return hit?(mode==='macron'?hit.mac:hit.aa)||core.romaji(k,mode):core.romaji(k,mode)}
function convert(s,mode='double',kind='word'){s=norm(s);if(!s)return {reading:'',romaji:'',status:''};const one=choose(s)||numericFallback(s);if(one?.ambiguous)return {reading:'',romaji:'',status:'読みを確認'};if(one)return {reading:one.reading,romaji:(mode==='macron'?one.mac:one.aa)||fromReading(one.reading,mode),status:one.source};
 if(kana(s)&&kind==='word')return {reading:hira(s),romaji:fromReading(s,mode),status:'かな変換'};
 let parts=[],pos=0,unknown=false;while(pos<s.length){const rest=s.slice(pos),c=rest[0];if(/[\s、。！？…・「」『』（）,.!?]/.test(c)){parts.push({reading:c,romaji:c,sep:true});pos++;continue}
 if(c==='中'&&/日$/.test(s.slice(0,pos))){parts.push({reading:'じゅう',romaji:mode==='macron'?'jū':'juu'});pos++;continue}
 let found=null,end=pos;for(let e=Math.min(s.length,pos+40);e>pos;e--){const t=s.slice(pos,e);if(/[\s、。！？…「」『』]/.test(t))continue;const v=choose(t,s.slice(0,pos),s.slice(e),pos>0)||numericFallback(t);if(v){found=v;end=e;break}}
 if(found?.ambiguous){unknown=true;break}
 if(found){let t=s.slice(pos,end);const particle=kind!=='word'&&pos>0&&['は','へ','を'].includes(t);parts.push({reading:found.reading,romaji:particle?({は:'wa',へ:'e',を:'o'}[t]):(mode==='macron'?found.mac:found.aa)||fromReading(found.reading,mode)});pos=end;continue}
 if(kind!=='word'&&pos>0&&['は','へ','を'].includes(c)){parts.push({reading:c,romaji:({は:'wa',へ:'e',を:'o'}[c])});pos++;continue}
 if(/[ぁ-ゖァ-ヺー]/.test(c)){let t=rest.match(/^[ぁ-ゖァ-ヺー]+/)[0];parts.push({reading:hira(t),romaji:fromReading(t,mode)});pos+=t.length;continue}
 unknown=true;break}
 if(unknown)return {reading:'',romaji:'',status:'読みを入力'};
 return {reading:parts.map(x=>x.reading).join(''),romaji:parts.map(x=>x.romaji).join(kind==='word'?'':' ').replace(/\s+([、。！？,.!?])/g,'$1').replace(/\s+/g,' ').trim(),status:'読みの候補・確認'};
}
function accents(s,r,kind='word',pos='',picked=null){if(kind!=='word'||!r)return {values:[],source:''};const k=hira(norm(r)),exact=accentData.exact[norm(s)+'\t'+k];
 const ps=pos?[pos]:partsOfSpeech(s,r,kind).values;
 const hits=[];for(const p of ps){const options=picked?[picked]:conjugationOptions(s,r,p,kind);for(const opt of options){const key=opt.display+'\t'+opt.base+'\t'+p+'\t'+k;let v=inflectionAccent[key]||[];if(!v.length&&kana(opt.display))v=inflectionByReading.get(opt.base+'\t'+p+'\t'+k)||[];if(v.length)hits.push(...v)}}
 if(hits.length)return {values:[...new Set(hits)].sort((a,b)=>a-b),source:k===picked?.base?'UniDic':'UniDic（活用・結合規則）'};
 if(exact?.length)return {values:exact,source:'UniDic'};
 const general=[...new Set(lexicalRows(s).filter(v=>v[0]===k).flatMap(v=>v[3]))].sort((a,b)=>a-b);if(general.length)return {values:general,source:'UniDic（一般語彙）'};
 if(k.endsWith('ます')&&(data?.conjugations||[]).some(x=>x[0]===k&&x[1].includes('（ます形／丁寧）'))&&ps.includes('動詞'))return {values:[Math.max(1,[...k.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length-1)],source:'UniDic（ます結合規則）'};
 if(kana(norm(s))&&accentData.reading[k]?.length)return {values:accentData.reading[k],source:'UniDic（読み一致）'};
 return {values:[],source:''};
}
function partsOfSpeech(s,r,kind='word'){
 if(kind!=='word')return {values:[],source:'品詞判定対象外'};
 if(!r)return {values:[],source:''};
 const k=hira(norm(r)),word=norm(s),exact=posData.exact[word+'\t'+k];
 if(exact?.length)return {values:exact,source:'UniDic'};
 const general=[...new Set(lexicalRows(word).filter(v=>v[0]===k).flatMap(v=>v[2]))].sort();if(general.length)return {values:general,source:Object.hasOwn(supplemental,word)?'補足語彙（確認済み）':'UniDic（一般語彙）'};
 if(k.endsWith('ます')&&(data?.conjugations||[]).some(x=>x[0]===k&&x[1].includes('（ます形／丁寧）')))return {values:['動詞'],source:'活用辞書'};
 if(numeric.has(numberKey(word)))return {values:['名詞'],source:'数詞・助数詞辞書'};
 const variants=(data?.conjugations||[]).find(x=>x[0]===k&&x[5]!=='要確認');
 if(variants){const possible=new Set();for(const base of variants[1].split(' / ')){for(const v of posData.reading[hira(base.split('（')[0])]||[])if(['動詞','形容詞','形状詞'].includes(v))possible.add(v)}if(possible.size)return {values:[...possible].sort(),source:'活用辞書（基本形）'}}
 if(kana(word)&&posData.reading[k]?.length)return {values:posData.reading[k],source:'UniDic（読み一致）'};
 return {values:[],source:''};
}
function predicateInfo(s,r,pos,picked=null,ambiguous=false,kind='word'){
 const empty={types:[],groups:[],accentSource:'',groupSource:'',base:'',baseReading:''};
 if(kind!=='word'||!r||!['動詞','形容詞','形状詞'].includes(pos)||ambiguous)return empty;
 const word=norm(picked?.display||s),reading=hira(norm(picked?.base||r));
 const exactKey=word+'\t'+reading, key=exactKey+'\t'+pos;
 let values=accentData.predicateExact?.[key]||[],source=values.length?'UniDic（基本形）':'';
 if(!values.length&&kana(word)){values=accentData.predicateReading?.[reading+'\t'+pos]||[];if(values.length)source='UniDic（基本形・読み一致）'}
 let groups=pos==='動詞'?accentData.groupExact?.[exactKey]||[]:[],groupSource=groups.length?'UniDic（活用型）':'';
 if(pos==='動詞'&&!groups.length&&kana(word)){groups=accentData.groupReading?.[reading]||[];if(groups.length)groupSource='UniDic（読み一致）'}
 const types=[...new Set(values.map(x=>x===0?'無核型':'有核型'))].sort((a,b)=>a==='無核型'?-1:1);
 return {types,groups,accentSource:source,groupSource,base:word,baseReading:reading};
}
window.A5Reading={load,init,convert,fromReading,accents,partsOfSpeech,conjugationOptions,predicateInfo,formNames,formOrder};
})();
