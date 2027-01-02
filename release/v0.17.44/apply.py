"""Terminology-only preview overlay. Keep persisted form keys and import aliases."""
from pathlib import Path
import sys
root=Path(sys.argv[1])
def edit(name, pairs, finish=None):
    f=root/name
    s=f.read_text()
    for a,b in pairs:
        assert a in s, (name,a)
        s=s.replace(a,b)
    if finish: s=finish(s)
    f.write_text(s)
edit('a5-form-settings.js',[
    ("standard:'基本形'", "standard:'標準の提示形'"),
    ("if(key==='standard'&&g==='verb')return '基本形（ます形）';if(key==='dictionary'&&g==='i')return '基本形';if(key==='dictionary'&&g==='na')return '基本形（ななし）';",
     "if(key==='standard'&&g==='verb')return 'ます形';if(key==='standard'&&g==='i')return '辞書の見出し形';if(key==='standard'&&g==='na')return '「な」の設定に従う';if(key==='dictionary'&&g==='i')return '辞書の見出し形';if(key==='dictionary'&&g==='na')return '辞書の見出し形（「な」なし）';if(key==='dictionary'&&g==='all')return '辞書形／見出し形';"),
    ("label:label(key,type),examples:", "label:key==='standard'&&type==='na'?(prefs?.naBasic==='adnominal'?'な付き':'辞書の見出し形'):key==='dictionary'&&type==='all'&&selectedGroups.some(([g])=>g==='na')?'辞書形／見出し形（ナ形容詞は設定に従う）':label(key,type),examples:")
])
edit('index.html',[
    ('0.17.43','0.17.44'),
    ('<label>基本形</label><select id="predicateNaBasic">','<label>「な」の付け方</label><select id="predicateNaBasic">'),
    ('基本形候補を作ってUniDic','辞書形の候補を作ってUniDic'),
    ("lemma:['lemma','基本形','辞書形'],reading:['reading','読み','基本形読み']", "lemma:['lemma','基本形','辞書形','辞書の見出し形'],reading:['reading','読み','基本形読み','辞書形読み','辞書の見出し形の読み']"),
    ('<label>基本形</label><input','<label>辞書の見出し形</label><input'),
    ('辞書資料（基本形）','辞書資料（辞書の見出し形）'),
    ('UniDic：準備済み（基本形 ','UniDic：準備済み（見出し形 '),
    ('ます形から基本形','ます形から辞書形'),
    ('}基本形','}件の見出し形'),
    ('ナ形容詞：基本形','ナ形容詞：「な」の付け方'),
    ('辞書形の肯定的な意味','辞書の見出し形の肯定的な意味'),
    ("?'辞書形は「","?'辞書の見出し形は「"),
],lambda s: __import__('re').sub(r'(src="(?:a5-form-settings|a5-reading|a5-vocab-editor)\.js)(?:\?v=[^"]*)?"',r'\1?v=0.17.44"',s))
edit('a5-reading.js',[
    ('基本形','辞書の見出し形'),
    ('UniDic（辞書形）＋形容詞活用規則','UniDic（辞書の見出し形）＋形容詞活用規則'),
    ('UniDic（辞書形優先）','UniDic（辞書の見出し形優先）'),
    ('UniDic（形態素辞書・辞書形）','UniDic（形態素辞書・辞書の見出し形）'),
])
edit('a5-vocab-editor.js',[
    ('基本形','辞書の見出し形'),
    ('辞書形候補','辞書の見出し形の候補'),
    ('辞書形を選択','辞書の見出し形を選択'),
    ('辞書形の確認','辞書の見出し形の確認'),
    ("'a5ve-form-label',f.label","'a5ve-form-label',f.key==='dictionary'&&r.pos!=='動詞'?'辞書の見出し形':f.label"),
    ("if(a.source==='辞書の見出し形に複数のアクセント候補・要確認')","if(displaySource(a.source)==='辞書の見出し形に複数のアクセント候補・要確認')"),
    ("if(r.accentSource)main.append(el('p','a5ve-phon-note',r.accentSource));","if(r.accentSource)main.append(el('p','a5ve-phon-note',displaySource(r.accentSource)));"),
    ("r.accentSource?r.accentSource+'：'", "r.accentSource?displaySource(r.accentSource)+'：'"),
    ("note.title=r.posSource||''","note.title=displaySource(r.posSource)"),
    ("note.title=source||''","note.title=displaySource(source)"),
    ("[f.reading,f.romaji,a.source,", "[f.reading,f.romaji,displaySource(a.source),"),
    ("function fillForms(td,r){","function displaySource(s){return String(s||'').replace(/(UniDic|辞書資料|活用辞書|活用規則)（(サ変・)?基本形/g,'$1（$2辞書の見出し形').replace(/^(指定した|連結した)?基本形(?=のアクセント|に複数)/,'$1辞書の見出し形')}\nfunction fillForms(td,r){"),
])
for name in ['a5-learner.js','learner.html']:
    edit(name,[
        ("standard:'basic form',dictionary:'dictionary form',basic:'basic form'","standard:'standard presentation form',dictionary:'dictionary form',basic:'dictionary headword'"),
        ("const legacyForms={'基本形':'basic form','基本形（ます形）':'masu form','基本形（ななし）':'basic form without na',","const legacyForms={'標準の提示形':'standard presentation form','辞書の見出し形':'dictionary headword','辞書の見出し形（「な」なし）':'dictionary headword without na',"),
        ("const jp=typeof c?.promptLabel==='string'?c.promptLabel:'答えを入力';","let jp=typeof c?.promptLabel==='string'?c.promptLabel:'答えを入力';\n  const oldLabels={'基本形（ます形）':'ます形','基本形（ななし）':'辞書の見出し形（「な」なし）','基本形':'辞書の見出し形'};\n  const oldLabel=jp.replace(/を入力$/,'');if(Object.prototype.hasOwnProperty.call(oldLabels,oldLabel))jp=oldLabels[oldLabel]+(jp.endsWith('を入力')?'を入力':'');"),
    ])
