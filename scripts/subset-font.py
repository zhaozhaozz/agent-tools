"""Subset the OFL-licensed Noto Sans SC source against all shipped page copy.

Usage: python scripts/subset-font.py <NotoSansSC[wght].ttf>
Requires fonttools and brotli in a project-local environment.
"""
from pathlib import Path
import sys
from fontTools import subset

root = Path(__file__).resolve().parent.parent
docs_dir = root / 'docs'
sources = sorted(
    p for p in docs_dir.rglob('*')
    if p.is_file() and p.suffix in {'.html', '.js'}
)
text = ''.join(path.read_text(encoding='utf-8') for path in sources)
options = subset.Options()
options.flavor = 'woff2'
options.hinting = False
font = subset.load_font(sys.argv[1], options)
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=text)
subsetter.subset(font)
target = docs_dir / 'assets/fonts/NotoSansSC.woff2'
subset.save_font(font, target, options)
print(f'中文字体已按 {len(sources)} 个页面脚本裁剪：{target.stat().st_size // 1024} KiB')
