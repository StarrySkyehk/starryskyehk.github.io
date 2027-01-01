# StarrySkyehk 个人网站

基于纯静态 HTML / CSS / JavaScript 构建的个人作品集网站，采用樱花粉紫与天空蓝柔和渐变毛玻璃风格（默认清爽明亮，支持右上角切换浅色 / 深色模式），零构建开销，由 GitHub Pages 直接托管。

- **自定义域名**：https://starryskye.xn--0iv.gay/（已强制 HTTPS）
- **默认域名**：https://starryskyehk.github.io/（自动跳转至自定义域名）
- **连通性自检**：https://starryskye.xn--0iv.gay/status.html

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `index.html` | 个人主页与作品集（Hero 名片、每日一言、项目筛选、技能栈、开发时间轴、联系方式） |
| `data/profile.js` | **集中配置文件**：修改昵称、简介、头像、项目、技能、时间轴与社交链接只需改此文件 |
| `assets/css/style.css` | 樱花粉紫蓝毛玻璃设计系统与浅/深色主题样式 |
| `assets/js/theme.js` | 共用主题切换、轻盈星点层与移动端导航逻辑 |
| `assets/js/main.js` | 首页数据渲染、打字机短句、分类筛选、Hitokoto 每日一言（含本地语录回退）与滚动动效 |
| `status.html` | 保留的站点状态与连通性自检工具页 |
| `404.html` | 同风格自定义 404 页面 |
| `CNAME` | GitHub Pages 自定义域名配置 |
| `.nojekyll` | 跳过 Jekyll 处理，加快发布速度 |

## 快速自定义

直接编辑 `data/profile.js`：
- **添加邮箱 / B站 / X / Telegram**：在 `socials` 数组中取消对应注释并填入真实账号即可。
- **增删项目或调整排序**：编辑 `projects` 数组，推送到 `main` 分支后约 20 秒自动上线。