# 新时代集团 · NEG 官网

新时代集团（New Era Group）的独立网站。四位成员来自乌海、包头、石家庄和沧州，现在都在厦门读书。厂牌成立于 **2025 年 4 月 21 日 15:53（北京时间）**。

[访问新时代集团官网](https://watermelon-2026.github.io/new-era-group/)

## 网站内容

| 页面 | 内容 |
| --- | --- |
| [首页](https://watermelon-2026.github.io/new-era-group/#home) | 一段视频、五张照片及各自的弹幕、四地赴厦的城市轨迹示意、厂牌成立计时 |
| [厂牌成员](https://watermelon-2026.github.io/new-era-group/#about) | 李永超、刘一韬、张旭宁和李妍的头像围绕厂牌标志缓慢旋转，可暂停和恢复 |
| [线下活动](https://watermelon-2026.github.io/new-era-group/#edu) | 厂牌活动栏目，目前等待首条公开记录 |
| [NEG 的羁绊](https://watermelon-2026.github.io/new-era-group/#bonds) | 四人的交集图，点击成员头像可突出对应区域 |
| [联系我们](https://watermelon-2026.github.io/new-era-group/#contact) | 厦门大学海洋环境生态学研究组地址与官网入口 |

网站支持中英文切换。移动端使用紧凑导航、固定比例的轮播画面和紧凑的弹幕操作区。城市轨迹和成员旋转响应系统的减少动态效果设置。

## 本地预览

网站由 HTML、CSS 和原生 JavaScript 构成。使用任意静态 HTTP 服务器即可预览，例如 Python 3 自带的服务器。

```bash
git clone https://github.com/watermelon-2026/new-era-group.git
cd new-era-group
python3 -m http.server 8000
```

启动后访问 [http://localhost:8000/](http://localhost:8000/)。线上弹幕服务允许官网来源，弹幕读写用已发布的网页核验。

## 文件结构

| 路径 | 用途 |
| --- | --- |
| [index.html](index.html) | 页面结构、首页内联 SVG 轨迹、成立时间、版本检查入口 |
| [styles.css](styles.css) | 布局、封面轮播、字体、成员旋转和响应式样式 |
| [app.js](app.js) | 中英文文案、导航、羁绊图交互、成立计时和动效控制 |
| [carousel.js](carousel.js) | 封面优先、视频缓冲与轮播切换、弹幕显示和匿名发送 |
| [site-version.json](site-version.json) | 线上版本号 |
| [assets/cover/](assets/cover/) | 五张 WebP 封面和红白两版厂牌标志 |
| [assets/members/](assets/members/) | 四位成员照片 |
| [assets/fonts/](assets/fonts/) | 本地字体及其许可文本 |
| [favicon.ico](favicon.ico) | 浏览器标签页图标 |

## 更新与发布

1. 页面结构和图形在 `index.html` 修改。涉及中英文的文字同步更新 `app.js` 中的 `zh` 和 `en` 条目。更新成立时间时同时检查 `<time>` 的 `datetime` 和两种语言的显示文案。
2. 更新上线内容时，把 `index.html` 的 `neg-site-version` 与 `site-version.json` 的 `version` 设为同一个更大的整数。修改 CSS、JavaScript 或图标时，更新对应引用的版本参数。若修改 `carousel.js`，也更新 `app.js` 中的导入版本。
3. GitHub Pages 从 `main` 分支的仓库根目录发布。提交后可在 [GitHub Actions](https://github.com/watermelon-2026/new-era-group/actions) 查看部署。页面在打开、重新获得焦点或恢复网络时检查版本，发现新版会重新载入并保留当前页面锚点。

### 弹幕维护

弹幕由 Cloudflare Worker 提供接口，D1 保存内容。前端从 `index.html` 的 `danmaku-api` 读取接口地址，再由 `carousel.js` 调用 `/v1/comments`。视频使用 `neg-home-06.mp4`，五张照片使用 `neg-home-01.png` 到 `neg-home-05.png`。频道和各张轮播的 `data-channel` 一一对应，时间参数为 `0`。视频封面优先加载，未缓冲好时继续轮播照片，缓冲就绪后再回到视频。

- 更新封面时，在 `styles.css` 修改对应图片路径。沿用该封面的频道即可接续原有弹幕。
- 新增轮播时，补齐封面、切换按钮和页面的 `data-channel`，并将同一频道加入 Worker 允许名单。
- 浏览器保存语言选择和弹幕显示偏好。弹幕正文随频道从服务读取，手机与电脑共用该频道的记录。

## 资源出处

- 封面和厂牌标志使用项目提供的素材。李永超的照片由本人提供。
- 刘一韬、张旭宁和李妍的照片来自厦门大学海洋环境生态学研究组的在读研究生名单。[厦门大学 CEG 在读研究生](https://ceg.xmu.edu.cn/Graduate/Graduate.htm)
- 本地字体基于得意黑、站酷快乐体和 Noto Sans SC。对应的 SIL Open Font License 1.1 文本随字体保存在 [assets/fonts/](assets/fonts/)。


### 成员图文发布台
- 只有受邀邮箱可以登录。成员管理自己的图文；管理员管理所有帖子和导出。在两个 Cloudflare 服务中分别提供公开读取和受保护的管理入口。所有写入均在服务端验证身份。成员邮箱只在 Cloudflare 私有配置保存，不提交到 GitHub。
- 新的 D1 存正文、作者、日期、草稿和图片映射；私有 R2 桶存图片。未发布内容与图片不公开。现有个人主页和新时代官网弹幕留在原有 Worker 与 D1 数据库，保持现有频道。
- 发布流程：保存草稿、预览、发布、编辑、撤回，支持移除单张照片和确认后删除。管理员导出 ZIP 包含 JSON 元数据和对应的图片文件。
- 按 [发布后台部署文档](https://github.com/watermelon-2026/new-era-group/blob/neg-member-publishing-preview/publishing/README.md) 部署、验证并填写 `index.html` 的 `neg-publishing-feed` 与 `neg-publishing-admin`。两个配置空白时，不显示未经验证的后台入口。

初次上线采用 Cloudflare 控制台手动部署，未创建默认的广权限构建令牌。管理后台的预览地址已关闭；服务只使用本项目的 R2 与 D1。

「线下活动」与「NEG 的羁绊」标题旁的成员发布入口分别传入 `?section=events` 与 `?section=bonds`，进入后固定对应栏目；直接打开发布台仍可管理两栏。

公开帖子统一左对齐、不加底色。活动日期选填，公开卡片分别标注活动日期与北京时间的发布时刻；照片点击在当前页居中打开，可以逐张查看。
