# coding-wrapped

如果这张年度小票帮到你，欢迎去 GitHub 点个 Star ⭐  
[github.com/velist/coding-wrapped](https://github.com/velist/coding-wrapped)

`coding-wrapped-2026` 在本地生成 2026 Coding Agent 年度盘点，支持 20 个数据源。

你和 AI 搭子的一年，打出来对个账。它读取电脑上的会话日志，生成一张可滑动的 8 页小票和一张可下载的 9:16 PNG 海报。海报二维码指向开源仓库，查看自己的小票请扫 `--lan` 生成的局域网二维码。

第 7 页用实际记录评出年度称号，最多附两个副称号。比如「深夜营业中」需要至少 4 场会话，且 22:00 至次日 06:00 前的活动至少 20 条、占比至少 25%。只有 1–3 场会话时会拿到「新店试营业」。时长按会话首末记录的跨度计算。

English: [README.en.md](./README.en.md)

## 快速开始

建议使用 Node.js 22.15+ 或 24+。如果已拿到 1.1.0 安装包，在安装包所在目录运行以下命令。第一条核对数据来源，第二条打开小票并生成手机二维码。

```bash
npx --yes ./coding-wrapped-2026-1.1.0.tgz --diagnose
npx --yes ./coding-wrapped-2026-1.1.0.tgz --lan
```

也可以在本版源码目录运行。

```bash
npm ci
node dist/cli.js --diagnose
node dist/cli.js --lan
```

以下示例用 `node dist/cli.js`。使用安装包时，把它替换为 `npx --yes ./coding-wrapped-2026-1.1.0.tgz`。发布到 npm 后也可用 `npx coding-wrapped-2026`。

### 手机查看

1. 默认只在电脑本机打开。加上 `--lan` 并保持终端运行，手机和电脑连接同一 Wi-Fi，用系统相机扫描终端二维码，或在电脑小票首页点「用手机看我的小票」。
2. 多网卡时，电脑页面可切换 Wi-Fi 地址，也可直接运行 `node dist/cli.js --lan-ip 192.168.1.8`，把示例 IP 换成电脑的局域网 IPv4。手动打开时复制完整的 `http://…/?token=…` 地址。每次重启都会换令牌，需要重新扫码。
3. 超时请检查手机浏览器的本地网络权限、电脑防火墙对 Node.js 的入站许可、VPN 和访客 Wi-Fi 设备隔离。也可以用 `node dist/cli.js --out wrapped.html` 导出单文件，传到手机用浏览器打开。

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

## 会扫描哪些 Agent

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

### 如何核对模型和漏记

运行 `node dist/cli.js --diagnose --year 2026` 查看每个来源。比如用 OpenCode 调用 DeepSeek 或 Kimi，会话属于 OpenCode，用量按各次调用的模型分别入榜。第 4 页可以滚动查看全部 Agent 和模型，点「模型用量」直接跳转。每个模型下方会列出记录了该用量的 Agent。

只有当年有活动的 Agent 才出现在小票上。模型榜只收录带明确模型名和正数 Token 的用量，分母为全部已记录 Token。缺少模型名的用量保留在总数和「未标明模型」里。只有提问历史的会话贡献会话数和作息。代理仅记录别名时，展示日志中的别名。已清理的本机日志和仅保存在云端的对话无法由本地扫描恢复。

缺目录、坏 JSONL、锁住的数据库都不会让 CLI 崩掉。

## 隐私

- 本地扫描与生成无需访问外部服务，零上传、零遥测。
- H5 和海报只出现汇总数字、Agent / 模型名、人设和覆盖日期。
- 不输出代码片段、文件路径、项目名、提示词原文或密钥。
- 客气词和较真词只保留合计次数。
- 只有主动开启局域网查看时才会监听局域网。手机打开小票需要本次运行的令牌，退出 CLI 后随即失效。

Claude Code 默认大约只保留 30 天会话。覆盖区间以本机还在的记录为准。

## 开发

CLI 支持 Node.js 20+。建议用 Node.js 22.15+ 或 24+ 运行完整扫描和测试。缺少内置 SQLite 或 Zstandard 支持时，CLI 会尝试本机的 `sqlite3` 和 `zstd` 命令。部分来源读取失败时，终端会标出受影响的 Agent。

```bash
npm install
npm test
node dist/cli.js --demo --no-open
npm start
```

`npm start` 会在 `PORT` 或 `3000` 上提供示例 H5，方便在线预览。它只展示示例数据，不读取服务器上的真实日志。

## License

MIT。内置二维码库 `qrcode-generator` 同为 MIT，见 `vendor/LICENSE.qrcode-generator`。

如果这张小票有用，欢迎 Star： [github.com/velist/coding-wrapped](https://github.com/velist/coding-wrapped) ⭐
