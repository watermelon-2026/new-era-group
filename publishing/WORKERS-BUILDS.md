# Workers Builds 部署
本分支只供部署，切勿把官网主分支配成发布台。两个 Worker 都从此分支构建，Root directory 设为 `publishing`。不要将任何成员邮箱或 token 填到 GitHub。

| Worker name | Build command | Deploy command |
|---|---|---|
| neg-publishing-feed | `node configure-cloudflare-build.mjs feed` | `npx --yes wrangler@4.172.1 deploy --config wrangler.feed.local.jsonc` |
| neg-publishing-admin | `node configure-cloudflare-build.mjs admin` | `npx --yes wrangler@4.172.1 deploy --config wrangler.admin.local.jsonc` |

两个 Worker 都需要在各自 Cloudflare 的 **Build variables** 里设置 `NEG_D1_ID`（`neg-publishing-posts` 数据库 ID）。管理员 Worker 另外需要 `NEG_ACCESS_ISSUER`（Access 团队地址）和 `NEG_ACCESS_AUD`（仅发布台应用的 AUD）。不要把构建变量误设成运行时变量。

管理员 Worker 运行时还有一个单独的 Secret `MEMBERS_JSON`，在 Worker Settings > Variables and Secrets 中设置，不得放到构建日志或仓库。应用在缺少该 secret 时不会放行后台请求。管理域名仅放行四位指定成员，测试后再链接到官网。请勿更改全账户 Access 开关或已有弹幕 Worker。
