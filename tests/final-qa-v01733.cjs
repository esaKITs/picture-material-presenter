const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const [root,profile]=process.argv.slice(2);
const profiles={iphone:{width:393,height:852,device:'iPhone 13'},'ipad-portrait':{width:834,height:1194,device:'iPad Pro 11'},'ipad-landscape':{width:1194,height:834,device:'iPad Pro 11'}};
const selected=profiles[profile];assert.ok(selected,profile);
const tdir=__dirname;
let failed=[];
for(const name of ['home-browser-v01729.cjs','predicates-browser-v01721.cjs','autosave-browser-v01724.cjs','learner-browser-v01727.cjs','demo-browser-v01730.cjs','output-browser-v01728.cjs','final-devoice-v01730.cjs','sample-devoice-v01732.cjs','storage-media-v01733.cjs','pdf-tag-v01733.cjs']){
 let s=fs.readFileSync(path.join(tdir,name),'utf8');
 // Adapt the already verified UI paths to a second browser engine and touch device.
 s=s.replace(/\{\s*chromium\s*\}\s*=\s*require\('playwright'\)/,"{webkit:chromium,devices}=require('playwright')");
 assert.ok(s.includes('webkit:chromium'),name+' engine');
 s=s.replace(/args:\['--no-sandbox'\]/g,'args:[]');
 s=s.replace(/for\s*\(const viewport of \[(?:\{width:\d+,height:\d+\},?)+\]\)/, 'for(const viewport of [{$WIDTH$}])'.replace('{$WIDTH$}',JSON.stringify({width:selected.width,height:selected.height})));
 const options='...devices['+JSON.stringify(selected.device)+'],isMobile:true,hasTouch:true,viewport';
 s=s.replace(/browser\.newContext\(\{viewport/g,'browser.newContext({'+options);
 assert.ok(s.includes('for(const viewport of ['+JSON.stringify({width:selected.width,height:selected.height})+'])'),name+' viewport');
 assert.ok(s.includes('hasTouch:true'),name+' mobile settings');
 // page.pdf is a Chromium-only API. Safari print layout and quiz visibility are
 // still checked, and exported PPTX is inspected; PDF bytes are checked in Chromium.
 if(name==='output-browser-v01728.cjs'){
   s=s.replace(/const pdf=await quiz\.pdf\([\s\S]*?assert\.equal\(pdfPages,pageCount,'No extra or blank PDF pages'\);/,"console.log('WebKit: A4 layout checked; actual print-to-PDF bytes covered by Chromium');");
   assert.ok(!s.includes('quiz.pdf('));
 }
 const target=path.join(tdir,'.qa-'+profile+'-'+name);
 fs.writeFileSync(target,s);
 console.log('START '+profile+' '+name);
 const r=spawnSync(process.execPath,[target,path.resolve(root)],{stdio:'inherit',env:{...process.env,A5_CHROME:''}});
 fs.unlinkSync(target);
 if(r.status!==0)failed.push(name);
 else console.log('PASS QA '+profile+' '+name);
}
assert.deepEqual(failed,[],'Failed classroom flows '+profile);
