// ==UserScript==
// @name         GameBanana 界面汉化
// @name:en      GameBanana UI Chinese
// @namespace    gamebanana-zh
// @version      0.1.0
// @author       wakaba
// @description  将 GameBanana 站点界面汉化为简体中文（导航、筛选、排序、页面标题、统计、文件区、页脚、提示文案与相对时间），不翻译模组名称、作者、描述与评论等用户内容。
// @description:en  Translate the GameBanana site interface into Simplified Chinese; mod names, authors, descriptions and comments are left untouched.
// @match        https://gamebanana.com/*
// @match        https://www.gamebanana.com/*
// @run-at       document-start
// @grant        GM_registerMenuCommand
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  /* ==========================================================================
   * 0. 基础工具
   * ========================================================================== */

  const collapse = (s) => s.replace(/[\s\u00a0\u200b\u3000]+/g, ' ').trim();

  const MONTHS = {
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
    july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
    jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8,
    sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
  };
  const pad2 = (n) => String(n).padStart(2, '0');

  const UNIT = {
    s: '秒', m: '分钟', min: '分钟', h: '小时', d: '天', w: '周', mo: '个月', y: '年',
  };

  /* ==========================================================================
   * 1. 词典：界面文案（key 一律小写、空白折叠）
   * ========================================================================== */

  const DICT = {
    /* ---------- 顶栏 ---------- */
    'log in': '登录',
    'login': '登录',
    'signup': '注册',
    'sign up': '注册',
    'sign out': '退出登录',
    'logout': '退出登录',
    'site menu': '站点菜单',
    'site search': '站内搜索',
    'search...': '搜索…',
    'search': '搜索',

    /* ---------- 广告说明 ---------- */
    'ads keep us online.': '广告是我们得以运营的原因。',
    'we never will.': '我们永远不会。',
    'please consider unblocking us.': '请考虑将本站加入白名单。',
    'without them, we wouldn\'t exist.':
      '没有广告，我们就无法继续存在。',
    "without them, we wouldn't exist. we don't have paywalls or sell mods -":
      '没有广告，我们就无法继续存在。我们不设付费墙，也不出售模组 —— ',
    'thank you from gamebanana': '来自 GameBanana 的感谢',
    'but every month we have large bills and running ads is our only way to cover them.':
      '但每月都有大额开支，广告是我们唯一的收入来源。',
    'we don\'t have paywalls or sell mods -': '我们不设付费墙，也不出售模组 —— ',

    /* ---------- 侧栏 / 主导航 ---------- */
    'main': '主页面',
    'media': '媒体',
    'settings': '设置',
    'select...': '选择…',
    'get started': '入门',
    'sections': '分区',
    'featured': '精选',
    'discussions': '讨论',
    'rules': '规则',
    'collection': '合集',
    'exchange': '兑换',
    'admin': '管理',
    'add': '添加',
    'add mod': '添加模组',
    'add mod category': '添加模组分类',
    'add blog': '添加博客',
    'add blog category': '添加博客分类',
    'add tutorial': '添加教程',
    'add collection': '添加合集',
    'add request': '添加请求',
    'start typing to search': '输入内容以搜索',

    /* ---------- 筛选 / 排序 ---------- */
    'filters': '筛选',
    'advanced filters': '高级筛选',
    'most liked': '最多点赞',
    'most downloaded': '最多下载',
    'most viewed': '最多浏览',
    'most recent': '最新发布',
    'studio releases': '工作室作品',
    'best of today': '今日最佳',
    'best of yesterday': '昨日最佳',
    'best of this week': '本周最佳',
    'best of this month': '本月最佳',
    'best of 3 months': '近 3 个月最佳',
    'best of 6 months': '近 6 个月最佳',
    'best of all time': '历代最佳',
    'best of this year': '今年最佳',
    'best of the banana': 'GameBanana 精选',
    "today's pick": '今日推荐',
    'trending': '趋势',
    'classics': '经典',
    'ripe': '新鲜热门',
    'updated': '最近更新',
    'search games': '搜索游戏',
    'search term': '搜索关键词',
    'section': '分区',
    'no results found': '未找到结果',
    'results': '结果',
    'community spotlight': '社区聚焦',
    'modding studios': '模组工作室',
    'clubs': '俱乐部',
    'busy': '忙碌中',
    'welcome': '欢迎',
    'category tree': '分类树',
    'unlocks': '解锁内容',
    'thanked': '已致谢',
    'submitters': '提交者',
    'add tutorial category': '添加教程分类',
    'questions': '提问',
    'wips': '开发中',
    'threads': '帖子',
    'sounds': '音效',
    'tools': '工具',
    'polls': '投票',
    'concepts': '概念',
    'scripts': '脚本',
    'projects': '项目',
    'translations': '翻译',
    'textures': '贴图',
    'code modifications': '代码修改',
    'classic remastered': '经典重制',
    'other/misc': '其他 / 杂项',
    'order:': '排序：',
    'order': '排序',
    'popular': '热门',
    'new': '最新',
    'newest': '最新',
    'oldest': '最早',
    'apply': '应用',
    'reset': '重置',
    'clear': '清除',
    'any': '任意',
    'all': '全部',

    /* ---------- 页面标题 / 描述 ---------- */
    'games': '游戏',
    'mods': '模组',
    'tutorials': '教程',
    'requests': '请求',
    'members': '成员',
    'blogs': '博客',
    'articles': '文章',
    'apps': '应用',
    'portfolio': '作品集',
    'awards': '奖项',
    'logs': '日志',
    'ranks': '等级',
    'leaderboards': '排行榜',
    'donees': '受赠者',
    'donors': '捐赠者',
    'exemplifications': '表彰',
    'honorary': '荣誉成员',
    'gms': 'GM',
    'moderators': '版主',
    'member': '成员',
    'join date': '加入时间',
    'points': '点数',
    'submissions': '投稿',
    'submission': '投稿',
    'category': '分类',
    'categories': '分类',
    'tags': '标签',
    'game': '游戏',
    'game files': '游戏文件',
    'decompile': '反编译',

    /* ---------- 模组详情页 ---------- */
    'overview': '概览',
    'updates': '更新',
    'issues': '问题反馈',
    'ownership requests': '所有权申请',
    'points log': '点数记录',
    'permits': '许可',
    'withhold': '暂缓公开',
    'tickets': '工单',
    'todos': '待办',
    'license': '许可协议',
    'likes': '点赞',
    'like': '点赞',
    'subscribers': '订阅者',
    'subscribe': '订阅',
    'subscribed': '已订阅',
    'unsubscribe': '取消订阅',
    'collections': '合集',
    'embed': '嵌入',
    'thankers': '致谢者',
    'thank': '致谢',
    'report': '举报',
    'content ratings': '内容评级',
    'files': '文件',
    'manual download': '手动下载',
    'announcement': '公告',
    'credits': '致谢',
    'key authors': '主要作者',
    'original authors': '原作者',
    'special thanks': '特别鸣谢',
    'submitter': '提交者',
    'creator': '创作者',
    'add buddy': '加为好友',
    'remove buddy': '移除好友',
    'sub-category': '子分类',
    'super-category': '父分类',
    'ai usage': 'AI 使用情况',
    'submission elements': '投稿要素',
    'details': '详情',
    'version': '版本',
    'development info': '开发信息',
    'notes': '备注',
    'work in progress': '开发中',
    'share': '分享',
    'manage collections': '管理合集',
    'comments': '评论',
    'no comments yet!': '暂无评论！',
    'image url': '图片链接',
    'html embed code': 'HTML 嵌入代码',
    'bb embed code': 'BB 嵌入代码',
    'markdown embed code': 'Markdown 嵌入代码',
    'to access this!': '才能使用此功能！',
    'clean': '安全',
    'warning': '警告',
    'completed': '已完成',
    'shown': '显示',
    'hidden': '隐藏',
    'more from submitter': '该提交者的更多作品',
    'more wips from submitter': '该提交者的更多开发中作品',
    'more by submitter': '该提交者的更多作品',
    'related': '相关',
    'similar': '相似内容',
    'friends': '好友',
    'contribution': '贡献',
    'contributions': '贡献',
    'made the mod': '制作了此模组',
    'original mod and source code of the original mod': '原版模组及其源代码',
    'packages and tutorials and stuff': '资源包、教程等',
    'translate': '翻译',

    /* ---------- 内容评级 ---------- */
    'crude or profane': '粗俗或亵渎内容',
    'tobacco use': '烟草使用',
    'flashing lights & patterns': '闪烁光与图案',
    'blood and gore': '血腥与暴力',
    'alcohol use': '酒精使用',
    'suggestive themes': '暗示性主题',
    'strong language': '粗口',
    'use of drugs': '药物使用',
    'sexual content': '性内容',
    'violence': '暴力',
    'content visibility ratings wiki': '内容可见性评级说明',

    /* ---------- AI 使用情况 ---------- */
    'art/visuals': '美术 / 视觉',
    'code/logic': '代码 / 逻辑',
    'audio': '音频',
    'concept/planning/design': '概念 / 规划 / 设计',
    'none': '无',
    'minor': '少量',
    'moderate': '中等',
    'major': '大量',

    /* ---------- 页脚 ---------- */
    'site': '站点',
    'about': '关于',
    'faq': '常见问题',
    'contact': '联系',
    'network': '网络',
    'fileservers': '文件服务器',
    'legal': '法律',
    'site rules': '站点规则',
    'terms of service': '服务条款',
    'privacy policy': '隐私政策',
    'dmca policy': 'DMCA 政策',
    'sexual harassment': '性骚扰',
    'age restrictions': '年龄限制',
    'for california residents:': '致加州居民：',
    'do not sell my personal information': '请勿出售我的个人信息',
    'feedback': '反馈',
    'bugs': '问题反馈',
    'online': '在线',
    'index': '索引',
    'bananaads': 'BananaAds 广告',
    'the game modding community': '游戏模组社区',
    'since 2001': '始于 2001',
    'doing mod commissions?': '需要定制模组？',
    'build commission forms and customize your profile on': '在以下平台创建委托表单并自定义你的主页：',
    'the mod commissioning platform.': '模组委托平台。',
    ', the mod commissioning platform.': '，模组委托平台。',
    '- installable files that modify or extend play.': '- 可安装、用于修改或扩展玩法的文件。',
    '- guides to modding & gaming.': '- 模组与游戏指南。',
    '- anything you want to write about.': '- 你想写的任何内容。',
    '- mods and modding resources by the modding community | hub.':
      '- 由模组社区制作的模组与模组资源 | 中心。',
    'free & independent, since 2001': '自 2001 年起，免费且独立',
    'no membership needed to download mods.': '下载模组无需会员。',
    'zero ads for contributing members.': '贡献者无广告。',
    'download equality - all users share available bandwidth.': '下载平等 —— 所有用户共享可用带宽。',
    '*signup required to download nsfw mods.': '* 下载 NSFW 模组需要注册。',
    'got skills? join a modding studio and work on fun mods in a team.':
      '有技术？加入模组工作室，与团队一起制作有趣的模组。',

    /* ---------- 登录 / 弹窗通用 ---------- */
    'or': '或',
    'cancel': '取消',
    'close': '关闭',
    'save': '保存',
    'submit': '提交',
    'loading...': '加载中…',
    'loading': '加载中',
    'show more': '显示更多',
    'show less': '收起',
    'view all': '查看全部',
    'next': '下一页',
    'previous': '上一页',
    'page': '页',

    'notifications': '通知',
    'medals': '勋章',
    'progress': '进度',
    'buddies': '好友',
    'sublog': '投稿日志',
    'bitpit': 'BitPit',
    'stamps': '邮票',
    'gm apps': 'GM 申请',
    'reminders': '提醒',
    'gallery': '画廊',
    'library': '图鉴',
    'perks': '特权',
    'direct messages': '私信',
    'compose': '写信',
    'you have no dms.': '你没有私信。',
    'legacy pms': '旧版私信',
    'profile messages': '主页留言',
    'posts': '帖子',
    'stats': '统计',
    'today': '今天',
    'points rank': '点数排名',
    'stats overview': '统计概览',
    'global points log': '全站点数记录',
    'personal': '个人',
    'profile': '个人主页',
    'control center': '控制中心',
    'subscriptions': '订阅',
    'installers': '安装器',
    'install and manage your mods easily with community-made 1-click mod downloaders.': '使用社区制作的一键模组下载器，轻松安装与管理模组。',
    'studios': '工作室',
    'lists': '清单',
    'liked submissions': '点赞的投稿',
    'thanked submissions': '致谢过的投稿',
    'voted polls': '参与过的投票',
    'rated ideas': '评分过的建议',
    'contributed bounties': '贡献过的悬赏',
    'awarded bounties': '获得的悬赏',
    'participated contests': '参加过的竞赛',
    'solved questions': '已解决的问题',
    'medal progress': '勋章进度',
    'history': '历史',
    'identity': '身份信息',
    'name, avatar, email & more': '昵称、头像、邮箱等',
    'personal & gift subscriptions': '个人及礼物订阅',
    'content filtering': '内容筛选',
    'sensitive content behaviors': '敏感内容处理方式',
    'translation': '翻译设置',
    'language submissions are translated into': '投稿被翻译成的语言',
    'things requiring attention': '需要关注的事项',
    'subscriptions held': '持有的订阅',
    'purchased, for sale & sold game keys': '已购买、在售与已售的游戏密钥',
    'installed apps': '已安装的应用',
    'security & privacy': '安全与隐私',
    'login security measures': '登录安全设置',
    'do it regularly!': '请定期更换！',
    'known devices': '已记住的设备',
    'remembered devices & history': '已记住的设备与历史记录',
    '2fa': '两步验证',
    'toggle two-factor authentication': '开启 / 关闭两步验证',
    'blocker': '屏蔽名单',
    'block member communications': '屏蔽其他成员的通讯',
    'scrubber': '数据清除',
    'delete membership & erase personal data': '删除账号并清除个人数据',
    'say good-bye, for now': '就此道别吧',
    'visibility': '可见性',
    'configure location redaction and online status': '设置位置隐藏与在线状态',
    'customization': '个性化',
    'navoptions': '导航选项',
    'interface options': '界面选项',
    'subscribed games order': '订阅游戏排序',
    'drag-n-drop game ordering': '拖拽调整游戏顺序',
    'profile wysiwyg editor': '主页可视化编辑器',
    'drag-n-drop profile modules': '拖拽排列主页模块',
    'profile template': '主页模板',
    'customize profile html': '自定义主页 HTML',
    'current & pending buddies': '现有与待确认的好友',
    'studio memberships': '所属工作室',
    'clubs memberships': '所属俱乐部',
    'subscribers (aka followers)': '订阅者（即关注者）',
    'profile modules': '主页模块',
    'bio': '简介',
    'key characteristics': '主要特征',
    'software kit': '常用软件',
    'programs used': '使用的程序',
    'pc specs': '电脑配置',
    'pc components & other devices': '电脑配件及其他设备',
    'contacts': '联系方式',
    'available contact methods': '可用的联系方式',
    'communities': '社群',
    'off-site community memberships': '站外社群成员身份',
    'gaming devices': '游戏设备',
    'devices used for gaming': '用于游戏的设备',
    'staff profile': '员工资料',
    'staff profile blurb': '员工简介',
    'donation methods': '捐赠方式',
    'ways to donate': '捐赠渠道',
    'default license': '默认许可协议',
    'specify a global submission license & checklist': '设置全局投稿许可协议与检查清单',
    'global submission announcement': '全局投稿公告',
    'remote installs': '远程安装',
    '1-click remote install queue': '一键远程安装队列',
    'enable additional features for points': '用点数解锁更多功能',
    'online status': '在线状态',
    'online/offline label': '在线 / 离线标识',
    'profile css customizer': '主页 CSS 自定义',
    'browsing css customizer': '浏览界面 CSS 自定义',
    'shortcuts': '快捷入口',
    'personal tab shortcuts customizer': '个人页快捷入口自定义',
    'cubetar 3d customizer': 'CubeAtar 3D 自定义',
    'not set': '未设置',
    'change password': '修改密码',
    'home': '首页',
    'freezes': '冻结',
    'gags': '禁言',
    'withholds': '暂缓',
    'bleeps': '屏蔽',
    'featurings': '精选次数',
    'add comment': '发表评论',
    'submission link customizer': '投稿链接自定义',
    'avatar popup customizer': '头像弹窗自定义',
    'activity logs': '活动记录',
    'a log of points gained and lost': '点数的获得与消耗记录',
    'stamps log': '邮票记录',
    'a log of stamps sent and received': '邮票的收发记录',
    'featured submissions': '精选投稿',
    'submissions featured': '被精选的投稿',
    'submissions liked': '点赞过的投稿',
    'submissions thanked': '致谢过的投稿',
    'questions solved': '已解决的问题',
    'polls voted on': '投过票的投票',
    'ideas rated': '评分过的建议',
    'bounties contributed to': '参与过的悬赏',
    'bounties received': '获得的悬赏',
    'contests entered': '参加过的竞赛',
    'comprehensive account stats': '账号综合统计',
    'point stats': '点数统计',
    'medal gallery': '勋章墙',
    'medals received': '获得的勋章',
    'progress toward new medals()': '距离新勋章的进度',
    'moderation': '管理记录',
    'support tickets': '支持工单',
    'submitted support tickets': '提交过的支持工单',
    'freezes received': '受到的冻结',
    'gags received': '受到的禁言',
    'withholds received': '受到的暂缓',
    'bleeps received': '受到的屏蔽',
    'game manager applications submitted': '提交的游戏管理员申请',
    'id number': 'ID 编号',
    'status': '状态',
    'offline': '离线',
    'last seen': '最近活跃',
    'time online': '在线时长',
    'no information set.': '尚未填写。',
    'contact info': '联系信息',
    'no buddies to display.': '暂无好友可显示。',
    'ranked n/a': '排名：无',
    'core stats': '核心数据',
    'account age': '账号年龄',
    'order: date added, descending': '排序：添加时间，降序',
    'no submissions found.': '未找到投稿。',
    'no submissions found': '未找到投稿',
    'tango down!': '页面走丢了！',
    "this page appears to be missing! detective peele checked the infrared scanners, satellite feed and motion detectors and... it's... disappeared!": '这个页面似乎不见了！侦探皮尔检查了红外扫描仪、卫星信号和运动探测器……它……消失了！',
    'here are some suggestions:': '这里有一些建议：',
    'try searching on gamebanana': '在 GameBanana 上搜索',
    'try searching gamebanana through google': '通过 Google 搜索 GameBanana',
    'post a help thread': '发布求助帖',
    'file a bug report': '提交问题报告',
    'submit a support ticket': '提交支持工单',
    'please follow the': '请遵守',
    '. the banana thanks you.': '。香蕉感谢你。',
    'required': '必填',
    'recommended': '推荐',
    'required fields': '必填项',
    'recommended field': '推荐项',
    'ownership': '版权归属',
    'technical': '技术信息',
    'development': '开发信息',
    'mod title': '模组标题',
    'choose a short, informative name.': '取一个简短、能说明内容的名称。',
    'chek yuor speling!': '请检查拼写！',
    '... it reflects your professionalism!': '……这体现了你的专业程度！',
    'if your game is missing,': '如果你的游戏不在列表中，',
    'add the game here': '在此添加游戏',
    'first. if the correct mod category is missing, add the category first.': '。如果缺少合适的模组分类，请先添加分类。',
    'note:': '注意：',
    'refresh this page to see your newly added game and/or category.': '刷新此页面即可看到新添加的游戏或分类。',
    'game:': '游戏：',
    'find game:': '查找游戏：',
    'favorites': '收藏',
    'mod category:': '模组分类：',
    'body': '正文',
    'disable automatic html cleanup': '禁用自动 HTML 清理',
    'refresh': '刷新',
    'subtitle': '副标题',
    'comment instructions': '评论说明',
    'is this a port?': '这是移植作品吗？',
    'did you create this mod?': '这个模组由你创作吗？',
    'add author': '添加作者',
    'bulk add': '批量添加',
    'add author group': '添加作者组',
    'studio': '工作室',
    'contributing studios': '参与的工作室',
    'license checklist': '许可检查清单',
    'enable': '启用',
    'screenshots': '截图',
    'select files': '选择文件',
    'video, gifs & 3d models recommended': '视频、GIF 与 3D 模型（推荐）',
    'add media': '添加媒体',
    'custom portfolio image': '自定义作品集封面',
    'alternate file sources': '备用文件来源',
    'url:': '链接：',
    'description:': '描述：',
    'add url': '添加链接',
    'tag library': '标签库',
    'selected tags': '已选标签',
    'custom tag': '自定义标签',
    'installation instructions': '安装说明',
    'add requirement': '添加前置要求',
    'contest': '竞赛',
    'jam': '主题创作活动',
    'devnotes': '开发笔记',
    'wip': '开发中',
    'project': '项目',
    'access': '访问权限',
    'donate ripe promo': 'Ripe 订阅推广',
    'table of contents': '目录',
    'analytics': '数据统计',
    'comments mode': '评论模式',
    'portfolio inclusion': '收入作品集',
    'download log': '下载记录',
    'paid content': '付费内容',
    '1-click support': '一键安装支持',
    'enable all (including future mod managers)': '全部启用（含未来的模组管理器）',
    'disable all': '全部禁用',
    'sexual themes': '性主题',
    'drug use': '药物使用',
    'skimpy attire': '暴露服装',
    'lewd angles & poses': '性暗示角度与姿势',
    'partial nudity': '部分裸露',
    'full nudity': '完全裸露',
    'intense violence': '激烈暴力',
    'fetishistic': '恋物内容',
    'rating pending': '评级待定',

    /* ---------- 投稿表单：帮助文案 ---------- */
    "if this mod contains sensitive content, please indicate that here. it is important to select all applicable content ratings as some users do not wish to see such content.":
      '如果此模组包含敏感内容，请在此标注。请务必选中所有适用项，因为部分用户不希望看到这类内容。',
    "this mod contains sensitive content that may offend or be inappropriate for some users. see the ratings below. for more info, please refer to the":
      '此模组包含可能令部分用户反感或不适的敏感内容。详见下方评级。更多信息请参阅',
    "this mod's main body of text.": '此模组的主体正文。',
    'this short message appears above the body/blurb and will appear on the homepage if this mod is featured.': '这段简短的说明会显示在正文上方，模组被精选时也会出现在首页。',
    'instructions for posters. if you want feedback on specific aspects of this mod, mention it here.': '给评论者的说明。如果你希望得到某些方面的反馈，请在此注明。',
    'please include all relevant authors of this mod.': '请列出此模组的所有相关作者。',
    'studios that assisted in creation of this mod.': '协助制作此模组的工作室。',
    'how to install this mod, step by step.': '此模组的分步安装说明。',
    'tags can help users understand your mod faster. they also act as links to allow users to search for other mods with the same tag.': '标签能帮助用户更快理解你的模组，同时也可作为链接，方便用户查找带有相同标签的其他模组。',
    'if ai was used in the creation of this mod, please specify where and to what degree.': '如果制作此模组时使用了 AI，请说明用在哪些方面、程度如何。',
    'if this mod has an associated wip, please select it.': '如果此模组关联了开发中页面，请在此选择。',
    'if this mod has an associated project, please select it.': '如果此模组关联了项目，请在此选择。',
    'when public, everyone can access this mod. when private, only you, permit holders, studio leaders and moderators can access this mod. selecting private is useful for previewing before releasing publicly.': '设为公开时所有人都能访问此模组；设为私密时，只有你、许可持有人、工作室负责人与管理员可以访问。发布前想预览时可设为私密。',
    "when enabled, a table of contents is automatically generated from this mod's body headings.": '启用后会根据正文标题自动生成目录。',
    'when enabled, analytics will be collected and viewable in admin > analytics.': '启用后会收集统计数据，可在「管理 → 数据统计」中查看。',
    'view daily analytics on your submissions.': '查看投稿的每日数据统计。',
    'when disabled, the issues tab will be removed and issues cannot be reported.': '禁用后会移除「问题反馈」页签，用户无法再提交问题。',
    'when enabled, this mod will be visible in your portfolio.': '启用后此模组会出现在你的作品集中。',
    'when enabled, downloaders will be recorded and displayed on the downloaders page.': '启用后会记录下载者，并显示在下载者页面。',
    'see who downloaded your submissions.': '查看谁下载了你的投稿。',
    'enable a portfolio that displays your best work.': '开启作品集，用来展示你的得意之作。',
    'specify an optional, custom portfolio image for this mod. if nothing is uploaded here the first screenshot will be used.': '为此模组指定可选的专属作品集封面；若不提供，将使用第一张截图。',
    'alternate download locations, such as steam workshop, dropbox, github etc. please link directly to the file download when possible.': '备用下载位置，例如 Steam 创意工坊、Dropbox、GitHub 等。请尽量直接链接到文件下载地址。',
    'tell us how you made this mod! for example, the software you used, your inspiration, future version plans, known bugs, links to tutorials or resources you used, etc...': '说说你是怎么做这个模组的！例如使用的软件、灵感来源、后续版本计划、已知问题、参考过的教程或资源链接等……',
    'include readme files with installation instructions where applicable.': '如适用，请附上包含安装说明的 README 文件。',
    'include all necessary dependencies or provide them as alternate file sources.': '请包含所有必要的前置内容，或将其作为备用文件来源提供。',
    'get more mod views by embedding a youtube video!': '嵌入 YouTube 视频可以为你的模组带来更多浏览！',
    'gamebanana recommends': 'GameBanana 推荐',
    'jams are mini contests where modders submit entries to win prizes. check out the': '主题创作活动是小型竞赛，模组作者提交作品赢取奖品。前往',

    /* ---------- 通用补充 ---------- */
    'decompile mods': '反编译模组',
    'more mods': '更多模组',
    'add game': '添加游戏',
    'non-studio': '非工作室',
    'non-jam': '非活动投稿',
    'non-contest': '不参加竞赛',
  };

  /* ==========================================================================
   * 2. 正则规则
   * ========================================================================== */

  const RULES = [
    /* 相对时间：1d / 5h / 8mo / 2y */
    { re: /^(\d+)\s*(mo|min|y|w|d|h|m|s)$/i, to: (m) => `${m[1]} ${UNIT[m[2].toLowerCase()] || m[2]}前` },
    { re: /^just now$/i, to: '刚刚' },
    { re: /^(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/i, to: (m) => `${m[1]} ${UNIT[(m[2][0] + (m[2].toLowerCase() === 'month' ? 'o' : ''))] || m[2]}前` },

    /* 日期：September 23, 2024 @ 2:22 PM GMT */
    {
      re: /^([A-Za-z]+) (\d{1,2}), (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM) GMT$/i,
      to: (m) => {
        const mo = MONTHS[m[1].toLowerCase()];
        if (!mo) return null;
        let h = Number(m[4]);
        if (m[6].toUpperCase() === 'PM' && h !== 12) h += 12;
        if (m[6].toUpperCase() === 'AM' && h === 12) h = 0;
        return `${m[3]}-${pad2(mo)}-${pad2(Number(m[2]))} ${pad2(h)}:${m[5]}（GMT）`;
      },
    },

    /* 面包屑：Control Center : 用户名 */
    {
      re: /^(.{2,60}) : (.+)$/,
      to: (m) => {
        const head = DICT[m[1].trim().toLowerCase()];
        return head ? `${head} : ${m[2]}` : null;
      },
    },

    /* 表单提示：3 Required Fields / 1 Recommended Field */
    { re: /^(\d+) required fields?$/i, to: '$1 个必填项' },
    { re: /^(\d+) recommended fields?$/i, to: '$1 个推荐项' },

    /* 计数：Online (2,005) / Index (5,171,780) / 3 cats */
    { re: /^online \(([\d,]+)\)$/i, to: '在线（$1）' },
    { re: /^index \(([\d,]+)\)$/i, to: '索引（$1）' },
    { re: /^(\d[\d,]*)\s+cats?$/i, to: '$1 个分类' },
    { re: /^(\d[\d,]*)\s+mods?$/i, to: '$1 个模组' },
    { re: /^(\d[\d,]*)\s+items?$/i, to: '$1 项' },
    { re: /^(\d[\d,]*)\s+results?$/i, to: '$1 条结果' },

    /* 游戏页副标题：- Mods and Modding Resources by the X Modding Community | Y Hub. */
    {
      re: /^- mods and modding resources by the (.+) modding community \| (.+) hub\.$/i,
      to: (m) => `- 由 ${m[1]} 模组社区制作的模组与模组资源 | ${m[2]} 中心。`,
    },

    /* More xxx / Best of xxx 这类动态小节标题 */
    { re: /^more (.+)$/i, to: (m) => {
      const tail = collapse(m[1]).split(' ').map((w) => DICT[w.toLowerCase()] || w).join(' ');
      return `更多 ${tail}`;
    } },

  ];

  /* ==========================================================================
   * 3. 作用域词典（被标签切开的整句）
   * ========================================================================== */

  const SCOPED = [
    {
      /* 未登录提示：Login or Sign up to access this! */
      sel: '#GuestModal, .ModalContents',
      map: { 'or': '或', 'to access this!': '才能使用此功能！' },
    },
    {
      /* 广告说明模块 */
      sel: '#AdBlockAppealModule, .AdBlockAppealModule',
      map: {
        'without them, we wouldn\'t exist.': '没有广告，我们就无法继续存在。',
        'but every month we have large bills and running ads is our only way to cover them.':
          '但每月都有大额开支，广告是我们唯一的收入来源。',
        'we don\'t have paywalls or sell mods -': '我们不设付费墙，也不出售模组 —— ',
      },
    },
    {
      /* 投稿表单里被链接切开的说明句 */
      sel: '#AddFormModule, form.MainForm',
      map: {
        'whether this mod is ported from another game on our': '此模组是否移植自我们',
        'please read the': '请阅读',
        'are you the creator or co-creator of this mod? (answer': '你是此模组的作者或共同作者吗？（选',
        '). are you submitting it on behalf of the author(s)? (answer "no")': '）。你是在代表作者提交吗？（选「否」）',
        "if this mod isn't part of a studio, select 'non-studio'. please read the":
          '如果此模组不属于任何工作室，请选择「非工作室」。请阅读',
        'is the category missing? add it': '缺少分类？请先',
        'here': '在此添加',
        'first, then refresh this form.': '，然后刷新此表单。',
        'if you don\'t enter a license here, a': '如果此处不填写许可协议，将默认使用',
        'license will be provided by default.': ' 许可协议。',
      },
    },
    {
      /* 投稿表单的步骤导航：Main 表示基本信息，与侧栏「主页面」区分 */
      sel: '#AddFormModule, ul.CategoryTabs',
      map: { 'main': '基本信息' },
    },
    {
      sel: '.ContentRatingsModule, #ContentRatingsModule',
      map: {
        'this mod contains sensitive content that may offend or be inappropriate for some users. see the ratings below. for more info, please refer to the':
          '此模组包含可能令部分用户反感或不适的敏感内容。详见下方评级。更多信息请参阅',
      },
    },
    {
      sel: '.CommissionModule, #CommissionModule',
      map: { 'doing mod commissions?': '需要定制模组？', 'build commission forms and customize your profile on': '在以下平台创建委托表单并自定义你的主页：' },
    },
  ];

  /* ==========================================================================
   * 4. 排除区域：用户内容、图标、代码
   * ========================================================================== */

  const EXCLUDE_SEL = [
    '[data-gbzh-skip]',
    'spriteicon', 'sprite',
    'code', 'pre', 'kbd', 'samp', 'textarea',
    /* 用户生成内容 */
    'article.RichText',
    '.RichText',
    '.Posts .Post',
    '.Post',
    'a.Name',
    'a.MemberLink',
    '.MemberLink',
    '.FileName',
    '.PreviewImage',
    '#pw-oop-flex',
    'iframe',
    '[contenteditable="true"]',
  ].join(',');

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE', 'SVG', 'PATH',
    'IFRAME', 'CANVAS', 'TEMPLATE', 'INPUT', 'SPRITEICON',
  ]);

  /* ==========================================================================
   * 5. 属性翻译
   * ========================================================================== */

  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const ATTR_EXCLUDE_SEL = '[data-gbzh-skip], spriteicon, .PreviewImage';

  const ATTR_DICT = {
    'site search': '站内搜索',
    'site menu': '站点菜单',
    'search...': '搜索…',
    'contributions': '贡献',
    'image url': '图片链接',
    'html embed code': 'HTML 嵌入代码',
    'bb embed code': 'BB 嵌入代码',
    'markdown embed code': 'Markdown 嵌入代码',
    'share on reddit': '分享到 Reddit',
    'share on twitter': '分享到 Twitter',
    'share on facebook': '分享到 Facebook',
    'share on tumblr': '分享到 Tumblr',
    'toggle hidden column': '切换隐藏列',
    'offsite author link': '站外作者链接',
    'gamebanana discord': 'GameBanana Discord',
    'gamebanana steam': 'GameBanana Steam',
    'gamebanana bluesky': 'GameBanana Bluesky',
    'gamebanana twitter': 'GameBanana Twitter',
    'gamebanana youtube': 'GameBanana YouTube',
    'gamebanana facebook': 'GameBanana Facebook',
    'toggle navigation': '切换导航',
    'close': '关闭',
    'search': '搜索',
  };

  /* ==========================================================================
   * 6. 引擎
   * ========================================================================== */

  const ENABLED_KEY = 'gbzh.enabled';

  const state = {
    enabled: readEnabled(),
    translatedNodes: new WeakMap(),
    observedRoots: new WeakSet(),
  };

  const errors = [];
  function guard(fn) {
    try { fn(); } catch (e) {
      if (errors.length < 5) errors.push(String((e && e.message) || e));
    }
  }

  function readEnabled() {
    try { return localStorage.getItem(ENABLED_KEY) !== '0'; } catch { return true; }
  }
  function writeEnabled(v) {
    try { localStorage.setItem(ENABLED_KEY, v ? '1' : '0'); } catch { /* 忽略 */ }
  }

  function isExcluded(node) {
    let el = node.parentElement;
    while (el) {
      if (el.matches && el.matches(EXCLUDE_SEL)) return true;
      el = el.parentElement || (el.getRootNode && el.getRootNode().host) || null;
    }
    return false;
  }

  function lookupScoped(node, text) {
    const key = text.toLowerCase();
    const parent = node.parentElement;
    if (!parent) return null;
    for (const s of SCOPED) {
      if (!Object.prototype.hasOwnProperty.call(s.map, key)) continue;
      if (parent.closest(s.sel)) return s.map[key];
    }
    return null;
  }

  function translateText(text, node) {
    if (node) {
      const scoped = lookupScoped(node, text);
      if (scoped != null) return scoped;
    }

    const key = text.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(DICT, key)) return DICT[key];

    for (const rule of RULES) {
      const m = text.match(rule.re);
      if (!m) continue;
      const out = typeof rule.to === 'function' ? rule.to(m) : text.replace(rule.re, rule.to);
      if (out != null) return out;
    }
    return null;
  }

  function handleTextNode(node) {
    if (node.nodeType !== 3) return;
    const parent = node.parentElement;
    if (parent && parent.tagName === 'TITLE') return;
    const raw = node.nodeValue;
    if (!raw || raw.length > 200) return;
    const hasLetter = /[A-Za-z]/.test(raw);
    if (!hasLetter && raw.trim().length > 2) return;

    const prev = state.translatedNodes.get(node);
    if (prev && raw === prev.out) return;

    const core = collapse(raw);
    if (!core) return;
    if (isExcluded(node)) return;

    const t = hasLetter ? translateText(core, node) : lookupScoped(node, core);
    if (t == null || t === core) return;

    const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    node.nodeValue = m[1] + t + m[3];
    state.translatedNodes.set(node, { src: raw, out: node.nodeValue });
  }

  function handleAttributes(el) {
    if (!el.getAttribute) return;
    if (el.matches && el.matches(ATTR_EXCLUDE_SEL)) return;
    if (isExcluded(el)) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v) continue;
      const core = collapse(v);
      if (!core || !/[A-Za-z]{2}/.test(core)) continue;
      let t = ATTR_DICT[core.toLowerCase()];
      if (t == null) t = translateText(core, el);
      if (t == null || t === core) continue;
      el.setAttribute(a, t);
    }
    if (el.tagName === 'INPUT' && /^(submit|button)$/i.test(el.type || '')) {
      const v = el.value;
      if (v && /[A-Za-z]/.test(v)) {
        const t = translateText(collapse(v), el);
        if (t && t !== v) el.value = t;
      }
    }
  }

  function processSubtree(root) {
    if (!state.enabled) return;
    if (root.nodeType === 3) { handleTextNode(root); return; }
    if (!root.querySelectorAll && !root.childNodes) return;

    const shadowRoots = [];
    if (root.nodeType === 1) {
      handleAttributes(root);
      if (root.shadowRoot) shadowRoots.push(root.shadowRoot);
    }

    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(n) {
          if (n.nodeType === 3) {
            const p = n.parentElement;
            if (!p || SKIP_TAGS.has(p.nodeName)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
          if (SKIP_TAGS.has(n.nodeName)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      },
    );

    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 3) { guard(() => handleTextNode(n)); continue; }
      if (n.hasAttribute('placeholder') || n.hasAttribute('title') || n.hasAttribute('aria-label')
          || n.tagName === 'INPUT') {
        guard(() => handleAttributes(n));
      }
      if (n.shadowRoot) shadowRoots.push(n.shadowRoot);
    }

    for (const sr of shadowRoots) {
      observeRoot(sr);
      processSubtree(sr);
    }
  }

  function observeRoot(root) {
    if (state.observedRoots.has(root)) return;
    state.observedRoots.add(root);
    new MutationObserver(onMutations).observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
  }

  function onMutations(records) {
    if (!state.enabled) return;
    for (const rec of records) {
      if (rec.type === 'characterData') {
        guard(() => handleTextNode(rec.target));
      } else if (rec.type === 'attributes') {
        guard(() => handleAttributes(rec.target));
      } else {
        for (const node of rec.addedNodes) {
          if (node.nodeType === 3) guard(() => handleTextNode(node));
          else if (node.nodeType === 1) guard(() => processSubtree(node));
        }
      }
    }
  }

  /* 页面标题 */
  const TITLE_PAIRS = [
    [/\[SENSITIVE CONTENT\]/gi, '[敏感内容]'],
    [/mods, tutorials & community/gi, '模组、教程与社区'],
    [/\bmods\b/gi, '模组'],
    [/\btutorials\b/gi, '教程'],
    [/\bcollections\b/gi, '合集'],
    [/\bmembers\b/gi, '成员'],
    [/\bblogs\b/gi, '博客'],
    [/\brequests\b/gi, '请求'],
    [/\bsearch\b/gi, '搜索'],
    [/\bcommunity\b/gi, '社区'],
  ];

  function translateTitle() {
    if (!state.enabled) return;
    const t = document.title;
    if (!t || !/[A-Za-z]/.test(t)) return;
    const BRAND = '@@GBANDANA@@';
    let out = t.replace(/GameBanana/g, BRAND);
    for (const [re, rep] of TITLE_PAIRS) out = out.replace(re, rep);
    out = out.split(BRAND).join('GameBanana');
    if (out !== t) document.title = out;
  }

  function report() {
    const out = [];
    const walk = (root, path) => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        if (n.nodeType === 1) {
          if (n.shadowRoot) walk(n.shadowRoot, path + ' >> ' + n.tagName.toLowerCase());
          continue;
        }
        const raw = n.nodeValue;
        if (!raw || !/[A-Za-z]{2}/.test(raw)) continue;
        if (/[\u4e00-\u9fff]/.test(raw)) continue;
        const t = collapse(raw);
        if (!t || t.length > 70) continue;
        if (state.translatedNodes.get(n)) continue;
        if (isExcluded(n)) continue;
        if (DICT[t.toLowerCase()]) continue;
        const chain = [];
        let el = n.parentElement;
        for (let i = 0; i < 4 && el; i++, el = el.parentElement) {
          chain.push(el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
        }
        out.push({ t, p: path + ' > ' + chain.join(' < ') });
      }
    };
    walk(document.body, 'body');
    return out;
  }

  function hookShadowRoots() {
    const proto = Element.prototype;
    const orig = proto.attachShadow;
    if (!orig || orig.__gbzhPatched) return;
    const patched = function (init) {
      const sr = orig.call(this, init);
      try {
        observeRoot(sr);
        processSubtree(sr);
      } catch { /* 忽略 */ }
      return sr;
    };
    patched.__gbzhPatched = true;
    proto.attachShadow = patched;
  }

  /* ==========================================================================
   * 7. 启动
   * ========================================================================== */

  function run() {
    try {
      observeRoot(document.documentElement);
      hookShadowRoots();
      if (document.body) processSubtree(document.body);
      if (document.head) {
        new MutationObserver(() => translateTitle())
          .observe(document.head, { childList: true, subtree: true, characterData: true });
      }
      translateTitle();
    } catch (e) {
      console.warn('[GameBanana 汉化] 初始化失败：', e);
    }
  }

  function registerMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return;
    GM_registerMenuCommand(state.enabled ? '暂时显示英文原文' : '切换为中文界面', () => {
      state.enabled = !state.enabled;
      writeEnabled(state.enabled);
      location.reload();
    });
  }

  registerMenu();
  try {
    window.__gbzhReport = report;
    window.__gbzhErrors = errors;
  } catch { /* 忽略 */ }

  if (document.body) {
    run();
  } else {
    const boot = new MutationObserver(() => {
      if (!document.body) return;
      boot.disconnect();
      run();
    });
    boot.observe(document, { childList: true, subtree: true });
  }
})();
