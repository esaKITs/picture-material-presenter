(()=>{
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const dialog=el('dialog');dialog.id='a5VocabDialog';dialog.setAttribute('aria-labelledby','a5veTitle');
dialog.innerHTML=`<header class="a5ve-head"><h2 id="a5veTitle">提示テキスト</h2><button class="a5ve-soft a5ve-manage" type="button" hidden>素材・保存・配布</button><button class="a5ve-close" type="button" aria-label="閉じる">×</button></header><div class="a5ve-main"><div class="a5ve-top"><span class="a5ve-kind-intro">種類は項目ごとに自動判定</span><span class="a5ve-hint" id="a5veStatus" role="status">辞書を準備中…</span></div><p class="a5ve-hint" id="a5veInstructions">漢字かな交じり表記（例：ワイン、アメリカ人）を入力してください。読みは漢字をかなにし、カタカナ語はそのまま表示します。表に入力、または改行区切りで貼り付け。種類は各行で修正できます。会話は A：… ／ B：… と入力。「編集する項目」で列を移動できます。アクセントは前から・後ろからの2列が連動します。</p><div class="a5ve-column-nav"><label for="a5veColumnJump">編集する項目</label><select id="a5veColumnJump"><option value="0">漢字かな交じり表記・種類</option><option value="1">読み（かな）</option><option value="2">アクセント核（前から）</option><option value="3">アクセント核（後ろから）</option><option value="4">母音無声化</option><option value="5">ピッチ曲線</option><option value="6">ローマ字</option><option value="7">品詞</option><option value="8">動詞グループ</option><option value="9">基本形のアクセント</option><option value="10">活用形</option><option value="11">ルビ</option><option value="12">教材記号</option></select></div><div class="a5ve-scroll" tabindex="0" aria-label="文字情報の表。左右にスクロールできます"><table class="a5ve-table"><thead><tr><th>漢字かな交じり表記（提示テキスト）</th><th>読み（かな）</th><th scope="col" class="a5ve-accent-head">アクセント<small>前から（＋）</small></th><th scope="col" class="a5ve-accent-head">アクセント<small>後ろから（−）</small></th><th>母音無声化</th><th>ピッチ曲線</th><th>ローマ字</th><th>品詞</th><th>動詞グループ</th><th>基本形のアクセント</th><th>活用形</th><th>ルビ</th><th>教材記号</th></tr></thead><tbody></tbody></table></div><div class="a5ve-row-add"><button class="a5ve-add-circle" data-act="add" type="button" aria-label="行を追加" title="行を追加">＋</button><p class="a5ve-hint" id="a5veCheck" role="status"></p></div><div class="a5ve-actions"><button class="a5ve-soft" data-act="sample" type="button">例を入れる</button><button class="a5ve-soft" data-act="import" type="button">リストを開く</button><input id="a5veImport" type="file" accept=".csv,.txt,.xlsx,.pdf,text/csv,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden><button class="a5ve-soft" data-act="save" type="button">リストを保存</button><small class="a5ve-file-types">Excel（.xlsx）・CSV・PDF・TXT対応</small></div><div class="a5ve-preview"><div class="a5ve-preview-img" id="a5veImg">画像未設定</div><div class="a5ve-preview-text"><div class="a5ve-preview-word" id="a5veWord" data-stage="1"></div><div class="a5ve-preview-reading" id="a5veRead" data-stage="2"></div><div class="a5ve-preview-romaji" id="a5veRom" data-stage="3"></div><div class="a5ve-preview-accent" id="a5veAcc" data-stage="3"></div></div></div><p class="a5ve-hint">自動プレビュー：選んだ行の文字情報を順に表示します。</p><section id="a5vePrompts" hidden><div class="a5ve-actions"><button class="a5ve-soft" type="button" data-act="oneprompt">選択中の行</button><button class="a5ve-soft" type="button" data-act="allprompts">全行</button><button class="a5ve-primary" type="button" data-act="copyprompt">コピー</button></div><textarea id="a5vePromptText" aria-label="画像作成プロンプト" readonly rows="8"></textarea><p class="a5ve-hint" id="a5vePromptStatus"></p></section><details class="a5ve-advanced" id="a5veAdvanced"><summary>詳細設定</summary><div class="a5ve-advanced-content"><div class="a5ve-choices"><label for="a5veAccentNumber">提示時のアクセント表記</label><select id="a5veAccentNumber"><option value="auto">自動（用言は−）</option><option value="front">語頭から（＋）</option><option value="back">語末から（−）</option><option value="both">両方表示</option></select><label for="a5veMode">長音</label><select id="a5veMode"><option value="double">aa</option><option value="macron">ā</option></select></div><div class="a5ve-lesson"><label for="a5veLessonCode">教材記号</label><div class="a5ve-lesson-entry"><input id="a5veLessonCode" placeholder="例：L01" maxlength="24" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="a5ve-soft" type="button" id="a5veLessonAll">全行に反映</button></div><label class="a5ve-lesson-check"><input type="checkbox" id="a5veLessonFilename">画像ファイル名に教材記号を付ける</label><small id="a5veLessonPreview"></small><label for="a5veLabelLayout">画像内の記号配置</label><select id="a5veLabelLayout"><option value="combined" selected>右上にまとめる（L01_001-N）</option><option value="split">左上：教材記号 ／ 右上：ID</option><option value="none">画像内に記号を入れない</option></select><div class="a5ve-label-preview" aria-label="画像内の配置例"><span id="a5veLabelLeft"></span><span id="a5veLabelRight"></span><small>教材画像</small></div></div><label class="a5ve-renumber"><input type="checkbox" id="a5veRenumber">並べ替え時にカードIDも振り直す</label></div></details></div><footer class="a5ve-foot"><p class="a5ve-autosave" id="a5veAutoSaveStatus" role="status" hidden></p><div class="a5ve-next" id="a5veNext"><button class="a5ve-primary" data-act="copyall" type="button" disabled>画像生成プロンプトをコピー</button><p class="a5ve-hint a5ve-copy-status" id="a5veCopyStatus" role="status" aria-live="polite"></p></div><div class="a5ve-foot-actions"><button class="a5ve-soft" data-act="cancel" type="button">戻る</button><button class="a5ve-soft" type="button" data-act="prompts" aria-controls="a5vePrompts" aria-expanded="false">プロンプトを見る</button><button class="a5ve-soft" data-act="build" type="button" disabled>教材を作成</button></div></footer>`;
document.body.append(dialog);
const q=s=>dialog.querySelector(s), body=q('tbody'), mode=()=>q('#a5veMode').value;let rows=[],chosen=0,stage=0,ready=false,interval=null,mediaMode=false,importedWords=[],editSession=null;
const DRAFT_PREFIX='a5-input-draft-v1:',EDITOR_SESSION='a5-editor-session-v1';let activeDraftKey='',draftId='',draftSignature='',draftSessionOpen=false,draftBuilding=false;
function readDraft(key){try{const d=JSON.parse(localStorage.getItem(key)||'null');return d&&Array.isArray(d.rows)?d:null}catch{return null}}
function writeSession(){
 if(!draftSessionOpen)return;
 const obj=editSession?{kind:'existing',ids:currentMaterialIds.slice(),selectedId:rows[chosen]?._editId||editSession.selectedId,column:columnJump.value}:activeDraftKey?{kind:mediaMode?'media':'new',key:activeDraftKey,ids:currentMaterialIds.slice(),selected:chosen,column:columnJump.value}:null;
 if(obj)safeStorage.setItem(EDITOR_SESSION,JSON.stringify(obj));
}
function snapshotDraft(){
 return {id:draftId,mode:q('#a5veMode').value,renumber:q('#a5veRenumber').checked,importedWords,rows:rows.map(r=>{const {media,_existing,_initial,_initialAnswer,...data}=r;return {data,mediaId:media?.id||''}})};
}
function saveDraft(){
 if(editSession||!activeDraftKey||draftBuilding)return;
 writeSession();
 const status=q('#a5veAutoSaveStatus');
 if(!rows.some(r=>r.surface.trim())){safeStorage.removeItem(activeDraftKey);draftSignature='';status.textContent='入力内容は自動保存されます';status.dataset.saveError='false';return}
 try{const value=JSON.stringify(snapshotDraft());if(value!==draftSignature){localStorage.setItem(activeDraftKey,value);draftSignature=value}status.textContent='下書きを端末内に保存しました';status.dataset.saveError='false'}
 catch(e){status.textContent='下書きを保存できませんでした。入力内容を書き出してください。';status.dataset.saveError='true'}
}
function setupDraft(key){activeDraftKey=key;draftSignature='';draftId=makeId();let old=readDraft(key);if(old?.id&&materials.some(m=>m.draftId===old.id)){safeStorage.removeItem(key);old=null}if(old?.id)draftId=old.id;return old}
function restoreDraftRows(old,input=[]){
 if(!old)return false;
 const map=new Map(input.map(c=>[c.id,c]));let result=[];
 for(const entry of old.rows){if(!entry?.data||typeof entry.data.surface!=='string')continue;const c=entry.mediaId&&map.get(entry.mediaId);if(mediaMode&&!c)continue;const r={...blank(entry.data.surface),...entry.data};if(c){r.media={id:c.id,materialId:c.materialId,filename:c.filename,pageNo:c.pageNo,url:c.url||'',card:c};map.delete(c.id)}else r.media=null;result.push(r)}
 if(mediaMode)for(const c of map.values())result.push(rowFromAnswer(c.answer,{id:c.id,materialId:c.materialId,filename:c.filename,pageNo:c.pageNo,url:c.url||'',card:c}));
 if(!result.length)return false;
 rows=result;importedWords=Array.isArray(old.importedWords)?old.importedWords:[];if([...q('#a5veMode').options].some(o=>o.value===old.mode))q('#a5veMode').value=old.mode;q('#a5veRenumber').checked=!!old.renumber;return true;
}
function clearDraft(){if(activeDraftKey)safeStorage.removeItem(activeDraftKey);activeDraftKey='';draftSignature='';draftId=''}
function resetEditorSession(){draftSessionOpen=false;safeStorage.removeItem(EDITOR_SESSION)}
function flushEndedCompositions(){for(const n of body.querySelectorAll('[data-field=surface]')){const c=compositionByInput.get(n);if(c?.ended)flushComposition(n)}}
function saveEditorSession(){if(!dialog.open||!draftSessionOpen)return;flushEndedCompositions();if(editSession)autoSaveExisting();else saveDraft();writeSession()}
async function restoreSession(){
 if(dialog.open)return;
 let st;try{st=JSON.parse(safeStorage.getItem(EDITOR_SESSION)||'null')}catch{return}
 if(!st||learnerMode)return;
 const same=Array.isArray(st.ids)&&st.ids.slice().sort().join('|')===currentMaterialIds.slice().sort().join('|');
 if(st.kind==='existing'&&same){openCurrentMaterialEditor();if(dialog.open&&st.selectedId){const i=rows.findIndex(r=>r._editId===st.selectedId);if(i>=0)selectRow(i)}}
 else if(st.kind==='new'&&st.key===DRAFT_PREFIX+'new'&&readDraft(st.key)){open()}
 else if(st.kind==='media'&&same&&readDraft(st.key)){const media=mediaCardsInOrder();if(media.length)openMedia(media)}
 if(dialog.open){if(Number.isInteger(st.selected)&&rows.length)selectRow(Math.min(rows.length-1,Math.max(0,st.selected)));if(st.column!=null)requestAnimationFrame(()=>{if(!dialog.open)return;columnJump.value=st.column;columnScroll.scrollLeft=columnPosition(+columnJump.value);if(chosen)body.children[chosen]?.scrollIntoView({block:'nearest',inline:'nearest'})});writeSession()}else resetEditorSession();
}
window.addEventListener('pagehide',saveEditorSession);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveEditorSession()});
const zoom=el('dialog','a5ve-zoom');zoom.setAttribute('aria-label','拡大画像');zoom.innerHTML='<header><span>教材画像</span><button type="button" aria-label="拡大画像を閉じる">×</button></header><img alt="拡大した教材画像">';document.body.append(zoom);zoom.querySelector('button').onclick=()=>zoom.close();zoom.addEventListener('click',e=>{if(e.target===zoom)zoom.close()});
function showZoom(r){if(!r.media?.url)return;zoom.querySelector('img').src=r.media.url;zoom.showModal()}
function thumb(r){const b=el('button','a5ve-thumb');b.type='button';b.setAttribute('aria-label','画像 '+(r.media?.filename||'')+' を拡大');if(r.media?.url){const img=el('img');img.src=r.media.url;img.alt='教材画像';b.append(img)}else b.textContent='画像準備中';b.onclick=()=>showZoom(r);return b}
function rowFromAnswer(a={},media=null){const r=blank(a.kanji||a.kana||'');r.media=media;r.formAccentOverrides={...parseStoredObject(a.formAccentOverrides,{})};r.cardCode=a.cardCode||A5CardIds.parse(media?.filename)||'';r.cardCodeLocked=!!r.cardCode;r.lessonCode=A5CardIds.lessonCode(a.lessonCode);r.includeLessonFilename=A5CardIds.includeLesson(a.includeLessonFilename);r.imageLabelLayout=A5CardIds.labelLayout(a.imageLabelLayout);r.reading=a.kana||a.reading||'';r.inputReadingEvidence=A5InputReading.valid(r.surface,parseStoredObject(a.inputReadingEvidence,[]));r.status=a.analysisSource||'';r.romaji=a.romaji||'';r.ruby=a.ruby||'';r.manualRuby=!!r.ruby&&r.ruby!==A5Ruby.generate(r.surface,r.reading);r.pos=a.pos||'';r.group=a.group||'';r.predType=a.predicateAccentType||'';r.accent=A5Phonology.parseAccent(a.accentDrop!==''&&a.accentDrop!=null?a.accentDrop:a.accentPattern==='無核'?'0':a.accentPattern??'',r.reading)??'';r.accentSource=a.accentSource||'';r.accentPhrases=A5Phonology.validPhrases(r.reading,parseStoredObject(a.accentPhrases));r.pitchHeights=A5Phonology.validPitchHeights(r.reading,parseStoredObject(a.pitchHeights));r.devoice=A5Phonology.indices(a.devoiceIndex,r.reading);if(!r.devoice.length&&a.devoiceMora){const i=A5Phonology.mora(r.reading).indexOf(a.devoiceMora);if(i>=0)r.devoice=[i+1]}const checked=A5Phonology.validDevoice(r.reading,r.devoice,r.romaji);r.devoice=checked.valid;r.devoiceRejected=checked.invalid;r.devoiceAnalysis=a.devoiceAnalysis||null;r.legacyDevoice=r.devoiceAnalysis?[]:checked.valid;r.kind=['word','phrase','sentence','dialogue'].includes(a.materialKind)?a.materialKind:'word';r.manualKind=!!a.materialKind&&(a.materialKindManual===''||a.materialKindManual==null||a.materialKindManual===true||a.materialKindManual==='true');r.kindConfidence='high';r.promptOptions=a.promptOptions||{};r.devoiceMeta={vowel:a.devoiceVowel||'',env:a.devoiceEnv||'',source:a.devoiceSource||''};r.manualReading=!!r.reading;r.manualRomaji=!!r.romaji;r.manualPos=!!r.pos;r.manualGroup=!!r.group;r.manualPredType=!!r.predType;r.manualAccent=/^教師指定/.test(r.accentSource)||(!r.accentSource&&(r.accent!==''||!!r.accentPhrases));return r}
// Direct navigation within the existing spreadsheet. Align the selected column
// against the frozen text column without moving the currently selected row.
const columnScroll=q('.a5ve-scroll'),columnJump=q('#a5veColumnJump');
function columnPosition(index){
 const hs=[...columnScroll.querySelectorAll('thead th')],target=hs[index];
 if(!target||index===0)return 0;
 const base=columnScroll.getBoundingClientRect(),fixed=hs[0].getBoundingClientRect().width;
 return Math.max(0,Math.min(columnScroll.scrollWidth-columnScroll.clientWidth,columnScroll.scrollLeft+target.getBoundingClientRect().left-base.left-fixed-1));
}
columnJump.addEventListener('change',()=>{columnScroll.scrollLeft=columnPosition(+columnJump.value);writeSession()});
columnScroll.addEventListener('scroll',()=>{
 const hs=[...columnScroll.querySelectorAll('thead th')];
 if(!hs.length)return;
 const x=columnScroll.getBoundingClientRect().left+hs[0].getBoundingClientRect().width;
 if(columnScroll.scrollLeft<=2){columnJump.value='0';return}
 const selected=hs[+columnJump.value];
 // Keep a deliberately selected last column selected when the right edge is reached.
 if(selected&&selected!==hs[0]&&selected.getBoundingClientRect().left>=x-2&&selected.getBoundingClientRect().right<=columnScroll.getBoundingClientRect().right+2)return;
 const j=hs.findIndex((h,i)=>i>0&&h.getBoundingClientRect().right>x+3);
 if(j>=1)columnJump.value=String(j);writeSession();
},{passive:true});
const blank=(s='')=>({surface:String(s).replace(/\r?\n/g,' ／ '),cardCode:'',lessonCode:A5CardIds.lessonCode(q('#a5veLessonCode').value),includeLessonFilename:q('#a5veLessonFilename').checked,imageLabelLayout:q('#a5veLabelLayout').value,reading:'',inputReadingEvidence:[],romaji:'',ruby:'',manualRuby:false,accent:'',accentSource:'',accentCandidates:[],pitchHeights:null,devoice:[],devoiceRejected:[],devoiceMeta:null,devoiceAnalysis:null,legacyDevoice:[],pos:'',posCandidates:[],posSource:'',manualPos:false,predType:'',predTypes:[],predTypeSource:'',manualPredType:false,group:'',groups:[],groupSource:'',manualGroup:false,conjId:'',conjOptions:[],conjForms:[],basic:'',status:'',kind:'word',manualKind:false,kindConfidence:'low',kindSource:'',promptOptions:{},manualReading:false,manualRomaji:false,manualAccent:false});
function refreshDevoicing(r){const masu=r.conjForms?.find(f=>f.key==="masu")?.reading||"";r.devoiceAnalysis=A5Devoicing.reconcile(r.reading,{surface:r.surface,kind:r.kind||'word',pos:r.pos,romaji:r.romaji,masuReading:masu},r.devoiceAnalysis,r.legacyDevoice||[]);r.legacyDevoice=[];r.devoice=A5Devoicing.selected(r.devoiceAnalysis)}
function calc(r){if(!r.manualKind){const k=A5Reading.classifyItem(r.surface,r.manualReading?r.reading:'');r.kind=k.kind;r.kindConfidence=k.confidence;r.kindSource=k.source}if(!ready){refreshDevoicing(r);return;}if(!r.manualReading){const p=A5InputReading.resolve(r.surface,r.inputReadingEvidence,A5Reading.convert,A5Reading.fromReading,r.kind,mode());r.reading=p.reading;r.status=p.status;r.readingAlternatives=p.alternatives||[];if(!r.manualRomaji)r.romaji=p.romaji;}else{r.readingAlternatives=[];if(!r.manualRomaji)r.romaji=A5Reading.fromReading(r.reading,mode());}if(!r.manualPos){const p=A5Reading.partsOfSpeech(r.surface,r.reading,r.kind);r.posCandidates=p.values;r.posSource=p.source;r.pos=p.preferred&&p.values.includes(p.preferred)?p.preferred:p.values.length===1?p.values[0]:p.values.length===2&&p.values.includes('名詞')&&p.values.includes('形状詞')?'形状詞':'';if(r.kind==='word'&&window.A5Morph?.properNoun(r.surface,r.reading)){r.pos='固有名詞';r.posCandidates=['固有名詞'];r.posSource='UniDic（固有名詞）'}else if(r.kind==='word'&&/^(?:おはよう(?:ございます)?|こんにちは|こんばんは|ありがとう(?:ございます|ございました)?|さようなら|すみません|ごめんなさい|いただきます|ごちそうさま(?:でした)?|いってきます|いってらっしゃい|ただいま|おかえり(?:なさい)?|おやすみ(?:なさい)?|はじめまして|よろしくお願いします|失礼します)$/.test(r.surface)){r.pos='定型表現';r.posCandidates=['定型表現'];r.posSource='定型表現'}}if(!r.manualRuby)r.ruby=A5Ruby.generate(r.surface,r.reading);calcForms(r);refreshDevoicing(r)}
function calcForms(r){if(!ready)return;const c=A5Reading.conjugationOptions(r.surface,r.reading,r.pos,r.kind,mode());r.conjOptions=c;if(c.length===1)r.conjId=c[0].id;else if(!c.some(v=>v.id===r.conjId)){const exact=c.filter(v=>v.display===r.surface&&v.base===r.reading);r.conjId=exact.length===1?exact[0].id:''}const picked=c.find(v=>v.id===r.conjId);r.basic=picked?.display||'';r.conjForms=picked?.forms||[];
 if(!r.manualAccent){const a=A5Reading.accents(r.surface,r.reading,r.kind,r.pos==='固有名詞'?'名詞':r.pos,picked&&r.manualPredType?{...picked,baseType:r.predType}:picked);r.accentCandidates=a.values;r.accentPhraseCandidates=a.phraseCandidates||null;r.accentPhrases=a.phrases||null;r.accentSource=a.source;r.accentTrace=a.trace||[];const v=A5Reading.selectedAccent(a);r.accent=v==null?'':String(v);}
 const p=A5Reading.predicateInfo(r.surface,r.reading,r.pos,picked,c.length>1&&!picked,r.kind);r.predTypes=p.types;r.groups=p.groups;
 if(!r.manualPredType){r.predType=p.types.length===1?p.types[0]:'';r.predTypeSource=p.accentSource}
 if(!r.manualGroup){r.group=p.groups.length===1?p.groups[0]:'';r.groupSource=p.groupSource}
 if(r.kind!=='word'||!['動詞','形容詞','形状詞'].includes(r.pos)){r.predType='';r.manualPredType=false}
 if(r.kind!=='word'||r.pos!=='動詞'){r.group='';r.manualGroup=false}
}
const manualSentencePitch=r=>r.kind==='phrase'||r.kind==='sentence';
const pitchAllowed=r=>r.kind==='word'||manualSentencePitch(r);
const phon=el('dialog','a5ve-phon-dialog');phon.setAttribute('aria-label','音声情報の編集');document.body.append(phon);
function pitchNode(r,withMora=true){const root=el('div','a5ve-pitch');if(withMora){root.classList.add('a5ve-pitch-overlay','a5ve-pitch-curve');root.style.setProperty('--pitch-color',document.getElementById('accentCurveColor')?.value||'#2563eb')}const ms=A5Phonology.mora(displayReading(r));const manual=A5Phonology.validPitchHeights(r.reading,r.pitchHeights);const geometry=A5Phonology.pitchCurveGeometry(r.reading,r.accentPhrases||r.accent,manual);if(geometry){root.classList.add('a5ve-pitch-positioned');root.style.setProperty('--pitch-extension',geometry.extension)}if(manual)root.classList.add('a5ve-pitch-manual');const path=pitchAllowed(r)?A5Phonology.path(r.reading,r.accentPhrases||r.accent,'curve',[],manual):'';if(path){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',geometry?geometry.viewBox:'0 0 100 32');svg.setAttribute('preserveAspectRatio','none');const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',path);svg.append(line);root.append(svg)}else if(pitchAllowed(r)&&r.accent==='')root.append(el('span','a5ve-pitch-empty','核を指定'));if(withMora){const labels=el('div','a5ve-pitch-labels');for(const [i,m] of ms.entries()){const sp=el('span',r.devoice.includes(i+1)?'a5ve-devoiced':'',m);labels.append(sp)}root.append(labels)}return root}

 // Phrase boundaries and nuclei are explicitly supplied by the teacher.
 // Incomplete drafts never generate or save an assumed contour.
 function showSentencePitch(r,i,form=null){
  const owner=r;
  const formTarget=form&&form.reading!==r.reading;
  if(formTarget){
   const picked=r.conjOptions?.find(o=>o.id===r.conjId),a=A5Reading.formAccent(r,form,picked),v=A5Reading.selectedAccent(a);
   r={...r,surface:form.surface,reading:form.reading,accent:v==null?'':String(v),accentPhrases:a.phrases||null,accentPhraseCandidates:a.phraseCandidates||null,accentCandidates:a.values,accentSource:a.source,readingAlternatives:[],pitchHeights:null,devoice:[]};
  }
  phon.classList.add('a5ve-sentence-dialog');phon.addEventListener('close',()=>{phon.classList.remove('a5ve-sentence-dialog');phon.removeAttribute('aria-labelledby')},{once:true});
  let reading=r.reading,ms=A5Phonology.mora(reading),n=ms.length,alternatives=(r.readingAlternatives||[]).map(a=>({...a}));if(!n)return;selectRow(i);
  const stored=A5Phonology.validPhrases(r.reading,r.accentPhrases);
  let draft=stored?stored.map(p=>({...p})):[{start:1,end:n,drop:r.accent===''?null:Number(r.accent)}];
  // Candidate alternatives can share the boundary and the first nucleus.
  // Retain that shared information without guessing the unresolved suffix.
  if(!stored&&r.accent===''){
   const candidates=Object.values(r.accentPhraseCandidates||{});
   if(candidates.length>1&&candidates.length===(r.accentCandidates||[]).length&&candidates.every(c=>c.length===candidates[0].length&&c.every((p,j)=>p.start===candidates[0][j].start&&p.end===candidates[0][j].end))){
    draft=candidates[0].map((p,j)=>({...p,drop:candidates.every(c=>c[j].drop===p.drop)?p.drop:null}));
   }
  }
  function finish(clear=false){
   if(formTarget){
    owner.formAccentOverrides={...owner.formAccentOverrides,[form.key]:clear?{clear:true}:{phrases:draft.map(p=>({...p}))}};
    refreshRow(i);updateStatus();phon.close();return;
   }
   if(!clear&&reading!==r.reading)cleanValue(r,'reading',reading);
   r.manualAccent=true;r.accentSource='教師指定';
   if(clear||draft.some(p=>p.drop===null)){r.accent='';r.accentPhrases=null;}
   else{r.accentPhrases=draft.length>1?draft.map(p=>({...p})):null;r.accent=String(draft.filter(p=>p.drop>0).map(p=>p.start+p.drop-1).at(-1)||0);}
   refreshRow(i);updateStatus();phon.close();
  }
  function changeReading(a,value){
   if(value===a.reading)return;
   if((stored||r.accent!==''||draft.length>1||draft.some(p=>p.drop!==null))&&!window.confirm('読みを変更すると、アクセント句の区切りとアクセント核、手動で調整したピッチ曲線の高さを設定し直す必要があります。変更しますか？'))return render();
   const delta=value.length-(a.end-a.start);
   reading=reading.slice(0,a.start)+value+reading.slice(a.end);
   alternatives=alternatives.map(b=>b===a?{...b,reading:value,end:b.start+value.length}:b.start>=a.end?{...b,start:b.start+delta,end:b.end+delta}:b);
   ms=A5Phonology.mora(reading);n=ms.length;draft=[{start:1,end:n,drop:null}];render();
  }
  function toggleBoundary(j){
   const next=draft.findIndex(p=>p.start===j+1);
   if(next>0){
    const a=draft[next-1],b=draft[next];
    const left=a.drop>0?a.start+a.drop-1:null,right=b.drop>0?b.start+b.drop-1:null;
    const drop=left&&right?null:left?left-a.start+1:right?right-a.start+1:a.drop===0&&b.drop===0?0:null;
    draft.splice(next-1,2,{start:a.start,end:b.end,drop});
   }else{
    const k=draft.findIndex(p=>p.start<=j&&j<p.end),p=draft[k],abs=p.drop>0?p.start+p.drop-1:null;
    draft.splice(k,1,{start:p.start,end:j,drop:abs&&abs<=j?abs-p.start+1:null},{start:j+1,end:p.end,drop:abs&&abs>j?abs-j:null});
   }
   render();
  }
  function confirmClear(){
   const confirmDialog=el('dialog','a5ve-phon-dialog a5ve-clear-confirm');
   confirmDialog.setAttribute('aria-labelledby','a5veClearTitle');
   const head=el('header'),title=el('h2',null,'すべて消去しますか？');title.id='a5veClearTitle';head.append(title);
   const text=el('div','a5ve-confirm-main');text.append(el('p',null,'本当に、この'+(formTarget?'活用形':'項目')+'のアクセント句の区切りとアクセント核の指定をすべて消去しますか？'));if(!formTarget)text.append(el('p','a5ve-phon-note','手動で調整したピッチ曲線の高さはそのまま残ります。'));
   const foot=el('footer','a5ve-confirm-actions'),cancel=el('button','a5ve-soft','キャンセル'),erase=el('button','a5ve-danger','消去する');
   cancel.type=erase.type='button';cancel.onclick=()=>confirmDialog.close();erase.onclick=()=>{confirmDialog.close();finish(true)};
   foot.append(cancel,erase);confirmDialog.append(head,text,foot);document.body.append(confirmDialog);
   confirmDialog.addEventListener('close',()=>confirmDialog.remove(),{once:true});confirmDialog.showModal();cancel.focus();
  }
  // Nominal compound suggestions are derived from exact surface/reading
  // spans. Applying a suggestion is an explicit teacher action; suggestions
  // must not silently replace a stored manual contour.
  const compoundEligible=!formTarget&&r.kind==='word'&&['名詞','固有名詞'].includes(r.pos);
  let compoundKey='',compoundChoices=[],compoundWhole=null;
  function compoundSuggestions(){
   if(!compoundEligible)return [];
   if(compoundKey!==reading){compoundKey=reading;compoundChoices=A5Reading.compoundPhraseOptions(r.surface,reading);compoundWhole=compoundChoices.length?A5Reading.compoundSingleOption(r.surface,reading):null;}
   return compoundChoices;
  }
  function applyCompound(p){draft=p.phrases.map(x=>({...x}));render()}
  function render(){
   const scrollTop=phon.querySelector('.a5ve-phon-main')?.scrollTop||0;
   const pitchScrollLeft=phon.querySelector('.a5ve-sentence-pitch-scroll')?.scrollLeft||0;
   const focusLabel=phon.contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;
   phon.replaceChildren();const header=el('header'),title=el('h2',null,'アクセント句・アクセント核の指定');title.id='a5veSentenceTitle';header.append(title);phon.setAttribute('aria-labelledby',title.id);phon.append(header);
   const main=el('div','a5ve-phon-main');main.append(el('strong',null,r.surface));
   if(r.accentSource)main.append(el('p','a5ve-phon-note',r.accentSource));
   const complete=draft.every(p=>p.drop!==null);
   if(alternatives.length){
    const choices=el('div','a5ve-reading-choices');choices.append(el('strong',null,'読みの候補'));
    for(const a of alternatives){const label=el('label',null,a.surface),select=el('select');select.setAttribute('aria-label',a.surface+'の読み');for(const v of a.choices){const o=el('option',null,v);o.value=v;select.append(o)}select.value=a.reading;select.onchange=()=>changeReading(a,select.value);label.append(select);choices.append(label)}main.append(choices);
   }
   // Keep every mora legible in long multi-phrase items, with their nucleus
   // at the same horizontal position as on the presentation card.
   const progress=el('p','a5ve-phon-note a5ve-sentence-progress',draft.length+'句・'+draft.filter(p=>p.drop!==null).length+'句指定済み');progress.setAttribute('role','status');main.append(progress);
   if(complete){
    const scroll=el('div','a5ve-sentence-pitch-scroll');scroll.tabIndex=0;scroll.setAttribute('aria-label','ピッチ曲線のプレビュー');
    const preview=pitchNode({...r,reading,pitchHeights:reading===r.reading?r.pitchHeights:null,accent:String(draft.at(-1).drop),accentPhrases:draft});
    preview.style.minWidth=Math.max(0,n*28)+'px';
    const ns=A5Phonology.nuclei(reading,draft,0);
    preview.querySelectorAll('.a5ve-pitch-labels span').forEach((m,j)=>{if(ns.includes(j+1))m.classList.add('a5ve-preview-nucleus')});
    scroll.append(preview);main.append(scroll);
   }
   if(n>1){const boundaries=el('div','a5ve-sentence-boundaries');boundaries.append(el('strong',null,'アクセント句の区切り'),el('p','a5ve-phon-note','区切る位置の縦線をタップしてください。'));
    const flow=el('div','a5ve-sentence-flow');for(let j=1;j<=n;j++){const unit=el('span','a5ve-boundary-unit');unit.append(el('span','a5ve-boundary-mora',ms[j-1]));if(j<n){const b=el('button','a5ve-boundary-toggle','│');b.type='button';b.setAttribute('aria-label',j+'モーラ目の後の境界');b.setAttribute('aria-pressed',String(draft.some(p=>p.start===j+1)));b.onclick=()=>toggleBoundary(j);unit.append(b)}flow.append(unit)}boundaries.append(flow);main.append(boundaries)}
   const suggestions=compoundSuggestions();
   const selectedPartition=compoundEligible&&draft.length>1?A5Reading.compoundPhraseOptions(r.surface,reading,draft.slice(0,-1).map(p=>p.end))[0]:null;
   if(suggestions.length){
    const panel=el('div','a5ve-sentence-boundaries a5ve-compound-suggestions');
    panel.append(el('strong',null,'複合語の区切り候補'),el('p','a5ve-phon-note','辞書の情報から求めた候補です。語の意味に合った区切りを選び、必要に応じて核を修正してください。'));
    const buttons=el('div','a5ve-sentence-buttons');
    for(const c of [...(compoundWhole?[compoundWhole]:[]),...suggestions]){
     const label=c.phrases.length===1?'全体で1句':c.label;
     const b=el('button','a5ve-soft',label);b.type='button';b.setAttribute('aria-label','区切り候補：'+label);
     b.setAttribute('aria-pressed',String(JSON.stringify(c.phrases)===JSON.stringify(draft)));
     b.onclick=()=>applyCompound(c);buttons.append(b);
    }
    panel.append(buttons);
    if(selectedPartition&&selectedPartition.units.some(u=>u.values.length===1)){
     const use=el('button','a5ve-soft','この区切りで辞書の核を入れる');use.type='button';use.onclick=()=>{
      draft=draft.map((p,k)=>({...p,drop:selectedPartition.units[k].values.length===1?selectedPartition.units[k].values[0]:p.drop}));render()
     };panel.append(use);
    }
    main.append(panel);
   }
   main.append(el('p','a5ve-phon-note','各アクセント句のアクセント核の位置を指定してください。アクセント核がない場合は「無核」を選んでください。'));
   draft.forEach((p,k)=>{const section=el('div','a5ve-sentence-phrase');section.append(el('strong',null,ms.slice(p.start-1,p.end).join('')));
    const options=el('div','a5ve-sentence-buttons');
    for(let j=p.start;j<=p.end;j++){const b=el('button','a5ve-soft',ms[j-1]);b.type='button';b.setAttribute('aria-label',j+'モーラ目 '+ms[j-1]);b.setAttribute('aria-pressed',String(p.drop===j-p.start+1));b.onclick=()=>{p.drop=j-p.start+1;render()};options.append(b)}
    const flat=el('button','a5ve-soft','無核（0）');flat.type='button';flat.setAttribute('aria-label',(k+1)+'番目のアクセント句を無核にする');flat.setAttribute('aria-pressed',String(p.drop===0));flat.onclick=()=>{p.drop=0;render()};options.append(flat);
    section.append(options);
    const evidence=selectedPartition?.units[k];
    if(evidence?.values.length>1)section.append(el('small','a5ve-pos-status','辞書候補：'+evidence.values.map(v=>v===0?'無核':String(v)+'モーラ目').join(' ／ ')));
    if(p.drop===null)section.append(el('small','a5ve-pos-status','未指定'));else if(p.drop>0){const warning=A5Phonology.accentWarning(reading,p.start+p.drop-1);if(warning)section.append(el('small','a5ve-accent-warning',warning))}main.append(section)
   });
   const foot=el('footer','a5ve-sentence-footer');
   const clear=el('button','a5ve-clear-link','すべて消去する');clear.type='button';clear.disabled=!(stored||r.accent!==''||draft.length>1||draft.some(p=>p.drop!==null));clear.onclick=confirmClear;
   const actions=el('div','a5ve-confirm-actions'),cancel=el('button','a5ve-soft','キャンセル'),apply=el('button','a5ve-primary','完了');cancel.type=apply.type='button';cancel.onclick=()=>phon.close();apply.disabled=!(complete||(reading!==r.reading&&draft.length===1&&draft[0].drop===null));apply.onclick=()=>finish();
   actions.append(cancel,apply);foot.append(clear);
   if(formTarget&&Object.hasOwn(owner.formAccentOverrides||{},form.key)){
    const auto=el('button','a5ve-soft','自動判定に戻す');auto.type='button';auto.onclick=()=>{delete owner.formAccentOverrides[form.key];refreshRow(i);updateStatus();phon.close()};foot.append(auto);
   }
   foot.append(actions);phon.append(main,foot);main.scrollTop=scrollTop;const pitchScroll=main.querySelector('.a5ve-sentence-pitch-scroll');if(pitchScroll)pitchScroll.scrollLeft=pitchScrollLeft;
   if(focusLabel){const target=[...main.querySelectorAll('button[aria-label]')].find(b=>b.getAttribute('aria-label')===focusLabel);target?.focus({preventScroll:true})}

  }
  render();phon.showModal();
 }

