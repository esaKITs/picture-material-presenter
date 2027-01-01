/* Editable 4:3 PowerPoint export. Uses the app's local JSZip, no network service. */
(function(g){
'use strict';
const A='http://schemas.openxmlformats.org/drawingml/2006/main',P='http://schemas.openxmlformats.org/presentationml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',REL='http://schemas.openxmlformats.org/package/2006/relationships',CT='application/vnd.openxmlformats-officedocument.presentationml.slide+xml';
const header='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',W=9144000,H=6858000,U=914400,emu=n=>Math.round(n*U);
const esc=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const color=(s,d='222222')=>/^#?[0-9a-f]{6}$/i.test(s||'')?s.replace('#',''):d;
const fill=(c,alpha=100000)=>'<a:solidFill><a:srgbClr val="'+color(c)+'">'+(alpha===100000?'':'<a:alpha val="'+alpha+'"/>')+'</a:srgbClr></a:solidFill>';
const xfrm=(x,y,w,h)=>'<a:xfrm><a:off x="'+emu(x)+'" y="'+emu(y)+'"/><a:ext cx="'+emu(w)+'" cy="'+emu(h)+'"/></a:xfrm>';
const mSplit=s=>g.A5Phonology?.mora(s)||String(s||'').match(/[ぁ-ゖァ-ヺー][ゃゅょぁぃぅぇぉャュョァィゥェォ]?/g)||[];
const ptext=(s,sz,settings={})=>{
 const runs=settings.runs||[{text:s}];
 return '<a:p><a:pPr algn="ctr"/>'+runs.map(r=>'<a:r><a:rPr lang="ja-JP" sz="'+Math.round(sz*100)+'" b="'+(settings.bold?'1':'0')+'">'+(r.outline?'<a:ln w="12700">'+fill(settings.color||'222222')+'</a:ln>'+fill('FFFFFF'):fill(settings.color||'222222'))+'<a:latin typeface="'+esc(settings.font||'Arial')+'"/><a:ea typeface="'+esc(settings.font||'Yu Gothic')+'"/></a:rPr><a:t xml:space="preserve">'+esc(r.text)+'</a:t></a:r>').join('')+'<a:endParaRPr lang="ja-JP"/></a:p>';
};

function text(id,s,x,y,w,h,sz,settings,name='答え'){return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+esc(name)+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(x,y,w,h)+'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="none" anchor="ctr" lIns="0" rIns="0" tIns="0" bIns="0"><a:normAutofit/></a:bodyPr><a:lstStyle/>'+String(s).split(/\r?\n/).map(v=>ptext(v,sz,settings)).join('')+'</p:txBody></p:sp>'}
function shape(id,x,y,w,h,geometry,c,stroke,sw=1,name='図形'){return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+esc(name)+'"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(x,y,w,h)+'<a:prstGeom prst="'+geometry+'"><a:avLst/></a:prstGeom>'+(c?fill(c):'<a:noFill/>')+'<a:ln w="'+Math.round(sw*12700)+'">'+(stroke?fill(stroke):'<a:noFill/>')+(geometry==='ellipse'?'<a:prstDash val="dot"/>':'')+'</a:ln></p:spPr></p:sp>'}
function path(id,pts,c,sw,name,alpha=100000){
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(.01,Math.max(...xs)-x),h=Math.max(.01,Math.max(...ys)-y),px=p=>'<a:pt x="'+emu(p[0]-x)+'" y="'+emu(p[1]-y)+'"/>';
 return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+esc(name)+'"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(x,y,w,h)+'<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/><a:pathLst><a:path w="'+emu(w)+'" h="'+emu(h)+'" fill="none"><a:moveTo>'+px(pts[0])+'</a:moveTo>'+pts.slice(1).map(p=>'<a:lnTo>'+px(p)+'</a:lnTo>').join('')+'</a:path></a:pathLst></a:custGeom><a:noFill/><a:ln w="'+Math.round(sw*12700)+'" cap="rnd">'+fill(c,alpha)+'<a:round/></a:ln></p:spPr></p:sp>';
}
// Convert exactly the shared SVG path into editable DrawingML cubic Bézier segments.
// No independent pitch calculation is performed here.
function editableCurve(id,d,viewBox,left,top,width,height,opt,mapX=x=>x){
 const vb=String(viewBox).trim().split(/\s+/).map(Number);
 if(vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0)return '';
 const source=String(d||'').trim().split(/\s+/),commands=[],counts={M:2,L:2,C:6};
 for(let i=0;i<source.length;){const cmd=source[i++],n=counts[cmd];if(!n)return '';const v=source.slice(i,i+n).map(Number);if(v.length!==n||!v.every(Number.isFinite))return '';i+=n;commands.push({cmd,v})}
 if(commands[0]?.cmd!=='M')return '';
 const W=emu(width),H=emu(height),point=(x,y)=>'<a:pt x="'+Math.round((mapX(x)-vb[0])*W/vb[2])+'" y="'+Math.round((y-vb[1])*H/vb[3])+'"/>';
 const seg=commands.map(({cmd,v})=>cmd==='C'?'<a:cubicBezTo>'+point(v[0],v[1])+point(v[2],v[3])+point(v[4],v[5])+'</a:cubicBezTo>':cmd==='M'?'<a:moveTo>'+point(...v)+'</a:moveTo>':'<a:lnTo>'+point(...v)+'</a:lnTo>').join('');
 return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="ピッチ曲線"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(left,top,width,height)+'<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/><a:pathLst><a:path w="'+W+'" h="'+H+'" fill="none">'+seg+'</a:path></a:pathLst></a:custGeom><a:noFill/><a:ln w="'+Math.round(opt.pitchWidth*12700)+'" cap="rnd">'+fill(opt.pitchColor,opt.pitchAlpha)+'<a:round/></a:ln></p:spPr></p:sp>';
}
function attachGroups(tokens){
 const groups=[];let prefix='';
 for(const t of tokens){if(t.start&&t.span){groups.push({...t,text:prefix+t.text});prefix=''}else if(groups.length)groups.at(-1).text+=t.text;else prefix+=t.text}
 return groups;
}
function kanaGroups(reading){return attachGroups(g.A5Phonology.tokens(reading).map(t=>({text:t.text,start:t.index,span:t.index?1:0})))}
function romanGroups(reading,display){const a=g.A5RomajiCore?.alignText(reading,display);return a?attachGroups(a):null}
function romanRuns(m,devoice){
 if(m.span!==1||!devoice?.includes(m.start))return null;
 const i=m.text.search(/[aeiou](?=[^aeiou]*$)/i);
 return i<0?null:[{text:m.text.slice(0,i)},{text:m.text[i],outline:true},{text:m.text.slice(i+1)}].filter(r=>r.text);
}
function romanWidth(text,settings,sz){
 // Measure prefixes in the selected font so the curve follows the continuous word, including kerning.
 const ctx=g.document?.createElement('canvas').getContext('2d');
 if(ctx){ctx.font=(settings.bold?'bold ':'')+sz+'pt '+JSON.stringify(settings.font||'Arial');return ctx.measureText(text).width/96}
 return [...text].length*sz/72*.60;
}
function pic(id,im,x,y,w,h){const s=Math.min(w/im.width,h/im.height),iw=im.width*s,ih=im.height*s;return '<p:pic><p:nvPicPr><p:cNvPr id="'+id+'" name="教材画像"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>'+xfrm(x+(w-iw)/2,y+(h-ih)/2,iw,ih)+'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>'}
function group(id,xml,name){return '<p:grpSp><p:nvGrpSpPr><p:cNvPr id="'+id+'" name="'+esc(name)+'"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+W+'" cy="'+H+'"/><a:chOff x="0" y="0"/><a:chExt cx="'+W+'" cy="'+H+'"/></a:xfrm></p:grpSpPr>'+xml+'</p:grpSp>'}
function timing(ids){if(!ids.length)return '';let n=3;const item=id=>{const a=n++,b=n++,c=n++,d=n++;return '<p:par><p:cTn id="'+a+'" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="'+b+'" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="'+c+'" presetID="1" presetClass="entr" presetSubtype="0" fill="hold" nodeType="clickEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="'+d+'" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="'+id+'"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'};
return '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'+ids.map(item).join('')+'</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst><p:bldLst>'+ids.map(id=>'<p:bldP spid="'+id+'" grpId="0" animBg="1"/>').join('')+'</p:bldLst></p:timing>'}
function slide(card,opt,stage,animate){
 let id=2;const next=()=>id++,ids=[];let xml='',answers=card.answers||[];if(card.image)xml+=pic(next(),card.image,.22,.15,9.56,answers.length?5.12:7.18);
 else xml+=text(next(),'画像未登録',.5,1,9,3,24,{color:'888888'},'画像未登録');
 const baseY=5.27,rowH=answers.length>1?1.05:1.95;
 for(let i=0;i<answers.length;i++){
  if(!animate&&i>=stage)break;
  const a=answers[i],y=baseY+i*rowH,settings={color:opt.textColor,font:opt.font,bold:opt.bold},ms=mSplit(a.reading),display=a.text||'',isRoman=opt.script==='romaji',hasKana=(opt.script==='kana'||opt.script==='katakana')&&ms.length&&display===a.reading;
  const groups=isRoman?romanGroups(a.reading,display):hasKana?kanaGroups(a.reading):null;
  const aligned=!!(groups?.length&&ms.length&&groups.reduce((sum,m)=>sum+m.span,0)===ms.length);
  const hasDrop=aligned&&(g.A5Phonology.validPhrases(a.reading,a.phrases)||a.drop!==''&&a.drop!=null&&Number.isInteger(Number(a.drop))&&Number(a.drop)>=0&&Number(a.drop)<=ms.length);
  const manual=aligned?g.A5Phonology.validPitchHeights(a.reading,a.pitchHeights):null,wantCurve=aligned&&(a.curve??((hasDrop||manual)&&['curve','both'].includes(opt.accentStyle))),wantNucleus=aligned&&(a.nucleus??(hasDrop&&['nucleus','both'].includes(opt.accentStyle)));
  let content='',gid=next(),size=Math.min(answers.length>1?40:58,Math.max(11,Math.floor(640/Math.max(4,[...display].length))));
  if(aligned&&(wantCurve||wantNucleus||a.devoice?.length)){
   const total=arr=>arr.reduce((sum,w)=>sum+w,0);
   const romanWidths=()=>{let prefix='',prev=0;return groups.map(m=>{prefix+=m.text;const measured=romanWidth(prefix,settings,size),width=measured-prev;prev=measured;return Math.max(.01,width)})};
   // Allocate enough room for contracted kana and punctuation within the mora group.
   let kanaCell=size/72*1.22;
   let widths=isRoman?romanWidths():groups.map(m=>kanaCell*Math.max(m.span,[...m.text].length));
   if(total(widths)>8.9){size=Math.max(5,size*8.9/total(widths));kanaCell=size/72*1.22;widths=isRoman?romanWidths():groups.map(m=>kanaCell*Math.max(m.span,[...m.text].length))}
   const scale=Math.min(1,8.9/total(widths));widths=widths.map(w=>w*scale);
   const full=total(widths),left=(10-full)/2,yy=y+(answers.length>1?.19:.6),edges=[];
   let cx=left;
   if(isRoman){const runs=groups.flatMap(m=>romanRuns(m,a.devoice)||[{text:m.text}]);content+=text(next(),display,.4,yy,9.2,rowH*.52,size,{...settings,runs},'ローマ字の答え')}
   groups.forEach((m,j)=>{const w=widths[j];
    if(!isRoman)content+=text(next(),m.text,cx,yy,w,rowH*.52,size,settings,'モーラ '+m.start);
    if(!isRoman&&a.devoice?.includes(m.start))content+=shape(next(),cx+.025,yy+.045,Math.max(.04,Math.min(w,kanaCell*scale)-.05),Math.min(.73,rowH*.44),'ellipse',null,opt.devoiceColor,1.1,'母音無声化');
    for(let k=0;k<m.span;k++)edges.push([cx+w*k/m.span,cx+w*(k+1)/m.span]);cx+=w;
   });
   // Rebase all path control points to the same measured mora boundaries as the text.
   const xAt=t=>{t=Math.max(0,Math.min(ms.length,t));const i=Math.min(ms.length-1,Math.floor(t)),e=edges[i];return e[0]+(e[1]-e[0])*(t-i)};
   const mapX=x=>(xAt(x*ms.length/100)-left)/full*100;
   const d=hasDrop?Number(a.drop)||0:'',ref=a.phrases||d,high=yy-.16,low=yy+rowH*.48;
   if(wantCurve){const geometry=g.A5Phonology.pitchCurveGeometry(a.reading,ref,manual),dpath=g.A5Phonology.path(a.reading,ref,'curve',[],manual);if(geometry&&dpath)content+=editableCurve(next(),dpath,geometry.viewBox,left,high,full,low-high,opt,mapX)}
   if(wantNucleus)for(const n of g.A5Phonology.nuclei(a.reading,a.phrases,d)){if(n<1||n>ms.length)continue;const xx=xAt(n-1+.85);content+=path(next(),[[xAt(n-1+.30),yy-.08],[xx,yy-.08],[xx,yy+.13]],opt.nucleusColor,2,'アクセント核')}
  }else if(opt.script==='ruby'&&a.ruby){
   const chunks=[],re=/([\p{Script=Han}々〆]+)\[([^\[\]]+)\]/gu;let end=0;for(const m of a.ruby.matchAll(re)){if(m.index>end)chunks.push([a.ruby.slice(end,m.index),'']);chunks.push([m[1],m[2]]);end=m.index+m[0].length}if(end<a.ruby.length)chunks.push([a.ruby.slice(end),'']);
   const cells=chunks.map(([s,r])=>Math.max([...s].length,[...r].length*.55)),sum=cells.reduce((s,v)=>s+v,0)||1,unit=Math.min(8.9/sum,size/72*1.1);let cx=(10-unit*sum)/2;
   for(let k=0;k<chunks.length;k++){const [s,r]=chunks[k],w=cells[k]*unit;content+=text(next(),s,cx,y+.28,w,rowH*.65,size,settings);if(r)content+=text(next(),r,cx,y+.05,w,rowH*.29,size*.43,settings,'ルビ');cx+=w}
  }else content+=text(next(),display,.4,y,9.2,rowH,size,settings);
  if(content){xml+=group(gid,content,'答え '+(i+1));if(animate)ids.push(gid)}
 }
 return header+'<p:sld xmlns:a="'+A+'" xmlns:r="'+R+'" xmlns:p="'+P+'"><p:cSld><p:bg><p:bgPr>'+fill('FFFFFF')+'<a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'+xml+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>'+timing(ids)+'</p:sld>'
}
async function build(template,cards,opt={},Zip=g.JSZip){
 opt={script:'kana',mode:'animation',textColor:'222222',pitchColor:'6684CF',nucleusColor:'111111',devoiceColor:'444444',pitchWidth:2,pitchAlpha:50000,accentStyle:'both',pitchStyle:'curve',...opt};
 const zip=await Zip.loadAsync(template),overrides=[],rid=[],sldIds=[];let count=0;
 for(let i=0;i<cards.length;i++){
  const card=cards[i],im=card.image,media='image'+(i+1)+'.jpeg';
  if(im)zip.file('ppt/media/'+media,im.base64,{base64:true});
  const stages=opt.mode==='slides'?Array.from({length:(card.answers?.length||0)+1},(_,i)=>i):[card.answers?.length||0];
  for(const stage of stages){const n=++count,id='rId'+(n+10);sldIds.push('<p:sldId id="'+(255+n)+'" r:id="'+id+'"/>');rid.push('<Relationship Id="'+id+'" Type="'+R+'/slide" Target="slides/slide'+n+'.xml"/>');overrides.push('<Override PartName="/ppt/slides/slide'+n+'.xml" ContentType="'+CT+'"/>');zip.file('ppt/slides/slide'+n+'.xml',slide(card,opt,stage,opt.mode==='animation'));zip.file('ppt/slides/_rels/slide'+n+'.xml.rels',header+'<Relationships xmlns="'+REL+'"><Relationship Id="rId1" Type="'+R+'/slideLayout" Target="../slideLayouts/slideLayout7.xml"/>'+(im?'<Relationship Id="rId2" Type="'+R+'/image" Target="../media/'+media+'"/>':'')+'</Relationships>')}
 }
 const update=async(n,fn)=>zip.file(n,fn(await zip.file(n).async('string')));
 await update('ppt/presentation.xml',s=>s.replace('<p:sldSz','<p:sldIdLst>'+sldIds.join('')+'</p:sldIdLst><p:sldSz'));
 await update('ppt/_rels/presentation.xml.rels',s=>s.replace('</Relationships>',rid.join('')+'</Relationships>'));
 await update('[Content_Types].xml',s=>s.replace('</Types>',overrides.join('')+'</Types>'));
 await update('docProps/app.xml',s=>s.replace(/<Slides>\d+<\/Slides>/,'<Slides>'+count+'</Slides>'));
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:3}});
}
const api={build};if(typeof module!=='undefined')module.exports=api;else g.A5Pptx=api;
})(typeof window!=='undefined'?window:globalThis);

