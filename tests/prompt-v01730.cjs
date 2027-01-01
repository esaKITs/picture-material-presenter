const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=process.argv[2]||__dirname;
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const scriptTags=[...html.matchAll(/<script(?=[\s>])([^>]*)>([\s\S]*?)<\/script>/gi)];
for(const [i,m] of scriptTags.entries()) if(!/\bsrc=/.test(m[1])&&!/type=["'](?:application\/json|module)/.test(m[1]))new vm.Script(m[2],{filename:'inline-'+i+'.js'});
const ctx=vm.createContext({console});ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(root,'a5-card-ids.js'),'utf8'),ctx);
const start=html.indexOf('const COMPARISON_RULE='), end=html.indexOf('function analyzeMasu(',start);
assert.ok(start>=0&&end>start,'prompt block exists');
vm.runInContext(html.slice(start,end),ctx);
const tests=[
 ['太い','ふとい','い形容詞','word','対象の性質や状態が伝わるようにしてください。'],
 ['静か','しずか','な形容詞','word','対象の性質や状態が伝わるようにしてください。'],
 ['高い','たかい','い形容詞','word','高さの意味を示してください。'],
 ['白い','しろい','い形容詞','word','学習対象の色（黒・白なら明度）を正確に描いてください。'],
 ['机','つくえ','名詞','word','比較が不要な語には枠や比較対象を付けないでください。'],
 ['おはようございます','おはようございます','定型表現','word','表現が自然に使われる場面を描いてください。'],
 ['本を読みながら音楽を聞く','ほんをよみながらおんがくをきく','','sentence','文型の意味・機能・用法を優先'],
 ['京都駅','きょうとえき','固有名詞','word','列車とホームなどを主題に'],
 ['A：おはようございます。 B：おはようございます。','','','dialogue','会話の場面、発話者と聞き手の関係']
];
const hardRules=['学習対象となる性質だけを変えてください','条件は統一し','必ずその対象全体だけを細い黒色の四角い枠1個','グレースケールに変換しても','対象物そのものが何であるか','過度に漫画的','色・明度自体が学習対象の場合','比較全体の関係そのものが学習対象'];
const cards=tests.map(([surface,reading,pos,kind,expected],i)=>{
 const a={kanji:surface,kana:reading,lemma:surface,pos,materialKind:kind,cardCode:'X'+(i+1),imageLabelLayout:'none'};
 const p=ctx.educationalPrompt(surface,a.cardCode,{pos,kind,reading,lemma:surface,imageLabelLayout:'none'});
 for(const rule of hardRules)assert.ok(p.includes(rule),surface+': '+rule);
 assert.ok(p.includes(expected),surface+' specific guidance');
 assert.ok(p.includes('画像内には教材記号・カードIDを描かないでください。'));
 a.imagePrompt=p;return {answer:a};
});
ctx.cards=cards;ctx.current=()=>cards[0];
const copyStart=html.indexOf('function batchImagePrompt(){'),copyEnd=html.indexOf('async function copyTextSafe',copyStart);
vm.runInContext(html.slice(copyStart,copyEnd),ctx);
const p=ctx.currentPrompt(),batch=ctx.batchImagePrompt();
assert.ok(p.includes('学習項目は「太い」'));assert.ok(p.includes('品詞は「い形容詞」'));assert.ok(p.includes('対象の性質や状態が伝わるようにしてください。'));
assert.ok(batch.includes('次の9項目'));assert.ok(batch.includes('1学習項目＝1画像'));assert.ok(batch.includes('画風・線・人物の一貫性を保ってください。'));assert.equal(batch.split('【共通指示】').length-1,1);
for(const [surface,,,,expected] of tests){assert.ok(batch.includes('学習項目は「'+surface+'」'));assert.ok(batch.includes(expected));}
assert.equal(ctx.imageLabelGuidance('A102','L01','split'),'画像内の識別記号として、左上に「L01」、右上に「A102」を正確に記載してください。');
assert.ok(ctx.educationalPrompt('高い','A001',{pos:'い形容詞',kind:'word',context:['安い']}).includes('価格の意味を示してください。'));
assert.ok(ctx.educationalPrompt('太くない','A002',{pos:'い形容詞',kind:'word',lemma:'太い'}).includes('入力された否定形の意味を優先'));
fs.writeFileSync(path.join(root,'preview-single-prompt.txt'),p);
fs.writeFileSync(path.join(root,'preview-batch-prompt.txt'),batch);
console.log('PASS: 9 item types, real single/batch prompt functions, identifiers, price and negative semantic guidance; all inline scripts parsed.');
