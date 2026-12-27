# userscripts

个人维护的油猴脚本（Tampermonkey / Violentmonkey）。本仓库放**未上架**（Greasy Fork Unlisted）的脚本成品；已在 Greasy Fork 公开列出的脚本各自独立成库（见文末）。

| 脚本 | 版本 | 适用站点 | 简介 | 安装 | Greasy Fork |
| --- | --- | --- | --- | --- | --- |
| Hanime1 瀑布流 | 1.3.4 | `hanime1.me` | 保留原生布局，清理搜索与播放页相关列表广告；搜索页封面就绪后平滑补页，保留完整筛选条件 | [安装](https://raw.githubusercontent.com/wakaba-mark/userscripts/main/hanime1-flow.user.js) | [565647](https://greasyfork.org/zh-CN/scripts/565647)（未上架） |
| Iwara 播放页优化（全屏+最高画质下载） | 2.3 | `iwara.tv` | 视频页添加页面全屏按钮和最高画质下载按钮；下载文件自动命名为「作者 - 标题」，并显示可拖动的下载进度悬浮窗 | [安装](https://raw.githubusercontent.com/wakaba-mark/userscripts/main/iwara-player.user.js) | [555435](https://greasyfork.org/zh-CN/scripts/555435)（未上架） |

## 安装

先安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)，再点击上表「安装」链接。

## 独立仓库（已上架脚本）

- 次元城动画 - 修复网页全屏切换集数后黑屏：<https://github.com/wakaba-mark/cycani-fullscreen-fix>（Greasy Fork 603072）
- GameBanana 界面汉化：<https://github.com/wakaba-mark/gamebanana-zh>（Greasy Fork 613195）
- NexusMods 界面汉化：<https://github.com/wakaba-mark/nexusmods-zh>（Greasy Fork 604540）

## 说明

- 各脚本的详细说明与更新记录见脚本头部元数据。
- 本仓库同时作为 Greasy Fork 565647、555435 的源代码同步源，发布新版本时更新对应 `.user.js` 并递增 `@version`。
