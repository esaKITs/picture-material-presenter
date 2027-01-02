"""Bring automatic high pitch close above the accent hook, preserving manual points."""
from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'a5-phonology.js'
s=p.read_text()
old='if(high)heights[i]=peak>=2?14.9:-18; // low=29; second rise=(29-(-18))*0.30'
new='if(high)heights[i]=peak>=2?18.5:-6; // low=29; second rise=(29-(-6))*0.30'
assert s.count(old)==1
s=s.replace(old,new).replace('start the full-height peaks above the accent bracket','keep the full-height peaks just above the accent bracket')
p.write_text(s)
p=root/'index.html'
s=p.read_text()
assert s.count('0.18.1')==11
p.write_text(s.replace('0.18.1','0.18.2'))
