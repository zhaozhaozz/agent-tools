# Agent Tools

介绍 MissionCrew、witden、ShellGate、DockGate、shell-policy 与 corespec 的静态产品网站：

- 总览首页（单栏舒展目录，每款工具提供一句话亮点、适用场景与关键特性）：https://zhaozhaozz.github.io/agent-tools/
- MissionCrew 专属介绍页（从上到下滚动看完所有特性，真实界面风格动态演示）：https://zhaozhaozz.github.io/agent-tools/missioncrew/
- witden 专属介绍页（含在线交互演示与 Docker 部署指南）：https://zhaozhaozz.github.io/agent-tools/witden/

全部动态与交互演示均为纯前端示例数据，不连接生产服务、不需要 API Key，并支持 `prefers-reduced-motion` 与无 JS 完整阅读。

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

## 发布

GitHub Pages 从 `main` 分支的 `/docs` 发布，推送后自动更新。所有资源使用相对路径，兼容 `/agent-tools/` 项目站点路径。

## 字体裁剪

Space Grotesk 与按页面文字裁剪的 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 均自托管于 `docs/assets/fonts/`（授权见同目录 `OFL.txt` 与 `NotoSansSC-OFL.txt`）。更新中文文案后，使用 `scripts/subset-font.py` 按 `docs/` 下全部 HTML 与 JS 重新生成 WOFF2：

```bash
uv run --with fonttools --with brotli python scripts/subset-font.py <NotoSansSC[wght].ttf>
```
