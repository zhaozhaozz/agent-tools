# Agent Tools

介绍 MissionCrew、witden、ShellGate、DockGate、shell-policy 与 corespec 的静态产品网站，并为 MissionCrew 提供独立详细介绍页。

- 总览首页：https://zhaozhaozz.github.io/agent-tools/
- MissionCrew 介绍页：https://zhaozhaozz.github.io/agent-tools/missioncrew/

首页采用紧凑布局与标签切换式交互演示（纯前端示例数据，不连接生产服务、不需要 API Key）；MissionCrew 专页包含最新四大核心卖点、四个高频场景实拍截图（支持放大查看）、13 款本地 CLI 与自定义 API 接入一览以及两种快速安装方式。

## 本地运行

```bash
npm ci
npm run dev
```

打开 `http://127.0.0.1:4173`（MissionCrew 专页为 `http://127.0.0.1:4173/missioncrew/`）。网站源文件都在 `docs/`，没有构建步骤或生产依赖。

```bash
npm run check
npx playwright install chromium
npm test
```

测试覆盖总览页高度约束、MissionCrew 与 witden 标签切换演示、MissionCrew 专页场景切换与大图查看、复制安装命令与提示词、减少动态效果偏好、键盘导航、WCAG 对比度、无 JS 可用性与多宽度响应式布局。`PLAYWRIGHT_BROWSERS_PATH` 可指定已有的浏览器缓存；测试产物写入忽略的 `temp/`。

## 发布

GitHub Pages 从 `main` 分支的 `/docs` 发布，推送后自动更新。所有资源使用相对路径，兼容 `/agent-tools/` 项目站点路径。

## 字体裁剪

Space Grotesk 与按页面文字裁剪的 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 均自托管于 `docs/assets/fonts/`（授权见同目录 `OFL.txt` 与 `NotoSansSC-OFL.txt`）。更新中文文案后，使用 `scripts/subset-font.py` 按 `docs/` 下全部 HTML 与 JS 重新生成 WOFF2：

```bash
uv run --with fonttools --with brotli python scripts/subset-font.py <NotoSansSC[wght].ttf>
```
