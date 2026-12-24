# 系统架构

本文维护工程设计基线，实际实施状态见开发计划。产品规则见 [PRD](product-requirements.md)，授权和隐私约束见 [双身份安全](identity-security.md)。下列数据表、API 与流程在对应阶段实施为代码、数据库迁移和测试。

## 1. 技术基线

| 层 | 推荐方案 | 职责 |
| --- | --- | --- |
| Web | Next.js App Router、React、TypeScript | 响应式路由、页面渲染、表单和身份提示；简繁界面资源按语言维护，保留题录和用户内容的原文 |
| 认证 | Better Auth 与 Prisma 事务适配器 | 服务端管理会话，提供注册、登录、退出和恢复所需能力；本地采用邮箱密码注册，SMTP 配置后启用邮箱验证和密码恢复 |
| 应用和 API | TypeScript 模块化单体与资源型 JSON API | 稳定的公开数据契约、统一身份解析与授权；页面和 API 复用业务服务 |
| 持久化 | PostgreSQL、Prisma 与版本化 SQL 迁移 | 外键、唯一性、事务和索引；需要的数据库特性可由迁移直接定义 |
| 后台作业 | 同代码库的持久化任务处理器 | 根据数据库中的事件记录处理通知、缓存刷新和可重试任务 |
| 搜索 | 首版基于 PostgreSQL 的受控查询和索引 | DOI 精确匹配，按资源类型检索；简繁与英文检索能力使用真实测试语料验证 |
| 图片 | 本地 PostgreSQL 二进制对象与应用层访问控制，预留正式对象存储迁移 | `MediaAsset` 记录归属、审核状态和可见性；受保护资源通过授权入口交付 |

代码按认证与身份、社区、论文与认领、讨论与通知、群组、搜索、审核模块组织。会话和权限由服务端入口解析。模块内的业务服务控制事务、状态迁移和访问权限，返回适用于访问上下文的字段。Web 服务端渲染可直接调用这些服务，浏览器写入和未来客户端使用相同契约。阶段 1 固定依赖版本和工具链，验证所选认证方案和运行时的组合。

```mermaid
flowchart LR
    Web["响应式 Web"] --> Entry["页面与 API 入口"]
    Future["未来 PWA 和移动客户端"] --> Entry
    Entry --> Access["会话、当前身份和授权校验"]
    Access --> Services["身份、社区、论文、群组、消息和审核服务"]
    Services --> DB[("PostgreSQL")]
    Services --> Store["对象存储"]
    Services --> Adapter["学术元数据适配层"]
    Adapter --> Sources["Crossref、OpenAlex、可选 ORCID"]
    DB --> Worker["持久化任务处理器"]
    Worker --> DB
```

本地采用 Node.js 24、Next.js 16 和 Prisma 7，精确版本以 npm 锁文件为准。项目内 PostgreSQL 进程仅监听回环地址；测试使用独立空库。使用 Better Auth 存储密码哈希和会话，写入请求校验同源，验证邮件和恢复邮件通过可配置 SMTP 发送。私有认证响应禁止共享缓存。正式邮件交付仍待验证。

## 2. 账号、身份与社交数据

```mermaid
erDiagram
    ACCOUNT ||--|{ IDENTITY : owns
    ACCOUNT ||--o{ SESSION : authenticates
    ACCOUNT ||--o{ ACCOUNT_SECURITY_MESSAGE : receives
    IDENTITY ||--o| ACADEMIC_PROFILE : has
    IDENTITY ||--o| COMMUNITY_PROFILE : has
    IDENTITY ||--o{ IDENTITY_VERIFICATION : requests
    IDENTITY ||--o{ POST : authors
    IDENTITY ||--o{ POST_COMMENT : authors
    POST ||--o{ POST_COMMENT : contains
    IDENTITY ||--o{ FOLLOW : follows_from
    IDENTITY ||--o{ FOLLOW : follows_to
    IDENTITY ||--o{ REACTION : reacts
    IDENTITY ||--o{ BOOKMARK : saves
    IDENTITY ||--o{ NOTIFICATION : receives
    IDENTITY ||--o{ DIRECT_MESSAGE : sends
    IDENTITY ||--o{ DIRECT_MESSAGE : receives
    IDENTITY ||--o| MEDIA_ASSET : avatar
    POST ||--o| MEDIA_ASSET : image
```

