const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const base=process.argv[2],next=process.argv[3];
function load(dir){const context={window:{}};vm.createContext(context);vm.runInContext(fs.readFileSync(dir+'/a5-phonology.js','utf8'),context);return context.window.A5Phonology}
const a=load(base),b=load(next);
let count=0;
const re=/[MLC]|-?\d+(?:\.\d+)?/g;
function expected(old){
 const t=old.match(re);
 if(!t)return old;
 let ys=[],idx=[],cmd='',k=0;
 for(let i=0;i<t.length;i++){
  if(/[MLC]/.test(t[i])){cmd=t[i];k=0;continue}
  if(k%2===1){ys.push(+t[i]);idx.push(i)}
  k++;
 }
 let peak=0,wasHigh=false;
 for(let i=0;i<ys.length;i++){let high=ys[i]===2;if(high&&!wasHigh)peak++;if(high&&peak===2)t[idx[i]]='20.9';wasHigh=high}
 return t.join(' ');
}
function test(r,d){
 const old=a.path(r,d,'curve'),now=b.path(r,d,'curve');
 assert.equal(now,expected(old));
 assert.equal(b.path(r,d,'straight'),a.path(r,d,'straight'));
 count++;
}
// Exhaustively test all combinations of phrase boundaries and accent nuclei through six moras.
function cases(n,start=1,ps=[]){
 if(start>n){test('あ'.repeat(n),ps);return}
 for(let end=start;end<=n;end++)for(let drop=0;drop<=end-start+1;drop++)cases(n,end+1,[...ps,{start,end,drop}])
}
for(let n=1;n<=6;n++){for(let d=0;d<=n;d++)test('あ'.repeat(n),d);cases(n)}
for(const r of ['たかい','きいて','たかくて','たかくない','たかくなかった','たかくないです'])for(let d=0;d<=a.mora(r).length;d++)test(r,d);
test('たかくない',[{start:1,end:3,drop:1},{start:4,end:5,drop:1}]);
assert.equal(b.path('たかい',''),a.path('たかい',''));
assert.equal(fs.readFileSync(next+'/index.html','utf8'),fs.readFileSync(base+'/index.html','utf8').replaceAll('0.16.8','0.16.9'));
console.log('PASS: '+count+' pitch cases; only second high run changed; straight mode unchanged.');
