"""Fix the Roman-script pitch nucleus hook at the end of its mora."""
from pathlib import Path
import sys
root = Path(sys.argv[1])
old = """:is(#answer,.phonology-preview) .romaji-phonology .accent-drop-inner{--nucleus-default:.575}
:is(#answer,.phonology-preview) .romaji-phonology .phonology-mora.accent-drop::after{right:calc(var(--nucleus-right,var(--nucleus-default,.15)) * 100%);width:min(.68em,calc((1 - var(--nucleus-right,var(--nucleus-default,.15))) * 100%))}"""
# Classes are authoritative even in older exported JSON containing a stale inline variable.
new = """:is(#answer,.phonology-preview) .romaji-phonology .phonology-mora.accent-drop::after{box-sizing:border-box;right:0;width:min(.68em,100%)}
:is(#answer,.phonology-preview) .romaji-phonology .phonology-mora.accent-drop-inner::after{right:50%;width:min(.68em,50%)}"""
for name in ('index.html','a5-learner.js','learner.html'):
    p = root/name
    s = p.read_text()
    assert s.count(old) == 1, name
    s = s.replace(old,new)
    if name == 'index.html':
        assert s.count('nuclear-g.start+.85') == 1
        s = s.replace('nuclear-g.start+.85','nuclear-g.start+1')
        assert s.count('0.18.0') == 11
        s = s.replace('0.18.0','0.18.1')
        s = s.replace('<head>','<head>\n<meta name="robots" content="noindex,follow">',1)
    p.write_text(s)
