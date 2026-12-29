// Built-in demo opener must never silently overlay old answer-cache data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(process.argv[2],'index.html'),'utf8');
const source=html.slice(html.indexOf('async function startMaterials('),html.indexOf('async function handleFiles('));
const run=new Function(source+`
let cards=[],currentMaterialIds=[],baseOrder=[],order=[],idx=0,answerVisible=false,accentVisible=false;
const collator={compare:()=>0},imageEditsByCard=new Map(),safeStorage={getItem:()=>null};
const toast=()=>{},buildCardsFromMaterial=async()=>[{id:'1',answer:{accentDrop:'4',formsAccentPhrases:{nai:[1,4]}}}],autoPairMediaAndVocab=x=>x;
let overlays=0;const applyCsvToCards=()=>{overlays++;cards[0].answer={accentDrop:'0'}};
const updateCsvStatus=()=>{},applyTagFilter=()=>{},updateMappingSummary=()=>{},renderList=()=>{},renderCard=async()=>{},setPanel=()=>{};
return async(freshDemo)=>{await startMaterials([{id:'demo',name:'Sample'}],{freshDemo,announce:false});return {answer:cards[0].answer,overlays}};
`)();
const openSource=html.slice(html.indexOf('async function openBetaLesson('),html.indexOf('const I_TO_U='));
const open=new Function(openSource+`
let materials=[];const DEMO_NAME='sample',makeId=()=>1,restoreDemoItems=()=>[{}],renderLibrary=()=>{},dbPut=async()=>{},toast=()=>{};
let passed;const startMaterials=async(_,options)=>{passed=options};
return async()=>{await openBetaLesson();return passed};
`)();
(async()=>{
 const first=await run(true);assert.equal(first.answer.accentDrop,'4');assert.equal(first.overlays,0);
 const normal=await run(false);assert.equal(normal.answer.accentDrop,'0');assert.equal(normal.overlays,1);
 assert.equal((await open()).freshDemo,true);
 console.log('Demo cache isolation: passed (explicit sample open fresh; normal materials retain CSV overlay).');
})().catch(e=>{console.error(e);process.exitCode=1});
