/* Shared kana-to-romaji engine. A-5 adaptation of the esaKITs reviewed dictionary. */
(()=>{
const core=window.A5RomajiCore, norm=s=>String(s??'').normalize('NFKC').trim(), kana=s=>/^[ぁ-ゖァ-ヺー\s、。！？…・「」『』（）,.!?]+$/.test(s), hira=core.hira;
let lexical={};
const supplemental={'皮膚科':['ひふか','ひふか',['名詞'],[],0],'寿司':['すし','すし',['名詞'],[],0]};
let inflectionAccent={}, inflectionByReading=new Map();
let data, promise, accentData={exact:{},reading:{}}, posData={exact:{},reading:{}}, surface=new Map(), numeric=new Map(), conjug=new Map(), units=[], reviewed={}, verifiedRomaji=new Map(), paradigms=new Map(), byForm=new Map(), entriesByReading=new Map();
const put=(m,k,v)=>{if(k){let a=m.get(k);if(!a)m.set(k,a=[]);if(!a.some(x=>x.reading===v.reading&&x.aa===v.aa&&x.scope===v.scope))a.push(v)}};
function digits(s){const char={'〇':0,'零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};return s.replace(/[〇零一二三四五六七八九十百千万]+/g,w=>{if(!/[十百千万]/.test(w))return [...w].map(c=>char[c]).join('');let total=0,block=0,n=0;for(const c of w){if(c in char)n=char[c];else if(c==='万'){total+=(block+n||1)*10000;block=n=0}else{block+=(n||1)*({'十':10,'百':100,'千':1000}[c]||0);n=0}}return String(total+block+n)})}
const numberKey=s=>digits(norm(s));
function record(reading,pron,aa,mac,source,scope='word'){return {reading:hira(reading),pron:hira(pron||reading),aa,mac,source,scope}}
function init(d,lex,acc={exact:{},reading:{}},pos={exact:{},reading:{}},inf={},full={}){lexical=full;inflectionAccent=inf;for(const [key,values] of Object.entries(inf)){const [,base,pos,r]=key.split('\t'),k=base+'\t'+pos+'\t'+r;inflectionByReading.set(k,[...new Set([...(inflectionByReading.get(k)||[]),...values])].sort((a,b)=>a-b))}data=d;accentData=acc;posData=pos;let byKana=new Map();for(const [s,r,scope,p,a,m] of d.entries){const v=record(r,p,a,m,'語彙辞書',scope);put(surface,norm(s),v);put(byKana,hira(r),v);if(scope==='word'){const list=entriesByReading.get(hira(r))||[];if(!list.includes(s))list.push(s);entriesByReading.set(hira(r),list)}}
 for(const [k,b,p,a,m,status] of d.conjugations){let v=record(k,p,a,m,'活用辞書');put(conjug,hira(k),v);if(status!=='要確認'){put(byKana,hira(k),v);for(const spec of b.split(' / ')){const at=spec.indexOf('（');if(at<0)continue;const base=hira(spec.slice(0,at)),label=spec.slice(at+1,-1),key=formKey(label);if(!key)continue;const list=paradigms.get(base)||[];if(!list.some(x=>x.key===key&&x.reading===hira(k)))list.push({...v,key,label:formNames[key]||label});paradigms.set(base,list);const bs=byForm.get(hira(k))||[];if(!bs.includes(base))bs.push(base);byForm.set(hira(k),bs)}}}
 // Both dictionary readings of 良い share the attested よ- inflections.
 const ii=paradigms.get('いい');
 if(ii&&barePos('良い','よい').includes('形容詞')){
  const y=ii.map(f=>{const reading=f.reading==='いい'?'よい':f.reading==='いいです'?'よいです':f.reading;return reading===f.reading?f:{...f,reading,pron:reading,aa:'',mac:''}});
  paradigms.set('よい',y);
  for(const f of y){const bs=byForm.get(f.reading)||[];if(!bs.includes('よい'))bs.push('よい');byForm.set(f.reading,bs)}
  for(const r of ['いい','よい'])if(barePos('良い',r).includes('形容詞'))entriesByReading.set(r,[...new Set([...(entriesByReading.get(r)||[]),'良い'])]);
 }
 // Generate written forms from the appropriate verified paradigm, never
 // the union of homophonous godan/ichidan entries.
 for(const [base,list] of paradigms)for(const display of entriesByReading.get(base)||[]){
  if(!/[\u3400-\u9fff]/.test(display))continue;
  const filtered=filterRuParadigm({base,display,list},'動詞');
  for(const f of filtered){const w=writtenForm(display,base,f.reading);if(/[\u3400-\u9fff]/.test(w))put(surface,norm(w),record(f.reading,f.pron,f.aa,f.mac,'活用辞書'))}
 }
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
 if(surface==='良い'&&['いい','よい'].includes(base)&&/^[いよ]/.test(form))return '良'+form.slice(1);
 if(surface==='来る'&&base==='くる'&&/^[きこく]/.test(form))return '来'+form.slice(1);
 const suffix=surface.match(/[ぁ-ゖァ-ヺー]+$/)?.[0]||'';
 // 形状詞 base with no kana suffix is a whole Sino-Japanese stem.
 if(!suffix&&form.startsWith(base))return surface+form.slice(base.length);
 if(suffix&&base.endsWith(hira(suffix))){const head=base.slice(0,-suffix.length);if(head&&form.startsWith(head))return surface.slice(0,-suffix.length)+form.slice(head.length)}
 return form; // confirmed kana reading, not guessed written form
}
function filterRuParadigm(x,pos){
 if(pos!=='動詞'||!x.base.endsWith('る'))return x.list;
 const stem=x.base.slice(0,-1),groups=accentData.groupExact?.[norm(x.display)+'\t'+x.base]|| (kana(x.display)?accentData.groupReading?.[x.base]:[])||[];
 if(groups.length!==1||!['I','II'].includes(groups[0]))return x.list;
 const expected=stem+(groups[0]==='I'?'ります':'ます'),other=stem+(groups[0]==='I'?'ます':'ります');
 if(!x.list.some(f=>f.key==='masu'&&f.reading===other))return x.list;
 if(!x.list.some(f=>f.key==='masu'&&f.reading===expected))return [];
 const rules=groups[0]==='I'?{dictionary:['る'],masu:['ります'],te:['って'],nai:['らない'],ta:['った'],renyou:['り'],negativePast:['らなかった'],politePast:['りました'],politeNegative:['りません'],politeNegativePast:['りませんでした'],conditionalBa:['れば'],conditionalTara:['ったら'],volitional:['ろう'],potential:['れる'],passive:['られる'],causative:['らせる'],imperative:['れ']}:{dictionary:['る'],masu:['ます'],te:['て'],nai:['ない'],ta:['た'],renyou:[''],negativePast:['なかった'],politePast:['ました'],politeNegative:['ません'],politeNegativePast:['ませんでした'],conditionalBa:['れば'],conditionalTara:['たら'],volitional:['よう'],potential:['られる','れる'],passive:['られる'],causative:['させる'],imperative:['ろ','よ']};
 return x.list.filter(f=>!Object.hasOwn(rules,f.key)||rules[f.key].some(s=>stem+s===f.reading));
}
// UniDic manual: mora counts, C1–C5 (right-hand lexical connection type).
const moraCount=r=>[...hira(r).replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length;
const unique=a=>[...new Set(a)].sort((a,b)=>a-b);
function compoundCandidates(word,reading='',depth=0){
 if(depth>3||!/[一-龯々]/.test(word)||word.length<2||word.length>24)return [];
 const out=[];
 for(let i=1;i<word.length;i++){
  const left=word.slice(0,i),right=word.slice(i);
  let ls=(lexical[left]||[]).filter(v=>v[4]===0&&v[2].includes('名詞')&&v[5]?.some(x=>x[0]==='名詞')&&v[3].length).map(v=>({reading:v[0],values:v[3]}));
  if(!ls.length)ls=compoundCandidates(left,'',depth+1);
  let rs=(lexical[right]||[]).filter(v=>v[4]===0&&v[5]?.length);
  for(const l of ls)for(const rv of rs){
   const combined=l.reading+rv[0];if(reading&&combined!==reading)continue;
   const rules=rv[5].filter(x=>x[0]==='接尾辞');const applicable=rules.length?rules:rv[5].filter(x=>x[0]==='名詞');
   for(const [,rule,aa] of applicable){
    const n=moraCount(l.reading),values=window.A5Morph?unique(l.values.flatMap(a=>(aa.length?aa:[null]).map(b=>window.A5Morph.combine(a,rule,n,b))).filter(v=>v!=null)):rule==='C1'?aa.map(a=>n+a):rule==='C2'?[n+1]:rule==='C3'?[n]:rule==='C4'?[0]:rule==='C5'?l.values:[];
    if(values.length)out.push({reading:combined,values,rule});
   }
  }
 }
 return out;
}
function compoundAccent(word,reading){const hits=compoundCandidates(word,reading);return hits.length?{values:unique(hits.flatMap(x=>x.values)),source:'UniDic（複合名詞 '+[...new Set(hits.map(x=>x.rule))].join('/')+'・算出候補）'}:null}
// The lexical accent (when supplied for the full word) always takes
// precedence. For a new compound, use reading-aligned UniDic morphemes;
// the C/P rules calculate one phrase, not arbitrary syntactic boundaries.
// A prefix inside a compound may head the right constituent (Kubozono):
// [noun] [prefix + noun]. This is a structural candidate, not a parser of
// dependency or semantic relations. Other divisions require the teacher.
function nominalUnit(word,reading){
 const M=window.A5Morph;
 if(!M||!word||!reading)return null;
 const evidence=M.nominalStem(word,reading);
 if(!['noun','sahen','compound'].includes(evidence))return null;
 const known=accentData.exact[word+'\t'+reading]||[];
 if(known.length&&barePos(word,reading).includes('名詞'))return {surface:word,reading,values:known,lexical:true,prefixed:false,predicate:M.nominalRoles(word,reading).predicate};
 if(evidence!=='compound'){
  const values=M.nominalAccents(word,reading);
  return {surface:word,reading,values,lexical:true,prefixed:false,predicate:M.nominalRoles(word,reading).predicate};
 }
 const pre=M.nominalPrefixes(word,reading);
 if(pre.length&&new Set(pre.map(v=>v.surface+'|'+v.reading)).size===1){
  return {surface:word,reading,values:unique(pre.flatMap(v=>v.values)),lexical:false,prefixed:true,exclusivePrefix:pre.every(v=>v.exclusive)};
 }
 const m=M.analyze(word,reading);
 if(!m||!m.positions.includes('名詞')||!m.trace?.length||m.trace.some(t=>!['名詞','接頭辞','接尾辞'].includes(t.pos)))return null;
 return {surface:word,reading,values:m.values||[],lexical:false,prefixed:false,exclusivePrefix:false};
}
function compoundAlignment(word,reading){
 const M=window.A5Morph;
 if(!M||!word||!reading||word.length>40||!/^[ぁ-ゖァ-ヺー一-龯々]+$/.test(word)||!/^[ぁ-ゖー]+$/.test(reading))return null;
 const steps=M.nominalMorphemes(word,reading);
 if(!steps?.length)return null;
 let wi=0,ri=0,n=0;const boundaries=[{w:0,r:0,n:0}];
 for(const t of steps){
  if(wi===word.length&&ri===reading.length)break;
  if(!['名詞','接頭辞','接尾辞'].includes(t.pos)||!word.startsWith(t.surface,wi)||!reading.startsWith(t.reading,ri))return null;
  wi+=t.surface.length;ri+=t.reading.length;n+=moraCount(t.reading);
  if(moraCount(reading.slice(0,ri))!==n)return null;
  if(/[ゃゅょぁぃぅぇぉゎ]/.test(reading[ri]||''))return null;
  boundaries.push({w:wi,r:ri,n});
 }
 if(wi!==word.length||ri!==reading.length||boundaries.length<3)return null;
 // Protect previously verified word spans such as 日本語 and 留学生.
 // A lexical word's internal short-unit boundaries are not suggestions.
 const protectedN=new Set();
 for(let i=0;i<boundaries.length-2;i++)for(let j=i+2;j<boundaries.length;j++){
  const a=boundaries[i],b=boundaries[j],w=word.slice(a.w,b.w),r=reading.slice(a.r,b.r);
  if(i===0&&j===boundaries.length-1)continue;
  if((surface.get(w)||[]).some(v=>v.scope==='word'&&v.reading===r))
   for(let k=i+1;k<j;k++)protectedN.add(boundaries[k].n);
 }
 return boundaries.filter(p=>!protectedN.has(p.n));
}
function compoundPartition(word,reading,alignment,breaks){
 const points=[0,...breaks,moraCount(reading)].map(n=>alignment.find(p=>p.n===n));
 if(points.some(p=>!p)||points.some((p,i)=>i&&p.n<=points[i-1].n))return null;
 const units=[];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],unit=nominalUnit(word.slice(a.w,b.w),reading.slice(a.r,b.r));
  if(!unit)return null;
  const previous=alignment.findLast(p=>p.n<b.n);
  if(previous&&previous.n>=a.n){
   const roles=window.A5Morph.nominalRoles(word.slice(previous.w,b.w),reading.slice(previous.r,b.r));
   if(roles.prefix&&!roles.other)return null;
  }
  if(i>1&&!unit.lexical&&!unit.prefixed){
   const next=alignment.find(p=>p.n>a.n);
   if(next&&window.A5Morph.nominalRoles(word.slice(a.w,next.w),reading.slice(a.r,next.r)).suffix)return null;
  }
  units.push({...unit,start:a.n+1,end:b.n});
 }
 return {units,phrases:units.map(u=>({start:u.start,end:u.end,drop:u.values.length===1?u.values[0]:null})),label:units.map(u=>u.surface).join('｜')};
}
function compoundPhraseOptions(s,r,breaks=null){
 const word=norm(s),reading=hira(norm(r)),alignment=compoundAlignment(word,reading);
 if(!alignment)return [];
 if(Array.isArray(breaks)){
  if(!breaks.length)return [];
  const p=compoundPartition(word,reading,alignment,breaks);return p?[p]:[];
 }
 return alignment.slice(1,-1).map(p=>compoundPartition(word,reading,alignment,[p.n])).filter(p=>p&&p.units.every(u=>u.values.length)).slice(0,12);
}
function compoundSingleOption(s,r){
 const word=norm(s),reading=hira(norm(r)),unit=nominalUnit(word,reading);
 if(!unit||!unit.values.length)return null;
 return {units:[unit],phrases:[{start:1,end:moraCount(reading),drop:unit.values.length===1?unit.values[0]:null}],label:word};
}
function rightBranchCompound(word,reading){
 // Do not override a dictionary headword. A surface substring with both
 // prefix and suffix readings (e.g. 生) is NOT evidence of right branching.
 // Also, predicate-capable nouns may participate in a case relation rather
 // than an ordinary modifier-head compound; without semantics, do not guess.
 if(lexicalRows(word).some(v=>v[0]===reading&&v[2].includes('名詞'))||['noun','sahen'].includes(window.A5Morph?.nominalStem(word,reading)))return null;
 const partitions=compoundPhraseOptions(word,reading);
 const choices=partitions.filter(p=>p.units[0].lexical&&p.units[1].prefixed);
 if(choices.length===1&&choices[0].units[1].exclusivePrefix&&choices[0].phrases.every(p=>p.drop!==null)){
  const {phrases}=choices[0],v=phrases.filter(p=>p.drop>0).map(p=>p.start+p.drop-1).at(-1)||0;
  return {values:[v],preferred:v,phrases,source:'UniDic（接頭辞を含む複合名詞・アクセント句の算出候補）'};
 }
 if(choices.length||partitions.some(p=>p.units[1].lexical&&p.units[1].predicate)){
  return {values:[],source:'複合名詞（アクセント句の区切り候補を確認）'};
 }
 return null;
}
function barePos(word,r){return [...new Set([...(posData.exact[word+'\t'+r]||[]),...lexicalRows(word).filter(v=>v[0]===r).flatMap(v=>v[2])])]}
function baseAccent(word,r,pos){return inflectionAccent[word+'\t'+r+'\t'+pos+'\t'+r]||accentData.predicateExact?.[word+'\t'+r+'\t'+pos]||unique(lexicalRows(word).filter(v=>v[0]===r&&v[2].includes(pos)).flatMap(v=>v[3]));}
const naEndings={dictionary:'',masu:'です',te:'で',nai:'じゃない',ta:'だった',negativePast:'じゃなかった',politePast:'でした',politeNegative:'じゃありません',politeNegativePast:'じゃありませんでした',conditionalBa:'なら',conditionalTara:'だったら',adnominal:'な',renyou:'に'};
function nominalTail(s){
 const m=norm(s).match(/^(.*?)(じゃありませんでした|ではありませんでした|じゃなかったです|ではなかったです|じゃありません|ではありません|じゃないです|ではないです|じゃなかった|ではなかった|じゃない|ではない|だったら|でした|だった|です|なら|だ|な|で|に)$/);
 if(!m||!m[1]||lexicalRows(s).some(v=>v[2].some(p=>['名詞','動詞','形容詞','形状詞'].includes(p))))return null;const hit=choose(m[1]);if(!hit||hit.ambiguous)return null;
 const ps=barePos(m[1],hit.reading),pos=ps.includes('形状詞')?'形状詞':ps.includes('名詞')?'名詞':'';
 return pos?{base:m[1],baseReading:hit.reading,reading:hit.reading+m[2],pos,suffix:m[2]}:null;
}
function nominalAccent(base,r,suffix,pos){
 const aa=baseAccent(base,r,pos);if(!aa.length)return null;const n=moraCount(r),len=moraCount(suffix);
 // F1: だ/で/な/に; F2@1: です/でし; M2@1: だっ/なら.
 // Negative compounds are pedagogical single-accent-phrase candidates.
 let vals;if(!suffix||['だ','で','な','に'].includes(suffix))vals=aa;
 else if(['です','でした','だった','だったら','なら'].includes(suffix))vals=aa.map(a=>a||n+1);
 else if(/ありません/.test(suffix))vals=[n+len-(suffix.endsWith('でした')?4:1)];
 else if(/ない|なかった/.test(suffix)){const boundary=n+(suffix.startsWith('では')?2:1);vals=aa.map(a=>a||boundary); }
 else return null;
 return {values:unique(vals.filter(a=>a>=0&&a<=n+len)),source:/ない|なかった|ありません/.test(suffix)?'結合規則・単一アクセント句の候補':'UniDic＋助動詞結合規則'};
}
function adjectiveExtra(base,r,full){
 const aa=baseAccent(base,r,'形容詞');if(!aa.length)return null;
 const stem=r==='いい'?'よ':r.slice(0,-1);if(!full.startsWith(stem))return null;const suffix=full.slice(stem.length),n=moraCount(stem),total=moraCount(full);
 let values;
 if(/^くありません(?:でした)?$/.test(suffix))values=[total-(suffix.endsWith('でした')?4:1)];
 else if(suffix==='くない'||suffix==='くないです')values=aa.map(a=>a?Math.max(1,a):suffix.endsWith('です')?n+2:0);
 else if(suffix==='くなかった'||suffix==='くなかったです')values=aa.map(a=>a?Math.max(1,a-1):n+2);
 else if(suffix==='くて'||suffix==='かった'||suffix==='ければ'||suffix==='かったら')values=aa.map(a=>a?Math.max(1,a-1):suffix==='くて'?n: n+1);
 else if(suffix==='かったです')values=aa.map(a=>a?Math.max(1,a-1):n+1);
 else return null;
 return {values:unique(values.filter(a=>a>=0&&a<=total)),source:'活用・結合規則（算出候補）'};
}
// Explicit alternate polite negative forms of verified adjectives.
function adjectiveNegative(s){
 const word=norm(s),m=word.match(/^(.*?)(くありませんでした|くありません|くなかったです|くないです|くなかった|くない|じゃありませんでした|ではありませんでした|じゃなかったです|ではなかったです|じゃありません|ではありません|じゃないです|ではないです|じゃなかった|ではなかった|じゃない|ではない)$/);
 if(!m||!m[1])return null;
 const suffix=m[2],pos=suffix.startsWith('く')?'形容詞':'形状詞',base=m[1]+(pos==='形容詞'?'い':'');
 const hit=base==='良い'&&barePos(base,'よい').includes(pos)?{reading:'よい'}:choose(base);if(!hit||hit.ambiguous||!barePos(base,hit.reading).includes(pos))return null;
 const reading=(pos==='形容詞'?hit.reading.slice(0,-1):hit.reading)+suffix;
 return {base,baseReading:hit.reading,reading,pos,suffix};
}
// Preserve lexical sahen evidence, but also accept deliberately entered
// productive noun + suru expressions (e.g. a prefixed noun or loanword).
// Morphological conjugation is not a claim that the expression is a
// dictionary headword, nor that its accent or meaning has been verified.
function sahenCompound(word,reading){
 if(!window.A5Morph?.sahenNoun)return null;
 const w=norm(word),r=hira(norm(reading)),template=paradigms.get('する')||[],matches=[];
 for(const f of template){
  if(!f.reading||!r.endsWith(f.reading)||!hira(w).endsWith(f.reading))continue;
  const stem=w.slice(0,-f.reading.length),stemReading=r.slice(0,-f.reading.length);
  if(!stem||!stemReading||/[\s、。！？…「」『』,.!?]/.test(stem))continue;
  if(window.A5Morph.lemmaProfiles(stem+'する',stemReading+'する').some(v=>v.group==='III'))continue;
  const m=window.A5Morph.nominalStem?.(stem,stemReading)||'';
  const ps=barePos(stem,stemReading);
  let type=m==='sahen'?'sahen':m==='noun'||ps.includes('名詞')?'noun':
    m==='compound'&&!ps.length?'compound':'';
  // New katakana terms may not be in UniDic; honor the surface the user
  // entered without inventing a dictionary entry. No fallback for known
  // non-nominal words or unrecognized kanji readings.
  if(!type&&!m&&!ps.length&&/^[ァ-ヶー]{2,}$/.test(stem)&&hira(stem)===stemReading)type='loanword';
  if(type==='compound'&&window.A5Morph.predicateChain?.(stem,stemReading))continue;
  if(!type)continue;
  const c={stem,stemReading,base:stemReading+'する',display:stem+'する',template,type,productive:type!=='sahen'};
  if(type==='sahen')return c;
  matches.push({...c,tail:f.reading});
 }
 // An independently attested lexical form takes precedence over speculative
 // segmentation: e.g. 貸し is not 貸 + し, 走ります is not 走り + します.
 if(window.A5Morph.predicateTokens(w,r).length||barePos(w,r).length)return null;
 // Choose the longest recognized する form, retaining the full nominal stem.
 return matches.sort((a,b)=>b.tail.length-a.tail.length)[0]||null;
}
function sahenOption(c,mode){
 const reviewed=c.productive?null:paradigms.get(c.base);
 const forms=(reviewed||c.template.map(f=>({...f,reading:c.stemReading+f.reading,aa:'',mac:''}))).filter(f=>f.reading.startsWith(c.stemReading));
 return {id:c.display+'|'+c.base,base:c.base,display:c.display,sahen:true,productive:c.productive,forms:forms.slice().sort((a,b)=>formOrder.indexOf(a.key)-formOrder.indexOf(b.key)).map(f=>({key:f.key,label:f.key==='masu'?'ます形':f.label,reading:f.reading,surface:c.stem+f.reading.slice(c.stemReading.length),romaji:(mode==='macron'?f.mac:f.aa)||fromReading(f.reading,mode)}))};
}
// Productive paradigms based on the exact UniDic dictionary form and cType.
// Each lexical stem must also exist in UniDic with the applicable cForm.
// No pitch rule is inferred from spelling. Curated paradigms take precedence.
const regularSpecs=[];
function addSpec(pos,type,baseTail,key,stemTail,ending,stemForm){regularSpecs.push({pos,type,baseTail,key,stemTail,ending,stemForm,tail:stemTail+ending})}
const godanRows=[
 ['う','五段-ワア行','わ','い','え','お'],['く','五段-カ行','か','き','け','こ'],['ぐ','五段-ガ行','が','ぎ','げ','ご'],
 ['す','五段-サ行','さ','し','せ','そ'],['つ','五段-タ行','た','ち','て','と'],['ぬ','五段-ナ行','な','に','ね','の'],
 ['ぶ','五段-バ行','ば','び','べ','ぼ'],['む','五段-マ行','ま','み','め','も'],['る','五段-ラ行','ら','り','れ','ろ']
];
const politeEndings=[['masu','ます'],['politePast','ました'],['politeNegative','ません'],['politeNegativePast','ませんでした']];
for(const [u,type,a,i,e,o] of godanRows){
 const add=(key,stem,end,form)=>addSpec('動詞',type,u,key,stem,end,form);
 add('dictionary',u,'','終止形-一般');
 for(const [key,end] of politeEndings){add(key,i,end,'連用形-一般');if(u==='る')add(key,'い',end,'連用形-イ音便')}
 add('renyou',i,'','連用形-一般');
 for(const [key,end] of [['nai','ない'],['negativePast','なかった'],['passive','れる'],['causative','せる']])add(key,a,end,'未然形-一般');
 add('conditionalBa',e,'ば','仮定形-一般');add('imperative',e,'','命令形');add('volitional',o,'う','意志推量形');
 // If the dictionary confirms the potential stem itself, include it.
 add('potential',e,'る','仮定形-一般');
 const voiced=['ぐ','ぬ','ぶ','む'].includes(u);
 for(const [stem,form] of [['っ','連用形-促音便'],['い','連用形-イ音便'],['ん','連用形-撥音便'],['う','連用形-ウ音便'],['し','連用形-一般']]){
  // Godan /s/ takes its regular -shi- stem. For other rows, only
  // dictionary-listed phonological alternants are allowed.
  const allowed={う:['っ','う'],く:['い','っ'],ぐ:['い'],す:['し'],つ:['っ'],ぬ:['ん'],ぶ:['ん'],む:['ん'],る:['っ']};
  if(!allowed[u].includes(stem))continue;
  for(const [key,end] of [['te',voiced?'で':'て'],['ta',voiced?'だ':'た'],['conditionalTara',voiced?'だら':'たら']])add(key,stem,end,form);
 }
}
for(const type of ['一段']){
 const add=(key,stem,end,form)=>addSpec('動詞',type,'る',key,stem,end,form);
 add('dictionary','る','','終止形-一般');
 for(const [key,end] of [...politeEndings,['renyou',''],['te','て'],['ta','た'],['conditionalTara','たら']])add(key,'',end,'連用形-一般');
 for(const [key,end] of [['nai','ない'],['negativePast','なかった'],['potential','られる'],['passive','られる'],['causative','させる']])add(key,'',end,'未然形-一般');
 add('conditionalBa','れ','ば','仮定形-一般');add('volitional','よ','う','意志推量形');add('imperative','ろ','','命令形');add('imperative','よ','','命令形');
}
{
 const add=(key,stem,end,form)=>addSpec('形容詞','形容詞','い',key,stem,end,form);
 add('dictionary','い','','終止形-一般');add('masu','い','です','終止形-一般');
 for(const [key,end] of [['renyou',''],['te','て'],['nai','ない'],['negativePast','なかった'],['politeNegative','ないです'],['politeNegativePast','なかったです'],['iKuArimasen','ありません'],['iKuArimasenDeshita','ありませんでした']])add(key,'く',end,'連用形-一般');
 for(const [key,end] of [['ta','た'],['politePast','たです'],['conditionalTara','たら']])add(key,'かっ',end,'連用形-促音便');
 add('conditionalBa','けれ','ば','仮定形-一般');
}
// Lexical irregular verbs not in the reviewed table: only dictionary-attested stems.
for(const [u,stem,a,e,cond,vol,imper] of [['する','し','さ','せ','すれ','しよ','しろ'],['ずる','じ','ざ','ぜ','ずれ','じよ','じろ'],['くる','き','こ','こ','くれ','こよ','こい']]){
 const type=u==='くる'?'カ行変格':'サ行変格',add=(key,st,end,form)=>addSpec('動詞',type,u,key,st,end,form);
 add('dictionary',u,'','終止形-一般');
 for(const [key,end] of [...politeEndings,['renyou',''],['te','て'],['ta','た'],['conditionalTara','たら']])add(key,stem,end,'連用形-一般');
 for(const [key,end] of [['nai','ない'],['negativePast','なかった']])add(key,u==='くる'?a:stem,end,'未然形-一般');
 add('conditionalBa',cond,'ば','仮定形-一般');add('volitional',vol,'う','意志推量形');add('imperative',imper,'','命令形');
 if(u!=='くる'){add('imperative',e+'よ','','命令形');add('passive',a,'れる','未然形-サ');add('causative',a,'せる','未然形-サ')}
 else{add('passive',a,'られる','未然形-一般');add('potential',a,'られる','未然形-一般');add('causative',a,'させる','未然形-一般')}
}
function specMatches(s,t){return s.pos===t.pos&&(s.type===t.type||s.type==='一段'&&/^[上下]一段/.test(t.type))}
function exactLemmas(w,r,pos){
 const result=new Map();for(const t of (window.A5Morph?.predicateTokens(w,r)||[]).filter(t=>t.pos===pos&&['終止形-一般','連体形-一般'].includes(t.form))){
  const prev=result.get(t.type);result.set(t.type,{...t,values:unique([...(prev?.values||[]),...t.values])})
 }return [...result.values()]
}
function genericParadigm(w,r,t,mode){
 const specs=regularSpecs.filter(spec=>specMatches(spec,t)&&r.endsWith(spec.baseTail)&&hira(w).endsWith(spec.baseTail));
 if(!specs.length)return null;
 // いい has the reviewed よ- stem; do not apply the regular -i adjective rule.
 if(t.pos==='形容詞'&&r==='いい')return null;
 const end=specs[0].baseTail,ws=w.slice(0,-end.length),rs=r.slice(0,-end.length),forms=[];
 for(const f of specs){
  const stem=ws+f.stemTail,stemReading=rs+f.stemTail;
  // Honorific -aru predicates with an attested i-onbin use it before -masu.
  if(t.type==='五段-ラ行'&&f.stemTail==='り'&&politeEndings.some(([key])=>key===f.key)&&window.A5Morph.predicateTokens(ws+'い',rs+'い').some(v=>v.type===t.type&&v.pos===t.pos&&v.form==='連用形-イ音便'))continue;
  if(!window.A5Morph.predicateTokens(stem,stemReading).some(v=>v.type===t.type&&v.pos===t.pos&&(v.form===f.stemForm||f.key==='dictionary'&&v.form==='連体形-一般')))continue;
  // Check lexicalized onbin exceptions rather than producing every theoretical form.
  const surface=stem+f.ending,reading=stemReading+f.ending;
  if(!forms.some(v=>v.key===f.key&&v.reading===reading)){
   const labels={iKuArimasen:'丁寧否定（ありません）',iKuArimasenDeshita:'丁寧否定過去（ありませんでした）'};
   forms.push({key:f.key,label:f.key==='masu'&&t.pos==='動詞'?'ます形':formNames[f.key]||labels[f.key],reading,surface,romaji:fromReading(reading,mode)});
  }
 }
 // Exclude an unproductive paradigm that has no verified inflected forms.
 if(forms.length<2)return null;
 const group=t.pos==='動詞'?(/五段/.test(t.type)?'I':/一段/.test(t.type)?'II':'III'):'';
 return {id:w+'|'+r+'|'+t.type,base:r,display:w,group,baseValues:t.values,generated:true,forms:forms.sort((a,b)=>(formOrder.includes(a.key)?formOrder.indexOf(a.key):99)-(formOrder.includes(b.key)?formOrder.indexOf(b.key):99))};
}
function genericOptions(w,r,pos,mode){
 if(!window.A5Morph?.predicateTokens||!['動詞','形容詞'].includes(pos))return [];
 const candidates=new Map();
 const add=(word,read)=>{
  for(const t of exactLemmas(word,read,pos)){
   const key=word+'|'+read+'|'+t.type;
   if(candidates.has(key))continue;
   const o=genericParadigm(word,read,t,mode);
   if(o?.forms.some(f=>f.surface===w&&f.reading===r))candidates.set(key,o);
  }
 };
 add(w,r);
 // Inverse lookup uses the same suffixes as generation and then verifies
 // the reconstructed dictionary form and original input against UniDic.
 for(const f of regularSpecs){
  if(f.pos!==pos||f.key==='dictionary'||!r.endsWith(f.tail)||!hira(w).endsWith(f.tail))continue;
  const word=(f.tail?w.slice(0,-f.tail.length):w)+f.baseTail,read=(f.tail?r.slice(0,-f.tail.length):r)+f.baseTail;
  if(word!==w||read!==r)add(word,read);
 }
 const out=[...candidates.values()];
 // On an exact dictionary-form input, prioritize the corresponding lemma.
 return out.sort((a,b)=>Number(b.display===w&&b.base===r)-Number(a.display===w&&a.base===r));
}
// Derive the last inflecting predicate from UniDic tokens, not a guessed
// suffix on the complete string. The same verified head paradigm handles
// arbitrary preceding auxiliaries: e.g. V + causative + passive + negation.
const chainCache=new Map();
function chainHead(t){if(t.pos==='助動詞'){
 if(t.type==='助動詞-レル'||t.type==='下一段-サ行')return {pos:'動詞',type:'一段',bound:true};
 if(t.type==='助動詞-タイ')return {pos:'形容詞',type:'形容詞',bound:true};
 return null;
 }if(t.pos==='動詞'||t.pos==='形容詞')return {pos:t.pos,type:/^[上下]一段/.test(t.type)?'一段':t.type,bound:false};
 if(t.pos==='形状詞'&&t.subtype==='助動詞語幹')return {pos:'形状詞',type:'*',bound:false};
 return null;
}
function chainParadigm(word,reading,mode,m){
 const ts=m?.tokens;if(!ts||ts.length<2)return [];
 // The ordinary noun + suru paradigm is handled separately. For longer
 // chains, retain the noun and calculate the suru constituent independently.
 if(ts[0].pos==='名詞'){
  const first=ts[0],tail=ts.slice(1).map(t=>t.surface).join(''),tr=ts.slice(1).map(t=>t.reading).join('');
  return chainNominal(first.surface,first.reading,tail,tr,mode);
 }
 let index=-1,head=null;
 for(let j=1;j<ts.length;j++){
  const t=ts[j],h=chainHead(t);if(!h)continue;
  // Negative adjective/aru after an adjectival -ku belongs to the preceding
  // adjective's paradigm rather than introducing a new dictionary form.
  if(/^(?:ない|なかっ|なく|なけれ|あり)$/.test(t.reading)&&(
    head?.pos==='形容詞'&&ts[j-1].reading.endsWith('く')||
    head?.pos==='形状詞'&&/(?:じゃ|では)$/.test(ts.slice(0,j).map(x=>x.reading).join(''))
  ))continue;
  index=j;head=h;
 }
 if(index<1)return [];
 const t=ts[index],p=ts.slice(0,index).map(x=>x.surface).join(''),pr=ts.slice(0,index).map(x=>x.reading).join('');
 const options=new Map();
 const add=(canonical,cr,forms)=>{
  if(!forms.some(f=>f.surface===word&&f.reading===reading))return;
  const baseAnalysis=window.A5Morph.predicateChain(p+canonical,pr+cr);
  if(!baseAnalysis?.tokens)return;
  const values=baseAnalysis.values||[];
  const group=head.pos==='動詞'?(/^五段/.test(head.type)?'I':head.type==='一段'?'II':'III'):'';
  const adjectivePrefix=ts[0].pos==='形容詞'&&ts[0].form.startsWith('連用形')&&head.pos==='動詞'&&index===1&&t.reading!=='あり'?{surface:ts[0].surface,reading:ts[0].reading}:null;
  const result={id:p+canonical+'|'+pr+cr+'|chain',base:pr+cr,display:p+canonical,group,baseValues:values,chain:{pos:head.pos,bound:head.bound,trace:baseAnalysis.trace,adjectivePrefix},generated:true,forms:forms.sort((a,b)=>(formOrder.includes(a.key)?formOrder.indexOf(a.key):99)-(formOrder.includes(b.key)?formOrder.indexOf(b.key):99))};
  options.set(result.id,result);
 };
 if(head.pos==='形状詞'){
  const forms=Object.entries(naEndings).map(([key,suffix])=>({key,label:formNames[key],surface:p+t.surface+suffix,reading:pr+t.reading+suffix,romaji:fromReading(pr+t.reading+suffix,mode)}));
  add(t.surface,t.reading,forms);return [...options.values()];
 }
 if(!head.bound&&t.type==='カ行変格'&&t.surface.startsWith('来')){
  const forms=(paradigms.get('くる')||[]).filter(v=>!['potential','passive','causative'].includes(v.key)).map(v=>({key:v.key,label:v.key==='masu'?'ます形':v.label,surface:p+writtenForm('来る','くる',v.reading),reading:pr+v.reading,romaji:fromReading(pr+v.reading,mode)}));
  add('来る','くる',forms);return [...options.values()];
 }
 const specs=regularSpecs.filter(f=>f.pos===head.pos&&f.type===head.type);
 const match=(surface,read,f,form)=>window.A5Morph.predicateTokens(surface,read,true).some(x=>x.pos===t.pos&&x.type===t.type&&(x.form===form||form==='終止形-一般'&&x.form==='連体形-一般'));
 for(const f of specs){
  const wholeVolitional=f.key==='volitional'&&t.form==='意志推量形'&&t.reading.endsWith(f.tail)&&hira(t.surface).endsWith(f.tail);
  if(!wholeVolitional&&(!t.reading.endsWith(f.stemTail)||!hira(t.surface).endsWith(f.stemTail)||!match(t.surface,t.reading,f,f.stemForm)))continue;
  const strip=wholeVolitional?f.tail:f.stemTail;
  const ws=strip?t.surface.slice(0,-strip.length):t.surface,rs=strip?t.reading.slice(0,-strip.length):t.reading;
  const canonical=ws+f.baseTail,cr=rs+f.baseTail;
  if(options.has(p+canonical+'|'+pr+cr+'|chain')||!match(canonical,cr,f,'終止形-一般'))continue;
  const forms=[];
  for(const spec of specs){
   if(spec.baseTail!==f.baseTail)continue;
   const stem=ws+spec.stemTail,stemReading=rs+spec.stemTail;
   if(!match(stem,stemReading,spec,spec.stemForm)&&!(spec.key==='volitional'&&match(stem+spec.ending,stemReading+spec.ending,spec,spec.stemForm)))continue;
   const surface=p+stem+spec.ending,reading=pr+stemReading+spec.ending;
   // Avoid proposing recursively stacked causative/passive derivations not
   // present in the request; the recognizer still accepts such actual input.
   if(['potential','passive','causative'].includes(spec.key)&&surface!==word)continue;
   if(forms.some(v=>v.key===spec.key&&v.reading===reading))continue;
   const labels={iKuArimasen:'丁寧否定（ありません）',iKuArimasenDeshita:'丁寧否定過去（ありませんでした）'};
   forms.push({key:spec.key,label:spec.key==='masu'&&head.pos==='動詞'?'ます形':formNames[spec.key]||labels[spec.key],surface,reading,romaji:fromReading(reading,mode)});
  }
  add(canonical,cr,forms);
 }
 return [...options.values()];
}
function chainNominal(stem,sr,tail,tr,mode){
 if(!stem||!sr||!tail||!tr)return [];
 // A complete ordinary する form belongs to its original 17-form paradigm,
 // even if an alternative segmentation (し+よう etc.) is possible.
 if((paradigms.get('する')||[]).some(f=>f.reading===tr&&hira(tail)===tr))return [];
 const m=window.A5Morph.predicateChain(tail,tr);
 if(!m?.tokens||m.tokens[0].type!=='サ行変格')return [];
 const first=window.A5Morph.nominalAccents(stem,sr);
 return chainParadigm(tail,tr,mode,m).map(o=>({...o,id:stem+o.display+'|'+sr+o.base+'|chain|'+stem.length,display:stem+o.display,base:sr+o.base,
  baseValues:first.length===1?first:[],chain:{...o.chain,nominal:{surface:stem,reading:sr,values:first},tailOption:o},
  forms:o.forms.map(f=>({...f,surface:stem+f.surface,reading:sr+f.reading,romaji:fromReading(sr+f.reading,mode)}))}));
}
function chainOptions(s,r,mode='double'){
 if(!window.A5Morph?.predicateChain||!r)return [];
 const word=norm(s),reading=hira(norm(r)),key=word+'\t'+reading+'\t'+mode;
 if(chainCache.has(key))return chainCache.get(key);
 let res=chainParadigm(word,reading,mode,window.A5Morph.predicateChain(word,reading));
 if(!res.length){
  // Prefixed nominal expressions such as お茶 are not always one token.
  // Require independent nominal evidence AND a verified suru-led tail.
  for(let i=1;i<word.length;i++){
   const tail=word.slice(i);if(!/^[しさすせ]/.test(hira(tail)))continue;
   const stem=word.slice(0,i);
   for(let j=1;j<reading.length;j++){
    const tr=reading.slice(j);if(!tr.startsWith(hira(tail).charAt(0)))continue;
    const sr=reading.slice(0,j),e=window.A5Morph.nominalStem(stem,sr);
    if(!['noun','sahen','compound'].includes(e))continue;
    res.push(...chainNominal(stem,sr,tail,tr,mode));
   }
  }
 }
 if(chainCache.size>200)chainCache.clear();
 const out=[...new Map(res.map(o=>[o.id,o])).values()].filter(o=>{
  // A nominal ending in a spuriously segmented suffix (e.g. お茶+さ)
  // must not compete with a dictionary-supported nominal + suru analysis
  // of the same full lemma. Preserve genuine alternative analyses.
  const n=o.chain.nominal;
  return !n||n.values.length||!res.some(v=>v.display===o.display&&v.base===o.base&&v.chain.nominal?.values.length);
 });chainCache.set(key,out);return out;
}
function conjugationOptions(s,r,pos,kind='word',mode='double'){
 if(kind!=='word'||!['動詞','形容詞','形状詞'].includes(pos)||!r||conditionalClause(norm(s)))return [];
 const sahen=sahenCompound(s,r);if(sahen&&!sahen.productive)return pos==='動詞'?[sahenOption(sahen,mode)]:[];
 const options=lexicalConjugationOptions(s,r,pos,kind,mode);
 if(knownForm(options,s,r,sahen))return options;
 if(sahen&&pos==='動詞'&&(sahen.type!=='compound'||window.A5Morph.nominalAccents(sahen.stem,sahen.stemReading).length))return [sahenOption(sahen,mode)];
 if(pos==='動詞'||pos==='形容詞'){
  const chains=chainOptions(s,r,mode).filter(o=>o.chain.pos===pos||pos==='動詞'&&['形容詞','形状詞'].includes(o.chain.pos));
  if(chains.length)return chains;
 }
 if(!sahen||pos!=='動詞')return options;
 return [sahenOption(sahen,mode)];
}
// A compatible existing suru paradigm confirms the same input analysis;
// only a distinct, attested verb can block productive segmentation.
function knownForm(options,s,r,sahen){return options.some(o=>!(sahen&&o.base===sahen.base&&suruGroup(o))&&o.forms.some(f=>f.surface===norm(s)&&f.reading===hira(norm(r))))}
function lexicalConjugationOptions(s,r,pos,kind='word',mode='double'){
 const alt=adjectiveNegative(s)||nominalTail(s);if(alt&&alt.pos===pos&&alt.reading===hira(norm(r))&&!(byForm.get(alt.reading)||[]).length){
  const options=conjugationOptions(alt.base,alt.baseReading,pos,kind,mode);
  if(alt.baseReading==='よい'){const variant=alt.base==='良い'?'良い':'いい';return [...options,...conjugationOptions(variant,'いい',pos,kind,mode)]}
  return options;
 }
 const reading=hira(norm(r)),word=norm(s),bases=byForm.get(reading)||[],hits=[];
 for(const base of bases){const list=paradigms.get(base)||[];if(!list.length)continue;
  const matchingPos=(entriesByReading.get(base)||[]).filter(x=>barePos(norm(x),base).includes(pos)||!!inflectionAccent[norm(x)+'\t'+base+'\t'+pos+'\t'+base]?.length);
  const basePos=posData.reading[base]||[];
  const lemma=window.A5Morph?.dictionaryFormPositions(base,base)||[];
  if(lemma.length&&!lemma.includes(pos)&&['動詞','形容詞'].includes(pos)&&!matchingPos.some(x=>!kana(x)&&window.A5Morph?.dictionaryFormPositions(x,base).includes(pos)))continue;
  if(!matchingPos.length&&!basePos.includes(pos)&&basePos.length)continue;
  const valid=x=>filterRuParadigm({base,display:x,list},pos).some(f=>f.reading===reading);
  if(kana(word)){
   const groups=accentData.groupReading?.[base]||[],written=matchingPos.filter(x=>!kana(x)&&valid(x));
   if(pos==='動詞'&&groups.length>1&&written.length){for(const x of written)hits.push({base,display:x,list,matched:true})}
   else if(valid(base))hits.push({base,display:base,list,matched:true});
   continue;
  }
  const candidates=matchingPos.filter(x=>!kana(x)&&valid(x)&&norm(writtenForm(x,base,reading))===word);
  if(candidates.length){for(const x of candidates)hits.push({base,display:x,list,matched:true})}else if(!matchingPos.length||!matchingPos.some(x=>!kana(x)))hits.push({base,display:base,list,matched:false});
 }
 const matched=hits.some(x=>x.matched),results=matched?hits.filter(x=>x.matched):hits;
 const generated=genericOptions(word,reading,pos,mode);
 if(!matched&&generated.length)return generated;
 if(pos==='形状詞'&&!results.length&&barePos(word,reading).includes('形状詞'))return [{id:word+'|'+reading,base:reading,display:word,forms:Object.entries(naEndings).map(([key,suffix])=>({key,label:formNames[key],reading:reading+suffix,surface:word+suffix,romaji:fromReading(reading+suffix,mode)}))}];
 const reviewedOptions=results.map(x=>({id:x.display+'|'+x.base,base:x.base,display:x.display,forms:filterRuParadigm(x,pos).slice().sort((a,b)=>formOrder.indexOf(a.key)-formOrder.indexOf(b.key)).map(v=>({key:v.key,label:v.key==='masu'&&pos==='動詞'?'ます形':v.label,reading:v.reading,surface:kana(word)?v.reading:writtenForm(x.display,x.base,v.reading),romaji:(mode==='macron'?v.mac:v.aa)||fromReading(v.reading,mode)}))})).map(o=>{if(pos!=='形容詞')return o;const stem=o.base==='いい'?'よ':o.base.slice(0,-1);for(const [key,label,suffix] of [['politeNegative','丁寧否定','くないです'],['politeNegativePast','丁寧否定過去','くなかったです'],['iKuArimasen','丁寧否定（ありません）','くありません'],['iKuArimasenDeshita','丁寧否定過去（ありませんでした）','くありませんでした']]){const y=stem+suffix;if(!o.forms.some(f=>f.reading===y)){const id=o.forms.some(f=>f.key===key)?key+'Alt':key;o.forms.push({key:id,label,reading:y,surface:kana(word)?y:writtenForm(o.display,o.base,y),romaji:fromReading(y,mode)})}}return o;});
 // Prefer the curated entry when the same dictionary form (and, for
 // kana homophones, the same conjugation class) is already represented.
 const extra=generated.filter(g=>!reviewedOptions.some(o=>{
   if(o.base!==g.base)return false;
   if(o.display===g.display)return true;
   if(kana(word)&&pos==='動詞'){const gs=accentData.groupExact?.[norm(o.display)+'\t'+o.base]||[];return gs.includes(g.group)}
   return kana(word);
 }));
 return [...reviewedOptions,...extra];
}

async function loadLexical(){
 const response=await fetch('a5-unidic-lexical.json.gz');if(!response.ok)throw Error('一般語彙辞書を読み込めません');
 const bytes=await response.arrayBuffer();const magic=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));if(magic[0]!==31||magic[1]!==139)return JSON.parse(new TextDecoder().decode(bytes));const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return JSON.parse(await new Response(stream).text());
}
function load(){return promise??=(Promise.all([...['a5-reading-data.json','a5-pronunciations.json','a5-accent.json','a5-pos.json','a5-inflection-accent.json'].map(p=>fetch(p).then(r=>{if(!r.ok)throw Error('辞書を読み込めません');return r.json()})),loadLexical(),window.A5Morph?.load().catch(e=>{console.warn('形態素辞書を読み込めません',e);return false})]).then(([d,l,a,p,i,f])=>init(d,l,a,p,i,f)).catch(e=>{promise=null;throw e}))}
function lexicalRows(s){const k=norm(s);if(Object.hasOwn(supplemental,k))return [supplemental[k]];return Object.hasOwn(lexical,k)?lexical[k]:[]}
// Exact written-form candidates only; never infer an intended reading from meaning.
function readingCandidates(s){
 const k=norm(s);if(!/[一-龯々]/.test(k))return [];
 let rows=lexicalRows(k).filter(v=>v[2].some(p=>p!=='接尾辞'&&p!=='接頭辞'));
 if(rows.some(v=>v[4]===0))rows=rows.filter(v=>v[4]===0);
 return [...new Set([...(surface.get(k)||[]).filter(v=>v.scope==='word').map(v=>v.reading),...rows.map(v=>v[0])])].filter(v=>v&&kana(v));
}
function readingAlternatives(s,reading,offset=0){const choices=readingCandidates(s);return choices.length>1&&choices.includes(reading)?[{surface:s,reading,start:offset,end:offset+reading.length,choices}]:[]}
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
// Prefer an already reviewed nominal prefix when analyzing a new compound.
function morphReading(s){
 if(!window.A5Morph)return null;
 for(let i=s.length-1;i>=2;i--){
  const prefix=s.slice(0,i);if(!/^[一-龯々ァ-ヶー]+$/.test(prefix)||!surface.get(prefix)?.some(x=>x.scope==='word'))continue;
  const v=choose(prefix,'',s.slice(i));if(!v||v.ambiguous)continue;
  const m=window.A5Morph.analyze(s,'',v.reading,true);if(m?.reading&&m.positions.includes('名詞'))return m;
 }
 return window.A5Morph.analyze(s,'','',true);
}
function convert(s,mode='double',kind='word'){s=norm(s);if(kind==='sentence')s=s.replace(/[〜～…＿_]/g,'').trim();if(kind==='dialogue')s=s.replace(speakerPattern,' ').replace(/[\/／;；]+/g,'、').trim();if(!s)return {reading:'',romaji:'',status:''};const alt=adjectiveNegative(s);if(alt)return {reading:alt.reading,romaji:fromReading(alt.reading,mode),status:'形容詞・形状詞の丁寧否定規則'};const one=choose(s)||numericFallback(s);if(one?.ambiguous)return {reading:'',romaji:'',status:'読みを確認'};if(one)return {reading:one.reading,romaji:(mode==='macron'?one.mac:one.aa)||fromReading(one.reading,mode),status:one.source,alternatives:readingAlternatives(s,one.reading)};
 if(kind==='word'){const m=morphReading(s);if(m?.reading)return {reading:m.reading,romaji:fromReading(m.pron,mode),status:m.source};const n=nominalTail(s);if(n)return {reading:n.reading,romaji:fromReading(n.reading,mode),status:'名詞・形状詞の結合規則'};}
 if(kind==='word'){const candidates=compoundCandidates(s),reads=[...new Set(candidates.map(x=>x.reading))];if(reads.length===1)return {reading:reads[0],romaji:fromReading(reads[0],mode),status:'UniDic（複合名詞・読み候補）'};}
 if(kana(s)&&kind==='word')return {reading:hira(s),romaji:fromReading(s,mode),status:'かな変換'};
 let parts=[],alternatives=[],pos=0,unknown=false;while(pos<s.length){const rest=s.slice(pos),c=rest[0];if(/[\s、。！？…・「」『』（）,.!?]/.test(c)){parts.push({reading:c,romaji:c,sep:true});pos++;continue}
 if(c==='中'&&/日$/.test(s.slice(0,pos))){parts.push({reading:'じゅう',romaji:mode==='macron'?'jū':'juu'});pos++;continue}
 let found=null,end=pos;for(let e=Math.min(s.length,pos+40);e>pos;e--){const t=s.slice(pos,e);if(/[\s、。！？…「」『』]/.test(t))continue;const v=choose(t,s.slice(0,pos),s.slice(e),pos>0)||numericFallback(t);if(v){found=v;end=e;break}}
 if(found?.ambiguous){unknown=true;break}
 if(found){let t=s.slice(pos,end);const particle=kind!=='word'&&pos>0&&['は','へ','を'].includes(t);alternatives.push(...readingAlternatives(t,found.reading,parts.reduce((n,p)=>n+p.reading.length,0)));parts.push({reading:found.reading,romaji:particle?({は:'wa',へ:'e',を:'o'}[t]):(mode==='macron'?found.mac:found.aa)||fromReading(found.reading,mode)});pos=end;continue}
 if(kind!=='word'&&pos>0&&['は','へ','を'].includes(c)){parts.push({reading:c,romaji:({は:'wa',へ:'e',を:'o'}[c])});pos++;continue}
 if(/[ぁ-ゖァ-ヺー]/.test(c)){let t=rest.match(/^[ぁ-ゖァ-ヺー]+/)[0];parts.push({reading:hira(t),romaji:fromReading(t,mode)});pos+=t.length;continue}
 unknown=true;break}
 if(unknown)return {reading:'',romaji:'',status:'読みを入力'};
 return {reading:parts.map(x=>x.reading).join(''),romaji:parts.map(x=>x.romaji).join(kind==='word'?'':' ').replace(/\s+([、。！？,.!?])/g,'$1').replace(/\s+/g,' ').trim(),status:'読みの候補・確認',alternatives};
}
// Standard Tokyo Japanese verbal inflection prosody, independent of aConType
// approximations intended for connected-text synthesis. See Yamashita (2019),
// Table 1 and TUFS Japanese pronunciation module 2.8/2.9.
// Resolve the lemma and its lexical accent FIRST; never infer from the masu form.
// Only use the rule for a verified conjugation paradigm. Other cases retain
// UniDic's candidates, including irregular/suru compounds and ambiguous groups.
function suruGroup(opt){
 const stem=opt.base.slice(0,-2);
 return opt.base.endsWith('する')&&opt.forms.some(f=>f.key==='te'&&f.reading===stem+'して')&&opt.forms.some(f=>f.key==='nai'&&f.reading===stem+'しない')&&opt.forms.some(f=>f.key==='masu'&&f.reading===stem+'します');
}
function suruBaseAccent(opt){
 if(!suruGroup(opt))return [];
 const direct=window.A5Morph?.lemmaProfiles(opt.display,opt.base).find(v=>v.group==='III')?.values||[];
 if(direct.length)return direct;
 if(opt.sahen){const nominal=window.A5Morph?.nominalAccents(opt.display.slice(0,-2),opt.base.slice(0,-2))||[];if(nominal.length)return nominal;return []}
 return [];
}
function regularVerbAccent(opt,reading){
 const group=opt.group?[opt.group]:accentData.groupExact?.[norm(opt.display)+'\t'+opt.base]||
   (kana(opt.display)?accentData.groupReading?.[opt.base]:[])||[];
 if(group.length!==1||!['I','II'].includes(group[0]))return null;
 let aa=opt.baseValues?.length?opt.baseValues:baseAccent(opt.display,opt.base,'動詞');
 if(!aa.length&&kana(opt.display))aa=accentData.predicateReading?.[opt.base+'\t動詞']||[];
 if(!aa.length)return null;
 const forms=opt.forms.filter(f=>f.reading===reading);
 // The same reading may represent more than one form; do not override it
 // with a rule for only one meaning.
 const keys=uniqueStrings(forms.map(f=>f.key));
 if(keys.includes('dictionary')||!keys.length)return null;
 const supported=['te','ta','conditionalTara','nai','negativePast','conditionalBa','masu','politePast','politeNegative','politeNegativePast','volitional','potential','passive','causative'];
 if(keys.some(k=>!supported.includes(k)))return null;
 const n=moraCount(reading),baseN=moraCount(opt.base),pron=core.pronunciationKana(reading)||reading;
 const m=[...pron.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')];
 function ordinary(a){while(a>1&&/[んっー]/.test(m[a-1]||''))a--;return Math.max(1,a)}
 // Lexically early nuclei in a godan stem (e.g. 帰る) are preserved
 // when the corresponding initial kana span is unchanged.
 function stemNucleus(a,target){
  if(group[0]==='I'&&a>0&&a<baseN-1&&a<target){
   const b=[...opt.base.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')];
   if(b.slice(0,target).join('')===m.slice(0,target).join(''))target=a;
  }
  return ordinary(target);
 }
 const values=[];
 for(const key of keys)for(const a of aa){
  let v;
  switch(key){
   case 'te':case 'ta':case 'conditionalTara':
    if(!a){v=key==='conditionalTara'?n-1:0;break}
    v=stemNucleus(a,n-(key==='conditionalTara'?3:2));
    break;
   case 'nai':v=a?ordinary(n-2):0;break;
   case 'negativePast':v=ordinary(n-(a?4:3));break;
   case 'conditionalBa':v=a?stemNucleus(a,n-2):ordinary(n-1);break;
   case 'masu':case 'volitional':v=ordinary(n-1);break;
   case 'politePast':v=ordinary(n-2);break;
   case 'politeNegative':v=ordinary(n-1);break;
   case 'politeNegativePast':v=ordinary(n-4);break;
   case 'potential':case 'passive':case 'causative':v=a?ordinary(n-1):0;break;
   default:return null;
  }
  if(v>=0&&v<=n)values.push(v);
 }
 return values.length?{values:unique(values),source:'UniDic（辞書形）＋東京方言の活用アクセント規則'}:null;
}
// Tagawa & Nakagawa (2014), §4.2/4.3: traditional and innovative
// realizations of -ku, -kute, -katta. The preferred teaching pattern
// is traditional, with attested productive variants as alternatives.
function regularAdjectiveAccent(opt,reading){
 if(!opt.forms?.some(f=>f.reading===reading)||reading===opt.base)return null;
 let aa=opt.baseValues?.length?opt.baseValues:baseAccent(opt.display,opt.base,'形容詞');
 if(!aa.length&&kana(opt.display))aa=accentData.predicateReading?.[opt.base+'\t形容詞']||[];
 if(!aa.length)return null;
 const stem=opt.base==='いい'?'よ':opt.base.slice(0,-1);
 if(!reading.startsWith(stem))return null;
 const suffix=reading.slice(stem.length),n=moraCount(stem);
 const pron=core.pronunciationKana(reading)||reading,m=[...pron.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')];
 const ordinary=a=>{while(a>1&&/[んっー]/.test(m[a-1]||''))a--;return Math.max(1,a)};
 const classic=[],alternatives=[];
 for(const a of aa){
  let v;
  switch(suffix){
   case 'く':v=a?ordinary(n-1):0;if(a)alternatives.push(ordinary(n));break;
   case 'くて':case 'かった':case 'かったら':case 'ければ':case 'かったです':
    v=ordinary(a?n-1:n);if(a)alternatives.push(ordinary(n));break;
   case 'いです':v=ordinary(n);break;
   // Negative and polite-negative chains retain existing dictionary
   // candidates: phrase-boundary and variation require further evidence.
   default:return null;
  }
  classic.push(v);
 }
 const preferred=unique(classic),values=unique([...classic,...alternatives]);
 return {values,preferred:preferred.length===1?preferred[0]:null,source:'UniDic（辞書形）＋形容詞活用規則（規範型・変異型）'};
}
// Pedagogical two-phrase candidate: retain the adjective's inflected
// lexical accent and the independently accented negative predicate (Takano 2008).
// This is not an acoustic F0 prediction; connected-speech reductions may differ.
function negativePhrases(surface,reading,pos,opt){
 if(!['形容詞','形状詞','名詞'].includes(pos))return null;
 const alt=adjectiveNegative(surface)||nominalTail(surface);
 const irregular=pos==='形容詞'&&/^よく(?:ない|なかった|ありません)/.test(reading)&&/^(?:よく|良く|善く)/.test(surface);
 const base=irregular?'いい':opt?.base||alt?.baseReading,word=irregular?'いい':opt?.display||alt?.base;
 if(!base||!word)return null;
 let aa=opt?.baseValues?.length?opt.baseValues:baseAccent(word,base,pos);if(!aa.length)return null;
 if(opt?.baseType){aa=aa.filter(a=>opt.baseType===(a===0?'無核型':'有核型'));if(!aa.length)return {values:[],source:'指定した基本形のアクセント型・要確認'};}
 const prefix=pos==='形容詞'?(base==='いい'?'よ':base.slice(0,-1))+'く':base;
 if(!reading.startsWith(prefix))return null;
 const remainder=reading.slice(prefix.length),m=remainder.match(pos==='形容詞'?/^(ない|なかった|ないです|なかったです|ありません|ありませんでした)$/:/^(じゃ|では)(ない|なかった|ないです|なかったです|ありません|ありませんでした)$/);
 if(!m)return null;
 const particle=pos==='形容詞'?'':m[1],tail=m[pos==='形容詞'?1:2],n=moraCount(prefix+particle),total=moraCount(reading);
 const firsts=unique(aa.map(a=>{if(pos!=='形容詞'||!a)return a;let v=Math.max(1,n-2);const pron=(core.pronunciationKana(prefix)||prefix).replace(/[ゃゅょぁぃぅぇぉゎ]/g,'');while(v>1&&/[んっー]/.test(pron[v-1]||''))v--;return v}));
 // Different lexical patterns cannot be represented by the same contour.
 if(firsts.length!==1)return {values:[],source:'基本形に複数のアクセント候補・要確認'};
 const first=firsts[0];
 const second=tail.startsWith('ありません')?4:1;
 const phrases=[{start:1,end:n,drop:first},{start:n+1,end:total,drop:second}];
 return {values:[n+second],preferred:n+second,phrases,source:'UniDic（基本形）＋否定形式のアクセント句規則（教材用推定）'};
}
const uniqueStrings=a=>[...new Set(a)];
// Compose the verified nominal nucleus with the independent する paradigm.
// Keep the same suffix reading, nuclei and alternatives as standalone する.
// Two nuclei are represented as two phrases, irrespective of the form label.
// Unknown/ambiguous nominal readings or nuclei remain for teacher confirmation.
function sahenPhrases(opt,reading){
 if(!opt?.sahen||!suruGroup(opt)||!opt.display.endsWith('する'))return null;
 const stem=opt.display.slice(0,-2),stemReading=opt.base.slice(0,-2);
 if(!reading.startsWith(stemReading)||!opt.forms.some(f=>f.reading===reading))return null;
 const first=window.A5Morph?.nominalAccents(stem,stemReading)||[];
 const tail=reading.slice(stemReading.length),n=moraCount(stemReading),total=moraCount(reading);
 const form=opt.forms.find(f=>f.reading===reading);
 const standalone=conjugationOptions('する','する','動詞').find(o=>o.base==='する');
 const f=standalone?.forms.find(v=>v.key===form.key&&v.reading===tail);
 const source='UniDic（名詞＋独立した「する」の活用アクセント）';
 if(!f||first.length!==1)return {values:[],source:'名詞＋する（アクセント要確認）'};
 const second=accents(f.surface,f.reading,'word','動詞',standalone);
 if(!second.values.length)return {values:[],source:'名詞＋する（活用部のアクセント要確認）'};
 return joinNominalAccent(first[0],n,total,second,source);
}
function joinNominalAccent(a,n,total,second,source){
 const absolute=b=>b?n+b:a;
 const values=unique(second.values.map(absolute)),phraseCandidates={};
 for(const b of second.values){
  const inner=second.phraseCandidates?.[b]||(b===selectedAccent(second)?second.phrases:null);
  if(inner?.length){
   const shifted=inner.map(p=>({start:p.start+n,end:p.end+n,drop:p.drop}));
   if(a&&b)phraseCandidates[absolute(b)]=[{start:1,end:n,drop:a},...shifted];
   else if(b){shifted[0]={...shifted[0],start:1,drop:shifted[0].drop?n+shifted[0].drop:0};phraseCandidates[absolute(b)]=shifted;}
  }else if(a&&b)phraseCandidates[absolute(b)]=[{start:1,end:n,drop:a},{start:n+1,end:total,drop:b}];
 }
 const preferred=second.preferred!=null&&second.values.includes(second.preferred)?absolute(second.preferred):values.length===1?values[0]:null;
 return {values,source,...(preferred!=null?{preferred}:{}),...(Object.keys(phraseCandidates).length?{phraseCandidates}:{}),...(phraseCandidates[preferred]?{phrases:phraseCandidates[preferred]}:{})};
}
function chainAccent(opt,reading){
 if(!opt?.chain)return null;
 const source='UniDic（助動詞・補助動詞の連結・算出候補）';
 const f=opt.forms.find(f=>f.reading===reading);if(!f)return null;
 if(opt.chain.nominal){
  const {reading:sr,values:first}=opt.chain.nominal;
  const b=chainAccent(opt.chain.tailOption,reading.slice(sr.length));
  return first.length===1&&b?.values.length?joinNominalAccent(first[0],moraCount(sr),moraCount(reading),b,source):{values:[],source:'名詞＋するの連結（アクセント要確認）'};
 }
 if(opt.chain.adjectivePrefix){
  const {surface:ps,reading:pr}=opt.chain.adjectivePrefix,first=accents(ps,pr,'word','形容詞'),a=selectedAccent(first);
  const b=accents(f.surface.slice(ps.length),reading.slice(pr.length),'word','動詞');
  return a!=null&&b.values.length?joinNominalAccent(a,moraCount(pr),moraCount(reading),b,source):{values:[],source:'形容詞＋動詞（アクセント要確認）'};
 }
 // Reuse the already-established two-part negative expression for -tai,
 // but obtain the prefix nucleus from the actual -taku dictionary entry,
 // not from the rules for an ordinary lexical adjective.
 if(opt.chain.pos==='形容詞'){
  const prefix=opt.forms.find(v=>v.key==='renyou');
  if(prefix&&reading.startsWith(prefix.reading)&&f.surface.startsWith(prefix.surface)){
   const tail=reading.slice(prefix.reading.length),ts=f.surface.slice(prefix.surface.length);
   if(/^(?:ない|なかった|ないです|なかったです|ありません|ありませんでした)$/.test(tail)){
    const a=selectedAccent(chainAccent(opt,prefix.reading)),b=accents(ts,tail,'word',tail.startsWith('ありません')?'動詞':'形容詞');
    if(a==null||!b.values.length)return {values:[],source:'希望・否定形式（アクセント要確認）'};
    return joinNominalAccent(a,moraCount(prefix.reading),moraCount(reading),b,source);
   }
  }
 }
 if(!opt.baseValues?.length)return {values:[],source:'連結した基本形のアクセント要確認'};
 if(reading===opt.base)return {values:opt.baseValues,trace:opt.chain.trace,source};
 // Bound voice auxiliaries form a new inflecting predicate. Apply the
 // reviewed ordinary inflection rules to that predicate, not to the root.
 if(opt.chain.pos==='動詞'){
  const a=regularVerbAccent(opt,reading);if(a)return {...a,source};
 }
 // Other auxiliaries retain only dictionary-supported calculations. No
 // inferred second nucleus or change of phrase boundaries is forced.
 const m=window.A5Morph.predicateChain(f.surface,reading);
 return {values:m?.values||[],trace:m?.trace||[],source:m?.values.length?source:'連結のアクセント要確認'};
}
function accents(s,r,kind='word',pos='',picked=null){if(kind!=='word'||!r||conditionalClause(norm(s)))return {values:[],source:''};const k=hira(norm(r)),exact=accentData.exact[norm(s)+'\t'+k];
 const ps=pos?[pos]:partsOfSpeech(s,r,kind).values;
 if(picked?.chain){const a=chainAccent(picked,k);if(a)return a;}
 if(ps.includes('動詞')){const opts=picked?[picked]:conjugationOptions(s,k,'動詞',kind);if(opts.length===1){const a=chainAccent(opts[0],k)||sahenPhrases(opts[0],k);if(a)return a;}}

 for(const p of ps){const options=picked?[picked]:conjugationOptions(s,k,p,kind);const direct=negativePhrases(s,k,p,options.length===1?options[0]:null);if(direct)return direct;}
 const hits=[],preferredHits=[];let standardRuleUsed=false,adjectiveRuleUsed=false,allPreferred=true,productiveSuru=false;for(const p of ps){const options=picked?[picked]:conjugationOptions(s,r,p,kind);for(const opt of options){if(opt.productive)productiveSuru=true;const key=opt.display+'\t'+opt.base+'\t'+p+'\t'+k;const rule=p==='動詞'?regularVerbAccent(opt,k):p==='形容詞'?regularAdjectiveAccent(opt,k):null;if(rule){standardRuleUsed=true;if(p==='形容詞')adjectiveRuleUsed=true;}const specific=k===opt.base?(opt.baseValues?.length?opt.baseValues:p==='動詞'?suruBaseAccent(opt):[]):[];let v=specific.length?specific:rule?.values||inflectionAccent[key]||[];if(!v.length&&!opt.productive&&kana(opt.display))v=inflectionByReading.get(opt.base+'\t'+p+'\t'+k)||[];if(!v.length&&p==='形容詞'&&opt.base==='いい'&&k.startsWith('よ'))v=inflectionByReading.get('よい\t形容詞\t'+k)||[];if(v.length){hits.push(...v);if(rule?.preferred!=null)preferredHits.push(rule.preferred);else if(v.length===1)preferredHits.push(v[0]);else allPreferred=false}}}
 if(hits.length)return {values:unique(hits),...(adjectiveRuleUsed&&allPreferred&&unique(preferredHits).length===1?{preferred:preferredHits[0]}:{}),source:adjectiveRuleUsed?'UniDic（辞書形）＋形容詞活用規則（規範型・変異型）':standardRuleUsed?'UniDic（辞書形）＋東京方言の活用アクセント規則':k===picked?.base?'UniDic':'UniDic＋活用・結合規則'};
 if(productiveSuru){const values=unique(lexicalRows(s).filter(v=>v[0]===k&&v[2].includes('動詞')).flatMap(v=>v[3]));return {values,source:values.length?'UniDic（一般語彙・動詞）':'入力表現（アクセント要確認）'};}
 if(exact?.length)return {values:exact,source:'UniDic'};
 const general=[...new Set(lexicalRows(s).filter(v=>v[0]===k).flatMap(v=>v[3]))].sort((a,b)=>a-b);if(general.length)return {values:general,source:'UniDic（一般語彙）'};
 if(ps.includes('名詞')||!ps.length){const branch=rightBranchCompound(norm(s),k);if(branch)return branch;}
 const morph=window.A5Morph?.analyze(norm(s),k);if(morph?.values.length&&(!pos||morph.positions.includes(pos)||pos==='形状詞'&&morph.positions.includes('名詞')))return {values:morph.values,source:morph.source,trace:morph.trace};
 for(const p of ps){
  const options=picked?[picked]:conjugationOptions(s,k,p,kind);
  for(const opt of options){const a=p==='形容詞'?adjectiveExtra(opt.display,opt.base,k):p==='形状詞'&&k.startsWith(opt.base)?nominalAccent(opt.display,opt.base,k.slice(opt.base.length),p):null;if(a?.values.length)return a;}
  const alt=adjectiveNegative(s)||nominalTail(s);if(alt&&alt.reading===k){const a=alt.pos==='形容詞'?adjectiveExtra(alt.base,alt.baseReading,k):nominalAccent(alt.base,alt.baseReading,alt.suffix,alt.pos);if(a?.values.length)return a;}
 }
 if(ps.includes('名詞')||!ps.length){const c=compoundAccent(norm(s),k);if(c)return c;}
 if(k.endsWith('ます')&&(data?.conjugations||[]).some(x=>x[0]===k&&x[1].includes('（ます形／丁寧）'))&&ps.includes('動詞'))return {values:[Math.max(1,[...k.replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length-1)],source:'UniDic（ます結合規則）'};
 if(kana(norm(s))&&accentData.reading[k]?.length)return {values:accentData.reading[k],source:'UniDic（読み一致）'};
 return {values:[],source:''};
}
function partsOfSpeech(s,r,kind='word'){
 if(kind!=='word')return {values:[],source:'品詞判定対象外'};
 if(!r)return {values:[],source:''};
 const alt=adjectiveNegative(s);if(alt&&alt.reading===hira(norm(r)))return {values:[alt.pos],source:'活用規則（基本形確認済み）'};
 const k=hira(norm(r)),word=norm(s),exact=posData.exact[word+'\t'+k];
 const sahen=sahenCompound(word,k);if(sahen&&(!sahen.productive||!knownForm(lexicalConjugationOptions(word,k,'動詞'),word,k,sahen)))return {values:['動詞'],source:sahen.productive?(sahen.type==='loanword'?'入力表現（カタカナ語＋する）':'入力表現（名詞＋する）'):'UniDic（サ変可能名詞＋サ変動詞）'};
 if(!exact&&!lexicalRows(word).some(v=>v[0]===k)&&!window.A5Morph?.predicateTokens(word,k).length){
  const chains=chainOptions(word,k);if(chains.length)return {values:['動詞'],source:'UniDic（用言・助動詞・補助動詞の連結）'};
 }
 const lemmaPos=window.A5Morph?.dictionaryFormPositions(word,k)||[];
 const prefer=(values,source)=>{const all=[...new Set([...values,...lemmaPos])];return {values:all,source,...(lemmaPos.length===1&&all.length>1?{preferred:lemmaPos[0]}:{})}};
 if(['おはようございます','ありがとうございます'].includes(word)&&k===word)return {values:['その他'],source:'定型表現（品詞分類対象外）'};
 if(exact?.length)return prefer(barePos(word,k),'UniDic（辞書形優先）');
 const general=[...new Set(lexicalRows(word).filter(v=>v[0]===k).flatMap(v=>v[2]))].sort();if(general.length)return prefer(general,Object.hasOwn(supplemental,word)?'補足語彙（確認済み）':'UniDic（一般語彙）');
 if(lemmaPos.length)return prefer(lemmaPos,'UniDic（形態素辞書・辞書形）');
 if(k.endsWith('ます')&&(data?.conjugations||[]).some(x=>x[0]===k&&x[1].includes('（ます形／丁寧）')))return {values:['動詞'],source:'活用辞書'};
 if(numeric.has(numberKey(word)))return {values:['名詞'],source:'数詞・助数詞辞書'};
 const variants=(data?.conjugations||[]).find(x=>x[0]===k&&x[5]!=='要確認');
 if(variants){const possible=new Set();for(const p of ['動詞','形容詞','形状詞'])if(conjugationOptions(word,k,p).some(o=>o.forms.some(f=>f.reading===k&&f.surface===word)&&inflectionAccent[o.display+'\t'+o.base+'\t'+p+'\t'+k]?.length))possible.add(p);for(const base of variants[1].split(' / ')){for(const v of posData.reading[hira(base.split('（')[0])]||[])if(['動詞','形容詞','形状詞'].includes(v))possible.add(v)}if(possible.size){const values=[...possible].sort(),m=window.A5Morph?.analyze(word,k),mPos=m?.positions||[];if(values.length>1&&m?.values.length&&mPos.length===1&&values.includes(mPos[0])&&m.trace?.slice(1).every(t=>t.pos==='助動詞'||t.pos==='助詞'))return {values,preferred:mPos[0],source:'UniDic（形態素連結・活用辞書）'};return prefer(values,'活用辞書（基本形）')}}
 const exactTokens=[...new Set((window.A5Morph?.predicateTokens(word,k)||[]).map(t=>t.pos))];if(exactTokens.length)return {values:exactTokens,source:'UniDic（形態素辞書・活用形）'};
 const m=window.A5Morph?.analyze(word,k);if(m?.values.length)return {values:m.positions,source:m.source};const n=nominalTail(word);if(n&&n.reading===k)return {values:[n.pos],source:'活用規則（基本形確認済み）'};
 if(window.A5Morph?.nominalMorphemes(word,k)?.length>1)return {values:['名詞'],source:'UniDic（複合名詞の形態素）'};
 if(compoundCandidates(word,k).length)return {values:['名詞'],source:'UniDic（複合名詞・候補）'};
 if(kana(word)&&posData.reading[k]?.length)return {values:posData.reading[k],source:'UniDic（読み一致）'};
 return {values:[],source:''};
}
function predicateInfo(s,r,pos,picked=null,ambiguous=false,kind='word'){
 const empty={types:[],groups:[],accentSource:'',groupSource:'',base:'',baseReading:''};
 if(kind!=='word'||!r||!['動詞','形容詞','形状詞'].includes(pos)||ambiguous)return empty;
 const word=norm(picked?.display||s),reading=hira(norm(picked?.base||r));
 const exactKey=word+'\t'+reading, key=exactKey+'\t'+pos;
 let values=baseAccent(word,reading,pos),source=values.length?'UniDic（基本形）':'';
 if(picked?.baseValues?.length){values=picked.baseValues;source='UniDic（基本形・活用型一致）'}
 if(!values.length&&!picked?.productive&&kana(word)){values=accentData.predicateReading?.[reading+'\t'+pos]||[];if(values.length)source='UniDic（基本形・読み一致）'}
 let groups=pos==='動詞'?accentData.groupExact?.[exactKey]||[]:[],groupSource=groups.length?'UniDic（活用型）':'';
 if(pos==='動詞'&&!groups.length&&kana(word)){groups=accentData.groupReading?.[reading]||[];if(groups.length)groupSource='UniDic（読み一致）'}
 if(pos==='動詞'&&picked?.group){groups=[picked.group];groupSource='UniDic（活用型）'}
 // A confirmed suru paradigm is distinguishable from regular -ru verbs by its te/nai forms.
 if(pos==='動詞'&&picked&&suruGroup(picked)&&(picked.productive||!groups.length||groups.includes('III'))){groups=['III'];groupSource='活用辞書（サ変）';const specific=suruBaseAccent(picked);if(specific.length){values=specific;source='UniDic（サ変・基本形）'}else if(picked.productive){values=[];source='入力表現（アクセント要確認）'}if(picked.productive)groupSource='入力表現（名詞・カタカナ語＋する）'}
 if(!picked&&(!values.length||pos==='動詞'&&!groups.length)){const m=window.A5Morph?.analyze(norm(s),hira(norm(r)));if(m?.values.length&&m.positions.includes(pos)){if(!values.length&&m.rootAccents?.length){values=m.rootAccents;source='UniDic（先頭用言の語彙アクセント）';}if(pos==='動詞'&&!groups.length){const c=m.rootType||'';groups=/^五段/.test(c)?['I']:/^[上下]一段/.test(c)?['II']:/^[カサ]行変格/.test(c)?['III']:[];if(groups.length)groupSource='UniDic（先頭動詞の活用型）';}}}
 const types=[...new Set(values.map(x=>x===0?'無核型':'有核型'))].sort((a,b)=>a==='無核型'?-1:1);
 return {types,groups,accentSource:source,groupSource,base:word,baseReading:reading};
}
// The editor and exported cards use the same per-form accent lookup.
function selectedAccent(a){return a.preferred!=null&&a.values.includes(a.preferred)?a.preferred:a.values.length===1?a.values[0]:null;}
function formAccent(row,form,picked=null){
 if((row.kind||'word')!=='word'||!form.reading)return {values:[],source:''};
 const override=row.formAccentOverrides?.[form.key];
 if(form.reading===row.reading){
  if(row.accent!==''&&row.accent!=null)return {values:[Number(row.accent)],source:row.accentSource||'教師指定',phrases:row.accentPhrases||null};
  if(row.manualAccent)return {values:[],source:'教師指定（未確定）'};
  if(row.accentCandidates?.length)return {values:row.accentCandidates,source:row.accentSource||'UniDic',phraseCandidates:row.accentPhraseCandidates||null};
 }
 const a=accents(form.surface,form.reading,'word',row.pos,picked&&row.manualPredType?{...picked,baseType:row.predType}:picked);
 if(override!=null&&form.reading!==row.reading){
  if(typeof override==='object'){
   if(override.clear===true)return {values:[],source:'教師指定（未指定）'};
   const phrases=override.phrases,n=moraCount(form.reading);
   if(Array.isArray(phrases)&&phrases.length&&phrases.every((p,i)=>Number.isInteger(p.start)&&p.start===(i?phrases[i-1].end+1:1)&&Number.isInteger(p.end)&&p.end>=p.start&&p.end<=n&&Number.isInteger(p.drop)&&p.drop>=0&&p.drop<=p.end-p.start+1)&&phrases.at(-1).end===n){
    const v=phrases.filter(p=>p.drop).map(p=>p.start+p.drop-1).at(-1)||0;
    return {values:[v],preferred:v,phrases:phrases.length>1?phrases:null,source:'教師指定'};
   }
   return a;
  }
  if(Number.isInteger(override)&&override>=0&&override<=moraCount(form.reading))return {...a,phrases:null,phraseCandidates:null,values:unique([...a.values,override]),preferred:override,standard:a.preferred,source:'教師指定'};
 }
 return a;
}
// Explicit speaker labels support a dialogue on one line or across pasted lines.
const speakerPattern=/(?:^|[\s／/;；])([A-Za-z](?:[0-9])?|(?:話者|人物)[A-Za-z0-9]+|[一-龯ぁ-んァ-ヶ]{1,8})[：:]/g;
function speakerTurns(value){return [...norm(value).matchAll(speakerPattern)].map(m=>m[1])}
function isDialogue(value){return new Set(speakerTurns(value)).size>=2||/」\s*「|』\s*『/.test(value)}
function splitItems(value){
 const out=[];let pending=[];
 const flush=()=>{if(pending.length){const combined=pending.join(' ／ ');out.push(...(isDialogue(combined)?[combined]:pending));pending=[]}};
 for(const line of String(value||'').split(/\r?\n/).map(x=>x.trim())){if(!line){flush();continue}if(speakerTurns(line).length&&!isDialogue(line)){pending.push(line);continue}flush();out.push(line)}
 flush();return out;
}
// Classification is deliberately conservative: the teacher can override every result.
function conditionalClause(word){return /(?:なければ|なくては|なかったら|ては)(?:なら(?:ない|なかった|なく|なけれ|なり)|いけ(?:ない|なかった|なく|なけれ|ませ))/.test(word)}
function classifyItem(value,reading=''){
 const s=norm(value),answer=(kind,confidence,source)=>({kind,confidence,source});
 if(!s)return answer('word','low','未入力');
 if(isDialogue(s))return answer('dialogue','high','発話者・複数発話');
 if(conditionalClause(s))return answer('sentence','high','文型・条件節');
 if(/[〜～…＿_]/.test(s)||/^(ながら|ても|なくても|なければならない|なくてはいけない|てはいけない|てはならない|てもいい|てください|ないでください|たことがある|ことができる|ようにする|ようになる|ことにする|ことになる|たばかり|たところ|そうだ|らしい|ようだ|みたいだ|はずだ|つもりだ|ために|前に|後で|てから|うちに|に違いない|かもしれない|べきだ|ほうがいい|わけではない|に比べて|にとって|によって|について|として)$/.test(s))return answer('sentence','high','文型');
 const bare=s.replace(/[。！？!?]+$/,'').trim();
 const alt=adjectiveNegative(bare);if(alt&&bare===s)return answer('word','high','活用形');
 const hit=choose(bare),read=reading||(!hit?.ambiguous&&hit?.reading)||'';
 const pos=read?partsOfSpeech(bare,read,'word').values:[];
 if(s===bare&&!read&&(paradigms.get('する')||[]).some(f=>f.reading&&hira(bare).endsWith(f.reading))){const c=convert(bare,'double','word');if(c.reading&&sahenCompound(bare,c.reading))return answer('word','high','入力表現（するの活用）');}

 if(s===bare&&(pos.length||hit?.ambiguous||numericFallback(bare)||(hit?.scope==='word'&&!/(?:を|が|へ|に|で|は|の|と).+/.test(bare))))return answer('word',pos.length?'high':'medium','辞書・活用形');
 if(s===bare&&!hit){const m=window.A5Morph?.analyze(bare,reading);if(m?.values.length)return answer('word','medium','UniDic（形態素連結）');}
 if(/[。！？!?]$/.test(s)||/(?:ながら|ので|から|けれど|ために|とき|のに|なら|ても|てから|なければ|たら).+(?:る|た|ます|です|ない|ません)$/.test(s))return answer('sentence','high','文末・文型');
 if(/^[^は]{1,12}は.+(?:る|う|く|ぐ|す|つ|ぬ|ぶ|む|い|た|だ|ない|ます|です|ません)$/.test(s)||/が.+(?:を|に|で|へ).+(?:る|う|く|ぐ|す|つ|ぬ|ぶ|む|い|た|だ|ない)$/.test(s))return answer('sentence','medium','主題・述語');
 if(/(?:は|が|を|に|で|へ|と|から|まで).+(?:ます|です|ません|ました|でした)$/.test(s)&&!hit)return answer('sentence','medium','述語・文の構造');
 if(/(?:[一-龯ぁ-んァ-ン])(?:を|に|で|へ|と|の|が|は)(?:[一-龯ぁ-んァ-ン])/.test(s)||/\s/.test(s)||hit?.scope==='phrase')return answer('phrase','medium','語の関係');
 return answer('word','low','辞書未一致・要確認');
}
window.A5Reading={load,init,convert,readingCandidates,fromReading,accents,formAccent,selectedAccent,classifyItem,splitItems,partsOfSpeech,conjugationOptions,predicateInfo,compoundPhraseOptions,compoundSingleOption,formNames,formOrder};
})();
