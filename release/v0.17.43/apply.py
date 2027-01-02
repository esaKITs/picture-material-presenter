"""Update the v0.17.42 preview version without affecting the public root."""
from pathlib import Path
import sys
p=Path(sys.argv[1])/'index.html'
s=p.read_text()
assert '0.17.42' in s and 'a5-card-library.js' in s
p.write_text(s.replace('0.17.42','0.17.43'))
