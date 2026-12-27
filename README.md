# userscripts

个人维护的油猴脚本（Tampermonkey / Violentmonkey）。本仓库只放可直接安装的 `.user.js` 成品，没有源码工程和构建步骤。

| 脚本 | 版本 | 适用站点 | 简介 | 安装 | Greasy Fork |
| --- | --- | --- | --- | --- | --- |
| Hanime1 瀑布流 | 1.3.4 | `hanime1.me` | 保留原生布局，清理搜索与播放页相关列表广告；搜索页封面就绪后平滑补页，保留完整筛选条件 | [安装](https://raw.githubusercontent.com/wakaba-mark/userscripts/main/hanime1-flow.user.js) | [565647](https://greasyfork.org/zh-CN/scripts/565647)（未上架） |
| Iwara 播放页优化（全屏+最高画质下载） | 2.3 | `iwara.tv` | 视频页添加页面全屏按钮和最高画质下载按钮；下载文件自动命名为「作者 - 标题」，并显示可拖动的下载进度悬浮窗 | [安装](https://raw.githubusercontent.com/wakaba-mark/userscripts/main/iwara-player.user.js) | [555435](https://greasyfork.org/zh-CN/scripts/555435)（未上架） |
| 次元城动画 - 修复网页全屏切换集数后黑屏 | 1.1.1 | `cycani.org` | 修复播放器处于网页全屏时切换上一集 / 下一集后整页被黑色遮罩盖住、无法点击的问题 | [安装](https://raw.githubusercontent.com/wakaba-mark/userscripts/main/cycani-fullscreen-fix.user.js) | [603072](https://greasyfork.org/zh-CN/scripts/603072) |
| GameBanana 界面汉化 | 0.1.0 | `gamebanana.com` | 将站点界面汉化为简体中文，不翻译模组名称、作者、描述与评论等用户内容 | [安装](https://raw.githubusercontent.com/wakaba-mark/userscripts/main/gamebanana-zh.user.js) | [613195](https://greasyfork.org/zh-CN/scripts/613195) |

## 安装

先安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)，再点击上表「安装」链接。

## 说明

- 各脚本的详细说明与更新记录见脚本头部元数据。
- 本仓库同时作为 Greasy Fork 源代码同步的源，发布新版本时更新对应 `.user.js` 并递增 `@version`。Greasy Fork 各脚本（编号见上表）均为自动同步。
- 其他脚本：NexusMods 界面汉化见 <https://github.com/wakaba-mark/nexusmods-zh>。
