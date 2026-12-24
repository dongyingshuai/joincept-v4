# 运行与发布准备

本地预览默认绑定 `127.0.0.1:3000`。项目使用 Next.js 和 PostgreSQL，运行方需保留数据库、附件与作业的持久数据。正式上线前须取得发布授权并完成目标地区的运营评估。

## 启动与验收

在 Node.js 24 环境使用锁文件安装依赖。由运行环境注入配置，数据库迁移使用明确指向目标实例的 `DATABASE_URL`。正式实例升级前记录当前提交、迁移状态和经验证的备份。

```sh
npm ci
npm run typecheck
npm run build
npm run db:migrate
npm start
```

- `GET /api/health` 验证数据库连通。 `GET /api/ready` 还检查应用配置以及账号、通知、媒体和限流所需的数据库结构。正常返回 200，启动条件未满足时返回 503。
- 构建后可运行 `npm run test:local`、`npm run test:browser` 与 `npm run test:resilience`。这些命令使用独立回环数据库和合成账号。
- 认证入口使用 PostgreSQL 限流。HTTPS 反向代理须覆盖 `X-Academic-Client-IP` 为可信客户端地址，并禁止访问者直连应用监听端口。多层代理的来源信任和公共限流窗口在目标环境验证。
- API 内部错误记录随机请求关联号和允许的错误码。响应的 `X-Request-Id` 可用于关联事件。代理与日志平台应省略凭据、邮件链接查询参数、私有请求体和账号身份映射。

## 配置与外部接口

| 配置 | 使用方式 |
| --- | --- |
| `APP_URL` | 浏览器访问的完整站点源，包含协议与主机。HTTP 仅用于回环本地。 |
| `DATABASE_URL` | PostgreSQL 连接。生产凭据由运行环境注入。 |
| `BETTER_AUTH_SECRET` | 至少 32 字符的随机密钥。多实例使用同一密钥，轮换需验证会话影响。 |
| `ACADEMIC_SITE_NAME` | 可覆盖标题、站点导航和认证邮件的显示名，留空使用「众音」。英文名和域名仍待确认。 |
| `SMTP_URL`、`MAIL_FROM` | 验证、重发、找回密码。公开 HTTPS 需配置。远端 SMTP 使用 STARTTLS 或隐式 TLS，并校验证书。 |
| `CROSSREF_MAILTO` | 可选的 Crossref 运维联系邮箱。DOI 查询、超时和重试在服务端处理。 |

远端邮件服务联调需要获授权的发件账号，请使用环境变量或密钥管理器。 `smtp://` 配置远端 STARTTLS，`smtps://` 配置隐式 TLS。端口、发件域和投递率在目标服务验收；本地回环 SMTP 已覆盖验证、重发和改密恢复。[Nodemailer SMTP 配置](https://nodemailer.com/smtp)。

认证与最小审计由站点控制。个人资料和论文认领现阶段由独立角色人工处理。正式证明材料、核验供应商、授权和保留规则仍待确定。媒体在 PostgreSQL 中保存，`src/server/media.ts` 负责转码与授权读取。接入云对象存储时沿用所有权表和应用读取入口，确保撤权后链接失效，验证上传失败、重试、数据库回滚和备份恢复后再切换。

## 备份与恢复

`npm run test:resilience` 实测的是临时独立 PostgreSQL 冷备、恢复后重新启动、会话与内容持久化、通知补投。生产备份需在目标架构上单独验收。

数据库运维可使用与服务器版本兼容的 PostgreSQL 客户端工具。使用访问受控的 `PG*` 配置和密码文件，备份文件保存在批准的位置。下面的恢复目标应是新建的隔离数据库。

```sh
pg_dump --format=custom --file="$BACKUP_FILE" "$PGDATABASE"
createdb "$RESTORE_DATABASE"
pg_restore --exit-on-error --single-transaction --no-owner --dbname="$RESTORE_DATABASE" "$BACKUP_FILE"
```

恢复后核对迁移状态与权限，在隔离实例点检帖子、私密群、媒体与通知投递。生产策略还需确定恢复时间、可接受数据丢失窗口、留存周期和操作人员。[PostgreSQL `pg_dump`](https://www.postgresql.org/docs/current/app-pgdump.html)、[PostgreSQL `pg_restore`](https://www.postgresql.org/docs/18/app-pgrestore.html)。

## 交付边界

- 已运行的预览、邮件演练和备份演练使用回环服务。
- 生产 SMTP、云对象存储、真实身份核验和正式域名需经选型与授权。
- 目标环境需复核目标终端、反向代理、容量和恢复演练，并独立完成中国大陆及港澳台的运营合规评估。
