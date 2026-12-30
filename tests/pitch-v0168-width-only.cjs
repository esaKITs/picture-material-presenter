// v0.16.8 is based strictly on v0.16.2. Verify that no linguistic rule or geometry except the display y coordinates changed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const old=process.argv[2],next=process.argv[3],read=(dir,f)=>fs.readFileSync(path.join(dir,f),'utf8');
const a=read(old,'a5-phonology.js'),b=read(next,'a5-phonology.js');
assert.equal(b,a.replace('d===1?(i===0?4:27):i===0?27:d===0||i<d?4:27','d===1?(i===0?2:29):i===0?29:d===0||i<d?2:29'));
assert.equal(read(next,'index.html'),read(old,'index.html').replaceAll('v0.16.2','v0.16.8').replace('a5-phonology.js?v=0.16.2','a5-phonology.js?v=0.16.8'));
const w0={},w1={};new Function('window',a)(w0);new Function('window',b)(w1);
function changeY(s){let cmd='',i=0;return s.split(' ').map(t=>{if(/^[MLCHV]$/.test(t)){cmd=t;i=0;return t;}const isY=cmd==='V'||(cmd!=='H'&&i%2===1);i++;if(!isY)return t;assert.ok(t==='4'||t==='27');return t==='4'?'2':'29';}).join(' ')}
let n=0;for(const r of ['あ','あい','たかい','たかくて','ききました','きいて','たかくない'])for(let d=0;d<=w0.A5Phonology.mora(r).length;d++)for(const style of ['curve','straight']){assert.equal(changeY(w0.A5Phonology.path(r,d,style)),w1.A5Phonology.path(r,d,style));n++;}
const p=[{start:1,end:3,drop:1},{start:4,end:5,drop:1}];for(const style of ['curve','straight']){assert.equal(changeY(w0.A5Phonology.path('たかくない',p,style)),w1.A5Phonology.path('たかくない',p,style));n++}
console.log('Verified '+n+' paths; x coordinates, transitions and linguistic rules unchanged. Display span: 23 -> 27 (+17.4%).');
