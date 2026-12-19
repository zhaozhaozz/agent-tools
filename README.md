# Agent Tools

介绍 MissionCrew、witden、ShellGate、DockGate、shell-policy 与 corespec 的静态产品网站：

- 总览首页（精简目录，列出各工具适用场景与关键特性）：https://zhaozhaozz.github.io/agent-tools/
- MissionCrew 介绍与在线演示页：https://zhaozhaozz.github.io/agent-tools/missioncrew/
- witden 介绍与在线演示页：https://zhaozhaozz.github.io/agent-tools/witden/

在线交互演示放在各自产品的独立介绍页内（纯前端示例数据，不连接生产服务、不需要 API Key）。

## 本地运行

```bash
npm ci
npm run dev
```

打开 `http://127.0.0.1:4173`（产品页分别为 `/missioncrew/` 与 `/witden/`）。网站源文件都在 `docs/`，没有构建步骤或生产依赖。

```bash
npm run check
npx playwright install chromium
npm test
```

测试覆盖三页的跨页跳转、首页高度约束、产品页在线交互演示、MissionCrew 实拍场景切换与大图查看、复制安装/部署命令、WCAG 对比度、无 JS 可用性与多宽度响应式布局。`PLAYWRIGHT_BROWSERS_PATH` 可指定已有的浏览器缓存；测试产物写入忽略的 `temp/`。

## 发布

GitHub Pages 从 `main` 分支的 `/docs` 发布，推送后自动更新。所有资源使用相对路径，兼容 `/agent-tools/` 项目站点路径。

## 字体裁剪

Space Grotesk 与按页面文字裁剪的 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 均自托管于 `docs/assets/fonts/`（授权见同目录 `OFL.txt` 与 `NotoSansSC-OFL.txt`）。更新中文文案后，使用 `scripts/subset-font.py` 按 `docs/` 下全部 HTML 与 JS 重新生成 WOFF2：

```bash
uv run --with fonttools --with brotli python scripts/subset-font.py <NotoSansSC[wght].ttf>
```
