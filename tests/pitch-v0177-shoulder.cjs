const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const [old,dir]=process.argv.slice(2);
function load(p){const c=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(p+'/a5-phonology.js','utf8'),c);return c.window.A5Phonology}
const a=load(old),b=load(dir),near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' != '+y);
let count=0,shifted=0;
function check(r,d,manual=null){
 const prev=Array.from(a.automaticPitchHeights(r,d)||[]),now=Array.from(b.automaticPitchHeights(r,d)||[]);
 assert.deepEqual(now,prev);
 assert.equal(b.path(r,d,'straight'),a.path(r,d,'straight'));
 assert.equal(JSON.stringify(b.pitchCurveGeometry(r,d,manual)),JSON.stringify(a.pitchCurveGeometry(r,d,manual)));
 const heights=manual?.values||now,n=heights.length;
 if(!n){assert.equal(b.path(r,d,'curve'),'');return}
 const oldPath=a.path(r,d,'curve',[],manual),newPath=b.path(r,d,'curve',[],manual);
 const nuclei=Array.from(b.nuclei(r,Array.isArray(d)?d:null,d));
 const falls=new Set(nuclei.filter(i=>i>=1&&i<n&&heights[i]>heights[i-1]));
 if(!falls.size)assert.equal(newPath,oldPath);
 const commands=[...newPath.matchAll(/([MLC]) ([^MLC]+)/g)].map(m=>[m[1],m[2].trim().split(/\s+/).map(Number)]);
 let p=null,lastSlope=0,k=0;
 for(const [op,v] of commands){
   if(op==='M'){p=v;near(p[0],0);near(p[1],heights[0]);continue}
   if(op==='L'){near(v[1],p[1]);near(lastSlope,0);assert.ok(v[0]>=p[0]);p=v;continue}
   const [x1,y1,x2,y2,x3,y3]=v,[x0,y0]=p;
   const i=++k;
   near(x0,(i-1+(falls.has(i)?0.85:0.5))*100/n);near(y0,heights[i-1]);
   near(x3,(i+0.5)*100/n);near(y3,heights[i]);
   if(falls.has(i)){near(y1,y0);shifted++}
   assert.ok(x0<x1&&x1<x2&&x2<x3);
   near((y1-y0)/(x1-x0),lastSlope);
   lastSlope=(y3-y2)/(x3-x2);
   let last=y0;
   for(let j=1;j<=40;j++){
     const t=j/40,u=1-t,y=u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3;
     assert.ok(y>=Math.min(y0,y3)-1e-8&&y<=Math.max(y0,y3)+1e-8,'overshoot');
     assert.ok(y3>=y0?y>=last-1e-8:y<=last+1e-8,'non-monotone');last=y;
   }
   p=[x3,y3];
 }
 assert.equal(k,n-1);near(p[0],100);near(p[1],heights[n-1]);count++;
}
function cases(n,start=1,ps=[]){if(start>n){check('あ'.repeat(n),ps);return}for(let end=start;end<=n;end++)for(let drop=0;drop<=end-start+1;drop++)cases(n,end+1,[...ps,{start,end,drop}])}
for(let n=1;n<=6;n++){for(let d=0;d<=n;d++)check('あ'.repeat(n),d);cases(n)}
const r='たかくなります',d=[{start:1,end:3,drop:1},{start:4,end:7,drop:3}];
assert.deepEqual(Array.from(b.automaticPitchHeights(r,d)),[-18,29,29,29,14.9,14.9,29]);
check(r,d);check(r,d,{reading:r,values:[-25,8,20,40,19,17,36]});
let seed=2026;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
for(let i=0;i<1200;i++){
 const n=2+Math.floor(rand()*24),r='あ'.repeat(n),d=Math.floor(rand()*(n+1)),manual={reading:r,values:Array.from({length:n},()=>Math.round((rand()*68-28)*100)/100)};
 check(r,d,manual);check(r,'',manual);
}
const h=fs.readFileSync(dir+'/index.html','utf8'),e=fs.readFileSync(dir+'/a5-vocab-editor.js','utf8');
for(const [_,attrs,body] of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))if(!/src\s*=|type\s*=\s*["'](?:application\/(?:json|ld\+json)|module)/i.test(attrs)&&body.trim())new vm.Script(body);new vm.Script(e);
assert.ok(e.includes("P.path(r.reading,r.accentPhrases||r.accent,'curve',[],{reading:r.reading,values})"));
console.log('PASS: '+count+' contours; '+shifted+' descending nuclear shoulder anchors; unchanged heights, manual values, geometry, non-nuclear rises/downturns without adjacent altered tangents; C1 smoothness and monotonicity verified.');
