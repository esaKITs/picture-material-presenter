const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');global.window=global;for(const f of ['a5-romaji-core.js','a5-reading.js'])vm.runInThisContext(fs.readFileSync('dist/'+f,'utf8'));const counts=A5Reading.init(...['a5-reading-data.json','a5-pronunciations.json','a5-accent.json','a5-pos.json','a5-inflection-accent.json'].map(x=>JSON.parse(fs.readFileSync('dist/'+x))),JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync('dist/a5-unidic-lexical.json.gz'))));
assert.deepEqual(counts,{entries:5194,conjugations:9261,units:48,examples:621,pronunciations:38289});
for(const [s,r,a] of [['学校','がっこう','gakkoo'],['先生','せんせい','sensee'],['食べます','たべます','tabemasu'],['3本','さんぼん','sambon'],['８階','はちかい','hachikai'],['二十歳','はたち','hatachi'],['体育','たいいく','taiiku'],['おもう','おもう','omou'],['日本','にほん','nihon']]){const v=A5Reading.convert(s);assert.equal(v.reading,r,s);assert.equal(v.romaji,a,s)}
assert.equal(A5Reading.convert('学校','macron').romaji,'gakkō');assert.equal(A5Reading.convert('1日').reading,'');assert.equal(A5Reading.convert('毎月1日','double','sentence').reading,'まいつきついたち');assert.equal(A5Reading.convert('1日中','double','sentence').reading,'いちにちじゅう');assert.equal(A5Reading.convert('学校へ行きます。','double','sentence').romaji,'gakkoo e ikimasu。');assert.equal(A5Reading.convert('先生は本を読みます。','double','sentence').romaji,'sensee wa hon o yomimasu。');assert.deepEqual(A5Reading.accents('学校','がっこう').values,[0]);assert.deepEqual(A5Reading.accents('先生','せんせい').values,[3]);assert.deepEqual(A5Reading.accents('卵','たまご').values,[0,2]);assert.deepEqual(A5Reading.accents('食べます','たべます').values,[3]);assert.deepEqual(A5Reading.accents('学校','がっこう','sentence').values,[]);console.log('Reading, numeric context, long vowels, accent and dictionary-count checks passed.');

assert.deepEqual(A5Reading.partsOfSpeech('くつ','くつ').values,['名詞']);assert.deepEqual(A5Reading.partsOfSpeech('食べます','たべます').values,['動詞']);assert.deepEqual(A5Reading.partsOfSpeech('よく','よく').values,['副詞','形容詞']);assert.deepEqual(A5Reading.partsOfSpeech('静か','しずか').values,['形状詞']);console.log('POS checks passed');
for(const [s,r] of [['食べます','たべます'],['食べる','たべる'],['食べて','たべて'],['食べない','たべない']]){
 const opts=A5Reading.conjugationOptions(s,r,'動詞');assert.equal(opts.length,1,s);assert.equal(opts[0].display,'食べる',s);assert.equal(opts[0].forms.length,17,s);assert.equal(opts[0].forms.find(f=>f.key==='te').surface,'食べて',s);
}
assert.equal(A5Reading.conjugationOptions('おきます','おきます','動詞').length,2);
assert.equal(A5Reading.conjugationOptions('来ます','きます','動詞')[0].display,'来る');
assert.equal(A5Reading.conjugationOptions('高かった','たかかった','形容詞')[0].display,'高い');
console.log('Mixed-form conjugation checks passed');
for(const [s,r,p,type,group] of [['食べます','たべます','動詞','有核型','II'],['食べて','たべて','動詞','有核型','II'],['行きます','いきます','動詞','無核型','I'],['来ます','きます','動詞','有核型','III'],['高かった','たかかった','形容詞','有核型',undefined],['静か','しずか','形状詞','有核型',undefined],['切る','きる','動詞','有核型','I'],['着る','きる','動詞','無核型','II']]){
 const c=A5Reading.conjugationOptions(s,r,p);const v=A5Reading.predicateInfo(s,r,p,c.length===1?c[0]:null,c.length>1);assert.deepEqual(v.types,[type],s);assert.equal(v.groups[0],group,s);
}
assert.deepEqual(A5Reading.predicateInfo('赤い','あかい','形容詞').types,['無核型']);
assert.deepEqual(A5Reading.predicateInfo('靴','くつ','名詞').types,[]);
assert.deepEqual(A5Reading.predicateInfo('おきます','おきます','動詞',null,true).groups,[]);
console.log('Predicate accent type and verb group checks passed');

for(const [s,r,n] of [['ありました','ありました',3],['おいしいです','おいしいです',3],['食べて','たべて',1],['食べない','たべない',2],['食べました','たべました',3]])assert.deepEqual(A5Reading.accents(s,r).values,[n],s);
console.log('UniDic inflection tests passed');