const heightDialog=el('dialog','a5ve-phon-dialog a5ve-height-dialog');heightDialog.setAttribute('aria-label','ピッチ曲線の高さを編集');document.body.append(heightDialog);
function showHeightEditor(r,i){
 const P=A5Phonology,ms=P.mora(displayReading(r)),n=ms.length;if(!n)return;selectRow(i);
 const original=P.validPitchHeights(r.reading,r.pitchHeights),auto=P.automaticPitchHeights(r.reading,r.accentPhrases||r.accent);
 let values=(original?.values||auto||Array(n).fill(16)).slice(),mode='mora',selected=0,from=0,to=0,dirty=false,useAuto=!original;
 heightDialog.replaceChildren();const header=el('header');header.append(el('h2',null,'ピッチ曲線の高さを編集'));const close=el('button','a5ve-soft','閉じる');close.type='button';close.onclick=()=>heightDialog.close();header.append(close);heightDialog.append(header);
 const main=el('div','a5ve-phon-main');
 const romanGroups=window.A5RomajiCore?.alignText(r.reading,r.romaji)?.filter(g=>g.span>0)||[];
 const romanReady=romanGroups.length>0&&romanGroups.reduce((n,g)=>n+g.span,0)===n&&romanGroups.every((g,j)=>g.start===(j?romanGroups[j-1].start+romanGroups[j-1].span:1));
 const romanMerged=romanReady&&romanGroups.some(g=>g.span>1);
 let labelMode=romanReady&&document.getElementById('answerMode')?.value==='romaji'?'romaji':'kana';
 const titleRow=el('div','a5ve-height-title');titleRow.append(el('strong',null,r.surface));
 const labelPicker=el('label','a5ve-height-label-picker','表記');const labelSelect=el('select');labelSelect.setAttribute('aria-label','ピッチ曲線の文字表記');
 for(const [value,text] of [['kana','かな・カナ表記'],['romaji','ローマ字']]){const o=el('option',null,text);o.value=value;if(value==='romaji'&&!romanReady)o.disabled=true;labelSelect.append(o)}labelSelect.value=labelMode;
 labelSelect.onchange=()=>{labelMode=labelSelect.value;update()};labelPicker.append(labelSelect);titleRow.append(labelPicker);main.append(titleRow);
 const info=el('p','a5ve-phon-note','点を上下にドラッグして高さを調整します。高さは相対値で、アクセント核は変わりません。');main.append(info);
 if(!romanReady&&r.romaji){const note=el('p','a5ve-phon-note','読みとローマ字の対応を確認できないため、かなで表示します。');main.append(note)}
 const modes=el('div','a5ve-height-modes');const modeButtons={};for(const [key,label] of [['mora','モーラ'],['range','山・範囲'],['all','曲線全体']]){const b=el('button','a5ve-soft',label);b.type='button';b.onclick=()=>{mode=key;if(key==='range')choosePeak(selected);update()};modeButtons[key]=b;modes.append(b)}main.append(modes);
 const range=el('div','a5ve-height-range');const first=el('select'),last=el('select');first.setAttribute('aria-label','移動範囲の開始モーラ');last.setAttribute('aria-label','移動範囲の終了モーラ');for(const [j,m] of ms.entries()){for(const select of [first,last]){const opt=el('option',null,(j+1)+' '+m);opt.value=String(j);select.append(opt)}}first.onchange=()=>{from=+first.value;to=Math.max(from,to);update()};last.onchange=()=>{to=+last.value;from=Math.min(from,to);update()};const l1=el('label',null,'開始');l1.append(first);const l2=el('label',null,'終了');l2.append(last);range.append(l1,l2);main.append(range);
 const scroller=el('div','a5ve-height-scroll'),graph=el('div','a5ve-height-graph');graph.style.minWidth=Math.max(240,n*44)+'px';
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');const editTop=P.pitchMin-3,editSpan=P.pitchMax-P.pitchMin+6;svg.setAttribute('viewBox','0 '+editTop+' 100 '+editSpan);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-label','ピッチ曲線をドラッグして高さを調整');
 for(const y of [2,16,29]){const line=document.createElementNS(ns,'line');line.setAttribute('x1','0');line.setAttribute('x2','100');line.setAttribute('y1',y);line.setAttribute('y2',y);line.setAttribute('class','a5ve-height-guide');svg.append(line)}
 const path=document.createElementNS(ns,'path');path.setAttribute('class','a5ve-height-path');svg.append(path);
 const dots=ms.map((m,j)=>{const dot=document.createElementNS(ns,'ellipse');dot.setAttribute('cx',(j+.5)*100/n);dot.setAttribute('rx',String(100/Math.max(260,n*36)*5));dot.setAttribute('ry','1.5');dot.setAttribute('class','a5ve-height-dot');svg.append(dot);return dot});graph.append(svg);
 const romanRow=el('div','a5ve-height-roman-groups');romanRow.style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))';for(const g of romanGroups){const t=el('span',null,g.text);t.style.gridColumn=g.start+' / span '+g.span;romanRow.append(t)}graph.append(romanRow);
 const labels=el('div','a5ve-height-labels');const buttons=ms.map((m,j)=>{const b=el('button','a5ve-soft',m);b.type='button';b.setAttribute('aria-label',(j+1)+'モーラ目 '+m+' の高さ');b.onclick=()=>{selected=j;if(mode==='range')choosePeak(j);update()};labels.append(b);return b});graph.append(labels);scroller.append(graph);main.append(scroller);
 const controls=el('div','a5ve-height-controls'),up=el('button','a5ve-soft','↑ 上へ'),down=el('button','a5ve-soft','↓ 下へ');up.type=down.type='button';up.setAttribute('aria-label','選択範囲を上へ');down.setAttribute('aria-label','選択範囲を下へ');up.onclick=()=>move(-1.5);down.onclick=()=>move(1.5);controls.append(up,down);main.append(controls);
 const status=el('p','a5ve-phon-note');status.setAttribute('role','status');main.append(status);
 const actions=el('div','a5ve-confirm-actions'),reset=el('button','a5ve-soft','自動描画に戻す'),cancel=el('button','a5ve-soft','キャンセル'),apply=el('button','a5ve-primary','完了');reset.type=cancel.type=apply.type='button';cancel.onclick=()=>heightDialog.close();reset.onclick=()=>{values=(auto||Array(n).fill(16)).slice();dirty=true;useAuto=true;update()};apply.onclick=()=>{if(!dirty){heightDialog.close();return}r.pitchHeights=useAuto?null:P.validPitchHeights(r.reading,{reading:r.reading,values});refreshRow(i);updateStatus();heightDialog.close()};main.append(reset);actions.append(cancel,apply);const footer=el('footer','a5ve-sentence-footer');footer.append(actions);heightDialog.append(main,footer);
 function choosePeak(j){from=to=j;if(auto&&auto[j]<29){while(from>0&&auto[from-1]===auto[j])from--;while(to<n-1&&auto[to+1]===auto[j])to++}}
 function active(){return mode==='all'?ms.map((_,j)=>j):mode==='range'?Array.from({length:to-from+1},(_,j)=>from+j):[selected]}
 function change(next){if(next.every((y,j)=>y===values[j]))return;values=next;dirty=true;useAuto=false;update()}
 function move(delta){change(P.shiftPitchHeights(values,active(),delta))}
 function update(){
  const ids=active();for(const [key,b] of Object.entries(modeButtons))b.setAttribute('aria-pressed',String(mode===key));range.hidden=mode!=='range';first.value=String(from);last.value=String(to);
  path.setAttribute('d',useAuto&&!auto?'':P.path(r.reading,r.accentPhrases||r.accent,'curve',[],{reading:r.reading,values}));
  romanRow.hidden=labelMode!=='romaji'||!romanMerged;
  for(let j=0;j<n;j++){dots[j].setAttribute('cy',values[j]);dots[j].classList.toggle('selected',ids.includes(j));buttons[j].textContent=labelMode==='romaji'&&!romanMerged?romanGroups[j].text:ms[j];buttons[j].setAttribute('aria-pressed',String(ids.includes(j)))}
  status.textContent=(mode==='all'?'曲線全体':mode==='range'?(from+1)+'〜'+(to+1)+'モーラ目':(selected+1)+'モーラ目 '+(labelMode==='romaji'&&!romanMerged?romanGroups[selected].text+'（'+ms[selected]+'）':ms[selected]))+'：'+(useAuto?(auto?'自動描画':'未指定・編集点'):'手動曲線');apply.disabled=false;
 }
 let drag=null;
 svg.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();const rect=svg.getBoundingClientRect(),j=Math.min(n-1,Math.max(0,Math.floor((e.clientX-rect.left)/rect.width*n)));if(mode==='mora')selected=j;else if(mode==='range'&&(j<from||j>to)){selected=j;choosePeak(j)}
  drag={id:e.pointerId,y:e.clientY,initial:values.slice(),ids:active(),height:rect.height};svg.setPointerCapture(e.pointerId);update()});
 svg.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const delta=(e.clientY-drag.y)*editSpan/drag.height;change(P.shiftPitchHeights(drag.initial,drag.ids,delta))});
 const end=e=>{if(drag?.id===e.pointerId){drag=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId)}};svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);svg.addEventListener('lostpointercapture',()=>{drag=null});
 update();heightDialog.showModal();
 const sizeDots=()=>{const r=svg.getBoundingClientRect();if(!r.width||!r.height)return;const rx=6*100/r.width,ry=6*editSpan/r.height;for(const d of dots){d.setAttribute('rx',rx);d.setAttribute('ry',ry)}};
 sizeDots();if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(sizeDots);ro.observe(svg);heightDialog.addEventListener('close',()=>ro.disconnect(),{once:true})}
}

