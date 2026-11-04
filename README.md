# Agent Tools

介绍 MissionCrew、witden、ShellGate、DockGate、shell-policy 与 corespec 的静态产品网站。

网站：https://zhaozhaozz.github.io/agent-tools/

MissionCrew 和 witden 各有可暂停、重播、切换情景的交互演示。演示完全在浏览器里运行，使用明确标注的示例数据，不连接生产服务、不需要 API Key。

## 本地运行

```bash
npm ci
npm run dev
```

打开 `http://127.0.0.1:4173`。网站源文件都在 `docs/`，没有构建步骤或生产依赖。

```bash
npm run check
npx playwright install chromium
npm test
```

测试覆盖两套演示的暂停与重播、情景切换、复制命令、减少动态效果偏好、键盘导航、资源与移动端布局。`PLAYWRIGHT_BROWSERS_PATH` 可指定已有的浏览器缓存；测试产物写入忽略的 `temp/`。

## 发布

GitHub Pages 从 `main` 分支的 `/docs` 发布，推送后自动更新。所有资源使用相对路径，兼容 `/agent-tools/` 项目站点路径。

## 内容与设计

产品介绍以各仓 README 与已实现功能为依据；仓库可见性会在相关入口注明。网站中的渠道、人物、任务和执行结果均为演示数据。

视觉采用浅色工作纸、深绿文字和少量荧光绿强调。参考了 [Impeccable](https://github.com/pbakaus/impeccable) 的层级、对比度、动态效果与响应式设计方法。

Space Grotesk 自托管于 `docs/assets/fonts/`，来源为 [Google Fonts](https://github.com/google/fonts/tree/main/ofl/spacegrotesk)，授权见同目录 `OFL.txt`。

中文使用同样来自 Google Fonts、按页面文字裁剪的 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)，授权见 `NotoSansSC-OFL.txt`。更新中文文案时，在项目内 Python 环境安装 `fonttools`、`brotli` 后，用 `scripts/subset-font.py <原字体文件>` 重新生成 WOFF2。
