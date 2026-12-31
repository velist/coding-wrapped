<p align="center">
  <a href="#长什么样"><img src="./docs/readme/zh/hero.webp" width="100%" alt="2026 AI 年度花费看板与分享图。"></a>
</p>

<h1 align="center">Coding Wrapped</h1>

<p align="center">
  今年，我给 AI 花了多少钱？<br>
  本地扫描 24 款 Coding Agent，把 Token、模型、缓存、作息和沟通方式，做成 9 页互动数据看板和一张分享图。
</p>

<p align="center">
  <a href="#长什么样">9 页演示</a> ·
  <a href="#生成我的档案">生成我的档案</a> ·
  <a href="#支持的-agent">数据源</a> ·
  <a href="./README.en.md">English</a>
</p>

```bash
npx @velist/coding-wrapped
```

在写代码的电脑上运行。首次使用时，npx 会从 [npm](https://www.npmjs.com/package/@velist/coding-wrapped) 下载工具。建议使用 Node.js 22.15+ 或 24+。当前仓库 `main` 的花费看板预览可用 `npm run demo` 查看，npm registry 已同步当前这轮视觉和计价口径。

默认合并本机 Agent 日志、Magpie `~/.config/magpie/usage.jsonl` 与 `usage-archive/` 轮转归档，以及 CC Switch `~/.cc-switch/cc-switch.db` 中的 `proxy_request_logs` 和 `usage_daily_rollups`。同一会话有多份记录时，优先保留能读到提问内容的原生日志，外部账本只补原生日志缺少的 Token。跨账本会按请求的提示词总量、输出量和十分钟时间窗去重，能与原生日志按 Agent 和模型完整对上的镜像汇总也会去掉。需要单独核对某一份来源时，可以使用 `--source native`、`--source magpie` 或 `--source cc-switch`。

## 长什么样

<p align="center">
  <a href="#生成我的档案"><img src="./docs/readme/zh/demo.gif" width="302" alt="9 页 AI 年度花费看板翻页演示。"></a>
  <img src="./docs/readme/zh/poster.png" width="368" alt="中文年度 AI 花费分享图示例，包含模型分项和月度堆叠柱状图。">
</p>

> **今年，我给 AI 花了 ¥3,547.06** · 按已识别模型的公开 API 标准价估算。
>
> 10 月是峰值月，缓存复用估算省下约 ¥1,859，另有 1,940 万未署名 Token 单独保留。

想先看看完整流程，运行下面的命令。`--demo` 只使用内置样例。

```bash
npx @velist/coding-wrapped --demo
```

点「开始查看」，上下滑动或用方向键翻页。这张示例看板有 **412 场会话**。点总量切换 Token、《三体》遍数和 API 估价，点 Agent 展开模型证据。第 8 页可以切换人民币 / 美元、按模型 / 按计费项查看，并点击月份查看当月花费。

最后一页会生成 1080 × 1920 花费分享图。没有证据的页面会自动跳过。回到终端按 `Ctrl+C` 退出。

<p align="center">
  <img src="./docs/readme/zh/trio.webp" width="100%" alt="总量、年度花费和分享图示例。">
</p>

<details>
<summary><b>展开 9 页静态总览和文字摘要</b></summary>

![封面、总量、算力结构、Agent 阵营、24 小时曲线、沟通姿态、年度花费和分享图](./docs/readme/zh/pages.webp)

```text
2026 AI 年度花费看板 · 示例数据
──────────────────────────────
年度花费      ¥3,547.06
全年用量      1.49 亿 Token
会话总数      412 场
主力搭子      Claude Code · 68%
常用模型      Claude Opus 4.5
最晚记录      08.14 03:47
指挥杠杆      1 条消息 / 3.4 轮
客气 / 较真   127 / 89 次
花费峰值      10 月 · ¥899
未计价用量    1,940 万 Token
──────────────────────────────
按公开 API 标准价估算 · 不是实际账单
```

</details>

## 同样的 Token，为什么花费结构会不同？

下面三张都是模拟数据卡。总量可以相同，模型单价、输出比例、缓存复用和活跃月份会让最后一行金额完全不同。

![同样 Token 总量的三张花费结构卡。分别偏向旗舰模型、缓存复用和多模型协作。](./docs/readme/zh/compare.webp)

- 输入、输出、缓存读取、缓存写入比例会生成不同的算力标签。
- Agent 数量、模型数量、模型份额和跨工具复用关系会生成不同的搭子格局。
- 指挥杠杆、最长会话、夜间占比、连签天数和客气/较真词会生成不同的个人短评。
- 主称号、最多两个副称号、一句话短评和花费结论分别使用不同维度，尽量避免撞车。
- 同一份日志重复运行，结果保持一致，不使用随机文案决定结果。

[查看称号与年度短评规则](./src/persona.ts) · [查看页面文案规则](./src/receipt.ts)

## 花费估算口径

第 8 页展示的是离线估算值。程序只给有明确模型名、且命中内置价表的 Token 计价。输入、输出、缓存读取和缓存写入分开计算。Magpie 标记的 Anthropic 1 小时缓存写入按对应的 1 小时公开价计算，未署名模型、暂无内置价表的模型以及没有可比缓存写入价的字段会单独列出。

- 默认显示人民币，同时保留美元金额。演示固定使用 `1 USD = 7.25 CNY`。
- 月度柱状图按本机记录的会话开始月份归属。
- 这是公开 API 标准价的离线估算，不等于订阅费用、套餐额度或服务商实际扣款。
- 价表基准为 `2026-12`，参考 [OpenAI API pricing](https://developers.openai.com/api/docs/pricing)、[Anthropic list prices](https://www-cdn.anthropic.com/files/4zrzovbb/website/3684c2faafb97418665782cea0001f439f74b1d2.pdf) 和 [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/)。

## 年度称号

称号由本机记录中的事实触发。程序按得分排序，取 **1 个主称号**，最多再给 **2 个副称号**。

| 维度 | 称号示例 | 证据方向 |
| --- | --- | --- |
| 协作节奏 | 赛博包工头 | 1 条消息撬动至少 3.5 轮执行 |
| 作息节律 | 凌晨终端常驻 / 朝九晚六清流 | 夜间占比与白天占比 |
| 沟通姿态 | 甲方本方 / 碳基礼貌代表 | 较真词与客气词的比例 |
| 算力结构 | 算力重仓户 / 输出狂魔 / 缓存精算师 | 总量、输出占比、缓存命中率 |
| 搭子格局 | 全栈工具人 / 一模到底 / 模型端水官 | Agent 与模型的数量和份额 |
| 续航能力 | 长线马拉松 / 全勤不断电 | 最长会话和连续记录天数 |
| 低频重载 | 重炮单场手 | 场均 Token 与场次数 |

无记录会得到「档案待启」，1–3 场会话会得到「初次握手」，普通 4+ 场记录会得到「日常搭子」。称号只描述日志特征，不猜职业、不判断情绪，也不使用外部排名。

## 生成我的档案

先看各来源是否读到正确的日期、会话和模型，再生成个人档案。

```bash
npx @velist/coding-wrapped --diagnose
npx @velist/coding-wrapped --lan
```

`--diagnose` 会把原生日志、Magpie 和 CC Switch 作为独立来源列出来。模型偏好使用 Magpie 的 `served` 和 CC Switch 的 `model`，不会把 `provider` 或请求别名当成模型。Magpie 会读取当前 `usage.jsonl`、`usage-archive/usage-*.jsonl` 和 `.jsonl.gz`。CC Switch 会读取明细表和历史日汇总表，`input_token_semantics` 会按它的定义还原新鲜输入、缓存读取和缓存写入。

只在电脑上看，运行 `npx @velist/coding-wrapped` 即可。

<details>
<summary>下载 1.4.2 安装包，离线运行</summary>

在联网电脑上运行 `npm pack @velist/coding-wrapped@1.4.2`。把生成的 `.tgz` 传到装有 Node.js 的电脑，在文件所在目录运行：

```bash
npx --offline --yes ./velist-coding-wrapped-1.4.2.tgz --diagnose
npx --offline --yes ./velist-coding-wrapped-1.4.2.tgz --lan
```

</details>

### 用手机看

> [!NOTE]
> **看自己的档案**，扫 `--lan` 在终端或档案首页「发到手机看」里生成的二维码。链接只在服务运行期间有效。<br>
> **发给朋友**，用最后一页导出的身份鉴定卡。卡片上的二维码会打开 GitHub 项目页。

1. 手机和电脑连同一 Wi-Fi，或让电脑连手机热点。保持终端运行。
2. **用系统相机或 Google 扫码，在浏览器打开。** 如果微信一直转圈，直接换系统相机重新扫。Chrome 询问「要连接到附近的设备吗？」时，点「继续」并允许访问本地网络。
3. 切换网络后等几秒，电脑弹窗和终端会自动更新二维码。请扫最新的码。重启服务也要重新扫码。

<details>
<summary>手机没打开？看电脑弹窗里的连接状态</summary>

| 电脑显示 | 可以怎么做 |
| --- | --- |
| 等待手机连接 | 检查手机浏览器的本地网络权限、VPN 路由、访客网络隔离和电脑防火墙对 Node.js 的入站许可。 |
| 链接不完整或过期 | 重新扫码，或复制包含 `?token=…` 的完整链接到浏览器。 |
| 档案已发送，等待手机打开 | 电脑已发出页面，尚未收到首屏确认。用手机系统浏览器重试。 |
| 手机已打开档案 | 浏览器已确认首屏就绪。 |

多张网卡时，在弹窗里选电脑的 Wi-Fi 地址，或运行 `npx @velist/coding-wrapped --lan-ip 192.168.1.8`，改用电脑实际的局域网 IPv4。网络禁止设备互访时，可以运行 `npx @velist/coding-wrapped --out wrapped.html`，把单文件传到手机用浏览器打开。

</details>

### 常用参数

| 参数 | 作用 |
| --- | --- |
| `--demo` | 载入示例数据 |
| `--lan` | 局域网查看，终端和档案首页提供二维码 |
| `--lan-ip 192.168.1.8` | 开启局域网查看，优先使用指定网卡地址 |
| `--diagnose` | 逐个列出 Agent 的覆盖日期、会话、Token 和模型，输出后退出 |
| `--source auto` | 合并原生日志、Magpie 和 CC Switch，默认值 |
| `--source native` | 只读取各 Agent 自己的本地日志 |
| `--source magpie` | 只读取 Magpie 当前日志和 `usage-archive` 轮转归档 |
| `--source cc-switch` | 只读取 CC Switch `proxy_request_logs` 与 `usage_daily_rollups` |
| `--year 2026` | 指定统计年份，默认 2026 |
| `--port 4173` | 端口，默认随机 |
| `--no-open` | 不自动打开浏览器 |
| `--out wrapped.html` | 导出一份可离线打开的单文件 HTML |

## 支持的 Agent

支持 Claude Code、Codex、Cursor、OpenCode、Gemini CLI、Kimi Code、Qwen Code、GitHub Copilot CLI、Cline、Roo Code、Kilo Code、VS Code Copilot Chat、Antigravity、DeepSeek Harness、OpenClaw、Pi、Oh My Pi、Hermes Agent、Qoder、MiniMax Code、ZCode、CodeBuddy、WorkBuddy 和 Grok Build，共 24 个来源。只有选定年份有记录的来源才会出现在档案中。

<details>
<summary><b>展开日志位置和格式</b></summary>

1. Claude Code — `~/.claude/projects/**/*.jsonl`、subagents、`history.jsonl`。
2. Codex CLI — `~/.codex/sessions/**/rollout-*.jsonl` 与 archived sessions，兼容 `.jsonl.zst`。
3. Cursor IDE + CLI — `state.vscdb` 的 `cursorDiskKV` 和 `~/.cursor/chats/`。
4. OpenCode — `opencode.db` 的 `message`、`session_message`，以及旧版 JSON 存储。
5. Gemini CLI — `~/.gemini/tmp/` 的 JSON 和 JSONL 会话。
6. Kimi Code — `~/.kimi-code/sessions/`、`~/.kimi/sessions/` 和桌面端运行时。
7. Qwen Code — `~/.qwen/`。
8. GitHub Copilot CLI — `~/.copilot/session-state/*/events.jsonl` 与 `~/.copilot/otel/**/*.jsonl`。
9. Cline — VS Code `globalStorage/saoudrizwan.claude-dev/tasks/`。
10. Roo Code — VS Code `globalStorage/rooveterinaryinc.roo-cline/tasks/`。
11. Kilo Code — `~/.local/share/kilo/kilo.db` 和任务目录。
12. VS Code Copilot Chat — `workspaceStorage/*/chatSessions/` 与 `globalStorage/emptyWindowChatSessions/`。
13. Antigravity — `~/.gemini/antigravity*/brain/` 的会话记录。
14. DeepSeek Harness — `~/.dsh/sessions/` 的 JSONL 和压缩日志。
15. OpenClaw — `~/.openclaw/agents/*/sessions/` 与 agent SQLite 用量表。
16. Pi — `~/.pi/agent/sessions/`。
17. Hermes Agent — `~/.hermes/state.db` 和 profiles 数据库。
18. Qoder — `~/.qoder/projects/` 与 `~/.qoder-cn/projects/`。
19. CodeBuddy — `~/.codebuddy/projects/`。
20. WorkBuddy — `~/.workbuddy/projects/` 与 `~/.workbuddy-ai/projects/`。
21. Grok Build — Magpie `agent=grok-build` 或 CC Switch `app_type=grokbuild`。
22. Oh My Pi — Magpie `agent=oh-my-pi` 或 CC Switch `app_type=omp`。
23. MiniMax Code — Magpie `agent=minimax-code` 或 CC Switch `app_type=mcode`。
24. ZCode — Magpie `agent=zcode` 或 CC Switch `app_type=zcode`。

Magpie 读取当前日志和轮转归档中的每次请求，使用 `t`、`agent`、`served`、`in`、`out`、`cache_read`、`cache_write`、`cache_write_1h`、`cache_unknown`、`session` 和 `response_id`。CC Switch 读取 `proxy_request_logs` 与超过保留期后留下的 `usage_daily_rollups`，按 `app_type` 识别 Agent，按 `session_id` 聚合，并兼容旧数据库字段。跨来源会做十分钟窗口去重。

</details>

### DeepSeek 和 Kimi 记在哪？

同一场会话里切换模型时，模型用量按每次调用归属。示例诊断输出：

```text
OpenCode · 2026-03-02 → 2026-03-02 · 1 次会话 · 10000 Tokens
  DeepSeek V3  6000
  Kimi K2.5  3000
  未署名模型  1000
```

剩下的 1,000 Token 计入总量和占比分母，单列为未署名模型。没有明确模型名的记录不会被推断成模型偏好。

## 隐私

- 扫描、统计、生成档案和二维码都在本机完成，零上传、零遥测。
- 档案和身份卡只展示汇总数字、日期、Agent、模型和称号。代码、文件路径、项目名、提示词原文和密钥留在本机。客气词和较真词只保留次数。
- 默认只监听本机。`--lan` 或 `--lan-ip` 开启局域网查看，退出终端服务后链接随即失效。
- 手机打开首屏后，只向这台电脑发一个空请求确认。连接状态仅保留在本次服务的内存中。

## 开发

CLI 支持 Node.js 20+。完整扫描和测试建议使用 Node.js 22.15+ 或 24+。

```bash
npm ci
npm test
npm start
```

`npm start` 在 `PORT` 指定的端口（默认 `3000`）提供示例预览，只使用内置数据。从源码运行个人档案可在 `npm ci` 后执行 `node dist/cli.js --lan`。运行 `npm pack` 可生成本地安装包。

## 致谢与许可

- **许可：** [MIT](./LICENSE) · 内置二维码库 [qrcode-generator](./vendor/LICENSE.qrcode-generator) 同样采用 MIT 许可。
- **友情链接：** [LINUX DO](https://linux.do/) - 一个面向技术爱好者的中文社区，本项目链接并认可 LINUX DO，欢迎佬友交流和反馈。

2026 已归档，明年继续对账。喜欢这份档案，欢迎给 [Coding Wrapped 点个 Star](https://github.com/velist/coding-wrapped)。

## 技术交流

欢迎技术交流和反馈。添加微信请备注「GitHub 来的」，友好交流，共同进步。

<p align="center">
  <img src="./docs/readme/zh/wechat-qr.jpg" width="320" alt="微信二维码，添加时请备注 GitHub 来的。">
</p>