function showPhon(r,i,type){if(!phon.open){phon.classList.remove('a5ve-sentence-dialog');phon.removeAttribute('aria-labelledby')}if(!r.reading||type==='pitch'&&!pitchAllowed(r))return;if(type==='pitch'){showSentencePitch(r,i);return}phon.classList.add('a5ve-devoice-dialog');phon.addEventListener('close',()=>phon.classList.remove('a5ve-devoice-dialog'),{once:true});selectRow(i);function render(){phon.replaceChildren();const header=el('header');header.append(el('h2',null,type==='pitch'?'アクセント核を指定':'母音無声化を確認・修正'));const close=el('button','a5ve-soft','閉じる');close.onclick=()=>phon.close();header.append(close);phon.append(header);const main=el('div','a5ve-phon-main');main.append(el('strong',null,r.surface));if(type==='pitch')main.append(pitchNode(r));const info=el('p','a5ve-phon-note',type==='pitch'?'核となるモーラをタップします。':'太枠は表示する拍、候補は未確定です。タップで指定・解除できます。率は音声環境の集計値です（個別の語の実測値ではありません）。長音・拗音・促音・撥音は指定できません。');main.append(info);if(type==='pitch'){if(!r.manualAccent&&r.accentSource){main.append(el('p','a5ve-phon-note',r.accentSource));if(r.accentTrace?.length){const detail=el('details');detail.append(el('summary',null,'形態素と結合規則'));for(const t of r.accentTrace)detail.append(el('p','a5ve-phon-note',t.surface+'（'+t.reading+'） '+[t.con!=='*'?t.con:'',t.mod!=='*'?t.mod:''].filter(Boolean).join(' / ')+' → '+t.values.join(' / ')));main.append(detail)}}const w=A5Phonology.accentWarning(r.reading,r.accent);if(w)main.append(el('p','a5ve-accent-warning',w+'。指定は保持されています。'));}const grid=el('div','a5ve-phon-mora');for(const [j,m] of A5Phonology.mora(r.reading).entries()){const b=el('button','a5ve-soft',m);b.type='button';b.setAttribute('aria-label',(j+1)+'モーラ目 '+m);b.setAttribute('aria-pressed',String(type==='pitch'?A5Phonology.nuclei(r.reading,r.accentPhrases,r.accent).includes(j+1):r.devoice.includes(j+1)));const record=type==='devoice'?r.devoiceAnalysis?.records.find(x=>x.index===j+1):null;const blocked=type==='devoice'?(record?.blocked||A5Phonology.devoiceReason(r.reading,j+1,r.romaji)):'';if(record){const status=blocked?'対象外':record.manual!==null?(record.final?'手動指定':'手動解除'):record.final?'自動指定':record.decision==='candidate'?'候補':record.decision==='suppressed'?'候補・隣接調整':record.rate!==null?'自動指定なし':'判定対象外';b.append(el('small','a5ve-phon-status',status));if(record.rate!==null)b.append(el('small','a5ve-phon-rate',record.rate.toFixed(1)+'%'));b.title=record.reason;if(!record.final&&['candidate','suppressed'].includes(record.decision))b.classList.add('a5ve-phon-candidate');b.setAttribute('aria-label',(j+1)+'モーラ目 '+m+' '+status+(record.rate!==null?' '+record.rate+'%':'')+' '+record.reason)}if(blocked){b.setAttribute('aria-disabled','true');b.title=blocked+'は指定できません';b.classList.add('a5ve-phon-disabled')}b.onclick=()=>{if(blocked){info.textContent='「'+m+'」は'+blocked+'のため無声化を指定できません。';info.setAttribute('role','alert');return}if(type==='pitch'){if(r.accentPhrases){const p=r.accentPhrases.find(p=>j+1>=p.start&&j+1<=p.end);if(p){p.drop=p.drop===j+2-p.start?0:j+2-p.start;}r.accent=String(A5Phonology.nuclei(r.reading,r.accentPhrases,0).at(-1)||0)}else r.accent=String(j+1);r.manualAccent=true;r.accentSource='教師指定'}else{A5Devoicing.edit(r.devoiceAnalysis,j+1,!r.devoice.includes(j+1));r.devoice=A5Devoicing.selected(r.devoiceAnalysis);r.devoiceMeta=null;r.devoiceRejected=[]}refreshRow(i);updateStatus();render()};grid.append(b)}main.append(grid);const reset=el('button','a5ve-soft',type==='pitch'?'無核（0）':'指定を解除');reset.setAttribute('aria-pressed',String(type==='pitch'?r.accent==='0':!r.devoice.length));reset.onclick=()=>{if(type==='pitch'){r.accent='0';if(r.accentPhrases)r.accentPhrases.forEach(p=>p.drop=0);r.manualAccent=true;r.accentSource='教師指定'}else{for(const rec of r.devoiceAnalysis.records)if(!rec.blocked)A5Devoicing.edit(r.devoiceAnalysis,rec.index,false);r.devoice=[];r.devoiceRejected=[];r.devoiceMeta=null}refreshRow(i);updateStatus();render()};main.append(reset);if(type==='devoice'){const auto=el('button','a5ve-soft','自動判定に戻す');auto.onclick=()=>{for(const rec of r.devoiceAnalysis.records)if(!rec.blocked)A5Devoicing.edit(r.devoiceAnalysis,rec.index,null);r.devoice=A5Devoicing.selected(r.devoiceAnalysis);r.devoiceMeta=null;refreshRow(i);updateStatus();render()};main.append(auto);main.append(el('p','a5ve-phon-note','Maekawa & Kikuchi (2005), Tables 6–8。80%以上は自動、50%以上は候補（教材独自の閾値）。'))}if(type==='pitch'){const auto=el('button','a5ve-soft','自動算出に戻す');auto.onclick=()=>{r.manualAccent=false;calcForms(r);refreshRow(i);updateStatus();render()};main.append(auto);const clear=el('button','a5ve-soft','未指定にする');clear.onclick=()=>{r.accent='';r.accentPhrases=null;r.manualAccent=true;r.accentSource='教師指定';refreshRow(i);updateStatus();render()};main.append(clear)}phon.append(main);if(type==='devoice'){const foot=el('footer','a5ve-sentence-footer'),back=el('button','a5ve-primary','戻る');back.type='button';back.onclick=()=>phon.close();foot.append(back);phon.append(foot)}}render();phon.showModal()}
function fillPhon(td,r,i,type){td.replaceChildren();if(!r.reading||type==='pitch'&&!pitchAllowed(r)){td.textContent='—';return}const b=el('button','a5ve-phon-cell');b.type='button';b.setAttribute('aria-label',type==='pitch'?'ピッチ曲線を編集':'母音無声化を編集');if(type==='pitch')b.append(pitchNode(r));else{
 const recs=r.devoiceAnalysis?.records||[],visible=recs.filter(x=>x.final||x.decision==='candidate'||x.decision==='suppressed'||x.manual!==null);
 if(!visible.length)b.append(el('span','a5ve-devoice-none','指定なし'));
 for(const x of visible){const mark=el('span','a5ve-devoice-chip '+(x.final?'selected':x.manual===false?'rejected':'candidate'),x.index+' '+x.mora+' '+(x.manual!==null?(x.final?'手動':'解除'):x.final?'自動':'候補'));if(x.rate!==null)mark.append(el('small',null,x.rate.toFixed(1)+'%'));b.append(mark)}
 b.append(el('small','a5ve-devoice-edit','確認・修正'));
 }b.onclick=()=>showPhon(r,i,type);td.append(b);if(type==='pitch'){const edit=el('button','a5ve-soft a5ve-height-entry','高さを編集');edit.type='button';edit.setAttribute('aria-label','ピッチ曲線の高さを編集');edit.onclick=()=>showHeightEditor(r,i);td.append(edit);if(A5Phonology.validPitchHeights(r.reading,r.pitchHeights))td.append(el('small','a5ve-pos-status','手動曲線'))}if(type==='devoice'&&r.devoiceRejected?.length){const warn=el('small','a5ve-devoice-warning',r.devoiceRejected.join('・')+'モーラ目：指定不可のため除外');warn.setAttribute('role','status');td.append(warn)}}


