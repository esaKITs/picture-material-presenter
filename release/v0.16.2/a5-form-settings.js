(()=> {
const aliases={basic:'dictionary',negative:'nai',past:'ta',pastNegative:'negativePast'};
const groups=['verb','i','na'];
const names={verb:'動詞',i:'イ形容詞',na:'ナ形容詞'};
const labels={standard:'基本形',dictionary:'辞書形',masu:'丁寧形（ます／です）',input:'入力した形',te:'て形／で形',nai:'ない形',ta:'過去形',negativePast:'なかった形',politePast:'丁寧過去',politeNegative:'丁寧否定',politeNegativePast:'丁寧否定過去',conditionalBa:'ば形／なら',conditionalTara:'たら形',volitional:'意向形',potential:'可能形',passive:'受身形',causative:'使役形',imperative:'命令形',renyou:'連用形',adnominal:'な付き',naJaNai:'じゃない',naJaArimasen:'じゃありません',naJaNaiDesu:'じゃないです',naDeWaNai:'ではない',naDeWaArimasen:'ではありません',naDeWaNaiDesu:'ではないです',iKuArimasen:'くありません',iKuArimasenDeshita:'くありませんでした'};
const order=Object.keys(labels);
const negatives={naJaNai:'じゃない',naJaArimasen:'じゃありません',naJaNaiDesu:'じゃないです',naDeWaNai:'ではない',naDeWaArimasen:'ではありません',naDeWaNaiDesu:'ではないです'};
const canonical=k=>aliases[k]||k;
function group(c){const p=c?.answer?.pos||'';return /^動詞/.test(p)?'verb':/形状詞|ナ形容詞|な形容詞/.test(p)?'na':/形容詞/.test(p)?'i':''}
function formMap(c){const f=c?.answer?.forms||{};return Object.fromEntries(Object.keys(f).filter(k=>f[k]).map(k=>[canonical(k),k]))}
function actual(c,k,{naBasic='dictionary',naNegative='naJaNai',naPoliteNegative='naJaNaiDesu'}={}){const m=formMap(c);if(k==='standard')k=group(c)==='verb'?'masu':'dictionary';if(group(c)==='na'){if(k==='dictionary'&&naBasic==='adnominal'&&m.adnominal)return m.adnominal;if(k==='nai'&&m[naNegative])return m[naNegative];if(k==='politeNegative'&&m[naPoliteNegative])return m[naPoliteNegative];if(k==='negativePast'&&m[naNegative==='naDeWaNai'?'naDeWaNakatta':'naJaNakatta'])return m[naNegative==='naDeWaNai'?'naDeWaNakatta':'naJaNakatta'];if(k==='politeNegativePast'){const past=naPoliteNegative.replace(/NaiDesu$/,'NakattaDesu').replace(/Arimasen$/,'ArimasenDeshita');if(m[past])return m[past]}}return m[k]||''}
function selected(c,one,two,prefs){const m=formMap(c),k1=actual(c,one,prefs)||actual(c,'standard',prefs)||m.input||m.dictionary||m.masu||Object.values(m)[0]||'',k2=actual(c,two,prefs);return [k1,k2!==k1?k2:'']}
function label(key,g){key=canonical(key);if(key==='masu')return g==='verb'?'ます形':g==='i'||g==='na'?'です形':labels[key];if(key==='standard'&&g==='verb')return '基本形（ます形）';if(key==='dictionary'&&g==='i')return '基本形';if(key==='dictionary'&&g==='na')return '基本形（ななし）';if(key==='te'&&g==='verb')return 'て形';return labels[key]||({naJaNakatta:'じゃなかった',naDeWaNakatta:'ではなかった',naJaNakattaDesu:'じゃなかったです',naJaArimasenDeshita:'じゃありませんでした',naDeWaNakattaDesu:'ではなかったです',naDeWaArimasenDeshita:'ではありませんでした'})[key]||key}
function groupOptions(cards,g,prefs){const sets=groups.map(type=>[type,cards.filter(c=>group(c)===type&&Object.keys(formMap(c)).length)]).filter(([,rows])=>rows.length);const selectedGroups=g==='all'?sets:sets.filter(([type])=>type===g);if(!selectedGroups.length)return [];
 const examples=key=>selectedGroups.map(([,rows])=>{let c=rows.find(c=>actual(c,key,prefs));return c?.answer?.forms[actual(c,key,prefs)]||''});
 const type=selectedGroups.length===1?selectedGroups[0][0]:'all';return order.filter(key=>!(key==='masu'&&type==='verb')&&!(key==='dictionary'&&(type==='i'||type==='na'))&&(g==='all'&&selectedGroups.length>1?!['adnominal',...Object.keys(negatives)].includes(key):true)&&examples(key).every(Boolean)).map(key=>({key,label:label(key,type),examples:[...new Set(examples(key))]}));
}
function expandNa(a,romaji){if(group({answer:a})!=='na')return a;const f=a.forms||{},k=f.dictionary?'dictionary':f.basic?'basic':'',base=f[k],read=a.formsKana?.[k];if(!base||!read)return a;
 a.forms={...f};a.formsKana={...a.formsKana};a.formsRomaji={...a.formsRomaji};for(const [id,y] of Object.entries(a.formsKana))if(y&&!a.formsRomaji[id])a.formsRomaji[id]=romaji(y)||'';for(const [id,suffix] of Object.entries({...negatives,adnominal:'な',naJaNakatta:'じゃなかった',naDeWaNakatta:'ではなかった',naJaNakattaDesu:'じゃなかったです',naJaArimasenDeshita:'じゃありませんでした',naDeWaNakattaDesu:'ではなかったです',naDeWaArimasenDeshita:'ではありませんでした'})){const y=read+suffix;a.forms[id]=base+suffix;a.formsKana[id]=y;a.formsRomaji[id]=romaji(y)||'';if(typeof window!=='undefined'&&window.A5Reading){const result=window.A5Reading.accents(a.forms[id],y,'word','形状詞',{display:base,base:read}),v=result.values;if(result.phrases){a.formsAccentPhrases={...a.formsAccentPhrases,[id]:result.phrases};}if(v.length===1){a.formsAccent={...a.formsAccent};if(a.formsAccent[id]==null)a.formsAccent[id]=v[0]}}}return a}
const presets=[
 {id:'intro',name:'新出語導入',example:'絵 → 食べます',first:'standard',second:'',start:'image'},
 {id:'te',name:'て形変換練習',example:'食べます → 食べて',first:'standard',second:'te',start:'first'},
 {id:'dictionary',name:'辞書形変換練習',example:'食べます → 食べる',first:'standard',second:'dictionary',start:'first'},
 {id:'nai',name:'ない形変換練習',example:'食べます → 食べない',first:'standard',second:'nai',start:'first'},
 {id:'past',name:'た形変換練習',example:'食べます → 食べた',first:'standard',second:'ta',start:'first'},
 {id:'politePast',name:'丁寧な過去形の練習',example:'食べます → 食べました',first:'standard',second:'politePast',start:'first'},
 {id:'politeNegative',name:'丁寧な否定形の練習',example:'食べます → 食べません',first:'standard',second:'politeNegative',start:'first'}
];
function presetSupported(p,cards,prefs){if(!p.second)return cards.some(c=>c?.answer?.kanji||c?.answer?.kana);return groupOptions(cards,'all',prefs).some(o=>o.key===p.second)&&cards.some(c=>selected(c,p.first,p.second,prefs)[1])}
const api={presets,presetSupported,groups,names,labels,negatives,group,formMap,actual,selected,groupOptions,expandNa,canonical,label};
if(typeof window!=='undefined')window.A5Forms=api;if(typeof module==='object'&&module.exports)module.exports=api;
})();
