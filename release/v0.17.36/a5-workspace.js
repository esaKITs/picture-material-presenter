/* A-5 teacher workspace: distinct editing/review, slideshow and learner preview.
 * All actions reuse the existing material and presentation engine. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
let workMode='work',selectedTab='edit',previewCardIds=[],previewIndex=0,renderedListKey='',labelRows=[],labelBusy=false;
const isWorking=()=>workMode==='work'&&!learnerMode;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const btn=(text,fn,id,primary=false)=>{const b=el('button',primary?'primary':'',text);b.type='button';if(id)b.id=id;b.addEventListener('click',fn);return b};
const header=document.querySelector('#app>header'), dock=$('presentationDock'),main=document.querySelector('#app>main');
const modeStatus=el('span','', '教材編集・確認');modeStatus.id='a5ModeStatus';modeStatus.setAttribute('role','status');header.append(modeStatus);
const workTitle=el('div');workTitle.id='a5WorkTitle';header.append(workTitle);
const nav=el('nav');nav.id='a5WorkspaceNav';nav.setAttribute('aria-label','教材の作業メニュー');header.append(nav);
const tabs=el('div');tabs.id='a5WorkTabs';nav.append(tabs);
const ribbon=el('div');ribbon.id='a5WorkRibbon';nav.append(ribbon);ribbon.setAttribute('role','group');
const exit=btn('提示を終了',()=>endPresentation(),'a5PresentExit');header.append(exit);
const listPane=el('section');listPane.id='a5WorkCards';listPane.setAttribute('aria-label','カード一覧');
listPane.append(el('h3','a5-work-heading','カード一覧'));const list=el('div','a5-work-list');listPane.append(list);main.append(listPane);
const inspector=el('section');inspector.id='a5WorkInspector';inspector.setAttribute('aria-label','現在のカード');inspector.append(el('h3','a5-work-heading','現在のカード'));
const info=el('dl');inspector.append(info);inspector.append(btn('このカードを編集',()=>editCard(),null,true));main.append(inspector);
const footer=el('div');footer.id='a5WorkFooter';footer.append(btn('カード一覧',openCardPicker,'a5WorkCardList'),btn('カード編集',()=>editCard(),'a5WorkEdit'),btn('▶ 授業で提示',()=>startPresentation(false),'a5PresentCurrent',true));dock.append(footer);
dock.append(btn('このカードを修正',()=>editCard(true),'a5PresentEdit'));
const picker=el('dialog');picker.id='a5CardPicker';picker.setAttribute('aria-labelledby','a5CardPickerTitle');
const ph=el('header'),pt=el('h2','','カード一覧');pt.id='a5CardPickerTitle';ph.append(pt,btn('閉じる',()=>picker.close()));picker.append(ph);const pickList=el('div','a5-work-list');picker.append(pickList);const pf=el('footer');pf.append(btn('作業画面に戻る',()=>picker.close(),null,true));picker.append(pf);document.body.append(picker);
function openCardPicker(){renderCards(pickList);picker.showModal()}
function jump(pos){if(pos<0||pos>=order.length)return;saveInk();idx=pos;answerVisible=false;accentVisible=false;renderCard();if(picker.open)picker.close()}
function renderCards(target){const scroll=target.scrollTop;target.replaceChildren();
 for(const [pos,i] of order.entries()){
  const c=cards[i];if(!c)continue;const b=btn('',()=>jump(pos));b.className='a5-work-card';b.setAttribute('aria-current',String(pos===idx));b.setAttribute('aria-label',(pos+1)+' '+(c.answer?.kanji||c.answer?.kana||c.name||'カード'));
  if(c.type==='image'&&c.url){const im=el('img','a5-work-thumb');im.src=c.url;im.alt='';im.loading='lazy';b.append(im)}else{b.append(el('span','a5-work-thumb',c.type==='pdf'?'PDF '+c.pageNo:'画像なし'))}
  const tx=el('span');tx.append(el('strong','', (pos+1)+' '+(c.answer?.kanji||c.answer?.kana||'答え未登録')),el('small','',c.answer?.cardCode||c.tagCode||c.name||''));b.append(tx);target.append(b);
 }
 target.scrollTop=scroll;
}
function showInfo(){const a=current()?.answer||{};info.replaceChildren();
 for(const [k,v] of [['提示テキスト',a.kanji||a.kana],['読み',a.kana||a.reading],['ローマ字',a.romaji],['アクセント核（前から）',String(a.accentDrop??'')],['母音無声化',a.devoiceMora],['カードID',a.cardCode||current()?.tagCode]]){info.append(el('dt','',k),el('dd','',v||'—'))}
}
function update(){
 const c=current();if(!c)workMode='work';
 document.body.classList.toggle('a5-working',!!c&&isWorking());
 document.body.classList.toggle('a5-presenting',!!c&&workMode==='present'&&!learnerMode);
 modeStatus.textContent=learnerMode?'学習者練習中':workMode==='present'?'授業提示中':'教材編集・確認';
 workTitle.textContent=c?teacherExportName():'';
 if(c&&isWorking()){
  const key=order.map(i=>{const c=cards[i];return [c?.id,c?.answer?.kanji,c?.answer?.kana,c?.url,c?.tagCode].join(':')}).join('|')+'@'+idx;
  if(key!==renderedListKey){renderedListKey=key;renderCards(list);if(picker.open)renderCards(pickList)}
  showInfo();
 }
 if(c){$('a5WorkEdit').disabled=false;$('a5PresentCurrent').disabled=false}
}
function redraw(){update();requestAnimationFrame(()=>{if(!current())return;applyFit();resizeDraw(false);restoreInk();renderAnswer();renderAccent();renderDevoice();syncAvailableControls();if(current()?.type==='pdf'){const t=++currentRenderToken;if(activePdfRender)activePdfRender.cancel();renderPdfCard(current(),t).catch(console.error)}})}
function revealReview(){const c=current();if(!c||!isWorking()||drawingMode||layoutEditMode)return;answerVisible=true;chooseInitialAnswerMode(c);if(promptFirst(c))predicateStage=2;accentVisible=$('accentAutoMode').value!=='off'&&hasAccent(c);updateAnswerAction();syncAvailableControls();renderAnswer();renderAccent();renderDevoice()}
function endPresentation(redrawPage=true){if(learnerMode)setLearnerMode(false);if(drawingMode)setDrawingMode(false);if(layoutEditMode)setLayoutEdit(false);workMode='work';setPanel(false);$('secondaryTools').classList.remove('open');$('mobileMoreBtn').setAttribute('aria-expanded','false');update();if(redrawPage){revealReview();redraw()}}
function startPresentation(first){if(!current())return;setPanel(false);hideSourceFollowup();if(learnerMode)setLearnerMode(false);if(drawingMode)setDrawingMode(false);if(layoutEditMode)setLayoutEdit(false);workMode='present';saveInk();if(first)idx=0;answerVisible=false;accentVisible=false;update();renderCard();toast('授業提示を開始しました')}
function editCard(fromPresentation=false,column=null){setPanel(false);$('secondaryTools').classList.remove('open');$('mobileMoreBtn').setAttribute('aria-expanded','false');if(drawingMode)setDrawingMode(false);if(layoutEditMode)setLayoutEdit(false);if(fromPresentation){openCurrentMaterialEditor({presentation:true,returnLabel:'修正して提示に戻る'})}else{endPresentation(false);openCurrentMaterialEditor({returnLabel:'教材の確認に戻る'})}if(column!=null){requestAnimationFrame(()=>{const c=$('a5veColumnJump');if(c){c.value=String(column);c.dispatchEvent(new Event('change',{bubbles:true}))}})}}
function panelTab(name,scrollTo){setPanel(true);const b=document.querySelector('#panelTabs [data-tab-target="'+name+'"]');if(b)b.click();else window.a5ShowPanelTab?.(name);if(scrollTo)requestAnimationFrame(()=>$(scrollTo)?.scrollIntoView({block:'start'}));else $('panelContent').scrollTop=0}
function filenameCheck(){if(!current())return;openLabels()}
function pdfLabelSettings(){if(current()?.type!=='pdf'){toast('PDFのカードを選んでください');return;}panelTab('build','tagRegionPreset')}
function openMappingFromRibbon(){panelTab('detail');$('openMappingBtn').click()}
function openDisplay(category){$('answerSettingsBtn').click();if(category){const b=[...document.querySelectorAll('#answerQuickDialog .quick-category')].find(b=>b.textContent.includes(category));b?.click()}}
async function newMaterial(){await goHome()}
async function renameCurrent(){if(currentMaterialIds.length!==1){showOpenMaterialDialog();$('openMaterialManage').click();return}const m=materials.find(m=>m.id===currentMaterialIds[0]);if(!m)return;showMaterialNameDialog('教材名を変更',materialTitle(m),'端末内での教材名を変更します。','保存する',async title=>{await materialEditWrites;const n={...m,displayName:title};if(!await dbPut(n))throw Error('名前を保存できませんでした');m.displayName=title;renderLibrary();update()})}
const menus=[
 ['file','ファイル',[['新規作成',newMaterial],['教材を開く',showOpenMaterialDialog],['自分用に保存',()=>saveTeacherMaterial('backup')],['教材名を変更',renameCurrent],['教材の管理',()=>{showOpenMaterialDialog();$('openMaterialManage').click()}]]],
 ['insert','挿入',[['画像・PDFを追加',()=>$('fileInput').click()],['提示テキストを追加・編集',()=>editCard()],['リストを読み込む',()=>$('panelVocabImportBtn').click()],['文字ラベルの確認',filenameCheck],['画像とテキストの対応付け',openMappingFromRibbon],['画像生成プロンプト',()=>{editCard();requestAnimationFrame(()=>document.querySelector('#a5VocabDialog [data-act=prompts]')?.click())}]]],
 ['edit','編集',[['カードを編集',()=>editCard()],['読み・アクセント・無声化',()=>editCard(false,1)],['活用形',()=>editCard(false,10)],['画像調整',()=>openImageAdjustment()],['カード一覧',openCardPicker]]],
 ['view','表示',[['答えの表記',()=>openDisplay('答えの表記')],['音声情報',()=>openDisplay('音声情報')],['文字の見た目',()=>openDisplay('文字の見た目')],['答えの配置',()=>openDisplay('答えの配置')],['画像の表示',()=>openDisplay('画像の表示')]]],
 ['slide','スライドショー',[['最初から提示',()=>startPresentation(true),true],['現在のカードから提示',()=>startPresentation(false),true],['練習方法',()=>$('practiceSettingsBtn').click()],['操作・書き込み設定',()=>$('toolsSettingsBtn').click()]]],
 ['output','配布・出力',[['学習者に配る',()=>panelTab('distribute'),true],['教師に配る',()=>saveTeacherMaterial('teacher'),true],['小テストを作る',()=>panelTab('quiz')],['PowerPointに書き出す',()=>$('exportPptxBtn').click()]]]
];
function selectTab(key){setPanel(false);selectedTab=key;for(const t of tabs.children)t.setAttribute('aria-pressed',String(t.dataset.tab===key));const m=menus.find(m=>m[0]===key);ribbon.replaceChildren();ribbon.setAttribute('aria-label',m[1]+'の操作');
 for(const [i,[name,fn,primary]] of m[2].entries()){ribbon.append(btn(name,()=>{if(!current())return;fn()},'a5Action-'+key+'-'+i,primary))}
}
for(const [key,title] of menus){const b=btn(title,()=>selectTab(key),'a5Tab-'+key);b.dataset.tab=key;tabs.append(b)}
selectTab('edit');
// Review learner material from the distribution pane. The sandboxed learner iframe reports only its current index.
function prepareLearnerPreview(preview,pkg){previewCardIds=preview?order.map(i=>cards[i]?.id):[];previewIndex=0;$('editLearnerPreview').hidden=!preview;$('closeLearnerPreview').textContent=preview?'配布設定に戻る':'閉じる'}
window.addEventListener('message',e=>{if(e.source!==$('learnerPreviewFrame').contentWindow||!$('learnerPreviewDialog').open||e.data?.type!=='a5-preview-card')return;const n=e.data.index;if(Number.isInteger(n)&&n>=0&&n<previewCardIds.length)previewIndex=n});
$('editLearnerPreview').onclick=async()=>{const id=previewCardIds[previewIndex];$('learnerPreviewDialog').close();setPanel(false);endPresentation(false);const p=order.findIndex(i=>cards[i]?.id===id);if(p>=0&&p!==idx){saveInk();idx=p;await renderCard()}editCard()};
$('learnerPreviewDialog').addEventListener('close',()=>{previewCardIds=[];previewIndex=0});
// Filename and actual PDF text-layer labels: editable confirmation table.
// Image raster recognition is separate from this text extraction path.
const labelDialog=el('dialog');labelDialog.id='a5LabelDialog';labelDialog.setAttribute('aria-labelledby','a5LabelTitle');
const lh=el('header'),lt=el('h2','','文字ラベルの確認');lt.id='a5LabelTitle';lh.append(lt,btn('閉じる',()=>{if(!labelBusy)labelDialog.close()}));labelDialog.append(lh);
const lb=el('div','a5-label-body');lb.append(el('p','help','ファイル名・PDFの文字情報から読み取ったカードIDを確認します。画像内に描かれた文字は現時点では手入力してください。'));const la=el('div','a5-label-actions');la.append(btn('PDFの読み取り範囲',()=>{labelDialog.close();pdfLabelSettings()}),btn('画像との対応付け',()=>{labelDialog.close();openMappingFromRibbon()}));lb.append(la);
const lstatus=el('p','help');lstatus.setAttribute('role','status');lb.append(lstatus);const lr=el('div');lb.append(lr);labelDialog.append(lb);const lf=el('footer');const apply=btn('ラベルを反映して戻る',saveLabels,'a5ApplyLabels',true);lf.append(apply);labelDialog.append(lf);document.body.append(labelDialog);
function openLabels(){labelRows=order.map(i=>cards[i]).filter(c=>c&&c.type!=='vocab').map(c=>({c,code:c.answer?.cardCode||c.tagCode||A5CardIds.parse(c.filename)||'',lesson:c.answer?.lessonCode||'',source:c.answer?.cardCode?'登録済み':c.tagCode&&c.type==='pdf'?'PDFの文字情報':A5CardIds.parse(c.filename)?'ファイル名':'未確認'}));
 lr.replaceChildren();for(const [i,r] of labelRows.entries()){const row=el('div','label-record');if(r.c.type==='image'&&r.c.url){const im=el('img');im.src=r.c.url;im.alt='';row.append(im)}else row.append(el('span','help','PDF'));const col=el('div');col.append(el('strong','',String(i+1)+' '+(r.c.filename||'')+(r.c.pageNo?' p.'+r.c.pageNo:'')));const inp=el('input');inp.value=r.code;inp.placeholder='例：001-N';inp.setAttribute('aria-label','カード '+(i+1)+' のラベル');inp.oninput=()=>r.code=inp.value.trim().normalize('NFKC').toUpperCase();col.append(inp,el('small','',r.source));row.append(col);lr.append(row)}
 lstatus.textContent=labelRows.length?labelRows.filter(r=>r.code).length+' / '+labelRows.length+' 枚を認識しました。':'読み取り対象の画像・PDFがありません。';apply.disabled=!labelRows.length;labelDialog.showModal();
}
function validLabel(code){return !!code&&A5CardIds.tag(code).code===String(code).toUpperCase()}
async function saveLabels(){if(labelBusy)return;const invalid=labelRows.find(r=>r.code&&!validLabel(r.code)&&!A5CardIds.parse(r.code));if(invalid){lstatus.textContent='カードIDの形式を確認してください：'+invalid.code;return}labelBusy=true;apply.disabled=true;try{const patches=new Map();for(const r of labelRows){const c=r.c,m=materials.find(m=>m.id===c.materialId);if(!m)continue;const code=validLabel(r.code)?r.code:A5CardIds.parse(r.code);if(code===(c.answer?.cardCode||c.tagCode||''))continue;c.answer={...c.answer,cardCode:code};c.tagCode=code;c.tagType=A5CardIds.tag(code).type;if(!patches.has(m))patches.set(m,{answers:{}});patches.get(m).answers[c.id]=structuredClone(c.answer)}if(patches.size){const result=await saveMaterialPatches(patches);if(!result.ok&&!result.journalSaved)throw Error('保存できませんでした。再試行してください');renderList();renderAnswer();renderAccent();renderDevoice();update()}labelDialog.close();toast('文字ラベルを反映しました')}catch(e){lstatus.textContent=e.message}finally{labelBusy=false;apply.disabled=false}}
labelDialog.addEventListener('cancel',e=>{if(labelBusy)e.preventDefault()});
// Keep the presentation instance and selected card through navigation.
// All normal open/import actions return to the review workspace.
const originalStart=startMaterials;
startMaterials=async function(chosen,options={}){workMode='work';const result=await originalStart(chosen,options);update();return result};
const originalRender=renderCard;
renderCard=async function(...args){const c=current(),result=originalRender(...args);update();await result;if(c&&current()===c)revealReview();update()};
const originalList=renderList;
renderList=function(...args){const result=originalList(...args);update();return result};
const originalLearner=setLearnerMode;
setLearnerMode=function(on){const result=originalLearner(on);update();return result};
const originalHome=goHome;
// The existing click listeners retain their original callback; renderCard clears the mode at home.
goHome=async function(...args){const result=await originalHome(...args);update();return result};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&workMode==='present'&&!learnerMode&&!document.querySelector('dialog[open]')&&!document.fullscreenElement&&!document.body.classList.contains('a5-pseudo-fullscreen')&&!$('sidePanel').classList.contains('open')&&!drawingMode&&!tagSelecting){endPresentation();e.preventDefault()}},{capture:true});
// Compatibility for the previous panel and settings routes without exposing duplicate main navigation.
window.A5Workspace={isWorking,endPresentation,prepareLearnerPreview,update,startPresentation,selectTab};
update();
})();
