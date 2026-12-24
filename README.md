# 众音 Joincept V4

面向科研人员的学术交流平台。本仓库保存 V4 电脑端和手机端的独立预览源码、数据库迁移、测试、设计记录与预览素材。

| 版本 | 源码 | 本机预览入口 |
| --- | --- | --- |
| 电脑端 | [desktop](desktop/) | [发现页](http://127.0.0.1:3113/?layout=board-grid&lang=zh-Hans) |
| 手机端 | [mobile](mobile/) | [手机预览页](http://127.0.0.1:3114/mobile-preview.html) |

## 在 Mac 上启动

准备 Node.js 24 和 npm。把仓库放在路径较短且可写的目录下。进入仓库根目录，运行以下命令。

```sh
node preview.mjs
```

首次启动需要联网下载依赖、生成 Prisma 客户端并构建两个版本。看到两条 `preview ready` 消息后，在同一台电脑打开上表中的链接。预览运行时请保持终端打开，按 **Control + C** 退出。

- 仅查看一端时可运行 `node preview.mjs desktop` 或 `node preview.mjs mobile`。
- 若原预览占用了端口，可运行 `DESKTOP_PORT=3213 MOBILE_PORT=3214 node preview.mjs`，使用终端显示的新地址。
- 修改 Next.js 源码后可运行 `REBUILD=1 node preview.mjs`。若依赖锁文件已更新，先在对应子目录重新执行 `npm ci`。
- 如遇 PostgreSQL 套接字路径过长，请缩短仓库所在文件夹的路径。

## 数据与版本

电脑端取自 V4 预览工作副本，手机端取自恢复后验证过的 V4 预览工作副本。两个版本分别使用各自的源码和数据库。根目录启动器负责安装、构建和退出时依序关闭预览服务。各端的 README 和 docs 保留当时的开发记录，查看本次 V4 预览请按上面的步骤操作。

启动器仅监听本机回环地址。首次启动时，每端会在自己的 `blue-live/database/` 下创建独立的 PostgreSQL 数据库、本机密钥和示例内容。再次启动时会沿用这份数据。临时文件与缓存位于各端的 `.local/` 下。

仓库不包含原电脑的数据库、登录凭据、真实账号数据、运行日志、安装后的依赖或构建产物。请保留 `.gitignore` 的保护规则。此版本供本机预览，公开部署前需独立评估安全、数据及运营合规要求。
