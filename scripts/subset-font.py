"""Subset the OFL-licensed Noto Sans SC source against all shipped page copy.

Usage: python scripts/subset-font.py <NotoSansSC[wght].ttf>
Requires fonttools and brotli in a project-local environment.
"""
from pathlib import Path
import sys
from fontTools import subset

root = Path(__file__).resolve().parent.parent
text = ''.join(path.read_text() for path in [root / 'docs/index.html', root / 'docs/assets/app.js'])
options = subset.Options()
options.flavor = 'woff2'
options.hinting = False
font = subset.load_font(sys.argv[1], options)
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=text)
subsetter.subset(font)
target = root / 'docs/assets/fonts/NotoSansSC.woff2'
subset.save_font(font, target, options)
print(f'中文字体已按页面内容裁剪：{target.stat().st_size // 1024} KiB')
