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
const ptext=(s,sz,settings={})=>'<a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="ja-JP" sz="'+Math.round(sz*100)+'" b="'+(settings.bold?'1':'0')+'">'+fill(settings.color||'222222')+'<a:latin typeface="'+esc(settings.font||'Arial')+'"/><a:ea typeface="'+esc(settings.font||'Yu Gothic')+'"/></a:rPr><a:t>'+esc(s)+'</a:t></a:r><a:endParaRPr lang="ja-JP"/></a:p>';
function text(id,s,x,y,w,h,sz,settings,name='答え'){return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+esc(name)+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(x,y,w,h)+'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="none" anchor="ctr" lIns="0" rIns="0" tIns="0" bIns="0"><a:normAutofit/></a:bodyPr><a:lstStyle/>'+String(s).split(/\r?\n/).map(v=>ptext(v,sz,settings)).join('')+'</p:txBody></p:sp>'}
function shape(id,x,y,w,h,geometry,c,stroke,sw=1,name='図形'){return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+esc(name)+'"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(x,y,w,h)+'<a:prstGeom prst="'+geometry+'"><a:avLst/></a:prstGeom>'+(c?fill(c):'<a:noFill/>')+'<a:ln w="'+Math.round(sw*12700)+'">'+(stroke?fill(stroke):'<a:noFill/>')+(geometry==='ellipse'?'<a:prstDash val="dot"/>':'')+'</a:ln></p:spPr></p:sp>'}
function path(id,pts,c,sw,name,alpha=100000){
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(.01,Math.max(...xs)-x),h=Math.max(.01,Math.max(...ys)-y),px=p=>'<a:pt x="'+emu(p[0]-x)+'" y="'+emu(p[1]-y)+'"/>';
 return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+esc(name)+'"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(x,y,w,h)+'<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/><a:pathLst><a:path w="'+emu(w)+'" h="'+emu(h)+'" fill="none"><a:moveTo>'+px(pts[0])+'</a:moveTo>'+pts.slice(1).map(p=>'<a:lnTo>'+px(p)+'</a:lnTo>').join('')+'</a:path></a:pathLst></a:custGeom><a:noFill/><a:ln w="'+Math.round(sw*12700)+'" cap="rnd">'+fill(c,alpha)+'<a:round/></a:ln></p:spPr></p:sp>';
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
  const a=answers[i],y=baseY+i*rowH,settings={color:opt.textColor,font:opt.font,bold:opt.bold},ms=mSplit(a.reading),display=a.text||'',hasKana=(opt.script==='kana'||opt.script==='katakana')&&ms.length&&display.replace(/\s/g,'')===ms.join(''),pitch=hasKana&&a.drop!==''&&a.drop!=null&&Number.isInteger(Number(a.drop))&&Number(a.drop)>=0&&Number(a.drop)<=ms.length;
  let content='',gid=next(),size=Math.min(answers.length>1?40:58,Math.max(11,Math.floor(640/Math.max(4,[...display].length))));
  if(hasKana&&(pitch||a.devoice?.length)){
   const cell=Math.min(8.9/ms.length,size/72*1.22),left=(10-cell*ms.length)/2,yy=y+(answers.length>1?.19:.6);
   ms.forEach((m,j)=>{content+=text(next(),m,left+j*cell,yy,cell,rowH*.52,size,settings,'モーラ '+(j+1));if(a.devoice?.includes(j+1))content+=shape(next(),left+j*cell+.025,yy+.045,Math.max(.04,cell-.05),Math.min(.73,rowH*.44),'ellipse',null,opt.devoiceColor,1.1,'母音無声化')});
   if(pitch){const d=Number(a.drop),levels=ms.map((_,j)=>d===1?j===0:j>0&&(d===0||j<d)),high=yy-.08,low=yy+rowH*.44,pts=[[left,levels[0]?high:low]];
    for(let j=1;j<ms.length;j++)if(levels[j]!==levels[j-1]){const xx=left+j*cell,old=levels[j-1]?high:low,newY=levels[j]?high:low;if(opt.pitchStyle==='straight')pts.push([xx,old],[xx,newY]);else for(let k=0;k<=8;k++){const t=k/8;pts.push([xx-cell*.24+cell*.48*t,old+(newY-old)*t*t*(3-2*t)])}}
    pts.push([left+cell*ms.length,levels.at(-1)?high:low]);
    if(opt.accentStyle!=='nucleus')content+=path(next(),pts,opt.pitchColor,opt.pitchWidth,'ピッチ線',opt.pitchAlpha);
    if(d>0&&['nucleus','both'].includes(opt.accentStyle)){const xx=left+(d-.1)*cell;content+=path(next(),[[xx-cell*.55,high-.1],[xx,high-.1],[xx,high+.11]],opt.nucleusColor,2,'アクセント核')}
   }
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