- `Account` 保存认证和恢复所需的私有属性。注册通过数据库触发器在同一事务中建立账号及学术、社区两个身份槽位，成功后才能签发会话。数据库限制 `Identity.kind` 取两类值并对 `(account_id, kind)` 整体唯一。恰有两种身份，以及资料类型与身份类型匹配，由创建事务、受控写入和集成测试共同保证。
- `Identity` 使用互不派生的公开标识。填写公开名称前，资料无法通过公开 API 或主页访问。`AcademicProfile`、`CommunityProfile` 分别与对应身份一对一，可按资料填写进度建立。`IdentityVerification` 记录身份或机构核验，作者资格由逐篇 `PaperClaim` 决定。
- `Post`、`PostComment` 保存不可由普通写路径变更的作者身份。帖子可选引用 `Paper` 并保存内容类型。问答状态由可见回答和提问者合法操作驱动。按身份、可见性和时间索引主页与信息流。`Follow` 的发起、目标均为身份，并对该组合唯一；反向查询提供粉丝列表。
- `Reaction` 和 `Bookmark` 按身份与目标约束唯一性，点赞另外包含互动类型。实现时采用有外键的目标关系。首版为一对一文字私信，按消息参与身份读取和发送；会话从持久私信查询派生。每个发送身份有短期发送上限。身份通知与 `AccountSecurityMessage` 分开存储和授权。

社区附件从 JPG、PNG 或 WebP 重新编码为有限大小的 WebP，剥离原始元数据。首版将附件和帖子写在同一 PostgreSQL 事务内，降低本地部署依赖。头像与社区附件使用同一转码策略。媒体仅归属一个帖子或身份；读取时再次核对帖子或资料可见性，撤回即时生效。生产对象存储供应商与数据落地范围仍待确认。最新按发布时间排序，关注流按当前身份单独过滤。推荐流在稳定的时间分页内按当前身份兴趣排序，并补充相关公开候选，详见 [发现页个性化推荐](discovery-recommendations.md)。动态、收藏、帖子和论文讨论、群帖、私信与通知都在可见范围内按时间和 ID 处理翻页。评论直达及跨页父评论链接限制在已获准读取的同一主题内。父评论在本页时保留嵌套，在其他页时只为可见父评论返回链接。

蓝白本地预览的公开资料读取每个身份保存的封面和随机众音号，公开主页按身份搜索帖子和已核验成果。点赞和收藏使用带身份外键的记录。浏览记录独立于推荐采集，按身份保存最近 60 天的帖子和论文访问。已关闭个性化推荐的身份仍可查看其浏览记录。

## 3. 论文、署名、认领、讨论和通知

```mermaid
erDiagram
    PAPER ||--o{ PAPER_AUTHOR : lists
    PAPER ||--o{ PAPER_CLAIM : receives
    PAPER_AUTHOR o|--o{ PAPER_CLAIM : references
    IDENTITY ||--o{ PAPER_CLAIM : requests
    PAPER ||--o{ PAPER_COMMENT : contains
    PAPER_COMMENT o|--o{ PAPER_COMMENT : parents
    IDENTITY ||--o{ PAPER_COMMENT : writes
    PAPER o|--o{ POST : references
    PAPER_COMMENT ||--o{ NOTIFICATION : triggers
    IDENTITY ||--o{ NOTIFICATION : receives
    PAPER ||--o{ NOTIFICATION_PREFERENCE : groups
    IDENTITY ||--o{ NOTIFICATION_PREFERENCE : configures
```

### 论文与认领

