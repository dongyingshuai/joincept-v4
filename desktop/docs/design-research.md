# 产品设计研究

记录于 2026-11-20。调研采用公开页面、官方产品资料和公开仓库，登录后的交互未获得验证。众音独立实现组件、样式和文案。第三方品牌素材、源代码和试用账号均未纳入实现。

## 商业产品

| 产品与来源 | 观察 | 用于众音 |
| --- | --- | --- |
| [小红书公开入口](https://www.xiaohongshu.com/)、[公开笔记](https://www.rednote.com/explore/6a109741000000000702a7bc)、[官方产品介绍](https://brandad.rednote.com/activity/brandad_page) | 入口和笔记在当前实访跳转登录；搜索索引显示笔记结构，官方展示发现、笔记和社交场景。发布编辑器、关注收藏与移动端微交互无法实访。 | 话题筛选、真实图片优先展示、可快速扫读的标题和互动入口。论文长题名与纯文字帖需要稳定的阅读顺序，避免依赖固定封面或瀑布流高度。 |
| [ResearchGate 学者目录](https://www.researchgate.net/directory/profiles)、[公开学者入口](https://www.researchgate.net/profile/Yoshua-Bengio)、[官方主页指南](https://help.researchgate.net/profile/what-is-my-profile)、[关注指南](https://help.researchgate.net/getting-started/following-researchers) | 学者入口回退目录，目录区分公开资料和隐私设置。官方指南区分简介、研究成果、研究指标和公开关系，并介绍关注与动态。账号内提交、问答和关注动作未实测。 | 社区与学术两类主页分别组织内容。机构和方向在学术标题区，核验过的成果优先于公开活动。现有身份隔离优先，社交导航以具体公开身份为单位。 |
| [Google Scholar 作者档案说明](https://scholar.google.com/intl/en/scholar/citations.html) | 官方说明包含机构、研究方向、文章标题排序与姓名误配问题。直接访问公开档案返回限流。 | 论文题名、署名、期刊、日期各自稳定呈现。署名与众音作者资格单独表达。引用排行和引用数量不参与此次设计。 |
| [PubPeer FAQ](https://pubpeer.com/faq)、[新版实例](https://pubpeer.com/announcements/1) | 静态读取部分页面只返回外壳，官方 FAQ 与索引可确认 DOI 检索、可公开核查的证据、图表引用和作者回复。 | DOI、原文和题录独立提供，已核验作者标识限对应论文。评论永久链接、讨论类型、图表或章节文本和回复分层显示。避免使用争议排行或流行度评估论文。 |

## 开源社区

| 制品 | 设计观察 | 许可证与采用范围 |
| --- | --- | --- |
| [Discourse 源码](https://github.com/discourse/discourse)、[官方讨论列表](https://meta.discourse.org/latest) | 列表并列标题、分类、回复与活动时间，长讨论可回到指定位置。众音用链接和层级保留讨论上下文。 | [GPL-2.0 系列](https://github.com/discourse/discourse/blob/main/LICENSE.txt)，仅设计参考。 |
| [Lemmy 源码](https://github.com/LemmyNet/lemmy)、[Lemmy.World](https://lemmy.world/) | 社区与发布时间跟随每条内容，切换列表时保留发现方向。众音群组和信息流保留资源入口。 | [AGPL-3.0](https://github.com/LemmyNet/lemmy/blob/main/LICENSE)，仅设计参考。 |
| [Flarum 源码](https://github.com/flarum/framework)、[官方讨论社区](https://discuss.flarum.org/) | 讨论标题主导，分类和参与量弱化，适合窄屏扫描。 | [MIT](https://github.com/flarum/framework/blob/2.x/LICENSE.md)，仅设计参考。 |
| [Mastodon 源码](https://github.com/mastodon/mastodon)、[时间线与社交行为说明](https://docs.joinmastodon.org/user/network/) | 官方实例探索页的静态读取仅返回外壳。指导内容明确首页关注流、动态及互动行为。众音显示独立的关注流。 | [AGPL-3.0](https://github.com/mastodon/mastodon/blob/main/LICENSE)，仅设计参考。 |
| [Misskey 源码](https://github.com/misskey-dev/misskey)、[官方功能说明](https://misskey-hub.net/en/docs/for-users/features/) | 笔记、反应和自定布局表达社区感。众音采用紧凑互动入口，保留固定导航以降低学习成本。 | [AGPL-3.0](https://github.com/misskey-dev/misskey/blob/develop/LICENSE)，仅设计参考。 |
| [NodeBB 源码](https://github.com/NodeBB/NodeBB)、[官网](https://nodebb.org/) | 官网展示移动论坛、实时更新和社区管理，公开论坛本次读取返回 403。众音将通知、私信与待处理事项作为清晰的站内入口。 | [GPL-3.0](https://github.com/NodeBB/NodeBB/blob/master/LICENSE)，仅设计参考。 |

## Web 基础能力

| 方案 | 结论 |
| --- | --- |
| [shadcn/ui](https://ui.shadcn.com/docs) · [MIT](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md) | 组件按源码分发，适用于按需采用。现有表单、主题和搜索无需迁移。 |
| [Radix Primitives](https://www.radix-ui.com/primitives/docs/overview/introduction) · [MIT](https://github.com/radix-ui/primitives/blob/main/LICENSE) | 可作为复杂菜单或弹窗的键盘及焦点基础。当前简单披露使用原生语义。 |
| [Tailwind CSS](https://tailwindcss.com/docs/theme) · [MIT](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE) | CSS 主题变量的组织值得采用，项目现有 CSS 可提供同等令牌能力。 |
| [Lucide](https://lucide.dev/guide/) · [ISC 与 Feather MIT](https://github.com/lucide-icons/lucide/blob/main/LICENSE) | 延用锁文件中的 `lucide-react`，统一图标尺寸与语义。此轮未新增 UI 依赖。 |
