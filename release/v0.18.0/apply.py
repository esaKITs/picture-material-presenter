"""Promote the verified v0.17.44 preview, changing only release metadata."""
from pathlib import Path
import sys
p=Path(sys.argv[1])/'index.html'
s=p.read_text()
assert s.count('0.17.44') == 10
assert s.count('<meta name="robots" content="noindex,follow">\n') == 1
assert s.count('a5-workspace.js?v=0.17.37') == 1
s=s.replace('0.17.44','0.18.0')
# The workspace script was modified in v0.17.42; refresh previously cached public copies.
s=s.replace('a5-workspace.js?v=0.17.37','a5-workspace.js?v=0.18.0')
s=s.replace('<meta name="robots" content="noindex,follow">\n','')
p.write_text(s)