- `Paper` 保存规范化 DOI、题录、来源、来源标识和获取时间。规范化入口统一处理 DOI 原始文本与受支持的解析链接，合法输入映射到统一索引键。非空 `doi_normalized` 有数据库唯一约束，外部导入和用户触发写入复用同一幂等更新路径，并发冲突后返回已存在记录。无 DOI 可使用可信的来源记录标识避免重复导入，跨来源合并需证据并保留来源记录。
- `PaperAuthor` 保存从题录取得的作者姓名和署名顺序。对外题录不根据姓名直接推断平台身份。`PaperClaim` 绑定学术身份和论文，可引用具体署名；引用时验证同属该论文。当前认领记录按论文和申请身份唯一，状态及每次状态迁移的证据与审计分开保存。
- 申请为待审。MVP 由独立 VERIFY 权限的审核员人工审查来源署名与提交证据。论文和资料核验队列都排除审核员同账号的申请，写入独立校验该规则并留痕。每个署名最多一个通过认领，改名会使相关待审或已核验资格失效。正式证据标准与供应商仍待确认。认证标识基于当前有效认领和对应论文计算，撤销后主页、标识与通知投递资格同步收敛，历史评论保留原作者。
- 核验后台默认进入待审核列表，可切换已通过、已驳回和已撤销。两类记录独立按申请时间和 ID 续页，按当前状态显示可执行操作。终态记录只读。这是当前申请状态视图，同一申请重新提交时的变更沿用既有记录，历史决定保存在审计中。`GET /api/v1/staff/verification` 可指定 `status`、`claimsBefore` 或 `verificationsBefore`，省略状态时兼容既有响应。各视图共用角色检查和账号回避，响应不包含账号映射。
- 认领审核与资料编辑对学术身份使用 `FOR NO KEY UPDATE`，继续串行化资料与资格变更，允许论文评论的通知写入验证收件身份外键。核验决定与论文评论仍按同一论文锁串行化。
- 学术主页的已核验论文每页 12 项，动态与论文各自保留翻页位置。公开成果 API 保留每页 50 项的论文数组，通过 `Link: rel="next"` 给出下一页。两者都按论文原有发表日期与 ID 排序，并在每次读取时过滤非通过认领。
- 普通页面和根布局使用同一套通用故障提示，根据已存的界面语言偏好提供简体或繁体提示。手动重新载入会重新请求当前地址，网页不渲染数据库异常内容。

### 评论与通知事务

- `PaperComment` 始终持有论文和作者身份，一级评论的 `parent_id` 为空。回复用同论文约束绑定父评论，创建后作者、论文、父节点固定。评论链接带可定位的评论标识，访问时核对论文和目标评论的可见性。
- 评论及对应的通知任务在同一个事务写入。首版在 `Notification` 持久行中记录事件、收件身份、投递结果与已读状态；评论与通知之间的事件引用为逻辑关系。一级评论以当时有效认领和通知设置生成收件身份任务，每个身份一条。直接回复独立生成面向父评论作者的回复任务。写入操作使用业务幂等键或同等机制保护网络重试。
- 通知意图与收件人选择在一致的事务视图内完成。任务处理器投递前复核作者认领、静音与内容可见性等当前约束。事件发生后才新增的作者资格不补投既往作者事件；撤销或新静音影响尚未投递项。原有提醒打开时仍需实时授权。
- 论文提醒保存评论关联。已投递提醒在收件箱、未读计数及标记入口都复查评论状态。撤回、限制或移除使提醒不可用，独立复核恢复可见性时再显示已投递的同一条提醒。迁移 012 仅关联事件及论文同时匹配的旧通知。
- 社区和群回复通知保存对应评论的外键。读取、未读数和标读共同要求评论及原帖可见，群回复还必须匹配当前有效成员资格。迁移 014 只回填可通过事件、原帖路径及群范围验证的旧关联。
- 论文汇总按当前收件箱页内的可见条目分组，显示公开题录标题和该组未读数。单条标读后回到同一分页和展开组。
- `Notification` 使用 `(eventId, recipientId, kind)` 唯一键。服务启动后的周期任务、评论提交后的后台处理以及收件箱读取均可唤醒同一投递器。作业可重试，应用内通知入库与投递状态记账在同一事务完成。汇总以接收身份为单位保持事件级去重，已读操作同样校验接收身份。外部发送渠道启用时单独验证其重试语义。
- 私信正文和收件通知在同一事务写入。网页按表单生成重试键，携带该键的发送请求按发送身份去重。私信类通知关联现有私信，收件箱和已读操作检查内容状态和接收身份。迁移 011 按事件和接收身份回填现有私信通知。撤回、内容限制或消息缺失时通知退出可见列表，复核恢复后复用原通知和原已读状态。