function add(s='',at=rows.length){const r=blank(s);rows.splice(at,0,r);calc(r);return r}
const displayReading=r=>A5Ruby.mixedKana(r.surface,r.reading,r.ruby);
function input(r,field,placeholder){const n=el('input');n.type='text';n.value=field==='reading'?displayReading(r):r[field];n.placeholder=placeholder;n.dataset.field=field;n.setAttribute('aria-label',field==='surface'?'漢字かな交じり表記（提示テキスト）':field==='lessonCode'?'教材記号':field==='reading'?'読み（かな）':field==='romaji'?'ローマ字':field==='ruby'?'ルビ':'アクセント核の位置');n.autocomplete='off';n.spellcheck=false;return n}
const accentLabel=(r,v,format)=>A5Phonology.formatAccent(v,r.reading,format);
const candidateLabel=(reading,v,format,phrases)=>phrases?.[v]?A5Phonology.phraseLabel(reading,phrases[v],format):A5Phonology.formatAccent(v,reading,format);
function syncAccentWarning(td,r){let note=td.querySelector('.a5ve-accent-warning');if(!note){note=el('small','a5ve-accent-warning');note.setAttribute('role','status');td.append(note)}note.textContent=A5Phonology.accentWarning(r.reading,r.accent);note.hidden=!note.textContent}
function fillAccent(td,r,format){
 td.dataset.accentColumn=format;td.replaceChildren();if(!pitchAllowed(r)){td.append(el('span','a5ve-pos-status','—'));return}if(manualSentencePitch(r)&&!A5Phonology.mora(r.reading).length){td.append(el('span','a5ve-pos-status','読みを入力'));return}
 if(r.accentPhrases){const b=el('button','a5ve-soft',A5Phonology.phraseLabel(r.reading,r.accentPhrases,format));b.type='button';b.title='複数のアクセント句：タップして核位置を編集';b.onclick=()=>showPhon(r,+td.closest('tr').dataset.index,'pitch');td.append(b);td.append(el('small','a5ve-pos-status','句ごとの核位置'));return}
 const opts=r.accentCandidates||[];
 if(opts.length>1&&!r.manualAccent){const s=el('select');s.dataset.field='accent';s.dataset.accentFormat=format;s.setAttribute('aria-label','アクセント候補（'+(format==='front'?'前から':'後ろから')+'）');const o=el('option',null,opts.map(x=>candidateLabel(r.reading,x,format,r.accentPhraseCandidates)).join(' ／ '));o.value='';s.append(o);for(const x of opts){const o=el('option',null,candidateLabel(r.reading,x,format,r.accentPhraseCandidates));o.value=String(x);s.append(o)}const other=el('option',null,'直接入力');other.value='manual';s.append(other);s.value=r.accent;td.append(s)}
 else{const n=input(r,'accent','—');n.dataset.accentFormat=format;n.value=accentLabel(r,r.accent,format);n.inputMode='text';n.setAttribute('aria-label',format==='front'?'アクセント核（前から）':'アクセント核（後ろから）');n.title=(r.accentSource?r.accentSource+'：':'')+'正の値は先頭、負の値は末尾、0は無核';td.append(n)}
 if(format==='front'){const b=el('button','a5ve-soft',r.accentSource==='複合名詞（アクセント句の区切り候補を確認）'?'句の候補を確認':'句・核を編集');b.type='button';b.onclick=()=>showPhon(r,+td.closest('tr').dataset.index,'pitch');td.append(b)}
 if(format==='back')syncAccentWarning(td,r)
}
q('#a5veAccentNumber').value=A5Phonology.accentNumberMode();
q('#a5veAccentNumber').onchange=()=>{try{localStorage.setItem('a5-accent-number-mode',q('#a5veAccentNumber').value)}catch{}preview();if(typeof renderAnswer==='function')renderAnswer()};
const posOptions=['名詞','固有名詞','定型表現','動詞','形容詞','形状詞','副詞','連体詞','代名詞','接続詞','感動詞','助詞','助動詞','接頭辞','接尾辞','その他'];
function fillPos(td,r){td.replaceChildren();if(r.kind!=='word'){td.append(el('span','a5ve-pos-status','対象外'));return}
 const s=el('select');s.dataset.field='pos';s.setAttribute('aria-label','品詞');const candidates=r.posCandidates||[];let none=el('option',null,candidates.length>1?candidates.join(' / '):'未判定');none.value='';s.append(none);for(const v of [...new Set([...candidates,...posOptions])]){const o=el('option',null,v==='形状詞'?'形状詞（ナ形容詞）':v);o.value=v;s.append(o)}s.value=r.pos||'';td.append(s);
 const note=el('span','a5ve-pos-status',r.manualPos?'教師指定':r.posSource==='定型表現（品詞分類対象外）'?'定型表現':candidates.length===1?'自動判定':candidates.length>1?'候補あり':r.surface?'未判定':'');note.title=r.posSource||'';td.append(note);
}
function fillCategory(td,r,field){
 td.replaceChildren();
 const isGroup=field==='group',applicable=r.kind==='word'&&(isGroup?r.pos==='動詞':['動詞','形容詞','形状詞'].includes(r.pos));
 if(!applicable){td.append(el('span','a5ve-pos-status','—'));return}
 const list=isGroup?r.groups:r.predTypes,manual=isGroup?r.manualGroup:r.manualPredType,source=isGroup?r.groupSource:r.predTypeSource;
 const labels=isGroup?{'I':'Ⅰ（五段）','II':'Ⅱ（一段）','III':'Ⅲ（不規則）'}:{'有核型':'有核','無核型':'無核'};
 const sel=el('select');sel.dataset.field=field;sel.setAttribute('aria-label',isGroup?'動詞グループ':'基本形のアクセント');
 const blank=el('option',null,list.length>1?list.map(x=>labels[x]).join(' / '):'未判定');blank.value='';sel.append(blank);
 for(const [value,label] of Object.entries(labels)){const o=el('option',null,label);o.value=value;sel.append(o)}
 sel.value=r[field];td.append(sel);
 const note=el('span','a5ve-pos-status',manual?'教師指定':list.length===1?'自動判定':list.length>1?'候補あり':'未判定');note.title=source||'';td.append(note)
}
function fillForms(td,r){td.replaceChildren();const c=r.conjOptions||[];if(!c.length){td.append(el('span','a5ve-pos-status',['動詞','形容詞','形状詞'].includes(r.pos)?'活用辞書未一致':'—'));return}
 if(c.length>1){const s=el('select');s.dataset.field='conjugation';s.setAttribute('aria-label','辞書形候補');const blank=el('option',null,'辞書形を選択');blank.value='';s.append(blank);for(const v of c){const o=el('option',null,c.filter(x=>x.display===v.display).length>1?v.display+'（'+v.base+(v.group?'・'+v.group:'')+'）':v.display);o.value=v.id;s.append(o)}s.value=r.conjId;td.append(s)}
 if(r.conjForms?.length){
 const picked=c.find(v=>v.id===r.conjId),grid=el('div','a5ve-forms-grid');
 for(const f of r.conjForms){
  const x=el('div','a5ve-form'),a=A5Reading.formAccent(r,f,picked),selected=A5Reading.selectedAccent(a),resolved=selected!=null,format=A5Phonology.accentFormatFor(r.pos);
  const head=el('div','a5ve-form-head'),numbers=a.values.map(v=>candidateLabel(f.reading,v,format,a.phraseCandidates).replace(/-/g,'−')).join(' / ');
  head.append(el('span','a5ve-form-label',f.label),el('span','a5ve-form-accent'+(resolved?'':' unresolved'),resolved?(a.phrases?A5Phonology.phraseLabel(f.reading,a.phrases,format):A5Phonology.formatAccent(selected,f.reading,format)):a.values.length?'候補 '+numbers:'要確認'));
  x.append(head,el('span','a5ve-form-text',f.surface));
  const reading=resolved?pitchNode({kind:'word',reading:f.reading,accent:String(selected),accentPhrases:a.phrases,devoice:[]}):el('span','a5ve-form-unresolved',f.reading);
  reading.classList.add('a5ve-form-reading');reading.style.setProperty('--form-reading-size',Math.max(9,Math.min(13,105/Math.max(1,A5Phonology.mora(f.reading).length)))+'px');
  x.append(reading);
  const edit=el('button','a5ve-soft a5ve-form-accent-edit','核を編集');edit.type='button';edit.setAttribute('aria-label',f.surface+' のアクセント句・核を編集');edit.onclick=()=>showSentencePitch(r,+td.closest('tr').dataset.index,f);x.append(edit);
  if(a.source==='基本形に複数のアクセント候補・要確認')x.append(el('span','a5ve-pos-status','基本形のアクセントを指定'));
  if(a.values.length>1&&f.reading!==r.reading){const sel=el('select');sel.setAttribute('aria-label',f.surface+' のアクセント候補');const empty=el('option',null,'自動算出に戻す');empty.value='';sel.append(empty);for(const v of a.values){const op=el('option',null,candidateLabel(f.reading,v,format,a.phraseCandidates)+(v===(a.source==='教師指定'?a.standard:a.preferred)?'（規範型）':''));op.value=String(v);sel.append(op)}sel.value=selected==null?'':String(selected);sel.onchange=()=>{if(sel.value===''){delete r.formAccentOverrides?.[f.key]}else r.formAccentOverrides={...r.formAccentOverrides,[f.key]:a.phraseCandidates?.[sel.value]?{phrases:a.phraseCandidates[sel.value]}:Number(sel.value)};refreshRow(+td.closest('tr').dataset.index);updateStatus()};x.append(sel)}
  x.title=[f.reading,f.romaji,a.source,resolved?'アクセント '+numbers:a.values.length?'アクセント候補 '+numbers:'アクセント要確認'].filter(Boolean).join(' / ');grid.append(x)
 }
 td.append(grid)
}
}
const kindNames={word:'語',phrase:'句・フレーズ',sentence:'文・文型',dialogue:'ダイアローグ'};
const promptOptionsDialog=el('dialog','a5ve-phon-dialog a5ve-prompt-options');
promptOptionsDialog.setAttribute('aria-label','画像作成の追加指定');document.body.append(promptOptionsDialog);
function showPromptOptions(r){
 promptOptionsDialog.replaceChildren();
 const h=el('header');h.append(el('h2',null,'画像作成の追加指定'));
 const close=el('button','a5ve-primary','戻る');close.type='button';close.onclick=()=>{promptOptionsDialog.close();const i=rows.indexOf(r);if(i>=0)fillKind(body.children[i].children[0],r)};promptOptionsDialog.append(h);
 const main=el('div','a5ve-phon-main');main.append(el('strong',null,r.surface),el('p','a5ve-phon-note','必要な項目だけ記入してください。空欄は自動で構成します。文型を指定すると、文型導入用のプロンプトになります。'));
 for(const [key,label,placeholder] of [['meaning','意味・用法','例：値段が高い'],['pattern','導入する文型','例：〜ながら'],['scene','場面','例：台所'],['composition','構図','例：同時に行う二つの動作']]){
  const lab=el('label');lab.append(el('span',null,label));const n=el('textarea');n.rows=2;n.placeholder=placeholder;n.value=r.promptOptions?.[key]||'';n.oninput=()=>{r.promptOptions={...r.promptOptions,[key]:n.value};updateStatus()};lab.append(n);main.append(lab)
 }
 const foot=el('footer','a5ve-sentence-footer');foot.append(close);promptOptionsDialog.append(main,foot);promptOptionsDialog.showModal();
}
function fillKind(first,r){
 let wrap=first.querySelector('.a5ve-kind-cell');if(!wrap){wrap=el('div','a5ve-kind-cell');const sel=el('select');sel.dataset.field='itemKind';sel.setAttribute('aria-label','学習項目の種類');for(const [value,label] of Object.entries(kindNames)){const op=el('option',null,label);op.value=value;sel.append(op)}const auto=el('option',null,'自動判定に戻す');auto.value='auto';sel.append(auto);const picker=el('div','a5ve-kind-picker'),head=el('div','a5ve-kind-picker-head');head.append(el('span','a5ve-kind-picker-label','種類'),el('small','a5ve-kind-state'));picker.append(head,sel);wrap.append(picker);const b=el('button','a5ve-prompt-extra','画像の追加指定');b.type='button';b.onclick=()=>showPromptOptions(r);wrap.append(b);first.querySelector('.a5ve-card-code').after(wrap)}
 wrap.hidden=!r.surface.trim();wrap.querySelector('select').value=r.kind;const note=wrap.querySelector('small');note.textContent=r.manualKind?'教師指定':r.kindConfidence==='low'?'自動・要確認':'自動判定';note.title=r.kindSource||'';wrap.querySelector('button').textContent=Object.values(r.promptOptions||{}).some(v=>String(v).trim())?'追加指定あり':'画像の追加指定';
}
function draw(){body.replaceChildren();rows.forEach((r,i)=>{const tr=el('tr');tr.dataset.index=String(i);if(editSession&&r._editId===editSession.selectedId)tr.classList.add('a5ve-current-row');const first=el('td');if(mediaMode&&r.media){first.append(thumb(r));const name=el('span','a5ve-filename',r.media.pageNo?'p. '+r.media.pageNo:r.media.filename);name.title=r.media.filename;first.append(name)}first.append(input(r,'surface',mediaMode?'答えを入力':'ここに入力'));first.append(el('span','a5ve-card-code',r.cardCode));if(mediaMode&&importedWords.length){const selector=el('select','a5ve-match-select');selector.setAttribute('aria-label','テキスト候補を選び直す');let op=el('option',null,'テキスト候補を選ぶ');op.value='';selector.append(op);for(const [j,w] of importedWords.entries()){op=el('option',null,w.word);op.value=String(j);selector.append(op)}selector.value=r.matchIndex==null?'':String(r.matchIndex);selector.onchange=()=>{if(selector.value==='')return;const j=+selector.value,word=importedWords[j].word,other=rows.find(x=>x!==r&&x.matchIndex===j);if(other){const a={...r},b={...other};for(const k of Object.keys(blank()))if(k!=='cardCode'){r[k]=b[k];other[k]=a[k]}other.matchIndex=a.matchIndex;other.matchStatus='手動指定'}else if(r.surface!==word)cleanValue(r,'surface',word);r.matchIndex=j;r.matchStatus='手動指定';draw();selectRow(i)};first.append(selector,el('span','a5ve-pos-status',r.matchStatus||'未照合'))}const moves=el('div','a5ve-moves');for(const [delta,label] of [[-1,'上へ移動'],[1,'下へ移動']]){const b=el('button','a5ve-move',delta<0?'↑':'↓');b.type='button';b.dataset.move=String(delta);b.disabled=i+delta<0||i+delta>=rows.length;b.setAttribute('aria-label',(i+1)+'行目を'+label);moves.append(b)}first.append(moves);tr.append(first);const lesson=el('td');const lc=input(r,'lessonCode','L01');lc.maxLength=24;lc.autocapitalize='characters';lesson.append(lc);tr.append(lesson);const pos=el('td');fillPos(pos,r);tr.append(pos);const group=el('td');fillCategory(group,r,'group');tr.append(group);for(const [field,placeholder] of [['reading','読みを入力'],['romaji','—']]){const td=el('td');td.append(input(r,field,placeholder));tr.append(td)}const a=el('td'),bAccent=el('td');fillAccent(a,r,'front');fillAccent(bAccent,r,'back');tr.append(a);tr.append(el('td'),el('td'));const predType=el('td');fillCategory(predType,r,'predType');tr.append(predType);const forms=el('td');fillForms(forms,r);tr.append(forms);const rt=el('td');rt.append(input(r,'ruby',A5Ruby.hasKanji(r.surface)?'読みを確認':'—'));tr.append(rt);const b=el('button','a5ve-remove','×');b.type='button';b.dataset.remove=String(i);b.setAttribute('aria-label',`${i+1}行目を削除`);b.title='行を削除';if(!mediaMode)moves.append(b);const cells=[...tr.children];for(const j of [0,4,6])tr.append(cells[j]);tr.append(bAccent);for(const j of [8,7,5,2,3,9,10,11,1])tr.append(cells[j]);body.append(tr);refreshRow(i)});updateStatus()}
function refreshRow(i,skip=''){const r=rows[i],tr=body.children[i];if(!tr||!r)return;fillKind(tr.children[0],r);for(const f of ['surface','lessonCode','reading','romaji','ruby']){let n=tr.querySelector('[data-field="'+f+'"]');const value=f==='reading'?displayReading(r):r[f];if(n&&f!==skip&&n.value!==value)n.value=value}const readingInput=tr.querySelector('[data-field="reading"]');readingInput?.classList.toggle('a5ve-warn',!!r.surface&&!r.reading);if(readingInput){let source=readingInput.parentElement.querySelector('.a5ve-reading-evidence');if(r.inputReadingEvidence?.length){if(!source){source=el('small','a5ve-reading-evidence');readingInput.after(source)}source.textContent=r.reading?(r.status?.includes('辞書')?'入力時のかな＋辞書':'入力時のかなを保持'):'読みの確認が必要'}else source?.remove()}if(skip!=='accent'){fillAccent(tr.children[2],r,'front');fillAccent(tr.children[3],r,'back')}if(skip!=='pos')fillPos(tr.children[7],r);if(skip!=='group')fillCategory(tr.children[8],r,'group');if(skip!=='predType')fillCategory(tr.children[9],r,'predType');if(skip!=='conjugation')fillForms(tr.children[10],r);fillPhon(tr.children[5],r,i,'pitch');fillPhon(tr.children[4],r,i,'devoice')}

 const cloneAnswer=a=>JSON.parse(JSON.stringify(a||{}));
 const stableString=v=>JSON.stringify(v);
 function initializeExistingRows(){
   A5CardIds.assign(rows,[],{renumber:false});
   for(const r of rows)if(r._existing){r._initial=cloneAnswer(editorAnswer(r));r._initialAnswer=cloneAnswer(r._existing.answer);r._wasChanged=false;}
   if(editSession){editSession.signature=stableString(existingSnapshot());editSession.initialized=true;q('#a5veAutoSaveStatus').textContent='変更は自動保存されます'}
 }
 function existingSnapshot(){
   return rows.filter(r=>r._existing||r.surface.trim()).map(r=>{
     if(!r._editId)r._editId=makeId();
     const fresh=cloneAnswer(editorAnswer(r));let answer=fresh;
     if(r._initial){
       answer=cloneAnswer(r._initialAnswer);
       for(const [k,v] of Object.entries(fresh))if(stableString(v)!==stableString(r._initial[k]))answer[k]=v;
     }
     const different=!r._initial||stableString(answer)!==stableString(r._initialAnswer);
     if(different)r._wasChanged=true;
     return {id:r._editId,answer,changed:!!r._wasChanged};
   });
 }
 function autoSaveExisting(){
   const session=editSession;if(!session?.initialized)return;
   const snapshot=existingSnapshot(),signature=stableString(snapshot);
   if(signature===session.signature)return;
   session.signature=signature;
   const serial=++session.serial,status=q('#a5veAutoSaveStatus');
   status.textContent='保存中…';
   session.pending=Promise.resolve(session.save(snapshot)).then(result=>{
     if(editSession===session&&serial===session.serial){status.textContent=result.ok?'保存済み':result.journalSaved?'端末に一時保存済み（次回起動時に復元）':'保存できませんでした。画面を閉じずに再試行してください。';status.dataset.saveError=String(!result.ok&&!result.journalSaved);if(!result.ok&&!result.journalSaved)session.signature=''}
     return result;
   }).catch(e=>{console.error(e);if(editSession===session&&serial===session.serial){status.textContent='保存できませんでした。';status.dataset.saveError='true';session.signature=''}return {ok:false,journalSaved:false}});
 }
 async function leaveExisting(after){
   const session=editSession;if(!session||session.closing)return;
   session.closing=true;autoSaveExisting();
   const result=await session.pending;
   if(result&&!result.ok&&!result.journalSaved){session.closing=false;session.signature='';return}
   try{await session.finish();resetEditorSession();editSession=null;rows=[];mediaMode=false;dialog.close();if(typeof after==='function')after()}catch(e){session.closing=false;console.error(e);q('#a5veAutoSaveStatus').textContent='教材に戻れませんでした。もう一度お試しください。'}
 }
 function openExisting(input,config){
   if(!input.length&&!config.structural)return;
   activeDraftKey='';editSession={...config,initialized:false,serial:0,signature:'',pending:Promise.resolve({ok:true})};
   mediaMode=!config.structural;importedWords=[];setLayout();
   rows=input.map(c=>{
     const r=rowFromAnswer(c.answer,mediaMode?{id:c.id,materialId:c.materialId,filename:c.filename,pageNo:c.pageNo,url:c.url||'',card:c}:null);
     r._existing=c;r._editId=c.id;return r
   });
   if(!rows.length)add();rows.forEach(calc);syncLessonFields();const selected=Math.max(0,rows.findIndex(r=>r._editId===config.selectedId));
   showEditor(selected);if(mediaMode)loadEditorThumbnails(rows);
 }

