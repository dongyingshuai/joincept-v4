# 页面审计与视觉验收

## 改造前

基线为 `d584de1`。旧版使用现有 Chrome 端到端脚本和独立 PostgreSQL 测试库生成截图。截图中只有合成资料、帖子与题录。目录为 `.local/tmp/zhongyin-design/before`。

| 页面 | 改造前观察 | 基线截图 |
| --- | --- | --- |
| 导航和信息流 | 桌面内容密集地挤在单一大面板，首屏内容标题不突出。移动端导航挤占页面顶部。 | `academic-feed-desktop.png`、`academic-identity-header-mobile.png` |
| 论文和评论 | 题录、认领、正文和操作层级接近，长作者署名有单独展开控制。 | `academic-paper-desktop.png`、`academic-paper-mobile.png` |
| 双身份主页 | 两类主要共享同一面板结构，学术成果与社区动态的视觉区分弱。 | `academic-profile-desktop.png`、`academic-community-profile-desktop.png` |
| 科研群组 | 群属性、加入权限及群内容使用相近样式，手机较难快速区分入口。 | `academic-group-mobile.png` |

改造中所有业务写入继续走 ActionForm 或已有专用表单。基线截图文件与改造后测试记录将于验收后补齐。

## 改造后

合成数据视觉验证使用已构建的 Next.js、独立 PostgreSQL 以及本机 Chrome。附件来自仿真观测图，学者、群组、文献、私信及审核输入均为测试资料。页面和写入使用真实应用路由及数据库。

截图根目录为 `.local/zhongyin-ui-20261120`。旧版文件已保存在 `before/`，新版文件保存在 `after/`。下列 `{宽度}` 取 1440、1024、390、320。

| 页面 | 新版差异 | 截图名称 |
| --- | --- | --- |
| 导航与首页 | 桌面保留左导航与话题，手机为底栏和单行滚动话题；账户菜单与当前身份分区；卡片显示原始附件、内容类型、作者及正文摘要 | `design-feed-{宽度}.png`、`design-account-menu-1440.png` |
| 编辑器与帖子 | 发布身份明确，附件可在提交前预览，保存后在详情查看原比例图片；Escape 关闭大图并归还焦点 | `design-editor-{宽度}.png`、`design-editor-preview-1440.png`、`design-post-{宽度}.png`、`design-image-viewer-1440.png` |
| 论文库与论文讨论 | 题名、署名、题录与出处分组；选择讨论类型，标注图表或章节，查看回复层级及认证作者 | `design-papers-{宽度}.png`、`design-paper-{宽度}.png`、`design-discussion-{宽度}.png` |
| 学术与社区主页 | 学者页突出机构、研究方向和核验成果，社区页突出昵称、简介及动态。收藏由当前身份在账号菜单查看 | `design-academic-{宽度}.png`、`design-community-{宽度}.png` |
| 科研群组 | 目录卡片区分话题、加入方式和人数，群主页区分简介、公告、讨论与成员角色 | `design-groups-{宽度}.png`、`design-group-{宽度}.png` |
| 搜索、消息、设置与后台 | 搜索条件与结果进度分区，通知和私信各有入口，审核仍按队列与角色呈现 | `design-{search,inbox,conversation,settings,account,moderation,verification,cases}-{宽度}.png` |
| 状态 | 匿名首页、关注流空态、登录、导航等候、权限拒绝及繁体故障恢复 | `design-guest-390.png`、`design-empty-390.png`、`design-login-390.png`、`design-pending-1440.png`、`design-inaccessible-{宽度}.png`、`design-recovery-{390,1440}.png` |

### 调整与复核

- 首轮桌面截图中的搜索按钮文字被挤换行。调整了输入框收缩规则，按钮文案保持单行。
- 390 像素首次截图显示多行话题进入首屏的大部分空间。改为可横向滚动的一行，当前话题置于开头。
- 全局流式加载曾将若干拒绝页面提前提交为 200。改为 Link 请求反馈，保留 404 和关闭 JavaScript 时的原有表单行为。
- 首页新互动以键盘验证收藏、焦点和滚动位置。另一身份重新打开同帖时，其收藏与点赞个人状态分别计算。公开点赞数继续来自聚合数据。
- 主色对白底对比度约 6.29，辅助文字对白底约 6.35，输入描边对白底约 3.46。该核对覆盖基础色对，实际可访问性以键盘及目标设备交互补充。
- 受访参考产品中有页面只向登录用户开放或阻止静态读取，逐条限制见 [设计研究](design-research.md)。设备验证使用 macOS Chrome 视口，实体手机、Windows 和登录后的 Safari 全链路仍待复核。
