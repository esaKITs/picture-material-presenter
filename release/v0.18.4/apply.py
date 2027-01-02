from pathlib import Path
import shutil, subprocess, sys
root=Path(sys.argv[1]).resolve()
release=Path(__file__).resolve().parent
p=root/'index.html'
s=p.read_text()
assert s.count('0.18.3') == 11
s=s.replace('0.18.3','0.18.4')
old='<script src="a5-reading.js?v=0.18.4"></script>'
assert s.count(old)==1
p.write_text(s.replace(old,'<script src="a5-unidic-source.js?v=0.18.4"></script>\n'+old))
subprocess.run(['patch','--batch','--fuzz=0','-p0','-i',str(release/'delta.patch')],cwd=root,check=True)
shutil.copy2(release/'a5-unidic-source.js',root/'a5-unidic-source.js')