function updateStatus(){A5CardIds.assign(rows,[],{renumber:!mediaMode&&q('#a5veRenumber').checked});rows.forEach((r,i)=>{const n=body.children[i]?.querySelector('.a5ve-card-code');if(n)n.textContent=A5CardIds.fileStem(r.cardCode,r.lessonCode,r.includeLessonFilename)});const filled=rows.filter(r=>r.surface.trim());const missing=filled.filter(r=>!r.reading).length;const variants=filled.filter(r=>r.accentCandidates.length>1&&!r.accent).length;const posMissing=filled.filter(r=>r.kind==='word'&&!r.pos).length;const typeMissing=filled.filter(r=>r.kind==='word'&&['動詞','形容詞','形状詞'].includes(r.pos)&&!r.predType).length;const groupMissing=filled.filter(r=>r.kind==='word'&&r.pos==='動詞'&&!r.group).length;const conjMissing=filled.filter(r=>r.conjOptions.length>1&&!r.conjId).length;const stem=A5CardIds.fileStem(filled[0]?.cardCode||'001-N',filled[0]?.lessonCode||q('#a5veLessonCode').value,filled[0]?filled[0].includeLessonFilename:q('#a5veLessonFilename').checked);q('#a5veLessonPreview').textContent='ファイル名例：'+stem+'.png';const labels=A5CardIds.labels(filled[0]?.cardCode||'001-N',filled[0]?.lessonCode||q('#a5veLessonCode').value,filled[0]?.imageLabelLayout||q('#a5veLabelLayout').value);q('#a5veLabelLeft').textContent=labels.left;q('#a5veLabelRight').textContent=labels.right;q('#a5veCheck').textContent=filled.length?(mediaMode?filled.length+' / '+rows.length+'枚の答えを入力済み':filled.length+'件')+(missing?' ・ 読みの確認 '+missing+'件':'')+(posMissing?' ・ 品詞の確認 '+posMissing+'件':'')+(conjMissing?' ・ 辞書形の確認 '+conjMissing+'件':'')+(typeMissing?' ・ 基本形のアクセントの確認 '+typeMissing+'件':'')+(groupMissing?' ・ 動詞グループの確認 '+groupMissing+'件':'')+(variants?' ・ アクセント候補の確認 '+variants+'件':''):'';q('[data-act=build]').disabled=!filled.length||!ready;q('[data-act=save]').disabled=!filled.length||!ready;q('[data-act=prompts]').disabled=!filled.length||!ready;q('[data-act=copyall]').disabled=!filled.length||!ready;q('#a5veCopyStatus').textContent='';preview();if(!q('#a5vePrompts').hidden)updatePrompts();if(editSession){q('[data-act=build]').disabled=false;autoSaveExisting();writeSession()}else saveDraft()}
function preview(){const r=rows[chosen]||rows.find(x=>x.surface)||blank();q('#a5veWord').innerHTML=r.ruby?A5Ruby.html(r.ruby):A5Ruby.html(r.surface||'提示テキストを入力');q('#a5veRead').textContent=displayReading(r);q('#a5veRom').textContent=r.romaji;q('#a5veAcc').replaceChildren();if(r.reading&&(pitchAllowed(r)&&(r.accent!==''||A5Phonology.validPitchHeights(r.reading,r.pitchHeights))||r.devoice.length)){q('#a5veAcc').append(pitchNode(r));}else if(r.accentCandidates.length>1)q('#a5veAcc').textContent='アクセント候補 '+r.accentCandidates.join(' / ');const holder=q('#a5veImg');let card;try{card=cards.find(c=>c.type==='image'&&c.answer?.kanji===r.surface)}catch{}const url=r.media?.url||card?.url||'';if(holder.dataset.url!==url){holder.dataset.url=url;holder.replaceChildren();if(url){const img=el('img');img.alt='教材画像';img.src=url;holder.append(img)}else holder.textContent='画像未設定'}dialog.querySelectorAll('[data-stage]').forEach(n=>n.classList.toggle('show',Number(n.dataset.stage)<=stage))}
function selectRow(i){if(chosen!==i){chosen=i;stage=1;preview();writeSession()}}
function focus(i,f='surface'){body.children[i]?.querySelector('[data-field="'+f+'"]')?.focus()}
body.addEventListener('focusin',e=>{const tr=e.target.closest('tr');if(tr)selectRow(+tr.dataset.index)});
function cleanValue(r,f,v,evidence=null){if(f==='lessonCode'){r.lessonCode=A5CardIds.lessonCode(v);return}if(f==='surface'){const surface=String(v).replace(/\r?\n/g,' ／ ');const next=A5InputReading.valid(surface,evidence??A5InputReading.transition(r.surface,surface,r.inputReadingEvidence,false));if(surface===r.surface&&JSON.stringify(next)===JSON.stringify(r.inputReadingEvidence||[]))return;r.pitchHeights=null;r.formAccentOverrides={};r.inputReadingEvidence=next;r.surface=surface;r.manualKind=false;r.kindConfidence='low';r.ruby='';r.manualRuby=false;r.devoice=[];r.devoiceRejected=[];r.devoiceMeta=null;if(!r.cardCode&&r.media)r.cardCode=A5CardIds.parse(r.media.filename);r.manualReading=r.manualRomaji=r.manualAccent=r.manualPos=false;r.reading=r.romaji=r.accent=r.pos='';r.conjId='';r.manualPredType=r.manualGroup=false;calc(r)}else if(f==='reading'){if(v===r.reading||v===displayReading(r))return;r.inputReadingEvidence=[];r.pitchHeights=null;r.formAccentOverrides={};r.manualRuby=false;r.ruby='';r.manualReading=true;r.manualRomaji=false;r.manualAccent=false;r.manualPos=false;r.conjId='';r.manualPredType=r.manualGroup=false;r.reading=v;r.devoice=[];r.devoiceRejected=[];r.devoiceMeta=null;r.legacyDevoice=[];calc(r)}else if(f==='ruby'){r.ruby=v;r.manualRuby=!!v;if(!v)r.ruby=A5Ruby.generate(r.surface,r.reading)}else if(f==='romaji'){r.romaji=v;r.manualRomaji=true;refreshDevoicing(r)}else if(f==='accent'){const value=A5Phonology.parseAccent(v,r.reading);if(value===null)return false;r.manualAccent=true;r.accentSource='教師指定';r.accent=value;r.accentPhrases=null;r.accentPhraseCandidates=null}}
const compositionByInput=new WeakMap();
 function commitSurface(n,evidence=null){
  const i=+n.closest('tr')?.dataset.index,r=rows[i];if(!r)return;
  cleanValue(r,'surface',n.value,evidence);refreshRow(i,'surface');stage=3;updateStatus()
 }
 function flushComposition(n){
  const c=compositionByInput.get(n);if(!c)return;clearTimeout(c.timer);compositionByInput.delete(n);
  const evidence=A5InputReading.finish(c,n.value);if(n.isConnected)commitSurface(n,evidence)
 }
 body.addEventListener('compositionstart',e=>{const n=e.target;if(n.dataset.field!=='surface')return;const r=rows[+n.closest('tr')?.dataset.index];if(!r)return;flushComposition(n);const c=A5InputReading.begin(r.surface,r.inputReadingEvidence,n.selectionStart,n.selectionEnd);c.originalSpans=c.spans.slice();compositionByInput.set(n,c)});
 body.addEventListener('compositionupdate',e=>{const c=compositionByInput.get(e.target);if(c)A5InputReading.preedit(c,e.data)});
 body.addEventListener('compositionend',e=>{const n=e.target,c=compositionByInput.get(n);if(!c)return;c.ended=true;c.timer=setTimeout(()=>flushComposition(n),0)});
 body.addEventListener('input',e=>{const f=e.target.dataset.field,i=+e.target.closest('tr')?.dataset.index;if(!f||!rows[i]||e.target.tagName==='SELECT')return;const r=rows[i];
 if(f==='surface'){
   const c=compositionByInput.get(e.target);
   if(c){if(c.ended){flushComposition(e.target);return}A5InputReading.update(c,e.target.value);return}
   // Mobile IMEs may expose a replacement event instead of composition events.
   // Never carry readings over for ordinary typing, paste, or programmatic edits.
   const converted=e.inputType==='insertReplacementText'||e.inputType==='insertFromComposition'||e.inputType==='insertCompositionText'||e.isComposing;
   const evidence=!converted&&e.inputType==='insertText'&&ready
    ?A5InputReading.verifiedReplacement(r.surface,e.target.value,r.inputReadingEvidence,A5Reading.readingCandidates)
    :A5InputReading.transition(r.surface,e.target.value,r.inputReadingEvidence,converted);
   commitSurface(e.target,evidence);return
 }
 if(cleanValue(r,f,e.target.value)===false){e.target.setAttribute('aria-invalid','true');return}e.target.removeAttribute('aria-invalid');if(f==='accent'){const tr=e.target.closest('tr');for(const n of tr.querySelectorAll('input[data-accent-format]'))if(n!==e.target)n.value=accentLabel(r,r.accent,n.dataset.accentFormat);syncAccentWarning(tr.querySelector('[data-accent-column=back]'),r)}if(f==='lessonCode')e.target.value=r.lessonCode;refreshRow(i,f);stage=3;updateStatus()});
