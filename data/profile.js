/**
 * StarrySkyehk 个人网站集中配置文件
 * ---------------------------------------------------------
 * 以后想修改昵称、简介、头像、打字机短句、精选项目、技能栈、
 * 经历时间轴或社交链接，只需要编辑这一个文件即可！
 */
window.SITE_PROFILE = {
  // 基本信息
  name: 'StarrySkyehk',
  handle: '@StarrySkyehk',
  role: '独立开发者 · iOS & 跨平台工具爱好者',
  domain: 'starryskye.xn--0iv.gay',
  avatar: 'https://avatars.githubusercontent.com/u/156281620?v=4',
  githubUrl: 'https://github.com/StarrySkyehk',
  location: 'Hong Kong',
  statusText: '持续折腾有趣的工具',

  // 首屏打字机轮播短句（可根据喜好随意增删）
  taglines: [
    '打造顺手、零冗余、本地优先的原生工具',
    '折腾 SwiftUI、Metal 着色器与跨平台桌面端',
    '在代码与星空之间，把奇思妙想做成小作品',
    '热爱开源移植、自动化构建与实用小插件',
  ],

  // 简短自我介绍
  bio: '热衷于用 Swift / SwiftUI、Metal、Rust 和 JavaScript 打造干净克制的效率工具与小应用。偏好纯本地处理、零多余依赖与注重细节的交互体验，也乐于将好用的开源项目移植到更多平台。',

  // 首屏数据概览（显示 3 组精简指标）
  highlights: [
    { value: '25+', label: '公开 GitHub 仓库' },
    { value: 'iOS · 桌面 · 插件', label: '主要开发方向' },
    { value: '12', label: '精选代表作品' },
  ],

  // 项目筛选分类
  categories: [
    { id: 'all', label: '全部作品' },
    { id: 'ios', label: 'iOS 原生' },
    { id: 'desktop', label: '跨平台桌面' },
    { id: 'tools', label: '工具与插件' },
    { id: 'ports', label: '移植与协作' },
  ],

  // 精选项目列表（均取自你的 GitHub 公开仓库，可随时增删调整顺序）
  // badge 可选: '原创' | '移植' | '维护'
  projects: [
    {
      name: 'CompressionStudio',
      repo: 'compression_ios',
      category: 'ios',
      badge: '原创',
      summary: '压影工坊：零第三方依赖的纯本地 iOS 硬件级图片与视频压缩工具，支持 HEVC 10-bit、目标体积压缩、EXIF/GPS 隐私擦除与分屏对比。',
      tags: ['Swift', 'SwiftUI', 'VideoToolbox', 'ImageIO'],
      url: 'https://github.com/StarrySkyehk/compression_ios',
      stars: 0,
    },
    {
      name: 'RasterScope',
      repo: 'RasterScope',
      category: 'ios',
      badge: '原创',
      summary: '基于 Metal 着色器的零插值（Nearest-Neighbor）像素级看图工具，支持最高 128× 物理像素放大、分屏插值对比、像素网格、取色器与无损导出。',
      tags: ['Swift', 'Metal', 'Shader'],
      url: 'https://github.com/StarrySkyehk/RasterScope',
      stars: 0,
    },
    {
      name: 'link-downloader-iOS',
      repo: 'link-downloader-iOS',
      category: 'ports',
      badge: '移植',
      summary: '原生 iOS SwiftUI 链接解析下载器，支持多平台视频与网盘链接解析下载，是目前获得最多 Star 的仓库。',
      tags: ['SwiftUI', 'Python', 'iOS'],
      url: 'https://github.com/StarrySkyehk/link-downloader-iOS',
      stars: 8,
    },
    {
      name: 'RAMForge',
      repo: 'RAMForge',
      category: 'ios',
      badge: '原创',
      summary: '面向 iOS / iPadOS 的内存压力测试与系统遥测工具，包含 Mach phys_footprint、Jetsam OOM 探测、Metal GPU 负载、120Hz FPS 监控与报告导出。',
      tags: ['SwiftUI', 'Mach', 'Telemetry'],
      url: 'https://github.com/StarrySkyehk/RAMForge',
      stars: 1,
    },
    {
      name: 'csvscope-ios',
      repo: 'csvscope-ios',
      category: 'ios',
      badge: '原创',
      summary: '本地优先的高性能 iOS 百万行 CSV 查看器，通过虚拟化渲染实现流畅滚动，支持快速检索与条件过滤。',
      tags: ['Swift', 'SwiftUI', 'Local-First'],
      url: 'https://github.com/StarrySkyehk/csvscope-ios',
      stars: 0,
    },
    {
      name: 'FlashGauge',
      repo: 'FlashGauge',
      category: 'ios',
      badge: '原创',
      summary: 'iOS 专业存储与外接 SSD 测速诊断工具，支持 F_NOCACHE 直读写测试、4K IOPS、SLC 缓存与 TLC/QLC 介质特征分析。',
      tags: ['SwiftUI', 'Storage', 'Benchmark'],
      url: 'https://github.com/StarrySkyehk/FlashGauge',
      stars: 0,
    },
    {
      name: 'ByteSort_ios',
      repo: 'ByteSort_ios',
      category: 'ios',
      badge: '原创',
      summary: '按文件体积排序并纯本地批量清理 iOS 相册空间的实用工具，快速定位占用容量最多的照片与视频。',
      tags: ['Swift', 'Photos', 'Utility'],
      url: 'https://github.com/StarrySkyehk/ByteSort_ios',
      stars: 0,
    },
    {
      name: 'kumone_Windows',
      repo: 'kumone_Windows',
      category: 'desktop',
      badge: '移植',
      summary: 'Kumone（雲の音）的非官方 Windows 桌面移植版，基于 Tauri 2（Rust + React）构建，轻量跨平台。',
      tags: ['Tauri 2', 'Rust', 'React'],
      url: 'https://github.com/StarrySkyehk/kumone_Windows',
      stars: 0,
    },
    {
      name: 'lx-music-mobile-ios',
      repo: 'lx-music-mobile-ios',
      category: 'ports',
      badge: '移植',
      summary: '基于 lx-music-mobile 的非官方 iOS 移植版，配合 GitHub Actions 实现自动构建未签名 IPA。',
      tags: ['TypeScript', 'GitHub Actions', 'iOS'],
      url: 'https://github.com/StarrySkyehk/lx-music-mobile-ios',
      stars: 1,
    },
    {
      name: 'antigravity-bili-scroll',
      repo: 'antigravity-bili-scroll',
      category: 'tools',
      badge: '原创',
      summary: 'Google Antigravity 刷 B 站插件：自动浏览动态、生成每日摘要、监听私信与评论，并提供 MCP 接口和 Sidecar Web 可视化控制台。',
      tags: ['JavaScript', 'MCP', 'Web UI'],
      url: 'https://github.com/StarrySkyehk/antigravity-bili-scroll',
      stars: 0,
    },
    {
      name: 'kazumi-airplay',
      repo: 'kazumi-airplay',
      category: 'tools',
      badge: '原创',
      summary: '围绕动画播放体验与着色器画质增强展开的开源工具项目，持续跟进更新与优化。',
      tags: ['GLSL', 'Shader', 'Media'],
      url: 'https://github.com/StarrySkyehk/kazumi-airplay',
      stars: 0,
    },
    {
      name: 'dsh-purge Community',
      repo: 'dsh-purge_Anigravity',
      category: 'tools',
      badge: '维护',
      summary: 'DeepSeek Harness 社区维护版，提供宿主兼容、状态诊断、提示词管理、在线更新与本机备份回滚。',
      tags: ['JavaScript', 'CLI', 'Tooling'],
      url: 'https://github.com/StarrySkyehk/dsh-purge_Anigravity',
      stars: 0,
    },
  ],

  // 技能栈分组
  skills: [
    {
      group: 'Apple & iOS 原生',
      english: 'APPLE ECOSYSTEM',
      desc: '主打本地优先、硬件加速与顺滑的原生体验。',
      items: ['Swift', 'SwiftUI', 'Metal', 'VideoToolbox', 'ImageIO', 'Mach Telemetry'],
    },
    {
      group: '前端与跨平台桌面',
      english: 'WEB & DESKTOP',
      desc: '构建轻量化界面、跨平台桌面应用与静态站点。',
      items: ['JavaScript', 'TypeScript', 'HTML / CSS', 'React', 'Tauri 2', 'Dart'],
    },
    {
      group: '系统、图形与自动化',
      english: 'SYSTEM & CI/CD',
      desc: '从底层着色器到 GitHub Actions 自动构建打包。',
      items: ['Rust', 'Python', 'GLSL', 'MCP', 'GitHub Actions', 'Git'],
    },
  ],

  // 经历 / 开发时间轴（基于 GitHub 真实公开项目整理，你可以随时改成个人经历）
  timeline: [
    {
      date: '2027.01',
      title: '个人主页与自定义域名上线',
      subtitle: 'starryskye.xn--0iv.gay',
      detail: '完成 GitHub Pages 自定义域名绑定、强制 HTTPS 配置，并上线樱花粉紫蓝毛玻璃风格的个人作品集与连通性自检页。',
    },
    {
      date: '2026.12 下旬',
      title: '跨平台移植与本地效率工具拓展',
      subtitle: 'csvscope-ios · kumone_Windows · lx-music-mobile-ios',
      detail: '发布百万行 CSV 查看器，推进 Kumone Windows 桌面移植版与 LX Music iOS 自动构建移植，同时探索 Antigravity 翻译等工具插件。',
    },
    {
      date: '2026.12 上旬',
      title: '集中打造 iOS 原生系统级工具矩阵',
      subtitle: 'CompressionStudio · RasterScope · RAMForge · FlashGauge',
      detail: '围绕音视频硬件压缩、Metal 像素级渲染、内存压力遥测、SSD 测速、相册清理及链接解析下载器发布多个开源项目。',
    },
    {
      date: '2026.10 — 2026.11',
      title: '着色器与媒体体验增强探索',
      subtitle: 'kazumi-airplay · Windows_Anime4K',
      detail: '研究 GLSL 着色器与跨端播放体验优化，开启持续开源迭代。',
    },
    {
      date: '2025.09',
      title: '开启 GitHub Actions 自动化构建',
      subtitle: 'aseprite-builder',
      detail: '开始借助 GitHub Actions 完成多平台构建流程，为后续自动打包未签名 IPA 与桌面端发布打下基础。',
    },
  ],

  // 联系方式 / 社交链接
  // 目前仅启用 GitHub；以后想加邮箱、B站、X 或 Telegram，取消对应注释并修改链接即可自动显示。
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      handle: 'github.com/StarrySkyehk',
      url: 'https://github.com/StarrySkyehk',
      icon: 'github',
    },
    /*
    {
      id: 'email',
      label: 'Email',
      handle: 'you@example.com',
      url: 'mailto:you@example.com',
      icon: 'email',
    },
    {
      id: 'bilibili',
      label: 'Bilibili',
      handle: 'B站主页',
      url: 'https://space.bilibili.com/你的UID',
      icon: 'bilibili',
    },
    {
      id: 'x',
      label: 'X / Twitter',
      handle: '@your_handle',
      url: 'https://x.com/your_handle',
      icon: 'x',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      handle: '@your_handle',
      url: 'https://t.me/your_handle',
      icon: 'telegram',
    },
    */
  ],

  // Hitokoto 每日一言请求地址与本地备用语录
  hitokoto: {
    apiUrl: 'https://v1.hitokoto.cn/?c=a&c=b&c=d&c=i&encode=json',
    fallbackQuotes: [
      { text: '保持好奇心，把每一个灵光一现做成能跑起来的小东西。', from: 'StarrySkyehk' },
      { text: '星光不问赶路人，时光不负有心人。', from: '网络' },
      { text: '简单而可靠，往往比繁复的堆砌更难得。', from: '开发札记' },
      { text: '愿你在代码与世界之间，永远留有一片属于自己的晴空。', from: 'StarrySkyehk' },
      { text: '少即是多，慢即是快，先完成再打磨。', from: '开发札记' },
    ],
  },
};
