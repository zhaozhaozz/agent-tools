import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../docs');

function checkPage(relPath) {
  const filePath = resolve(root, relPath);
  const pageDir = dirname(filePath);
  const html = readFileSync(filePath, 'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, `${relPath}: HTML IDs must be unique`);

  for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (!link) continue;
    if (link.startsWith('#')) {
      if (link.length > 1) assert(ids.includes(link.slice(1)), `${relPath}: Missing anchor ${link}`);
      continue;
    }
    if (link.startsWith('./') || link.startsWith('../')) {
      const [pathPart, hash] = link.split('#');
      let target = resolve(pageDir, pathPart);
      if (pathPart.endsWith('/')) target = resolve(target, 'index.html');
      assert(existsSync(target), `${relPath}: Missing local resource ${link} -> ${target}`);
      if (hash) {
        const targetHtml = readFileSync(target, 'utf8');
        assert(targetHtml.includes(`id="${hash}"`), `${relPath}: Missing cross-page anchor ${link}`);
      }
      continue;
    }
    assert(link.startsWith('https://'), `${relPath}: Unexpected external resource ${link}`);
  }
  return html;
}

const indexHtml = checkPage('index.html');
const mcHtml = checkPage('missioncrew/index.html');
const witdenHtml = checkPage('witden/index.html');

const css = readFileSync(resolve(root, 'assets/style.css'), 'utf8');
for (const [, link] of css.matchAll(/url\(['"]?([^'"\)]+)['"]?\)/g)) {
  assert(existsSync(resolve(root, 'assets', link)), `Missing CSS asset ${link}`);
}
assert(indexHtml.includes('./missioncrew/'), 'Homepage must link to MissionCrew page');
assert(indexHtml.includes('./witden/'), 'Homepage must link to witden page');
assert(!indexHtml.includes('id="mission-run"'), 'Interactive demos belong on product pages, not homepage');
assert(mcHtml.includes('使用示例数据的动态演示'), 'MissionCrew dynamic demo must be labeled');
assert(!mcHtml.includes('<select'), 'MissionCrew page must not have dropdown selectors');
assert(!mcHtml.includes('role="tablist"'), 'MissionCrew page must not use tabs between features');
assert(!mcHtml.includes('.jpg'), 'MissionCrew page must use live dynamic demos instead of static screenshots');
assert(witdenHtml.includes('使用示例数据的交互演示'), 'witden demo must be clearly labeled');
assert(css.includes('prefers-reduced-motion'), 'Reduced motion must be supported');
for (const product of ['MissionCrew', 'witden', 'ShellGate', 'DockGate', 'shell-policy', 'corespec']) {
  assert(indexHtml.includes(`github.com/zhaozhaozz/${product}`), `Missing repository ${product}`);
}
assert(statSync(resolve(root, 'assets/fonts/SpaceGrotesk.ttf')).size > 1000, 'SpaceGrotesk font is not a valid asset');
assert(statSync(resolve(root, 'assets/fonts/NotoSansSC.woff2')).size > 10000, 'NotoSansSC font is not a valid asset');
console.log('三页资源路径、跨页链接、页面锚点、仓库入口和动态演示检查通过。');
