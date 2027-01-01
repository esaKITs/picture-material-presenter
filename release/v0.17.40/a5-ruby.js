(()=> {
  const han=/[\p{Script=Han}々〆]/u;
  const norm=s=>String(s??'').normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
  function generate(surface,reading){
    const s=String(surface??'').trim(), r=norm(reading).replace(/\s/g,'');
    if(!s||!r||!han.test(s)||r.length>300||s.length>300)return '';
    const tokens=s.match(/[\p{Script=Han}々〆]+|[ぁ-ゖァ-ヺー]+|[^\p{Script=Han}々〆ぁ-ゖァ-ヺー]+/gu)||[];
    const memo=new Map();
    function walk(i,j){
      const key=i+':'+j;if(memo.has(key))return memo.get(key);
      if(i===tokens.length)return j===r.length?['']:[];
      const t=tokens[i],n=norm(t).replace(/\s/g,''),out=[];
      function append(prefix,end){for(const suffix of walk(i+1,end)){out.push(prefix+suffix);if(out.length>1)return}}
      if(han.test(t)){
        for(let end=j+1;end<=r.length&&out.length<2;end++){
          const y=r.slice(j,end);if(!/^[ぁ-ゖー]+$/.test(y))break;
          append(t+'['+y+']',end);
        }
      }else if(r.startsWith(n,j))append(t,j+n.length);
      else if(/^[\s\p{P}\p{S}]+$/u.test(t))append(t,j);
      memo.set(key,out.slice(0,2));return memo.get(key);
    }
    const found=walk(0,0);
    return found.length===1?found[0]:'';
  }
  // Preserve the registered katakana runs; convert only kanji to their reading.
  // Do not change the underlying mora sequence used by pitch and devoicing.
  function mixedKana(surface,reading,explicitRuby=''){
    const r=String(reading??'').trim(),s=String(surface??'').normalize('NFKC').trim();
    if(!r)return '';
    const comparable=x=>norm(x).replace(/[\s\p{P}\p{S}]/gu,'');
    const replaceRuby=x=>String(x??'').replace(/([\p{Script=Han}々〆]+)\[([^\[\]]+)\]/gu,(_,h,y)=>y);
    const candidates=[s,replaceRuby(generate(s,r)),replaceRuby(explicitRuby)];
    return candidates.find(x=>x&&!han.test(x)&&comparable(x)===comparable(r))||r;
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function html(value,highlight=''){
    let out='',last=0;const src=String(value??''),pattern=/([\p{Script=Han}々〆]+)\[([^\[\]]+)\]/gu;
    function plain(s){return highlight?String(s).split(highlight).map(esc).join('<span class="hl">'+esc(highlight)+'</span>'):esc(s)}
    for(const m of src.matchAll(pattern)){out+=plain(src.slice(last,m.index))+'<ruby>'+plain(m[1])+'<rt>'+esc(m[2])+'</rt></ruby>';last=m.index+m[0].length}
    return out+plain(src.slice(last));
  }
  const api={generate,mixedKana,html,hasKanji:s=>han.test(String(s??''))};
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(typeof window!=='undefined')window.A5Ruby=api;
})();
