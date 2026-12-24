# 众音

众音面向中国大陆及港澳台科研人员，提供科研图文与问答、学者主页、论文认领与公开讨论，以及跨校跨学科的科研群组。内部工程标识为 `academic-platform`。

本地 MVP 已实现双身份、图文社区、论文库与作者核验、论文讨论与通知、科研群组、私信、搜索、举报和申诉。十四个 PostgreSQL 迁移及主要流程已验证，具体运行结果见 [测试与验收](docs/testing.md)。

## 项目文档

| 文档 | 用途 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 长期项目约束和每次会话的起点 |
| [产品需求](docs/product-requirements.md) | 产品规则、需求编号、MVP 范围和待确认事项 |
| [系统架构](docs/architecture.md) | 技术基线、数据模型、权限入口和关键流程 |
| [双身份安全](docs/identity-security.md) | 隔离规则、服务端授权、后台访问和安全测试 |
| [开发计划](docs/development-plan.md) | 阶段依赖、交付标准、实际进度和下一步 |
| [众音设计系统](docs/design-system.md) | 品牌主题、组件、响应式和交互规则 |
| [产品设计研究](docs/design-research.md) | 参考页面、采用的设计和依赖许可 |
| [页面审计与视觉验收](docs/design-audit.md) | 改造前后、真实截图和验证记录 |
| [测试与验收](docs/testing.md) | 用例、执行状态和可复核的验证记录 |
| [运行与发布准备](docs/operations.md) | 配置、就绪检查、备份及外部服务前置条件 |
| [自主开发状态](docs/autonomous-development-state.md) | 中断位置、真实验证和下一项执行入口 |

## 本地启动

需要 Node.js 24 和 npm。开发与测试使用 127.0.0.1。部署前须取得授权并完成独立的地区运营合规评估。

```sh
npm ci
node -e 'const fs=require("node:fs"),{randomBytes}=require("node:crypto"); fs.writeFileSync(".env", fs.readFileSync(".env.example","utf8").replace("replace-local-password",randomBytes(20).toString("hex")).replace("BETTER_AUTH_SECRET=\n","BETTER_AUTH_SECRET="+randomBytes(36).toString("hex")+"\n"),{mode:0o600, flag:"wx"})'
npm run db:local
```

首次初始化会创建 `.local/postgres/` 数据目录。已有 PostgreSQL 时可通过 `DATABASE_URL` 连接自己的开发数据库，跳过 `db:local`。在第二个终端运行：

```sh
npm run db:migrate
npm run db:generate
npm run dev
```

浏览器打开 `http://127.0.0.1:3000`。本地邮箱密码注册无需发信。配置 `SMTP_URL` 和 `MAIL_FROM` 后启用验证与恢复邮件。应用预期 URL 与浏览器地址保持一致。站点标题、导航和邮件默认使用「众音」，环境变量 `ACADEMIC_SITE_NAME` 可为单独环境覆盖显示名。`JOINCEPT` 和 `joincept.com` 仍为候选英文名与域名。

## 验证命令

```sh
npm run typecheck
npm run build
npm run test:local
npm run test:browser
npm run test:resilience
npm run test:capacity
```

这些测试命令使用已经构建的生产文件，在独立临时 PostgreSQL 与 Web 端口执行。`test:local` 按文件串行运行 HTTP 与数据库用例，单个用例仍并发验证重复请求、核验锁和撤权。`test:browser` 使用本机 Chrome 或指定的 `ACADEMIC_BROWSER_BIN`，执行桌面及 320 和 390 像素触屏视口的主要交互，以及 1440、1024、390、320 像素的页面矩阵。设置 `ACADEMIC_QA_DIR` 可将合成数据截图写入指定目录。`test:resilience` 验证增量迁移、临时实例冷备恢复、通知补投和回环 SMTP。`test:capacity` 使用合成数据校验过滤、分页和计数，并输出回环请求时延。

### 本地人工核验员

先用普通流程创建测试审核账号，再由数据库操作者执行 `npm run staff:grant -- VERIFY reviewer@example.test` 并以该账号打开「账号设置 → 核验后台」。使用独立的审核员账号处理申请。正式审核标准和实名服务需另行确定。

本地内容审核可由数据库操作者授予 `MODERATE`，在「账号设置 → 内容审核后台」访问。复核申诉使用另一审核账号。私密内容另需 `PRIVATE_REVIEW`，后台身份安全查询另需 `SECURITY` 和工单。

## 本地查看生产构建

运行 `npm run build`、`npm run db:migrate` 和 `npm start`。健康与就绪端点为 `GET /api/health` 和 `GET /api/ready`，站点默认绑定 `127.0.0.1:3000`。本地 PostgreSQL 由 `db:local` 持续运行。测试冷备仅使用临时数据目录，现有开发数据由 `.local/postgres/` 保留。

公开运营准备依赖正式 SMTP、真实学术身份与机构核验标准、生产容量和备份演练、目标终端复测，以及地区合规评估与明确发布授权。参见 [开发计划](docs/development-plan.md) 和 [验收记录](docs/testing.md)。

从开发或额度中断恢复时，先使用 [自主开发状态](docs/autonomous-development-state.md) 核对原仓库、实际提交和下一项任务。
