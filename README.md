<p align="center">
  <a href="#打印出来长这样"><img src="./docs/readme/zh/hero.webp" width="100%" alt="和 AI 搭子的年度对账单。点开查看 2026 年度小票演示。"></a>
</p>

<h1 align="center">Coding Wrapped</h1>

<p align="center">
  你和 AI 搭子的一年，打成 8 页小票。<br>
  附一张 9:16 海报，发群里对个账。
</p>

<p align="center">
  <a href="#打印出来长这样">17 秒演示</a> ·
  <a href="#打印我的小票">开始打印</a> ·
  <a href="#支持的-agent">数据源</a> ·
  <a href="./README.en.md">English</a>
</p>

```bash
npx @velist/coding-wrapped
```

在电脑终端运行，生成自己的小票。首次运行时，npx 会从 [npm](https://www.npmjs.com/package/@velist/coding-wrapped) 下载工具。建议使用 Node.js 22.15+ 或 24+。

## 打印出来长这样

<p align="center">
  <a href="#打印我的小票"><img src="./docs/readme/zh/demo.gif" width="302" alt="8 页小票翻页演示，点击查看生成个人小票的命令"></a>
  <img src="./docs/readme/zh/poster.png" width="368" alt="导出的中文海报示例。Claude Code 占 68%，最长连更 19 天，客气词 127 次，较真词 89 次。">
</p>

> **深夜营业中** · 夜间记录占 41%，最晚一笔 08.14 03:47。小票先困了。
>
> 还解锁了「会话续航王」和「词元大户」。

想先试试这张小票，运行下面的命令。`--demo` 只用内置样例。

```bash
npx @velist/coding-wrapped --demo
```

点「开始打印」，用方向键或上下滑动翻页。这张示例小票记了 **412 场会话**。第 4 页能查哪些 Agent 调用了各个模型，第 8 页能保存 1080 × 1920 的 PNG 海报。回到终端按 `Ctrl+C` 退出。

<p align="center">
  <img src="./docs/readme/zh/trio.webp" width="100%" alt="第 2 页合计 1.49 亿 Token，第 7 页盖章颁发深夜营业中，第 8 页保存海报">
</p>

<details>
<summary><b>展开 8 页静态图和文字小票</b></summary>

![封面、年度合计、消耗明细、Agent 与模型、作息鉴定、协作彩蛋、年度称号、分享海报](./docs/readme/zh/pages.webp)

```text
2026 年度小票 · 示例数据
──────────────────────────────
年度称号      深夜营业中
全年用量      1.49 亿 Token
会话总数      412 场
主力搭子      Claude Code · 68%
常用模型      Claude Opus 4.5
最晚一笔      08.14 03:47
最长连更      19 天
客气 / 较真   127 / 89 次
──────────────────────────────
谢谢惠顾，明年再对账
```

</details>

## 今年你会拿到什么称号？

第 7 页按记录评出 **1 个主称号**，最多再给 **2 个副称号**。下面三条短评来自不同的模拟记录。

| 年度称号 | 小票上的短评 |
| --- | --- |
| 君子动口派 | 你发 200 条，Agent 跑了 660 轮。君子动口，它动手。 |
| 终于当上甲方 | 较真词 265 次，客气词 127 次。今年终于轮到你当甲方。 |
| 会话续航王 | 最长一场 98 轮，首尾跨了 2 小时 34 分。电影都散场了。 |

另外 7 个称号是「深夜营业中」「词元大户」「缓存回头客」「Agent 全家桶」「模型雨露均沾」「铁打的搭子」和「连更选手」。

<details>
<summary>凌晨写过一次代码，就能拿到「深夜营业中」吗？</summary>

至少要有 4 场会话，22:00 至次日 06:00 前的活动至少 20 条，且占全部活动的比例达到 25%，才会进入候选。多个称号同时入选时，按得分排序。会话时长取首末记录的时间跨度。

只有 1–3 场会话时，小票会盖上「新店试营业」。其余没有命中特定称号的记录按会话数显示「点到为止」或「稳定输出」。[查看评选规则](./src/persona.ts)

</details>

## 打印我的小票

在写代码的电脑上打开终端。先核对各来源的覆盖日期、会话和模型，再生成个人小票和手机二维码。

```bash
npx @velist/coding-wrapped --diagnose
npx @velist/coding-wrapped --lan
```

只在电脑上看，运行 `npx @velist/coding-wrapped` 即可。

<details>
<summary>下载 1.1.1 安装包，离线运行</summary>

在联网的电脑上运行 `npm pack @velist/coding-wrapped@1.1.1`。把生成的 `.tgz` 传到装有 Node.js 的电脑，在文件所在目录运行下面两行。

```bash
npx --offline --yes ./velist-coding-wrapped-1.1.1.tgz --diagnose
npx --offline --yes ./velist-coding-wrapped-1.1.1.tgz --lan
```

</details>

### 用手机看

> [!NOTE]
> **看自己的小票**，扫 `--lan` 在终端或电脑小票首页「用手机看我的小票」里生成的二维码。持有链接的人可以在同一局域网内查看本次小票。<br>
> **发给朋友**，用第 8 页导出的海报。海报上的二维码会打开 GitHub 仓库。

1. 手机和电脑连同一 Wi-Fi，或让电脑连手机热点。保持终端运行。
2. **用系统相机或 Google 扫码，在浏览器打开。** 如果微信一直转圈，直接换系统相机重新扫。Chrome 询问「要连接到附近的设备吗？」时，点「继续」并允许访问本地网络。
3. 切换网络后等几秒，电脑弹窗和终端会自动更新二维码。请扫最新的码。重启服务也要重新扫码。

<details>
<summary>手机没打开？看电脑扫码弹窗里的连接状态</summary>

| 电脑显示 | 可以怎么做 |
| --- | --- |
| 等待手机连接 | 电脑还没收到请求。检查手机浏览器的本地网络权限、VPN 路由、访客网络隔离和电脑防火墙对 Node.js 的入站许可。 |
| 链接不完整或过期 | 重新扫码，或复制包含 `?token=…` 的完整链接到浏览器。 |
| 小票已发送，等待手机打开 | 电脑已发出页面，尚未收到首屏确认。如果手机仍然空白，请用系统浏览器重试。 |
| 手机已打开小票 | 手机浏览器已显示首屏并向电脑确认。 |

多张网卡时，在弹窗里选电脑的 Wi-Fi 地址，或运行 `npx @velist/coding-wrapped --lan-ip 192.168.1.8`，改用电脑实际的局域网 IPv4。网络不允许设备互访时，可以运行 `npx @velist/coding-wrapped --out wrapped.html`，把导出的单文件传到手机用浏览器打开。

</details>

### 常用参数

| 参数 | 作用 |
| --- | --- |
| `--demo` | 载入示例数据（页面标记「示例数据」） |
| `--lan` | 局域网查看，终端和电脑小票提供二维码 |
| `--lan-ip 192.168.1.8` | 开启局域网查看，优先用指定的本机网卡地址生成二维码 |
| `--diagnose` | 逐个列出 Agent 的覆盖日期、会话、Token 和模型，输出后退出 |
| `--year 2026` | 指定统计年份，默认 2026 |
| `--port 4173` | 端口，默认随机 |
| `--no-open` | 不自动打开浏览器 |
| `--out wrapped.html` | 导出一份可离线打开的单文件 HTML |

## 支持的 Agent

支持 Claude Code、Codex、Cursor、OpenCode、Kimi Code、DeepSeek Harness 等 20 个来源。小票只列出当年有活动记录的 Agent。

<details>
<summary><b>展开全部 20 个数据源和日志位置</b></summary>

1. Claude Code — `~/.claude/projects/**/*.jsonl`、subagents、`history.jsonl`。同一 `message.id` 的重复 `usage` 只计一次。
2. Codex CLI — `~/.codex/sessions/**/rollout-*.jsonl` 与 `archived_sessions`（含 `.jsonl.zst`）。按响应记录和 `last_token_usage` 去重。
3. Cursor IDE + CLI — 只读打开 `state.vscdb` 的 `cursorDiskKV`，以及 `~/.cursor/chats/`。不读取 `ItemTable`。没有 Token 时仍统计会话、提问和最晚对话。
4. OpenCode — `opencode.db` 的 `message` 和 `session_message` 表，以及旧版 `storage/` JSON。迁移副本按会话和消息 ID 去重。
5. Gemini CLI — `~/.gemini/tmp/` 的 JSON 和 JSONL 会话，含后补的 Token 记录。
6. Kimi Code — `~/.kimi-code/sessions/`、`~/.kimi/sessions/` 和 Kimi 桌面端内置运行时，兼容旧版 `StatusUpdate`。旧版只记录用量时，可在 Kimi Code 下看到这部分 Token。
7. Qwen Code — `~/.qwen/`。
8. GitHub Copilot CLI — `~/.copilot/session-state/*/events.jsonl` 与 `~/.copilot/otel/**/*.jsonl`。
9. Cline — VS Code `globalStorage/saoudrizwan.claude-dev/tasks/`。
10. Roo Code — VS Code `globalStorage/rooveterinaryinc.roo-cline/tasks/`。
11. Kilo Code — `~/.local/share/kilo/kilo.db` 和 `kilocode.kilo-code/tasks/`。
12. VS Code Copilot Chat — `workspaceStorage/*/chatSessions/` 和 `globalStorage/emptyWindowChatSessions/` 的 JSON、JSONL 快照和增量记录。
13. Antigravity — `~/.gemini/antigravity*/brain/` 下的 `transcript_full.jsonl` 等会话导出。
14. DeepSeek Harness — `~/.dsh/sessions/` 下的 `session*.jsonl` 和 `.zstd` 压缩日志。
15. OpenClaw — `~/.openclaw/agents/*/` 下的 `sessions/` JSONL 和 `agent/openclaw-agent.sqlite` 用量表。
16. Pi — `~/.pi/agent/sessions/`。
17. Hermes Agent — `~/.hermes/state.db` 和 `profiles/*/state.db`。
18. Qoder — `~/.qoder/projects/` 与 `~/.qoder-cn/projects/`。
19. CodeBuddy — `~/.codebuddy/projects/`。
20. WorkBuddy — `~/.workbuddy/projects/` 与 `~/.workbuddy-ai/projects/`。

</details>

### DeepSeek 和 Kimi 记在哪？

第 4 页点「模型用量」，每个模型下方会列出记录用量的 Agent。举个例子，在同一场 OpenCode 会话里先用 DeepSeek，再切到 Kimi。对这组模拟日志运行 `npx @velist/coding-wrapped --diagnose --year 2026`，会看到这几行。

```text
OpenCode · 2026-03-02 → 2026-03-02 · 1 次会话 · 10000 Tokens
  DeepSeek V3  6000
  Kimi K2.5  3000
  未标明模型 / unattributed  1000
```

这一场归 OpenCode，两个模型各记自己的用量。剩下 1,000 Token 计入合计和占比分母，单列为「未标明模型」。模型入榜需要明确的模型名和正数用量。代理只记录别名时，小票显示该别名。

如果上半年的记录缺失，先核对 `--diagnose` 输出的起止日期。只有提问历史的会话仍会计入会话数和作息。旧版 Kimi 只留下用量时，可以在 Kimi Code 的合计里找到。覆盖范围取决于本机留存的日志，已清理或只保存在云端的对话无法从本地恢复。

## 隐私

- 扫描、统计、生成小票和二维码都在本机完成，零上传、零遥测。
- 小票和海报展示汇总数字、日期、Agent、模型和称号。代码、文件路径、项目名、提示词原文和密钥留在本机。客气词和较真词只保留次数。
- 默认只监听本机。`--lan` 或 `--lan-ip` 开启局域网查看，退出终端服务后链接随即失效。
- 手机打开首屏后，只向这台电脑发一个空请求确认。连接状态仅保留在本次服务的内存中。

## 开发

CLI 支持 Node.js 20+。完整扫描和测试建议使用 Node.js 22.15+ 或 24+。缺少内置 SQLite 或 Zstandard 支持时，CLI 会尝试本机的 `sqlite3` 和 `zstd` 命令。读取部分数据库或压缩记录失败时，终端会标出受影响的 Agent。

```bash
npm ci
npm test
npm start
```

`npm start` 在 `PORT` 指定的端口（默认 `3000`）提供示例预览，只使用内置数据。从源码运行个人小票可在 `npm ci` 后执行 `node dist/cli.js --lan`。运行 `npm pack` 可生成本地安装包。

## License

[MIT](./LICENSE) · 内置二维码库 [qrcode-generator](./vendor/LICENSE.qrcode-generator) 同样采用 MIT 许可。

谢谢惠顾，明年再对账。喜欢这张小票，欢迎给 [Coding Wrapped 点个 Star](https://github.com/velist/coding-wrapped)。
