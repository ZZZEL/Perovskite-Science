# 曜灵 · 钙钛矿科学发现平台

包含多智能体科研平台、实验平台，以及四个独立的产品 Landing Page。当前是可独立运行的静态交互演示；未接入生产 Agent 服务或真实实验设备。

## 页面入口

| 页面 | 地址 |
| --- | --- |
| 多智能体科研平台 | `index.html#home` |
| 实验平台 | `experiments.html#workbench` |
| 实验平台2 | `experiments-v2.html#workbench` |
| Landing Page V1 | `landing.html` |
| Landing Page V2 | `landing-v2.html` |
| Landing Page V3 | `landing-v3/index.html` |
| Landing Page V4 | `landing-v4/index.html` |
| 英文 Landing Page V4 | `landing-v4/en/index.html` |
| V1 / V2 产品详情 | `products/` / `products-v2/` |
| 完整 CAD 独立预览 | `step-preview.html` |

科研平台保留研究对话、案例附件、智能体协作与结果工作台。实验平台包含实验 Agent、统一创建向导、样品工艺、设备预检、执行与历史回放、结果与数据中心。产品矩阵 V1、V2 各自保留首页和六个详情页。已移除的科研平台旧 V2 首页不属于产品矩阵 V2。

实验平台2通过科研平台账户菜单进入，使用独立页面、业务脚本和浏览器存储，保留原实验平台。支持天工实验智能体生成方案、配置确认、模拟执行和已完成任务的逐样品工序回放；不提供实验测量结果或数据中心，湿实验为设备未接入的禁用选项。详见 [实验平台2说明](assets/experiment-v2/README.md)。

V3 来自独立的 `yaoling-demo/dist`，保留首页、六个产品详情、旧成员地址、品牌素材和本地演示视频。科研平台与实验平台的账户菜单均提供「产品矩阵 V3」入口；V3 的整体设计与自动化实验入口分别返回科研平台和实验平台。后续更新时同步该目录，并保留 `landing-v3/agent-entry.js` 中的相对平台地址。

V4 来自独立的 `yaoling-demov4/dist`，是「书生·曜灵｜钙钛矿智能发现阵列」双语站点，包含首页、智能体介绍页、研究成果、器件解析、开发信息与品牌素材。科研平台与实验平台的账户菜单均提供「产品矩阵 V4」入口；V4 的设计与实验智能体入口分别返回科研平台和实验平台。后续更新时同步该目录，并保留 `landing-v4/agent-entry.js` 中的相对平台地址。

## 本地运行

在仓库根目录启动静态服务器，无需安装前端依赖：

```sh
python -m http.server 8843
```

访问 `http://localhost:8843/landing-v2.html`，或上表中的任意入口。请通过 HTTP 运行以正常读取模块和模型资源。用户数据保存在当前浏览器本地存储中。

## 维护与校验

Node.js 20+；安装开发依赖后运行：

```sh
npm ci
npm test
npm run test:browser
```

`npm test` 检查生成产物、设计规范、实验创建与原子校验、Agent 四类意图、计时与回放、模型几何和渲染资源释放。浏览器检查使用 Windows 默认安装位置的 Microsoft Edge，覆盖 1280、1366、1440、1441、1920、2560px 及不同高度。检查报告和截图留在本地，不纳入仓库。

布局与字体共用 `assets/viewport-tokens.json`：1280–1440px（含）为小屏，任何大于 1440px 的宽度为大屏；默认不增加手机断点或最低高度。V2 从该规范派生 `assets/v2/tokens.json`。

```sh
npm run build:tokens
npm run build:products-v2
npm run build:experiment-scene
```

V2 内容及来源映射位于 `assets/v2/product-content.json`，原文快照为 `assets/v2/source-document.md`；生成器为 CSS/JS 自动附加内容哈希。首页手动更新资源后运行 `node scripts/version-page-assets.cjs landing-v2.html`。共享 REE 样式由 `assets/ree-design-manifest.json` 校验，不直接编辑。

## 实验和模型边界

详见 [设备契约](DEVICE-CONTRACT.md)、[服务接入边界](EXPERIMENT-INTEGRATION.md) 和 [实验 Agent 流程](EXPERIMENT-AGENT-FLOWS.md)。湿试验目前使用隔离的设备预览通道；模拟、设备演示及历史数据保持来源区分，不代表仪器实测。

实验平台仅加载专用内部模型：1,566 个部件、7,049,809 个三角面、33 个互斥装配节点和64个合并材质网格。已保留确认过的夹爪底板几何修正。`experiment-interior.glb.gz` 约73 MiB；完整 CAD 与直接打开预览所需分块另行保留。大模型是运行资源，不是转换缓存。原始 STEP、BREP 缓存、未压缩中间模型和诊断文件不上传。

## 仓库范围

仅保留运行页面、必要图片/字体/模型与许可、演示案例附件、当前构建和回归校验脚本、必要接入文档。其他原始项目、个人配置与密钥、虚拟环境、依赖目录、日志、临时导出、截图和历史一次性脚本留在本地。
