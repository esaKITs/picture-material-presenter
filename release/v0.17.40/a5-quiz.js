/* Google Form creation uses only the teacher's Google account. No external upload from A-5. */
(()=> {
  const normalize=s=>String(s??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,'');
  const unique=xs=>[...new Map(xs.map(x=>String(x??'').trim()).filter(Boolean).map(x=>[normalize(x),x])).values()];
  function answers(a,flags,mixed){
    const r=a.kana||a.reading||'',raw=[];
    if(flags.kana)raw.push(mixed(a.kanji,r,a.ruby));
    if(flags.hiragana)raw.push(String(r).normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)));
    if(flags.registered)raw.push(a.kanji);
    if(flags.romaji)raw.push(a.romaji);
    return unique(raw);
  }
  function googleScript(title,questions){
    if(!questions.length||questions.some(q=>!q.answers.length||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(q.image)))throw Error('画像または正解が未登録です。');
    const items=questions.map((q,i)=>({title:'問題 '+(i+1)+' / Question '+(i+1),image:q.image.split(',')[1],answers:unique(q.answers),heading:q.heading||''}));
    // JSON is source data, not evaluated separately. Escape line separators for Apps Script/V8.
    const data=JSON.stringify({title,items}).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
    return '// esaKITs A-5 Googleフォーム作成用（教師専用・正解を含みます）\n'+
`const QUIZ = ${data};

// 最初に createQuiz を実行します。フォームは未公開で作り、作成後に教師が確認・公開します。
// Googleアカウントの外部へ回答や得点を送信しません。
function createQuiz() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('formId')) {
    const existing = FormApp.openById(props.getProperty('formId'));
    console.log('既に作成済み: ' + existing.getEditUrl()); return;
  }
  const form = FormApp.create(QUIZ.title, false);
  form.setIsQuiz(true);
  form.setDescription('絵を見て答えを入力してください。 / Look at each picture and type your answer.');
  form.setConfirmationMessage('送信しました。 / Your answers have been submitted.');
  form.addTextItem().setTitle('名前（なまえ） / Name').setRequired(true).setPoints(0);
  const ids = [];
  QUIZ.items.forEach(function(q) {
    if (q.heading) form.addSectionHeaderItem().setTitle(q.heading);
    const blob = Utilities.newBlob(Utilities.base64Decode(q.image), 'image/jpeg', 'question.jpg');
    form.addImageItem().setImage(blob).setAlignment(FormApp.Alignment.CENTER);
    ids.push(String(form.addTextItem().setTitle(q.title).setRequired(true).setPoints(1).getId()));
  });
  props.setProperty('questionIds', JSON.stringify(ids));
  // Install an account-owned submit trigger. Publish only after checking form and permissions.
  ScriptApp.newTrigger('gradeQuiz').forForm(form).onFormSubmit().create();
  props.setProperty('formId', form.getId());
  console.log('編集用URL（教師専用）: ' + form.getEditUrl());
  console.log('回答用URL（公開後、学生に配布）: ' + form.getPublishedUrl());
  console.log('採点をテストしてからフォームを公開してください。成績の公開時期はフォームの設定で指定します。');
}

function normalizeAnswer(value) {
  return String(value == null ? '' : value).normalize('NFKC').trim().toLowerCase().replace(/\\s+/g, '');
}
function applyGrades(form, response) {
  const ids = JSON.parse(PropertiesService.getScriptProperties().getProperty('questionIds') || '[]');
  if (ids.length !== QUIZ.items.length) throw new Error('問題と正解が対応していません。');
  const byId = new Map(form.getItems().map(function(item) { return [String(item.getId()), item]; }));
  let changed = false;
  ids.forEach(function(id, i) {
    const item = byId.get(id);
    if (!item) throw new Error('フォームの問題が削除されています: ' + id);
    const r = response.getGradableResponseForItem(item);
    if (!r) throw new Error('回答が見つかりません: ' + id);
    const value = normalizeAnswer(r.getResponse());
    const score = value && QUIZ.items[i].answers.some(function(a) { return normalizeAnswer(a) === value; }) ? 1 : 0;
    // submitGrades can fire this trigger again: do not submit an unchanged score.
    if (r.getScore() !== score) {
      response.withItemGrade(r.setScore(score));
      changed = true;
    }
  });
  if (changed) form.submitGrades([response]);
}
function gradeQuiz(e) {
  if (!e || !e.source || !e.response) return;
  const expected = PropertiesService.getScriptProperties().getProperty('formId');
  if (String(e.source.getId()) !== expected) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    // Read persisted grades so re-entry after submitGrades terminates.
    applyGrades(e.source, e.source.getResponse(e.response.getId()));
  } finally { lock.releaseLock(); }
}
// If a trigger was interrupted (e.g. quota), run this to recalculate all submissions.
// This also recalculates manually edited grades; use only when intended.
function regradeAll() {
  const form = FormApp.openById(PropertiesService.getScriptProperties().getProperty('formId'));
  form.getResponses().forEach(function(response) { applyGrades(form, response); });
}
`;
  }
  const api={normalize,unique,answers,googleScript};
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(typeof window!=='undefined')window.A5Quiz=api;
})();
