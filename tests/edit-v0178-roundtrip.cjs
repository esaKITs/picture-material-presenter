const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const [base,target]=process.argv.slice(2);const html=fs.readFileSync(path.join(target,'index.html'),'utf8'),editor=fs.readFileSync(path.join(target,'a5-vocab-editor.js'),'utf8');
// A separately tested intentional pitch update may change the source file.
if(process.argv[4]!=='--intentional-pitch-update')assert.equal(fs.readFileSync(path.join(base,'a5-phonology.js'),'utf8'),fs.readFileSync(path.join(target,'a5-phonology.js'),'utf8'),'Pitch algorithm unchanged');
assert.match(html,/教材編集<\/span>/);assert.match(html,/openCurrentMaterialEditor\(\)/);assert.match(editor,/教材に戻る/);assert.match(editor,/autoSaveExisting\(\)/);
const journal=new Map(),db=new Map();let i=0;
const context={structuredClone,Blob,JSON,Map,Set,Promise,console,localStorage:{setItem:(k,v)=>journal.set(k,v)},safeStorage:{getItem:k=>journal.get(k)},materials:[],cards:[],DEMO_NAME:'demo',getDemoImage:()=>null,makeId:()=>String(++i),dbPut:async m=>{db.set(m.id,structuredClone(m));return true}};
vm.createContext(context);vm.runInContext(html.slice(html.indexOf("const EDIT_JOURNAL="),html.indexOf("function openCurrentMaterialEditor()")),context);
(async()=>{
 const run=code=>vm.runInContext(code,context);
 await run(`(async()=>{const m={id:'M',kind:'vocabSet',name:'Test',items:[{surface:'高くなります',cardCode:'001-S',answer:{kanji:'高くなります',cardCode:'001-S',accentPhrases:[{start:1,end:3,drop:1},{start:4,end:7,drop:3}],pitchHeights:{reading:'たかくなります',values:[2,25,29,29,17,17,29]}},imageBlob:new Blob(['example-image'])},{surface:'薬',cardCode:'002-N',answer:{kanji:'薬',cardCode:'002-N'}}]};materials.push(m);const a={...m.items[0].answer,romaji:'takaku narimasu'};const p={items:[{id:'M:2',answer:m.items[1].answer},{id:'M:1',answer:a}],answers:{'M:1':a,'M:2':m.items[1].answer}};return saveMaterialPatches(new Map([[m,p]]))})()`);
 assert.equal(run('materials.length'),1);assert.equal(run('materials[0].items[1].editId'),'M:1');assert.equal(await run('materials[0].items[1].imageBlob.text()'),'example-image');assert.equal(db.get('M').items[1].answer.pitchHeights.values[0],2);assert.equal(db.get('M').items[1].answer.accentPhrases.length,2);assert.equal(db.get('M').items[0].surface,'薬');
 // Replay the latest journal when a document closes before the IDB transaction.
 const saved=structuredClone(db.get('M'));const patch={items:saved.items.map(it=>({id:it.editId,answer:{...it.answer,extra:'latest'}})),answers:{}};
 journal.set('a5-material-edit-journal-v1',JSON.stringify({M:{token:'pending',patch}}));context.materials=[saved];await run('recoverMaterialEdits()');assert.equal(db.get('M').items[1].answer.extra,'latest');assert.equal(await db.get('M').items[1].imageBlob.text(),'example-image');
 assert.deepEqual(JSON.parse(journal.get('a5-material-edit-journal-v1')),{});
 console.log('PASS: direct edit controls, stable card identity, accent phrases, manual heights, images, same material ID, journal recovery');
})().catch(e=>{console.error(e);process.exit(1)});
