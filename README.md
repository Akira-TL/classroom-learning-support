# 声音驱动的课堂学习支持系统

面向任课教师、班主任、教导主任与家长的课堂声音分析 Web 应用：播放课堂音视频与时间标注，在教室布局中查看学生及整堂课堂的状态，结合前后周记录生成对应角色报告。

当前演示通过选择身份进入，无需密码。课堂分析包括概览、提问分析与实录；课堂详情采用左侧教室布局、右侧信息面板。家长可查看四周的表达、参与和声音变化，以及100至500字的家庭支持报告。

## 比赛交付与快速运行

当前版本的完整步骤、体验路径及离线条件见[比赛运行说明](docs/submission/运行说明_20261101.md)，可复制到赛事提交栏的文字见[提交说明](docs/submission/提交说明_20261101.md)。本次交付以当前源码压缩包为准；公开仓库可能尚未包含全部最新修改。

Windows 电脑安装 Git Bash、Node.js 24和 uv 后，从项目根目录执行：

```bash
bash scripts/setup-local.sh
```

在根目录 `.env` 填写自己的 `DEEPSEEK_API_KEY`，模型沿用 `.env.example` 配置。`DEMO_PASSWORD` 无需配置。分别在两个 Git Bash 窗口执行：

```bash
bash scripts/run-api.sh
```

```bash
bash scripts/run-web.sh dev
```

打开 <http://127.0.0.1:3000>；接口文档为 <http://127.0.0.1:8000/docs>。服务只监听本机。停止时在对应终端按 Ctrl+C，或执行 `bash scripts/stop.sh`。

初始化资料含三节课堂，两节课堂各有24名学生。课堂库支持拖入本地视频后自动进入课堂分析；视频只保留在本次页面会话中，刷新后重新拖入。声音标记与演示内容已随源码提供，拖放不会触发自动转写。

首次安装依赖需要联网；新的 DeepSeek 报告生成也需要网络与自己的密钥。依赖安装完毕后，本地视频、录音、声音标注、课堂布局与统计可离线展示，已有有效报告缓存可复用。Web 主线无需 WSL、Visual Studio 或 GPU。

## 目录

| 目录 | 内容 |
| --- | --- |
| `web/` | Next.js、React 与 TypeScript 前端 |
| `services/application/` | FastAPI 后端、角色会话、课堂资料、状态比较与 DeepSeek 报告 |
| `services/speech/` | 独立语音模块源码，配置方式见其 README，不是视频与标注演示的启动前提 |
| `scripts/` | 项目启停、首次安装、演示初始化及打包脚本 |
| `data/demo/` | 可移植的匿名演示资料；对应录音在源码交付包中提供 |
| `data/private/` | 本机运行数据库与录音，运行时创建，不进入公开源码 |
| `docs/` | 运行说明、原始需求、技术路线与对接资料 |
| `contracts/` | 语音接入协议与样例 |

密钥、运行日志、登录状态、原始运行数据库、模型权重与已安装依赖不包含在源码交付包中。部分辅助按钮仅提供界面外观；主要交互以比赛运行说明为准。

## 项目资料

- [原始需求文档](docs/product/声音驱动的课堂学习支持系统_PRD_V1.0.md)
- [MVP需求文档](docs/product/MVP_PRD.md)
- [技术路线](docs/planning/技术路线.md)
- [语音模块接入说明](docs/handoff/语音结果接入说明.md)
- [协作开发规范](docs/integration/协作开发规范.md)
- [独立语音模块](services/speech/README.md)

早期规划文档记录了需求演进；本次比赛的启动方式与演示入口以[比赛运行说明](docs/submission/运行说明_20261101.md)为准。

公开代码库：[Akira-TL/classroom-learning-support](https://github.com/Akira-TL/classroom-learning-support)。
