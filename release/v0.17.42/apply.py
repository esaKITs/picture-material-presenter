"""Assemble library preview on the verified v0.17.41 release without changing the public root."""
from pathlib import Path
import sys
site=Path(sys.argv[1])
p=site/'index.html'
s=p.read_text()
assert '0.17.41' in s and 'a5-card-library.js' not in s
s=s.replace('0.17.41','0.17.42')
s=s.replace('</head>','<link rel="stylesheet" href="a5-card-library.css?v=0.17.42">\n</head>',1)
s='<script src="a5-card-library.js?v=0.17.42"></script>\n</body>'.join(s.rsplit('</body>',1))
# Prevent a versioned preview from being independently indexed.
s=s.replace('</head>','<meta name="robots" content="noindex,follow">\n</head>',1)
old="  if(c.type!=='vocab'){if(original)entry.image="
assert old in s
s=s.replace(old,"  const libraryMeta=materials.find(m=>m.id===c.materialId)?.items?.find(it=>it.editId===c.id)?.libraryMetadata;if(libraryMeta)entry.libraryMetadata=libraryMeta;\n"+old,1)
old="tagType:x.tagType||'',tagCode:x.tagCode||''}})}catch"
assert old in s
s=s.replace(old,"tagType:x.tagType||'',tagCode:x.tagCode||'',libraryMetadata:x.libraryMetadata||undefined}})}catch",1)
p.write_text(s)
p=site/'a5-workspace.js'
s=p.read_text()
old="['教材の管理',()=>{showOpenMaterialDialog();$('openMaterialManage').click()}]"
assert old in s
p.write_text(s.replace(old,old+",['教材ライブラリ',()=>window.A5CardLibrary.open()]"))

p=site/'a5-vocab-editor.js'
s=p.read_text()
old="function writeSession(){\n if(!draftSessionOpen)return;"
assert old in s
p.write_text(s.replace(old,"function writeSession(){\n if(!draftSessionOpen||editSession?.external)return;",1))