```mermaid
flowchart TD
    Search["检索或导入论文题录"] --> Paper["按规范化 DOI 复用论文"]
    Paper --> Claim["多名学术作者各自申请认领"]
    Claim --> Review["核验证据并更新认领状态"]
    Paper --> Read["任一身份进入统一讨论区"]
    Read --> Write["以当前身份提交评论或回复"]
    Write --> Tx["授权后在事务内创建评论"]
    Tx --> Top{"是否为一级评论"}
    Top -->|是| Authors["为每个符合设置的已核验作者建立任务"]
    Review -.->|提供当前有效认领| Authors
    Top -->|否| Reply["为被直接回复身份建立任务"]
    Authors --> Commit["一并提交评论和通知任务"]
    Reply --> Commit
    Commit --> Deliver["复核资格后去重投递到身份收件箱"]
    Deliver --> Open["授权后直达评论，继续公开讨论"]
    Open --> Write
```

## 4. 群组、内容审核与可见性

```mermaid
erDiagram
    IDENTITY ||--o{ RESEARCH_GROUP : creates
    IDENTITY ||--o{ GROUP_MEMBERSHIP : holds
    RESEARCH_GROUP ||--o{ GROUP_MEMBERSHIP : includes
    RESEARCH_GROUP ||--o{ GROUP_INVITATION : issues
    IDENTITY ||--o{ GROUP_INVITATION : receives
    RESEARCH_GROUP ||--o{ GROUP_POST : contains
    IDENTITY ||--o{ GROUP_POST : writes
    GROUP_POST ||--o{ GROUP_POST_COMMENT : contains
    IDENTITY ||--o{ GROUP_POST_COMMENT : writes
    IDENTITY ||--o{ REPORT : submits
    REPORT ||--o{ MODERATION_ACTION : prompts
    MODERATION_ACTION ||--o{ APPEAL : receives
    IDENTITY ||--o{ APPEAL : submits
    ACCOUNT ||--o{ AUDIT_LOG : acts_in_staff_context
```

- `Group`（图中的 `RESEARCH_GROUP`）按公开、申请加入、邀请制私密保存类型。创建群与创建群主成员资格在同一事务完成。`GroupMembership` 对 `(group_id, identity_id)` 唯一，记录申请、有效成员状态和角色变化。私密群邀请绑定目标身份，消费邀请与成员写入事务化。本地默认邀请七天有效，申请群访客可看群资料，讨论和公告需成员资格。群主可转交角色后退出，或在只剩群主时关闭群。
- 群服务按请求动作、群可见性、当前成员状态和群内角色授权。授权在读取帖子、成员、公告、媒体与通知目标之前执行。提交、撤销权限、管理角色、移除内容等写入与并发权限变化按事务隔离或锁定设计。
- 蓝白本地预览新增持久化群聊。消息绑定群组和发送身份，同一群组、发送身份及请求编号可以安全重试。加入群组后进入会话，定时拉取最新消息，并按游标查看更早消息。原群讨论和管理入口位于群聊信息。
- 群申请通过通知依赖当前接收身份的有效群成员资格。拒绝结果标为“入群申请未通过”，只链接仍可见的申请群公开预览。独立邀请入口仍逐条验证有效邀请和接收身份。013 将能定位原群的旧决定纳入成员校验。旧记录无法还原具体决定类型，无法再授权的旧链接不显示。
- 首版使用 `GroupPost` 及回复。后续实时 `GroupMessage` 沿用相同成员授权。群内容进入搜索、页面缓存和对象存储前服从相同可见性规则。退群或被移除后，服务重新校验后续读取和写入。
- 发现和搜索使用公开群筛选。我的群组按当前身份的有效成员关系翻页。群讨论、成员与入群申请各有游标，服务端在当前授权范围内使用游标，只有群主或群管理员能查看待审申请。
- `Report`、`ModerationAction`、`Appeal` 保存举报、处置和申诉状态，审核写操作经平台角色校验并写入 `AuditLog`；私密内容需要额外的 PRIVATE_REVIEW 授权，申诉由不同账号的审核员复核。处置和申诉在同一事务内更新内容可见性、记录和身份通知。论文作者资格、群角色和平台审核权限分开验证。
- 当事身份的举报与处置列表各自按时间和 ID 续页。新通知向举报方链接其举报，向受处置身份和申诉者链接其处置与申诉，同一身份同时为双方时优先发送处置链接。目标每次打开都重新验证当前身份，既有总览通知可使用历史翻页。
- 审核队列在报告目标已物理移除时保留该案件的理由及状态，正文标为不可用。其余待办照常读取。具备原权限的审核员仍可驳回或维持处置并写入审计，限制及恢复内容继续要求目标处于正确状态。
- 审核队列按账号回避利益相关当事人。举报人与内容作者无论使用哪个身份都不会看到对应待办，初审员也不会看到该案件的复核待办。写入事务独立复核相同限制。

