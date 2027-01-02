#!/usr/bin/env python3
"""Lossless searchable UniDic kana-accent 2.1.2 lex.csv, no record aggregation."""
import array, collections, csv, gzip, hashlib, io, json, pathlib, struct, sys, unicodedata, zipfile
src=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2])
prefix='unidic-mecab_kana-accent-2.1.2_src/'
fields='surface leftId rightId cost pos1 pos2 pos3 pos4 cType cForm lForm lemma orth pron orthBase pronBase goshu iType iForm fType fForm kana kanaBase form formBase iConType fConType aType aConType aModType'.split()
def norm(s): return unicodedata.normalize('NFKC',s).strip()
def hira(s): return ''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in norm(s))
def sortkey(s): return s.encode('utf-16-be')
def varint(v):
    b=bytearray()
    while v>=128:
        b.append((v&127)|128); v>>=7
    b.append(v); return b
def getvar(b,i):
    v=0; shift=0
    while True:
        c=b[i];i+=1;v|=(c&127)<<shift
        if c<128:return v,i
        shift+=7
def packed(a):
    a=array.array('I',a)
    if sys.byteorder!='little':a.byteswap()
    return a.tobytes()
strings=[]; pool={}; groups=collections.defaultdict(list); reads=collections.defaultdict(list); sha=hashlib.sha256()
def intern(x):
    if x not in pool:
        pool[x]=len(strings);strings.append(x)
    return pool[x]
def rows(z): return csv.reader(io.TextIOWrapper(z.open(prefix+'lex.csv'),encoding='utf-8',newline=''))
with zipfile.ZipFile(src) as z:
    count=0
    for row in rows(z):
        count+=1
        if len(row)!=len(fields):raise ValueError((count,len(row)))
        b=varint(count)
        for x in row:b.extend(varint(intern(x)))
        groups[norm(row[0])].append((b,hira(row[21]),count))
        if count%200000==0: print('read',count,flush=True)
    keys=sorted(groups,key=sortkey); offsets=[0]; pointers=array.array('I',[0])*(count+1); records=bytearray()
    for k in keys:
        for b,r,n in groups[k]:
            ptr=len(records);pointers[n]=ptr
            if r and r!='*':reads[r].append(ptr)
            records.extend(b)
        offsets.append(len(records))
    del groups
    rkeys=sorted(reads,key=sortkey);roffsets=[0];rptr=array.array('I')
    for k in rkeys:
        rptr.extend(reads[k]);roffsets.append(len(rptr))
    # Compare every decoded original field against untouched CSV in original order.
    for n,row in enumerate(rows(z),1):
        i=pointers[n];rn,i=getvar(records,i)
        assert rn==n
        decoded=[]
        for _ in fields:
            v,i=getvar(records,i);decoded.append(strings[v])
        assert decoded==row,(n,decoded,row)
        sha.update(json.dumps(row,ensure_ascii=False,separators=(',',':')).encode()+b'\n')
        if n%200000==0:print('verified',n,flush=True)
    assert n==count
    header=dict(format='A5-UniDic-Lex-v1',source='UniDic kana-accent 2.1.2 lex.csv',sourceZipSha256=hashlib.file_digest(src.open('rb'),'sha256').hexdigest(),lexCsvCRC=z.getinfo(prefix+'lex.csv').CRC,records=count,fields=fields,strings=strings,surfaceKeys=keys,readingKeys=rkeys,readingPointers=len(rptr),recordDigest=sha.hexdigest())
    h=json.dumps(header,ensure_ascii=False,separators=(',',':')).encode()
    h+=b' '*((-len(h))%4)
    with gzip.GzipFile(filename=str(out),mode='wb',compresslevel=6,mtime=0) as f:
        for x in (struct.pack('<I',len(h)),h,packed(offsets),packed(roffsets),packed(rptr),records):f.write(x)
    (out.parent/'UNIDIC-BSD.txt').write_bytes(z.read(prefix+'BSD'))
    info={k:v for k,v in header.items() if k not in ('strings','surfaceKeys','readingKeys')}
    info.update(surfaceKeys=len(keys),readingKeys=len(rkeys),stringCount=len(strings),bytes=out.stat().st_size)
    (out.parent/'unidic-index-manifest.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(info,ensure_ascii=False),flush=True)
