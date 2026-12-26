# coding-wrapped

如果这张年度小票帮到你，欢迎去 GitHub 点个 Star ⭐  
[github.com/velist/coding-wrapped](https://github.com/velist/coding-wrapped)

`npx coding-wrapped-2026`：100% 本地、零网络、零遥测的 2026 Coding Agent 年度盘点。

它只读你电脑上的会话日志，在本机拉起一张可滑动的 8 页 H5 小票，并生成可下载的 9:16 PNG 海报。二维码在浏览器里离线生成，指向开源仓库。

English: [README.en.md](./README.en.md)

## 快速开始

npm 发布后：

```bash
npx coding-wrapped-2026
npx coding-wrapped-2026 --lan
npx coding-wrapped-2026 --demo
```

GitHub Release 预构建包（无需本地编译，也不会触发 npm 的 `EALLOWGIT`）：

```bash
npx --yes https://github.com/velist/coding-wrapped/releases/download/v1.0.0/coding-wrapped-2026-1.0.0.tgz
npx --yes https://github.com/velist/coding-wrapped/releases/download/v1.0.0/coding-wrapped-2026-1.0.0.tgz --lan
npx --yes https://github.com/velist/coding-wrapped/releases/download/v1.0.0/coding-wrapped-2026-1.0.0.tgz --demo
```

`--lan`：请确保手机和电脑连接同一个 Wi-Fi / 局域网后再扫码。

- 默认只绑定 `127.0.0.1`。
- `--lan` 会绑定局域网，并在终端打印带一次性 token 的二维码，方便同一 Wi-Fi / 局域网下用手机打开。手机和电脑必须在同一个 Wi-Fi / 局域网。没有 token 的请求会被拒绝。
- `--demo` 载入示例数据，页面标记「示例数据」。

常用参数：

| 参数 | 作用 |
| --- | --- |
| `--demo` | 载入示例数据（页面标记「示例数据」） |
| `--lan` | 局域网查看，终端打印扫码二维码。手机和电脑必须在同一个 Wi-Fi / 局域网 |
| `--year 2026` | 指定统计年份，默认 2026 |
| `--port 4173` | 端口，默认随机 |
| `--no-open` | 不自动打开浏览器 |
| `--out wrapped.html` | 导出一份可离线打开的单文件 HTML |

## 会扫描哪些 Agent

1. Claude Code — `~/.claude/projects/**/*.jsonl`、subagents、`history.jsonl`。同一 `message.id` 的重复 `usage` 只计一次。
2. Codex CLI — `~/.codex/sessions/**/rollout-*.jsonl` 与 `archived_sessions`（含 `.jsonl.zst`）。只累加 `last_token_usage`。
3. Cursor IDE + CLI — 只读打开 `state.vscdb` 的 `cursorDiskKV`，以及 `~/.cursor/chats/`。不读取 `ItemTable`。没有 Token 时仍统计会话、提问和最晚对话。
4. OpenCode — `opencode.db` 与旧版 `storage/` JSON。若 Claude Code 已计入，会跳过 OpenCode 里的 Claude 代理回合。
5. Gemini CLI — `~/.gemini/tmp/`，以及 Antigravity `~/.gemini/antigravity-cli/brain/`。
6. Kimi Code — `~/.kimi-code/sessions/` 与 `~/.kimi/`。
7. Qwen Code — `~/.qwen/`。
8. GitHub Copilot CLI — `~/.copilot/session-state/*/events.jsonl` 与 `~/.copilot/otel/**/*.jsonl`。
9. Cline — VS Code `globalStorage/saoudrizwan.claude-dev/tasks/`。
10. Roo Code — VS Code `globalStorage/rooveterinaryinc.roo-cline/tasks/`。

缺目录、坏 JSONL、锁住的数据库都不会让 CLI 崩掉。

## 隐私

- 不联网，不上传，不埋点。
- H5 和海报只出现汇总数字、Agent / 模型名、人设和覆盖日期。
- 不输出代码片段、文件路径、项目名、提示词原文或密钥。
- 「谢谢 / 报错」只保留次数。
- `--lan` 只在你主动打开时监听局域网，并且必须带本次生成的 token。手机和电脑必须在同一个 Wi-Fi / 局域网。

Claude Code 默认大约只保留 30 天会话。覆盖区间以本机还在的记录为准。

## 开发

需要 Node.js 20+。SQLite 使用 Node 内置 `node:sqlite`，没有原生编译步骤。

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