body.addEventListener('focusout',e=>{if(e.target.dataset.field==='surface'&&compositionByInput.has(e.target))flushComposition(e.target);const f=e.target.dataset.accentFormat,i=+e.target.closest('tr')?.dataset.index;if(f&&rows[i]&&e.target.tagName==='INPUT'){e.target.value=accentLabel(rows[i],rows[i].accent,f);e.target.removeAttribute('aria-invalid')}});
body.addEventListener('change',e=>{const f=e.target.dataset.field,i=+e.target.closest('tr')?.dataset.index;if(e.target.tagName!=='SELECT'||!rows[i])return;const r=rows[i];if(f==='itemKind'){r.manualKind=e.target.value!=='auto';if(r.manualKind)r.kind=e.target.value;const oldReading=r.reading;r.manualPos=r.manualGroup=r.manualPredType=false;calc(r);if(oldReading!==r.reading&&r.manualAccent){r.manualAccent=false;r.pitchHeights=null;calcForms(r)}refreshRow(i);updateStatus();return}if(f==='pos'){r.pos=e.target.value;r.manualPos=true;r.posSource='教師指定';r.conjId='';r.manualPredType=r.manualGroup=false;calcForms(r);refreshDevoicing(r);refreshRow(i);updateStatus();return}if(f==='conjugation'){r.conjId=e.target.value;r.formAccentOverrides={};r.manualPredType=r.manualGroup=false;calcForms(r);refreshDevoicing(r);refreshRow(i);updateStatus();return}if(f==='group'||f==='predType'){r[f]=e.target.value;if(f==='group'){r.manualGroup=!!r.group;r.groupSource='教師指定'}else{r.manualPredType=!!r.predType;r.predTypeSource='教師指定'}calcForms(r);refreshDevoicing(r);refreshRow(i);updateStatus();return}if(f!=='accent')return;if(e.target.value==='manual'){r.manualAccent=true;r.accent='';r.accentPhrases=null;r.accentPhraseCandidates=null;r.accentSource='教師指定'}else{r.accent=e.target.value;r.accentPhrases=r.accentPhraseCandidates?.[r.accent]||null;r.manualAccent=!!r.accent;if(r.manualAccent)r.accentSource='教師指定（辞書候補）';}refreshRow(i);updateStatus();if(r.manualAccent)body.children[i]?.querySelector('input[data-accent-format='+e.target.dataset.accentFormat+']')?.focus()});
body.addEventListener('paste',e=>{if(e.target.dataset.field!=='surface')return;const text=e.clipboardData?.getData('text/plain')||'';if(!/[\r\n]/.test(text))return;e.preventDefault();const i=+e.target.closest('tr').dataset.index;const list=A5Reading.splitItems(text);if(!list.length)return;if(mediaMode){list.slice(0,rows.length-i).forEach((v,j)=>cleanValue(rows[i+j],'surface',v));}else if(editSession){cleanValue(rows[i],'surface',list[0]);rows.splice(i+1,0,...list.slice(1).map(s=>{const r=blank(s);calc(r);return r}))}else rows.splice(i,1,...list.map(s=>{const r=blank(s);calc(r);return r}));draw();focus(i);selectRow(i)});
body.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.target.dataset.field!=='surface'||e.isComposing||e.keyCode===229||compositionByInput.has(e.target))return;e.preventDefault();const i=+e.target.closest('tr').dataset.index;if(i===rows.length-1&&!mediaMode){add();draw()}focus(Math.min(i+1,rows.length-1))});
body.addEventListener('click',e=>{const move=e.target.closest('[data-move]');if(move){const i=+move.closest('tr').dataset.index,j=i+Number(move.dataset.move);if(j>=0&&j<rows.length){const r=rows.splice(i,1)[0];rows.splice(j,0,r);if(q('#a5veRenumber').checked)rows.forEach(x=>{x.cardCode='';x.cardCodeLocked=false});chosen=j;draw();focus(j)}return}const b=e.target.closest('[data-remove]');if(!b)return;const i=+b.dataset.remove,r=rows[i];if(!r||mediaMode)return;if(editSession&&r._existing&&rows.filter(x=>x._existing||x.surface.trim()).length===1&&!confirm('最後の1行を削除しますか？教材は空の状態で保存されます。'))return;rows.splice(i,1);if(!rows.length)add();chosen=Math.max(0,Math.min(chosen,rows.length-1));draw()});
q('#a5veLessonCode').oninput=e=>{e.target.value=A5CardIds.lessonCode(e.target.value);updateStatus()};
q('#a5veLessonAll').onclick=()=>{const v=A5CardIds.lessonCode(q('#a5veLessonCode').value);rows.forEach(r=>r.lessonCode=v);draw()};
q('#a5veLessonFilename').onchange=e=>{rows.forEach(r=>r.includeLessonFilename=e.target.checked);updateStatus()};
q('#a5veLabelLayout').onchange=e=>{rows.forEach(r=>r.imageLabelLayout=e.target.value);updateStatus()};
function syncLessonFields(){const values=[...new Set(rows.map(r=>r.lessonCode))];q('#a5veLessonCode').value=values.length===1?values[0]:'';const states=[...new Set(rows.map(r=>!!r.includeLessonFilename))];q('#a5veLessonFilename').checked=states.length===1&&states[0];q('#a5veLessonFilename').indeterminate=states.length>1;const layouts=[...new Set(rows.map(r=>A5CardIds.labelLayout(r.imageLabelLayout)))];q('#a5veLabelLayout').value=layouts.length===1?layouts[0]:'combined'}
q('[data-act=add]').onclick=()=>{add();draw();focus(rows.length-1)};
const exampleTexts={word:['机','靴下','書きます','聞く','食べます','起きる','勉強します','来る','高い','静か','おはようございます','ありがとうございます'],phrase:['本を読む','背が高い'],sentence:['毎朝コーヒーを飲みます。','図書館で本を読みます。'],dialogue:['おはようございます。','おはようございます。今日もいい天気ですね。']};
q('[data-act=sample]').onclick=()=>{rows=[];const example=[...exampleTexts.word,...exampleTexts.phrase,'〜ながら',...exampleTexts.sentence,'A：おはようございます。 B：おはようございます。'];example.forEach(s=>add(s));chosen=0;draw();stage=1;preview()};
q('#a5veMode').onchange=()=>{rows.forEach(r=>{r.manualRomaji=false;calc(r)});draw()};
let promptScope='all';function updatePrompts(scope=promptScope){promptScope=scope;const active=rows.filter(r=>r.surface.trim());const selected=rows[chosen];const targets=scope==='one'&&selected?.surface?[selected]:active;
 const prompts=targets.map(r=>{const code=r.cardCode;return (scope==='all'?imagePromptItem:educationalPrompt)(r.surface,code,{lemma:r.basic||r.surface,pos:r.pos,reading:r.reading,kind:r.kind,promptOptions:r.promptOptions,lessonCode:r.lessonCode,includeLessonFilename:r.includeLessonFilename,imageLabelLayout:r.imageLabelLayout,context:active.map(x=>x.basic||x.surface)})});q('#a5vePromptText').value=scope==='all'?batchPromptText(prompts):prompts.join('\n\n');
 q('#a5vePromptStatus').textContent=targets.length?targets.length+'枚分・現行のプロンプト':'提示テキストを入力してください';}
 function showPrompts(open=true){const p=q('#a5vePrompts');p.hidden=!open;const b=q('[data-act=prompts]');b.setAttribute('aria-expanded',String(open));b.textContent=open?'プロンプトを閉じる':'プロンプトを見る';if(open){updatePrompts();p.scrollIntoView({block:'start',behavior:'instant'})}}
 q('[data-act=prompts]').onclick=()=>showPrompts(q('#a5vePrompts').hidden);q('[data-act=oneprompt]').onclick=()=>updatePrompts('one');q('[data-act=allprompts]').onclick=()=>updatePrompts('all');
 async function copyPrompt(scope=promptScope){updatePrompts(scope);const t=q('#a5vePromptText'),status=q('#a5veCopyStatus');if(!t.value||!rows.some(r=>r.surface.trim()))return;let copied=false;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(t.value);copied=true}}catch{}
 if(!copied){showPrompts();t.focus();t.select();try{copied=document.execCommand('copy')}catch{}}
 const message=copied?'コピーしました。画像生成AIに貼り付けてください。':'プロンプトを選択しました。コピーしてください。';q('#a5vePromptStatus').textContent=message;status.textContent=message;
 }
 q('[data-act=copyall]').onclick=()=>copyPrompt('all');
 q('[data-act=copyprompt]').onclick=()=>copyPrompt();
 const close=()=>{if(draftBuilding)return;if(editSession)return leaveExisting();saveEditorSession();if(q('#a5veAutoSaveStatus').dataset.saveError==='true'&&!confirm('下書きを保存できませんでした。本当に閉じますか？'))return;resetEditorSession();dialog.close()};q('.a5ve-close').onclick=close;q('.a5ve-manage').onclick=()=>{if(editSession?.manage)leaveExisting(editSession.manage)};q('[data-act=cancel]').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
