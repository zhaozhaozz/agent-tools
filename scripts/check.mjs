import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../docs');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (link.startsWith('#')) {
    if (link.length > 1) assert(ids.includes(link.slice(1)), `Missing anchor ${link}`);
  } else if (link.startsWith('./')) {
    assert(existsSync(resolve(root, link)), `Missing local resource ${link}`);
  } else assert(link.startsWith('https://'), `Unexpected external resource ${link}`);
}
const css = readFileSync(resolve(root, 'assets/style.css'), 'utf8');
for (const [, link] of css.matchAll(/url\(['"]?([^'"\)]+)['"]?\)/g)) {
  assert(existsSync(resolve(root, 'assets', link)), `Missing CSS asset ${link}`);
}
assert(html.includes('使用示例数据的交互演示'), 'Demo data must be clearly labeled');
assert(css.includes('prefers-reduced-motion'), 'Reduced motion must be supported');
for (const product of ['MissionCrew', 'witden', 'ShellGate', 'DockGate', 'shell-policy', 'corespec']) {
  assert(html.includes(`github.com/zhaozhaozz/${product}`), `Missing repository ${product}`);
}
assert(statSync(resolve(root, 'assets/fonts/SpaceGrotesk.ttf')).size > 1000, 'Font is not a valid asset');
console.log('资源路径、页面锚点、仓库入口和动态效果设置检查通过。');
