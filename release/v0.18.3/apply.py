"""Select standalone lexical aType by exact spelling, reading and lexical category.
The compact morphology data contains UniDic POS subcategories and per-token aType.
Do not use the flattened (surface, reading) union where structured evidence exists.
"""
from pathlib import Path
import sys
root=Path(sys.argv[1])
def edit(name,replacements):
    p=root/name
    s=p.read_text()
    for old,new in replacements:
        assert s.count(old)==1,(name,old,s.count(old))
        s=s.replace(old,new)
    p.write_text(s)
edit('a5-morphology.js',[
("""// Prefer a reading-matched proper noun; allow a place name plus a named facility suffix.""",
"""// Exact, standalone noun evidence from the structured UniDic data.
 // aType is independent of the contextual connection rule (tag[5]).
 // A normal noun and a homographic place name are different lexical entries.
function nounAccentEvidence(surface,reading,properOnly=false){
 if(!lex)return null;
 const s=norm(surface),r=hira(norm(reading));
 const rows=(lex.entries[s]||[]).filter(t=>t[0]===r&&tag(t)[0]==='名詞'&&tag(t)[1]!=='助動詞語幹');
 const ordinary=rows.filter(t=>tag(t)[1]!=='固有名詞'),proper=rows.filter(t=>tag(t)[1]==='固有名詞');
 const chosen=properOnly?proper:ordinary.length?ordinary:proper;
 if(!chosen.length)return null;
 return {values:uniq(chosen.flatMap(t=>t[3]).filter(a=>Number.isInteger(a)&&a>=0&&a<=mora(r))),proper:chosen===proper};
}
// Prefer a reading-matched proper noun only when there is no ordinary noun;
// a teacher can explicitly select the proper noun category instead.
 // Allow a place name plus a named facility suffix."""),
("""const proper=(w,read,asPrefix=false)=>{const list=(lex.entries[w]||[]).filter(t=>!read||(asPrefix?read.startsWith(t[0]):read===t[0])).filter(t=>tag(t)[0]==='名詞').sort((a,b)=>a[6]-b[6]);return !!list.length&&tag(list[0])[1]==='固有名詞'};""",
"""const proper=(w,read,asPrefix=false)=>{const list=(lex.entries[w]||[]).filter(t=>!read||(asPrefix?read.startsWith(t[0]):read===t[0])).filter(t=>tag(t)[0]==='名詞'&&tag(t)[1]!=='助動詞語幹');return list.some(t=>tag(t)[1]==='固有名詞')&&!list.some(t=>tag(t)[1]!=='固有名詞')};"""),
("""if(rows.length)return uniq(rows.filter(noun).flatMap(t=>t[3]));""",
"""if(rows.length)return nounAccentEvidence(s,r)?.values||[];"""),
("""nominalStem,nominalAccents,nominalRoles""","""nominalStem,nominalAccents,nounAccentEvidence,nominalRoles"""),
])
edit('a5-reading.js',[
("let ls=(lexical[left]||[]).filter(v=>v[4]===0&&v[2].includes('名詞')&&v[5]?.some(x=>x[0]==='名詞')&&v[3].length).map(v=>({reading:v[0],values:v[3]}));",
 "let ls=(lexical[left]||[]).filter(v=>v[4]===0&&v[2].includes('名詞')&&v[5]?.some(x=>x[0]==='名詞')).map(v=>({reading:v[0],values:standaloneNounAccent(left,v[0])?.values||[]})).filter(v=>v.values.length);"),

("""const known=accentData.exact[word+'\\t'+reading]||[];
 if(known.length&&barePos(word,reading).includes('名詞'))return {surface:word,reading,values:known,lexical:true,prefixed:false,predicate:M.nominalRoles(word,reading).predicate};""",
"""const known=standaloneNounAccent(word,reading);
 if(known?.values.length)return {surface:word,reading,values:known.values,lexical:true,prefixed:false,predicate:M.nominalRoles(word,reading).predicate};"""),
("""function accents(s,r,kind='word',pos='',picked=null)""",
"""// Re-extract standalone noun aType from POS-aware records instead of the
// legacy flat accent index. The compact lexical fallback uses category
// specific aType and excludes rank-1 variants when a rank-0 entry exists.
function standaloneNounAccent(s,r,proper=false){
 const word=norm(s),k=hira(norm(r)),valid=a=>unique(a.filter(v=>Number.isInteger(v)&&v>=0&&v<=moraCount(k)));
 const evidence=window.A5Morph?.nounAccentEvidence(word,k,proper);
 if(evidence)return {values:evidence.values,source:evidence.values.length?(evidence.proper?'UniDic（固有名詞・表記と読み一致）':'UniDic（名詞・表記と読み一致）'):'UniDic（語彙アクセント要確認）'};
 const all=(lexical[word]||[]).filter(v=>v[0]===k&&v[2].includes('名詞'));
 if(!all.length)return proper&&window.A5Morph?.nounAccentEvidence(word,k)?{values:[],source:'固有名詞（アクセント要確認）'}:null;
 const primary=all.filter(v=>v[4]===0),category=primary.flatMap(v=>(v[5]||[]).filter(t=>t[0]==='名詞'));
 // Explicit proper-noun classification must not fall through to an ordinary noun.
 if(proper&&category.length)return {values:[],source:'固有名詞（アクセント要確認）'};
 const values=valid(category.length?category.flatMap(v=>v[2]):(primary.length?primary:all).flatMap(v=>v[3]));
 return {values,source:values.length?'UniDic（名詞・表記と読み一致）':'UniDic（語彙アクセント要確認）'};
}
function accents(s,r,kind='word',pos='',picked=null)"""),
("""const ps=pos?[pos]:partsOfSpeech(s,r,kind).values;
 if(picked?.chain)""",
"""const ps=pos?[pos]:partsOfSpeech(s,r,kind).values;
 // An explicit standalone noun (or unambiguous automatic noun) must never
 // pick up the accent of an unrelated proper noun or affix in the flat index.
 const nounOnly=ps.length>0&&ps.every(p=>p==='名詞'||p==='固有名詞');
 if(nounOnly){const a=standaloneNounAccent(s,k,pos==='固有名詞');if(a)return a;}
 if(picked?.chain)"""),
("""if(ps.includes('名詞')||!ps.length){const branch=rightBranchCompound""",
"""if(ps.includes('名詞')||ps.includes('固有名詞')||!ps.length){const branch=rightBranchCompound"""),
("""(!pos||morph.positions.includes(pos)||pos==='形状詞'&&morph.positions.includes('名詞'))""",
"""(!pos||morph.positions.includes(pos)||['形状詞','固有名詞'].includes(pos)&&morph.positions.includes('名詞'))"""),
("""if(ps.includes('名詞')||!ps.length){const c=compoundAccent""",
"""if(ps.includes('名詞')||ps.includes('固有名詞')||!ps.length){const c=compoundAccent"""),
])
edit('a5-vocab-editor.js',[
("""r.kind,r.pos==='固有名詞'?'名詞':r.pos,picked&&r.manualPredType""","""r.kind,r.pos,picked&&r.manualPredType"""),
])
p=root/'index.html'
s=p.read_text()
assert s.count('0.18.2')==11
p.write_text(s.replace('0.18.2','0.18.3'))
