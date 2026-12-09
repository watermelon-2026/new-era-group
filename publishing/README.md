# NEG 成员发布台
本目录是独立发布后台，不复用个人主页或新时代现有的弹幕 Worker、D1 或频道。官网继续由 GitHub Pages 托管。成员信息只进入 Cloudflare Access 和 Worker secret，不进源码、提交、导出 ZIP 或公开接口。

## 部署（需账户开通 R2）
1. 确认 R2 已开通后，新建私有 Standard 桶 `neg-publishing-photos`，不要启用 Public Development URL 或绑定公开域名。新建 `neg-publishing-posts` D1，运行 `schema.sql`。
2. 复制两份 wrangler example 为忽略的 local 配置，填入专用 D1 ID。管理 Worker 使用 Access 自托管应用，保护其完整生产主机名，仅允许四个指定邮箱用一次性验证码。会话设 30 天。关闭预览 URL。放行策略不要包含整个邮箱域名。
3. 按管理应用填写 `ACCESS_ISSUER` 和 `ACCESS_AUD`。用管理 Worker secret `MEMBERS_JSON` 传入邮箱到 `{id,name,role}` 的映射，李永超为 `admin`，其余为 `member`。使用稳定 ID，不把邮箱当作 ID。不要把明文邮箱保存到这些文件。
4. 部署独立公开 Worker 和管理 Worker。公开 Worker 不配置邮箱私密名单，并且以 `FEED_ONLY=1` 避免提供后台接口。未经 Access 校验、会话过期、越权或跨来源写入的请求不得改数据。
5. 先用管理员邮箱验收：手机和电脑、草稿不可见、发布和撤回、图片直接 URL 权限、单图移除、ZIP（解包核对 posts.json 与 images/）。用普通成员角色验收不能改他人帖子或导出全部。不要发送带数据的公开测试帖。
6. 在官网 `index.html` 的 meta 配置填两个已验证的 HTTPS 服务源，升级版本后才合入正式主分支。此前官网保持原状。

## 内容和迁移
- 单图最多 4 MiB；上传端会尽量转成网页尺寸。发布者应另存原片。累计 2.5 GB 时后台提醒、3 GB 站内硬上限；这不是整个账户的账单上限，其他桶和请求量仍单独计量。
- 草稿及撤回内容只对作者与管理员可见，照片即使知道 URL 也不能公开读取。彻底删除会尝试删除帖子及其独有照片，异常时图片先停止公开，待清理状态会在后台显示。
- 「导出全部」由管理员操作，ZIP 包含帖子、作者、栏目、状态、活动/发布日期与图片相对路径。浏览器可以逐个下载并打包；较大的导出请在电脑 Chrome 或 Edge 上直接保存到磁盘。底层备份也可用 D1 导出和 R2 下载。ZIP 不是弹幕备份。