dialog.addEventListener('close',()=>{if(!dialog.open){clearInterval(interval);interval=null;resetEditorSession()}});
q('[data-act=build]').onclick=async()=>{if(editSession)return leaveExisting();const filled=rows.filter(r=>r.surface.trim()).map(r=>({...r,surface:r.surface.trim(),reading:r.reading.trim(),romaji:r.romaji.trim()}));if(!filled.length)return;const b=q('[data-act=build]');saveDraft();draftBuilding=true;b.disabled=true;b.textContent='作成中…';try{if(mediaMode)await applyEditorMedia(filled,rows);else await createVocabMaterialFromList('',filled,draftId);clearDraft();resetEditorSession();rows=[];q('#a5veLessonCode').value='';q('#a5veLessonFilename').checked=false;q('#a5veLessonFilename').indeterminate=false;q('#a5veLabelLayout').value='combined';dialog.close()}catch(e){q('#a5veCheck').textContent='作成できませんでした。もう一度お試しください。';console.error(e)}finally{draftBuilding=false;b.textContent=mediaMode?'答えを反映して使う':'教材を作成';b.disabled=false}};
function open(text){
 editSession=null;importedWords=[];mediaMode=false;setLayout();const old=setupDraft(DRAFT_PREFIX+'new');rows=[];
 if(typeof text==='string'&&text.trim()&&(!old?.rows?.some(e=>e.data?.surface?.trim())||confirm('保存された下書きを新しいリストで置き換えますか？'))){draftId=makeId();A5Reading.splitItems(text).forEach(s=>add(s))}
 else restoreDraftRows(old);
 if(!rows.length)add();syncLessonFields();showEditor()
}
function showEditor(selected=0){draftSessionOpen=true;chosen=selected;stage=1;if(editSession&&ready)initializeExistingRows();draw();if(!dialog.open){q('#a5veAdvanced').open=false;dialog.showModal();dialog.scrollTop=0;q('.a5ve-scroll').scrollLeft=0;columnJump.value='0';if(editSession&&selected)requestAnimationFrame(()=>body.children[selected]?.scrollIntoView({block:'nearest',inline:'nearest'}));}if(!interval)interval=setInterval(()=>{stage=(stage+1)%4;preview()},1700);if(!ready){q('#a5veStatus').textContent='辞書を読み込んでいます…';if(editSession)q('.a5ve-main').inert=true;A5Reading.load().then(()=>{ready=true;rows.forEach(calc);if(editSession)initializeExistingRows();q('.a5ve-main').inert=false;q('#a5veStatus').textContent='辞書準備済み';draw()}).catch(e=>{q('.a5ve-main').inert=!!editSession;q('#a5veStatus').textContent='辞書の読み込みに失敗しました。閉じて開き直してください。';console.error(e)})}else q('#a5veStatus').textContent='辞書準備済み'}
function setLayout(){q('.a5ve-manage').hidden=!editSession?.manage;q('#a5veRenumber').checked=!mediaMode&&!editSession;dialog.classList.toggle('existing-mode',!!editSession);q('#a5veAutoSaveStatus').hidden=false;q('#a5veAutoSaveStatus').dataset.saveError='false';q('#a5veAutoSaveStatus').textContent=editSession?'変更は自動保存されます':'入力内容は自動保存されます';q('[data-act=cancel]').hidden=!!editSession;q('[data-act=import]').hidden=!!editSession;dialog.classList.toggle('media-mode',mediaMode);q('#a5veTitle').textContent=mediaMode?'画像に答えを付ける':'提示テキスト';q('#a5veInstructions').textContent=mediaMode?'各画像の下に答えを入力してください。画像をタップすると拡大できます。改行区切りで貼り付け可能。アクセントは前から・後ろからの2列が連動します。':'漢字かな交じり表記（例：ワイン、アメリカ人）を入力してください。読みは漢字をかなにし、カタカナ語はそのまま表示します。表に入力、または改行区切りで貼り付け。種類は各行で修正できます。会話は A：… ／ B：… と入力。「編集する項目」で列を移動できます。アクセントは前から・後ろからの2列が連動します。';q('[data-act=add]').hidden=mediaMode;q('[data-act=sample]').hidden=mediaMode||!!editSession;q('[data-act=prompts]').hidden=false;showPrompts(false);promptScope='all';q('#a5veNext').hidden=mediaMode;q('#a5veCopyStatus').textContent='';const b=q('[data-act=build]');b.className=mediaMode||editSession?'a5ve-primary':'a5ve-soft';b.textContent=editSession?(editSession.returnLabel||'教材の確認に戻る'):mediaMode?'答えを反映して使う':'教材を作成';if(editSession){b.disabled=false;q('#a5veTitle').textContent='教材編集'}}
function loadEditorThumbnails(input){for(const r of input){if(!r.media.url&&r.media.card?.page){const page=r.media.card.page;const viewport=page.getViewport({scale:0.9});const canvas=el('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);page.render({canvasContext:canvas.getContext('2d'),viewport}).promise.then(()=>{r.media.url=canvas.toDataURL('image/jpeg',0.8);const i=rows.indexOf(r);if(i>=0){const b=body.children[i]?.querySelector('.a5ve-thumb');if(b)b.replaceWith(thumb(r));preview()}}).catch(()=>{})}}}
function openMedia(input){
 editSession=null;
 if(!input.length)return open();
 mediaMode=true;importedWords=[];setLayout();const old=setupDraft(DRAFT_PREFIX+'media:'+currentMaterialIds.slice().sort().join('|'));if(!restoreDraftRows(old,input))rows=input.map(c=>rowFromAnswer(c.answer,{id:c.id,materialId:c.materialId,filename:c.filename,pageNo:c.pageNo,url:c.url||'',card:c}));rows.forEach(calc);syncLessonFields();showEditor();
 loadEditorThumbnails(rows);
}
q('[data-act=save]').onclick=()=>{saveVocabCsv(rows);q('#a5veCheck').textContent='単語リストをCSVで保存します'};
q('[data-act=import]').onclick=()=>q('#a5veImport').click();
q('#a5veImport').onchange=async()=>{const f=q('#a5veImport').files[0];if(!f)return;try{const ext=f.name.split('.').pop().toLowerCase();const text=['xlsx','pdf'].includes(ext)?'':await readCsvText(f);if(/filename\s*,\s*page/i.test(text.slice(0,300))){const data=normalizeCSV(parseCSV(text));if(mediaMode){let count=0;const order=new Map();for(let i=0;i<rows.length;i++){const m=rows[i].media;let hits=data.filter(a=>a.filename===m.filename&&String(a.page||'')===String(m.pageNo||''));if(!hits.length&&A5CardIds.parse(m.filename)&&!m.pageNo)hits=data.filter(a=>String(a.cardCode||'').toUpperCase()===A5CardIds.parse(m.filename));if(hits.length===1){rows[i]=rowFromAnswer(answerFromRow(hits[0]),m);calc(rows[i]);order.set(rows[i],data.indexOf(hits[0]));count++}}rows.sort((a,b)=>(order.get(a)??Number.MAX_SAFE_INTEGER)-(order.get(b)??Number.MAX_SAFE_INTEGER));chosen=0;syncLessonFields();draw();q('#a5veCheck').textContent=count+' / '+rows.length+'枚を照合しました。未一致の画像は手入力してください。'}else{rows=data.map(a=>rowFromAnswer(answerFromRow(a)));rows.forEach(calc);syncLessonFields();draw()}}else if(['xlsx','pdf','csv'].includes(ext)){const data=await A5ListImport.choose(f);if(data)applyImported(data)}else{const lines=A5Reading.splitItems(text);if(mediaMode)lines.slice(0,rows.length).forEach((v,i)=>cleanValue(rows[i],'surface',v));else{rows=[];lines.forEach(v=>add(v))}draw()}}catch(e){q('#a5veCheck').textContent='リストを読み込めませんでした。'}finally{q('#a5veImport').value=''}};
function applyImported(data){importedWords=data;if(!mediaMode){rows=data.map(x=>addImported(x.word));draw();return}const used=new Set();let exact=0;rows.forEach(r=>{r.matchIndex=null;r.matchStatus=r.surface?'入力済み':'未照合'});for(const r of rows){const m=r.media,name=m?.filename||'',code=A5CardIds.parse(name);const hits=data.map((x,i)=>({x,i})).filter(({x,i})=>!used.has(i)&&x.cells.some(v=>v&&(String(v).trim()===name||(code&&String(v).trim().toUpperCase()===code)||String(v).trim()===name.replace(/\.[^.]+$/,''))));if(hits.length===1){used.add(hits[0].i);cleanValue(r,'surface',hits[0].x.word);r.importMatched=true;r.matchIndex=hits[0].i;r.matchStatus='ID・ファイル名一致';exact++}}const remaining=data.map((x,i)=>({x,i})).filter(v=>!used.has(v.i));for(const r of rows.filter(x=>!x.importMatched&&!x.surface)){const v=remaining.shift();if(v){cleanValue(r,'surface',v.x.word);r.matchIndex=v.i;r.matchStatus='順番の候補（要確認）'}}rows.forEach(r=>{delete r.importMatched});draw();q('#a5veCheck').textContent=exact+'件をID・ファイル名で照合しました。残りは順番の候補です。画像ごとにテキストを選び直せます。'}
function addImported(word){const r=blank(word);calc(r);return r}
function openImported(data){const media=mediaCardsInOrder();if(media.length&&!cards.some(c=>c.type==='vocab')){openMedia(media);applyImported(data)}else{open();applyImported(data)}}
function openAnswers(data){open();rows=data.map(a=>rowFromAnswer(answerFromRow(a)));rows.forEach(calc);syncLessonFields();draw()}
window.A5VocabEditor={open,openExisting,openMedia,openImported,openAnswers,restoreSession,openExample:()=>{open(exampleTexts.word.join('\n'))}};
})();
