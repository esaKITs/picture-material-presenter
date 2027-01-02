const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'..'));
global.window=global;
global.fetch=async p=>{try{return new Response(await fs.promises.readFile(path.join(dir,p)))}catch{return new Response('',{status:404})}};
for(const mod of ['a5-romaji-core.js','a5-unidic-source.js','a5-morphology.js','a5-reading.js']){
  const p=path.join(dir,mod);if(fs.existsSync(p))require(p);
}
(async()=>{
 await A5Reading.load();
 assert.equal(A5UniDic.ready,true,"rebuilt dictionary must load");
 const cases=[['机','つくえ','名詞',[0]],['机','つくえ','固有名詞',[1]],['北','きた','名詞',[0,2]],['北','きた','固有名詞',[0,1]],['桜','さくら','名詞',[0]],['橋','はし','名詞',[2]],['山','やま','名詞',[2]],['卵','たまご','名詞',[0,2]],['寿司','すし','名詞',[1,2]],['仕事机','しごとづくえ','名詞',[4]],['大机','おおづくえ','名詞',[3]],['日本','にほん','固有名詞',[2]],['はし','はし','名詞',[0,1,2]],['つくえ','つくえ','名詞',[0]],['きた','きた','名詞',[0,2]],['好き','すき','形状詞',[2]],['高い','たかい','形容詞',[2]],['低い','ひくい','形容詞',[2]],['聞く','きく','動詞',[0]],['吹く','ふく','動詞',[1,2]],['捨てる','すてる','動詞',[0]]];
 for(const [s,r,pos,expected] of cases){
   const a=A5Reading.accents(s,r,'word',pos);console.log(s,r,pos,a.values,a.source);
   if(global.A5UniDic?.ready)assert.deepEqual(a.values,expected,s+' '+pos);
 }
 for(const [s,r,p] of [['聞きます','ききます','動詞'],['吹きます','ふきます','動詞'],['捨てます','すてます','動詞'],['好き','すき','形状詞'],['高くて','たかくて','形容詞'],['高くない','たかくない','形容詞'],['好きじゃない','すきじゃない','形状詞'],['京都駅','きょうとえき','固有名詞'],['こんにちは','こんにちは','定型表現'],['ありがとうございます','ありがとうございます','定型表現']]){
   const opts=A5Reading.conjugationOptions(s,r,p,'word');console.log('REG',s,A5Reading.convert(s),A5Reading.accents(s,r,'word',p,opts.length===1?opts[0]:null),opts.map(o=>({display:o.display,base:o.base,group:o.group})));
 }
 if(global.A5UniDic?.ready){
  for(const s of ['机','北','桜','橋','山','卵','寿司','仕事机','大机','日本']){
   const r=A5Reading.convert(s).reading,pos=A5Morph.properNoun(s,r)?'固有名詞':A5Reading.partsOfSpeech(s,r).values[0];console.log('AUTO',s,r,pos,A5Reading.accents(s,r,'word',pos).values);
  }
  assert.deepEqual(A5Reading.accents('日本','にほん','word','名詞').values,[]);
  assert.deepEqual(A5Reading.accents('日本','にほん','word','').values,[2]);
  console.log('PASS all lexical assertions');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