```mermaid
flowchart TD
    Request["读取或写入群资源"] --> Actor["解析访问者及当前身份"]
    Actor --> Target["获取群可见性与目标资源权限"]
    Target --> IsPrivate{"是否要求成员资格"}
    IsPrivate -->|是| Member{"当前身份是否是有效成员"}
    IsPrivate -->|否| Check["校验具体动作权限"]
    Member -->|是| Check
    Member -->|否| Deny["拒绝访问"]
    Check -->|允许| Result["返回授权字段或事务写入"]
    Check -->|拒绝| Deny
```

## 5. 元数据、搜索与移动端

首版元数据适配层把 Crossref DOI 响应转换成内部记录；OpenAlex 作为后续来源。已入库 DOI 直接复用；适配器按进程合并重复查询，限制请求串行与等待队列，并处理超时、限流、格式异常及一次受控重试。请求失败时保留已存在的可信题录，返回可理解的状态。限额、缓存期限和来源冲突策略在接入时记录。ORCID 用于可选的学者标识或连接，按授权管理令牌，逐篇认领仍由平台审核。上线前重新核对来源条款、限额和实际请求策略。[Crossref REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)、[访问与限额](https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/)。

独立论文库按入库时间和 ID 排序，每页 20 条，支持标题及署名检索翻页和 DOI 单条精确查询。API 以 `Link` 响应头提供续页，保留论文数组格式。网页保留筛选词、页码及导入失败时的返回位置。

全站搜索在选中分类时，用与列表一致的匹配和公开过滤条件计算总数，通过 `X-Total-Count` 返回。综合页展示各类入口与结果预览，各类别可能重叠，因此综合页不汇总为一个数字。

搜索按资源类型调用相应可见性规则，在排名、分页、计数及生成预览前过滤结果。公开索引使用字段白名单，省略私密群资料和敏感身份关系。公开搜索建议返回少量论文、学者和群组题名及公开链接，沿用同一可见性查询。关键词输入保留原文，扩展简体和繁体查询词，库中原始内容保持原样。DOI 查询使用规范键，其他类型按授权过滤后进行大小写不敏感的关键词匹配。容量增长后根据实测评估专用索引。

全站搜索的“全部”保留各类概览。分类搜索按固定排序和次级键翻页，页面链接及 API 的 `Link` 响应头保留查询词和分类。每次查询重新应用公开可见性规则。分类页使用页码读取实时数据，相邻两次请求之间的数据变更可能改变结果所在页。

页面 URL 使用公开资源标识。身份切换、写入、收件箱和群权限经服务端会话处理。私有响应使用适合授权状态的缓存策略，禁止跨身份共用缓存。业务 API 契约可供未来 PWA 和 iOS/Android 调用。原生客户端的认证和令牌生命周期另行设计，沿用服务器端身份授权和内容可见性约束。


站点展示名集中于 `src/lib/site.ts`，运行环境可覆盖。就绪检查验证认证配置与关键迁移结构；正式邮件使用带证书验证的 TLS。生产环境、备份与外部接口的准备见 [运行与发布准备](operations.md)。

## 6. Web 设计系统与浏览器状态

[众音设计系统](design-system.md) 使用 CSS Token、系统字体、现有 Lucide 图标和浏览器原生表单及披露。服务端组件复用公开投影、当前会话和已有写入接口。账号菜单和图片预览只在客户端处理披露、对象 URL 与焦点；图片仍通过原有媒体授权端点读取，编辑器预览不替代服务端类型、尺寸及转码校验。

首页在服务端确定当前登录身份和本页可见帖子后，批量读取其点赞与收藏状态。该结果只用于当前身份的界面显示，公开帖子与搜索结果的数据形状保持原样。表单通过现有 ActionForm 写入，按服务端当前身份版本与目标权限授权。首页互动成功后刷新当前路由数据并保留位置和焦点；未启用脚本时采用原有同源表单返回。

导航使用 Link 的请求状态提示，保留路由响应状态。首轮全局加载边界曾让未授权页面在拒绝前流式送出 200，现已去除该边界。四档截图、匿名与权限拒绝证据见 [页面审计](design-audit.md)。
