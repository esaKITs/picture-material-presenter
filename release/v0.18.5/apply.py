from pathlib import Path
import sys
root = Path(sys.argv[1])
anchor = ':is(#answer,.phonology-preview) .pitch-positioned.has-nucleus .phonology-curve-svg{height:calc(1.62em + 1.62em * var(--pitch-extension,0));bottom:.08em}'
# Keep the low pitch anchor (SVG y=29) and raise the automatic high peak by .13em.
extra = '''
:is(#answer,.phonology-preview) .phonology-word.pitch-positioned.has-nucleus:not(.romaji-phonology):not(.pitch-manual){padding-top:calc(.72em + 1.62em * var(--pitch-extension,0))}
:is(#answer,.phonology-preview) .pitch-positioned.has-nucleus:not(.romaji-phonology):not(.pitch-manual) .phonology-curve-svg{height:calc(1.80em + 1.62em * var(--pitch-extension,0));bottom:.03875em}
'''
for name in ('index.html', 'learner.html', 'a5-learner.js'):
    p = root/name
    s = p.read_text()
    assert s.count(anchor) == 1, name
    s = s.replace(anchor, anchor+extra)
    if name == 'index.html':
        for a,b in [('a5-learner.js?v=0.18.4','a5-learner.js?v=0.18.5'),('>v0.18.4</span>','>v0.18.5</span>'),("appVersion:'0.18.4'","appVersion:'0.18.5'")]:
            assert s.count(a)==1,a
            s=s.replace(a,b)
        s=s.replace('絵教材プレゼンター v0.18.4</title>', '絵教材プレゼンター v0.18.5</title>')
    p.write_text(s)
