/* Reduced-quality teaching copies, not DRM. No original file is included. */
(()=> {
 const presets={protect:{width:480,height:360,quality:.48},strong:{width:320,height:240,quality:.38},standard:{width:720,height:540,quality:.58}};
 function policy(mode='protect',credit=''){return {...(presets[mode]||presets.protect),mode:Object.hasOwn(presets,mode)?mode:'protect',credit:String(credit||'').trim().slice(0,80)}}
 function pack(data){
   const m=String(data||'').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/);
   if(!m)throw Error('配布用画像を作成できませんでした。');
   return m[1].match(/.{1,512}/g).reverse();
 }
 function unpack(parts){
   if(!Array.isArray(parts)||!parts.length||parts.length>8192||parts.some(p=>typeof p!=='string'||p.length<1||p.length>512||!/^[A-Za-z0-9+/]+={0,2}$/.test(p)))throw Error('配布用画像データが不正です。');
   const s=parts.slice().reverse().join('');
   if(!/^[A-Za-z0-9+/]+={0,2}$/.test(s)||s.length%4)throw Error('配布用画像データが不正です。');
   return 'data:image/jpeg;base64,'+s;
 }
 function addCredit(canvas,credit){
   credit=String(credit||'').trim().slice(0,80);if(!credit)return;
   const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,size=Math.max(9,Math.round(Math.min(w,h)*.045)),padding=Math.max(3,Math.round(size*.32));
   ctx.save();ctx.font=size+'px system-ui,sans-serif';ctx.textAlign='right';ctx.textBaseline='bottom';
   const text=credit;const area=Math.max(1,Math.min(w-2*padding,ctx.measureText(text).width+2*padding));
   ctx.fillStyle='rgba(255,255,255,.78)';ctx.fillRect(w-area-padding,h-size-padding*3,area+padding,size+padding*3);
   ctx.fillStyle='#252525';ctx.fillText(text,w-padding,h-padding,Math.max(1,w-2*padding));ctx.restore();
 }
 const api={policy,pack,unpack,addCredit};if(typeof module==='object'&&module.exports)module.exports=api;if(typeof window!=='undefined')window.A5ImageProtection=api;
})();
