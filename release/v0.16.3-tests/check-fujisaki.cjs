const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');global.window=global;vm.runInThisContext(fs.readFileSync('dist/a5-phonology.js','utf8'));
const P=A5Phonology,r='たかくない',ph=[{start:1,end:3,drop:1},{start:4,end:5,drop:1}];
const m=P.fujisaki(r,ph);const vals=[.065,.195,.325,.455,.585].map(t=>m.at(t));console.log(vals.map(x=>x.toFixed(2)));
assert(vals[0]>vals[1]&&vals[1]>vals[3]&&vals[3]>vals[2]&&vals[2]>vals[4]);
const baseline=P.fujisaki(r,ph,{downstep:1}),strong=P.fujisaki(r,ph,{downstep:.2});assert(baseline.at(.455)>strong.at(.455));assert.equal(baseline.at(.065),strong.at(.065));
const manual=P.fujisaki(r,ph,{moraOffsets:{2:2}});assert(Math.abs(manual.at(.195)/m.at(.195)-2**(2/12))<1e-9);
const gain=P.fujisaki(r,ph,{phraseGain:{4:1.4}});assert(gain.at(.455)>m.at(.455));assert.equal(gain.at(.065),m.at(.065));
const points=P.pitchPoints(r,ph);assert(points.length>50);assert(points.every(([x,y])=>Number.isFinite(x)&&y>=1&&y<=31));assert.deepEqual(P.nuclei(r,ph,4),[1,4]);assert(P.path(r,ph).startsWith('M 0 '));assert.equal(P.path(r,''),'');
const data=JSON.parse(JSON.stringify(P.pitchParams(r,{downstep:.55,range:.9,phraseGain:{4:.8},moraOffsets:{2:1.5}})));assert.equal(P.path(r,ph,'curve',[],data),P.path(r,ph,'curve',[],P.pitchParams(r,data)));
const h=fs.readFileSync('dist/index.html','utf8'),e=fs.readFileSync('dist/a5-vocab-editor.js','utf8'),ppt=fs.readFileSync('dist/a5-pptx.js','utf8');
assert(h.includes("pitchParams:parseStoredObject(a.pitchParams)"));assert(h.includes("'accentPhrases','pitchParams','formsAccentPhrases'"));assert(e.includes('pitchAdjustments(r,i,main,render)'));assert(ppt.includes('g.A5Phonology.pitchPoints(a.reading,a.phrases||d,a.pitchParams)'));assert(!h.includes('<option value="straight">直線（2段式）'));assert(!e.includes('<option value="straight">直線（2段式）'));
console.log('Fujisaki numerical model, multi-nucleus, downstep, range and mora correction, roundtrip, presentation and editable PPTX shared curve: pass')
