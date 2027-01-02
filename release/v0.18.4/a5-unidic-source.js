/* Lossless, exact UniDic kana-accent 2.1.2 lexical index.
 * The compressed file preserves all 30 original CSV fields and source row numbers.
 * The two search keys never aggregate lexical entries or discard POS distinctions.
 */
(()=>{
 const norm=s=>String(s??'').normalize('NFKC').trim();
 const hira=s=>norm(s).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 let header,bytes,so,ro,rp,body,promise;
 const find=(a,k)=>{let l=0,h=a.length;while(l<h){const m=(l+h)>>>1;if(a[m]<k)l=m+1;else h=m;}return a[l]===k?l:-1};
 function init(buffer){
  const len=new DataView(buffer).getUint32(0,true);
  const h=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,len)));
  if(h.format!=='A5-UniDic-Lex-v1'||h.fields.length!==30)throw Error('UniDic検索データの形式が不正です');
  let at=4+len;
  so=new Uint32Array(buffer,at,h.surfaceKeys.length+1);at+=so.byteLength;
  ro=new Uint32Array(buffer,at,h.readingKeys.length+1);at+=ro.byteLength;
  rp=new Uint32Array(buffer,at,h.readingPointers);at+=rp.byteLength;
  bytes=new Uint8Array(buffer);body=at;header=h;
  if(body+so[so.length-1]!==bytes.length)throw Error('UniDic検索データの長さが不正です');
  return {records:h.records,source:h.source,digest:h.recordDigest};
 }
 function decode(ptr){let i=body+ptr;
  const get=()=>{let v=0,shift=0,c;do{if(i>=bytes.length||shift>28)throw Error('UniDicの項目が不正です');c=bytes[i++];v+=(c&127)*2**shift;shift+=7;}while(c&128);return v};
  const number=get(),fields=header.fields.map(()=>header.strings[get()]);
  return {number,fields,next:i-body};
 }
 function exact(surface,reading=''){
  if(!header)return [];const n=find(header.surfaceKeys,norm(surface));
  if(n<0)return [];const out=[],r=hira(reading);
  for(let p=so[n];p<so[n+1];){const row=decode(p);if(!r||hira(row.fields[21])===r)out.push(row);p=row.next}
  return out;
 }
 function byReading(reading){
  if(!header)return [];const n=find(header.readingKeys,hira(reading));if(n<0)return [];
  const out=[];for(let i=ro[n];i<ro[n+1];i++)out.push(decode(rp[i]));return out;
 }
 const isKana=s=>/^[ぁ-ゖァ-ヺー]+$/.test(norm(s));
 function matching(surface,reading,pos='',base=false){
  let rows=exact(surface,reading);
  const accept=({fields:f})=>{
   if(f[4]==='名詞'&&f[5]==='助動詞語幹')return false;
   if(pos==='固有名詞')return f[4]==='名詞'&&f[5]==='固有名詞';
   if(pos==='名詞')return f[4]==='名詞'&&f[5]!=='固有名詞';
   if(pos==='定型表現')return f[4]==='感動詞';
   if(pos&&f[4]!==pos)return false;
   if(!pos&&(['接頭辞','接尾辞','助動詞','助詞','補助記号','記号'].includes(f[4])||f[4]==='名詞'&&f[5]==='固有名詞'))return false;
   return !base||!['動詞','形容詞'].includes(f[4])||['終止形-一般','連体形-一般'].includes(f[9]);
  };
  let selected=rows.filter(accept);
  // Prefer the exact orthographic entry, even for kana. Only search
  // by reading if there is no exact spelling/reading match.
  if(isKana(surface)&&hira(surface)===hira(reading)&&!rows.length){
   selected=byReading(reading).filter(accept);
  }
  return selected;
 }
 function evidence(surface,reading,pos='',base=false,group=''){
  if(!header)return null;
  let rows=matching(surface,reading,pos,base);
  if(group)rows=rows.filter(({fields:f})=>groupOf(f[8])===group);
  if(!rows.length)return null;
  const n=[...hira(reading).replace(/[ゃゅょぁぃぅぇぉゎ]/g,'')].length;
  const values=[...new Set(rows.flatMap(({fields:f})=>f[27].split(',').filter(v=>/^\d+$/.test(v)).map(Number)).filter(v=>v<=n))].sort((a,b)=>a-b);
  return {values,rows,source:'UniDic原データ（'+(pos||'語彙項目')+'・表記／読み照合）'};
 }
 const groupOf=c=>/^五段/.test(c)?'I':/^[上下]一段/.test(c)?'II':/^[カサ]行変格/.test(c)?'III':'';
 function lemmaProfiles(surface,reading){
  const profiles=new Map();
  for(const row of matching(surface,reading,'動詞',true)){const g=groupOf(row.fields[8]);if(g&&!profiles.has(g))profiles.set(g,evidence(surface,reading,'動詞',true,g).values)}
  return [...profiles].map(([group,values])=>({group,values}));
 }
 function pureProper(surface,reading){
  const rows=exact(surface,reading).filter(({fields:f})=>f[4]==='名詞'&&f[5]!=='助動詞語幹');
  return rows.length?rows.every(({fields:f})=>f[5]==='固有名詞'):null;
 }
 function load(){return promise??=(async()=>{
  const res=await fetch('a5-unidic-source.bin.gz');if(!res.ok)throw Error('UniDic原データ検索辞書を読み込めません');
  let buffer=await res.arrayBuffer();const magic=new Uint8Array(buffer,0,2);
  if(magic[0]===31&&magic[1]===139)buffer=await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return init(buffer);
 })().catch(e=>{promise=null;throw e})}
 window.A5UniDic={load,init,exact,byReading,evidence,lemmaProfiles,pureProper,get ready(){return !!header}};
})();
