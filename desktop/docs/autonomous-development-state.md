# 自主开发状态

此文件用于在 Codex 对话、额度窗口与本地会话之间接续 [开发计划](development-plan.md#自主开发与断点恢复)。Git、实际代码和执行结果是验证依据。按小任务更新当前记录，历史测试及详细设计分别保留在 [测试与验收](testing.md) 和 [系统架构](architecture.md)。

## 当前断点

| 项目 | 实际状态 |
| --- | --- |
| 更新成功时间 | 2026-11-20 22:44:51 UTC+08:00 |
| 总目标 | 在现有仓库完成可用、通过测试并可持续交接的本地学术社交 MVP。持续遵守双身份、论文唯一性、独立核验和私密群规则。正式运营另有依赖及授权。 |
| 当前完成程度 | 阶段 10 本地 MVP 与阶段 11 全站设计、实现和回归均已在本机验证。目标设备及正式环境仍有独立验收条件。 |
| 工作区和分支 | `.`，`main`。开发库已应用 014。 |
| 更新前最近有效提交 | `d584de1` 为重构前基线，`c7e9499` 为研究与设计系统提交。完整实现的提交可用 `git log -1` 核对。 |
| 当前任务 | 阶段 11 已实施导航、信息流、编辑器、阅读、学术和社区主页、群组、消息、搜索、设置与审核界面。已运行生产构建、类型检查、15 项 Chrome、36 项实库、冷备、SMTP 和容量回归。预览已重启，新首页与就绪端点正常。 |
| 暂停状态 | 本次未遇到额度暂停。原本地验收已完成；当前对话的 Goal 查询为空。正式验证等待相应环境、实体设备与授权。 |

### 本轮文件及提交状态

- 新建 `src/components/search-form.tsx`、`src/app/profiles/[id]/connections/page.tsx`、本状态文件。没有删除文件或修改数据库迁移。
- 修改 `src/app/api/v1/[...resource]/route.ts`、`src/app/globals.css`、群帖、私信列表、资料和搜索页面，以及 `src/components/threads.tsx`。业务修改在 `src/server/{community,crossref,groups,messages,pagination,papers,search}.ts`。
- 修改 `scripts/test-local.mjs`、`tests/{browser.e2e,groups.test,moderation.test,pagination.test,papers.test}.mjs`、`AGENTS.md`、`docs/{development-plan,testing}.md`。以上批次已提交。
- 群组详情批次修改 `src/app/api/v1/[...resource]/route.ts`、`src/app/groups/[id]/page.tsx`、`src/components/pager.tsx`、`src/server/groups.ts`、`tests/groups.test.mjs` 和测试、计划与状态文档，已提交。
- 目录批次修改 `src/app/api/v1/[...resource]/route.ts`、`src/app/groups/page.tsx`、`src/server/groups.ts`、`src/server/search.ts`、`tests/pagination.test.mjs`、README 和计划、测试及状态文档，已提交。
- 编辑器专项修改 `tests/browser.e2e.mjs` 和测试、计划及状态文档，已提交。两个浏览器用例均通过。
- 渲染、缓存和日志专项修改 `tests/identity.test.mjs`、`scripts/test-local.mjs` 以及架构、测试、计划和状态文档，已提交。
- 治理批次修改 `src/server/moderation.ts`、`tests/browser.e2e.mjs` 和架构、测试、开发计划、状态文档。队列按相同账号利益回避规则过滤举报和申诉，已提交。
- 认领批次修改 `src/server/claims.ts`、`tests/browser.e2e.mjs` 和计划、测试、架构、状态文档。实库、浏览器和恢复均已验证并提交。
- 群组通知批次已通过实库与浏览器并提交。恢复时保存的私信文件为 `prisma/schema.prisma`、`src/app/api/ready/route.ts`、`src/server/notifications.ts`、`tests/message-history.test.mjs`、`tests/moderation.test.mjs` 和迁移 `202611200011_message_notification_visibility`。
- 私信批次另外修改 API 路由、私信页面、`src/server/{messages,moderation}.ts`、浏览器流程、冷备测试及说明文档。已提交且开发库成功应用 011，Prisma 无模式差异。
- 导航批次修改 `README.md`、顶栏布局与样式、群组目录、浏览器用例和计划、测试及状态文档，已提交。
- 容量批次新增 `scripts/test-capacity.mjs`，修改 `package.json`、`scripts/test-local.mjs`、README、计划、测试和状态文档，已提交。
- 分类搜索批次已提交为 `e93f53c`。
- 核验后台批次已提交为 `382cb24`。
- 学术成果分页已提交为 `5dde05d`。
- 案件批次已提交为 `c484e4f`。
- 审核缺失目标批次已提交为 `9a7adbe`。
- 论文库分页已提交为 `096b11a`。
- 跨页父评论批次已提交为 `31d3ed8`。
- 已送达论文提醒批次已提交为 `15758bf`，开发库已应用 012，模式核对无差异。
- 群申请结果通知批次已提交为 `4ac157a`。
- 社区与群回复通知批次已提交为 `fb9258f`。开发库已应用 014，模式无差异。
- 认领并发批次已提交为 `c28be13`。
- 汇总批次已提交为 `bf56003`。
- 混合通知容量批次已提交为 `9d173ea`。
- 搜索建议键盘批次已提交为 `1040cb8`。
- 简繁故障恢复已提交为 `3ff398c`。
- 多作者论文批次已提交为 `70e8693`。
- 分类计数已提交为 `472dd31`。
- 本地交付核对修改 `package.json`、README、计划、测试及本状态文件。该批无应用代码或数据库变更。

### 阶段 11 改动与验证

- 研究和设计规范位于 `docs/design-{research,system}.md`，已提交。界面代码位于 `src/app/` 和 `src/components/`，首页按当前身份批量读取互动状态见 `src/server/community.ts`。合成验收题录和截图逻辑见 `scripts/test-local.mjs` 与 `tests/browser.e2e.mjs`。
- 既有 14 项迁移在隔离测试库应用通过。全量验证命令和结果见 [测试记录](testing.md#2026-11-20-全站设计重构)，真实图例见 [视觉验收](design-audit.md)。仓库的既有未跟踪交接文档继续由用户持有。
- 阶段 11 的复核位置为 `.`。重新运行 `npm run build`，再通过 `ACADEMIC_QA_DIR=<本地目录> npm run test:browser` 可重生成截图。打开本地回环预览前可查询 `/api/ready`。

### 测试证据及未决事项

- `npm run typecheck`、`npm run build` 通过。`npm run test:local` 在 11 个空库迁移后 28 项通过、0 项失败。`npm run test:browser` 八项通过，并完成 Firefox 公共导航和简繁冒烟。`npm run test:resilience` 覆盖冷备后私信送达去重并通过。另验证了 010 到 011 的带数据升级。详见 [测试与验收](testing.md)。
- `npm run test:capacity` 用扩展的合成数据验证六类分页和授权。4 并发、各 40 次回环请求的 p95 为公开搜索 31.5 ms、群目录第二页 4.7 ms、私信正文 10.3 ms、会话列表 7.0 ms。
- 核验后台分页新增用例在旧构建中因续页游标缺失失败。新构建的类型检查、生产编译、11 个空库迁移及 29 项 PostgreSQL 集成测试、8 项 Chrome 用例通过。
- 学术成果针对旧构建复现缺少第 51 条的续页。修复并换用独有的合成署名后，30 项集成及 9 项 Chrome 流程通过。六类搜索容量与可见性回归通过。
- 新增案件回归在旧构建中因两个列表都缺少后续游标失败。新版已通过类型检查、生产构建、31 项实库、9 项 Chrome、SMTP 和冷备恢复。
- 新增审核回归在旧构建复现专项队列整体返回 404。新版类型检查、构建、32 项实库及 9 项 Chrome 回归通过。实库只删除一次性数据库内的合成私信。
- 独立论文库新增用例在旧构建因无下一页失败。新版类型检查、构建、33 项实库及 10 项 Chrome 回归通过。
- 跨页父评论专项在旧构建缺少入口而失败。新版通过类型、构建、33 项 PostgreSQL 和 10 项 Chrome，包含从旧通知进入回复与上一级。
- 已送达论文通知专项在旧构建复现撤回后仍有通知。新版通过类型、构建、34 项 PostgreSQL、10 项 Chrome 以及 011 到 012 回填、冷备和本地 SMTP。
- 群申请结果回归在旧构建因离群后仍收到通过结果而失败。新版通过类型、构建、13 个空库迁移、34 项 PostgreSQL、10 项 Chrome、012 到 013 增量迁移、冷备和 SMTP。回环开发库升级至 013，模式无差异，预览 `/api/ready` 正常。
- 旧构建复现社区回复撤回后对应通知仍可见。新版类型、构建、14 个空库迁移、35 项实库、10 项 Chrome、带数据升级及恢复通过。并行首轮实库的既有认领撤销偶发返回 500，独立复跑通过，需另作锁竞争验证。
- 认领并发锁在旧构建稳定复现 `55P03`。修复后类型检查、构建、36 项 PostgreSQL、10 项 Chrome 通过。已更新 014 回环预览，`/api/ready` 返回就绪，监听仍为 `127.0.0.1:3000`。
- 汇总标题回归在旧构建因缺少标题失败。新版类型、生产构建、36 项 PostgreSQL 和 10 项 Chrome 通过。
- 7,800 条混合通知下未读总数为 6,960。容量全套通过，收件箱第二页在 4 并发 40 次回环请求的 p95 为 34.3 ms。
- 搜索建议旧构建方向键无法变更焦点。新版类型、生产构建、36 项 PostgreSQL、11 项 Chrome 通过。
- 旧版繁体错误验收失败。修复后类型、生产构建、36 项实库及 12 项 Chrome 通过，包含普通页面和顶层错误从原地址恢复。
- 旧构建缺少完整署名入口。新版类型、生产构建、36 项 PostgreSQL 和 13 项 Chrome 通过，包含实际选择第 60 位署名认领。
- 分类搜索旧构建缺少总数，新版类型、生产构建、36 项 PostgreSQL、13 项 Chrome、容量及恢复通过。单独测量时，公开动态分类含总数的 p95 为 8.3 ms。
- 串行版实库 36 项通过。最终构建 `/api/ready` 返回就绪，监听 `127.0.0.1:3000`，本机 Safari 无痕窗口已验证简繁、DOI 检索、署名和公开讨论跳转。
- 生产 SMTP、真实身份核验政策或服务、云存储、英文名和域名、生产容量、地区运营合规与公开授权待定。Windows、实体手机和 Safari 登录后全链路尚无完整验收。pg 8 适配器仍提示未来停用查询排队，升级前须复查。无 DOI 归并、丰富来源和群资料使用场景按既有产品范围继续保留。

### 下一项操作与依赖

1. 有后续变更时先比对 [设计系统](design-system.md) 和 [四档视觉证据](design-audit.md)，对受影响的页面和身份授权运行最小回归。
2. 获得目标终端后，在 Safari、Windows 与实体手机上复测登录后的发布、身份切换、论文讨论、群组和通知。获得正式服务后沿用 [验收矩阵](testing.md) 和 [运行手册](operations.md)。预览保留 `127.0.0.1:3000` 回环监听。
3. 新增获授权范围时，先核对当前分支、源码和验收记录，再建立对应任务和最小回归。

## 恢复机制及实际状态

- 原 Codex 对话曾创建原生 Goal。本次重构在当前对话两次查询均返回空值，阶段 11 使用仓库断点继续。项目保留原有运行记录。额度恢复后的自动唤醒仍无本项目的可验证证据。[OpenAI Goals](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex)。
- 桌面端具备定时任务及局部工作区调度能力。本项目未启用每小时运行的独立写入任务。官方定时任务支持的事件清单未列出额度恢复事件。[OpenAI 定时任务](https://learn.chatgpt.com/docs/automations?surface=app)。
- 如果正常额度恢复后 Goal 仍暂停，在原对话执行 `/goal resume`。如果已自行接续，保留当前执行者。新会话先检查原对话或本地工作进程；已有写入者或正在进行的 Git 操作时仅检查。单线程原生续跑由客户端串行调度。若未来接入独立自动执行器，需要在同一工作区使用跨进程互斥，争锁失败或无法确知现有执行者状态时跳过该次执行。

## 恢复清单

在原工作区从只读命令开始。保留已修改文件、索引和迁移记录。

```sh
cd '.'
git status --porcelain=v2 --branch
git log -6 --oneline --decorate
git diff --stat
git diff --cached --stat
git ls-files --others --exclude-standard
git reflog -5 --date=iso
```

1. 读取 [AGENTS.md](../AGENTS.md)、[README](../README.md)、[PRD](product-requirements.md)、[开发计划](development-plan.md)、[架构](architecture.md)、[双身份安全](identity-security.md)、[测试](testing.md) 和本文件。
2. 查看相关实际代码及必要的完整 `git diff` 和 `git diff --cached`，判断中断位于修改、迁移、测试、修复、提交或阶段交接。确认是否有在途任务。若上一批做过迁移，核对实际实例和迁移状态，按证据决定是否继续。
3. 从现有成果继续，按受影响范围执行 `npm run typecheck`、`npm run build` 和相应的 `npm run test:local`、`npm run test:browser` 或 `npm run test:resilience`。固定命令是否重跑由修改范围和已有证据决定。终止的测试不计通过。
4. 执行当前优先任务，保存代码和真实证据。分别记录未验证改动与已验证待提交改动，检查 `git diff --check`，提交已经验证的小批次，再查 `git status` 和 `git log`，更新断点与下一项操作。
5. 额度中断时尽可能记录暂停时间、原因、Git 和测试状态。遇到硬中断则保留上次状态，恢复时重新核实。按正常额度窗口等待，避免重复启动或绕过限制。仅在约定范围内所有可独立交付成果均已验证后结束目标。

## 2026-11-23 发现页个性化推荐

本地开发分支 `codex/joincept-home-pilot-b`。实现发现页兴趣排序、相关帖子与论文及用户推荐、论文收藏、独立于账号的身份推荐偏好。迁移 015 仅在隔离数据库验证。类型检查、生产构建、37 项 PostgreSQL 集成测试与 16 项 Chrome 流程通过。设计依据和验收证据见 [发现页个性化推荐](discovery-recommendations.md)。
