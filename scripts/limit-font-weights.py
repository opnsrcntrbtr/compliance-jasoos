# Trims a variable font to the weights the game uses. Every character is kept (the script checks).
# Applied once, 30 Nov 2026: inter 400-900, jetbrains-mono 400-800. Both are under the SIL Open Font License and
# their font files reserve no name. Do NOT run it on Source Serif: its file declares the Reserved Font Name
# 'Source' (name ID 0), although public/fonts/OFL-SourceSerif4.txt omits that line. Check a font's own name table
# before trimming it.
#   uvx --from 'fonttools[woff]' python -I scripts/limit-font-weights.py <in.woff2> <out.woff2> <min> <max>
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
src, dst, lo, hi = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
f = TTFont(src)
before = set(f.getBestCmap())
default = next(a.defaultValue for a in f['fvar'].axes if a.axisTag == 'wght')
out = instantiateVariableFont(f, {'wght': (lo, min(max(default, lo), hi), hi)})
out.flavor = 'woff2'
out.save(dst)
after = set(TTFont(dst).getBestCmap())
assert before == after, 'characters changed'
print(src.split('/')[-1], f'default {default}', f'characters kept {len(after)}')
