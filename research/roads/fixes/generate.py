"""From isolated project root, run python3 path/to/generate.py > traffic.patch"""
from pathlib import Path
import difflib
s=Path('site/app.js').read_text()
old='      const x=r.c[a]+dx*f*l-dz*offset, z=r.c[a+2]+dz*f*l+dx*offset;\n'
anchor='      const norm=dir/(Math.hypot(hx,hz)||1);'
assert s.count(old)==s.count(anchor)==1
new=s.replace(old,'').replace(anchor,anchor+'''
      // Use the same blended normal on both sides of each vertex.
      const lateral=offset*Math.abs(norm);
      const x=r.c[a]+dx*f*l-hz*lateral, z=r.c[a+2]+dz*f*l+hx*lateral;''')
print(''.join(difflib.unified_diff(s.splitlines(True),new.splitlines(True),'a/site/app.js','b/site/app.js')),end='')
