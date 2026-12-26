# coding-wrapped

If this year-end receipt helped, star the repo ⭐  
[github.com/velist/coding-wrapped](https://github.com/velist/coding-wrapped)

`coding-wrapped-2026` generates a local 2026 year-end review for coding agents from 20 supported sources.

It reads session logs on your machine, opens an 8-page swipeable receipt in the browser, and builds a downloadable 9:16 PNG poster. The poster QR opens the project repository. To open your own receipt on a phone, use the “View on phone” QR generated with `--lan`.

Page 7 awards a title and up to two runners-up based on the recorded activity. “Open Late” needs at least four sessions and at least 20 events between 22:00 and 05:59 accounting for 25% or more of activity. One to three sessions earn “Soft Opening”. Session duration spans its first and last entries.

中文说明: [README.md](./README.md)

## Quick start

Use Node.js 22.15+ or 24+ for full coverage. If you have the 1.1.0 tarball, run these commands in its directory. The first checks available data. The second opens the receipt and prints a phone QR.

```bash
npx --yes ./coding-wrapped-2026-1.1.0.tgz --diagnose
npx --yes ./coding-wrapped-2026-1.1.0.tgz --lan
```

You can also run this version from the source directory.

```bash
npm ci
node dist/cli.js --diagnose
node dist/cli.js --lan
```

The examples below use `node dist/cli.js`. With the tarball, substitute `npx --yes ./coding-wrapped-2026-1.1.0.tgz`. After publication on npm, you can also use `npx coding-wrapped-2026`.

### View on a phone

1. The default server listens on `127.0.0.1`. Use `--lan` and keep the terminal running. Connect the phone and computer to the same Wi-Fi, then use the phone camera to scan the terminal QR or click “View on phone” on the desktop receipt.
2. If your computer has several addresses, select the Wi-Fi address in the dialog or run `node dist/cli.js --lan-ip 192.168.1.8` with the computer’s own IPv4 address. When opening a link manually, include the full `http://…/?token=…` URL. Scan the new QR after each restart.
3. For timeouts, check the phone browser’s local network permission, the computer firewall’s inbound settings for Node.js, VPN routing, and guest Wi-Fi isolation. You can also run `node dist/cli.js --out wrapped.html` and transfer the file to the phone to open in a browser.

### Flags

| Flag | Meaning |
| --- | --- |
| `--demo` | Load sample data, marked DEMO DATA |
| `--lan` | Share over the LAN with a QR in the terminal and desktop receipt |
| `--lan-ip 192.168.1.8` | Enable LAN viewing and prefer the specified local interface for the QR |
| `--diagnose` | Print coverage dates, sessions, tokens and models by agent, then exit |
| `--year 2026` | Year to scan. Default: 2026 |
| `--port 4173` | Port. Default: ephemeral |
| `--no-open` | Do not open the browser |
| `--out wrapped.html` | Write a self-contained offline HTML file |

## Supported agents

1. Claude Code — `~/.claude/projects/**/*.jsonl`, subagents, and `history.jsonl`. Repeated `usage` on the same `message.id` is counted once.
2. Codex CLI — `~/.codex/sessions/**/rollout-*.jsonl` and `archived_sessions`, including `.jsonl.zst`. Deduplicates response records and `last_token_usage` events.
3. Cursor IDE + CLI — read-only `state.vscdb` via `cursorDiskKV`, plus `~/.cursor/chats/`. `ItemTable` is never read. Sessions without token counts still contribute prompts, timestamps, and the late-night record.
4. OpenCode — `message` and `session_message` tables in `opencode.db`, plus legacy `storage/` JSON. Migrated copies are deduplicated by session and message ID.
5. Gemini CLI — JSON and JSONL chats under `~/.gemini/tmp/`, including late usage updates.
6. Kimi Code — `~/.kimi-code/sessions/`, `~/.kimi/sessions/`, and the Kimi desktop runtime. Older `StatusUpdate` records without model names still count toward the agent’s tokens.
7. Qwen Code — `~/.qwen/`.
8. GitHub Copilot CLI — `~/.copilot/session-state/*/events.jsonl` and `~/.copilot/otel/**/*.jsonl`.
9. Cline — VS Code `globalStorage/saoudrizwan.claude-dev/tasks/`.
10. Roo Code — VS Code `globalStorage/rooveterinaryinc.roo-cline/tasks/`.
11. Kilo Code — `~/.local/share/kilo/kilo.db` and `kilocode.kilo-code/tasks/`.
12. VS Code Copilot Chat — JSON and JSONL snapshots and patches in `workspaceStorage/*/chatSessions/` and `globalStorage/emptyWindowChatSessions/`.
13. Antigravity — `transcript_full.jsonl` and session exports under `~/.gemini/antigravity*/brain/`.
14. DeepSeek Harness — `session*.jsonl` and compressed `.zstd` logs in `~/.dsh/sessions/`.
15. OpenClaw — `sessions/` JSONL and `agent/openclaw-agent.sqlite` usage tables under `~/.openclaw/agents/*/`.
16. Pi — `~/.pi/agent/sessions/`.
17. Hermes Agent — `~/.hermes/state.db` and `profiles/*/state.db`.
18. Qoder — `~/.qoder/projects/` and `~/.qoder-cn/projects/`.
19. CodeBuddy — `~/.codebuddy/projects/`.
20. WorkBuddy — `~/.workbuddy/projects/` and `~/.workbuddy-ai/projects/`.

### Check missing agents and models

Run `node dist/cli.js --diagnose --year 2026` to inspect each source. When you use DeepSeek and Kimi through OpenCode, the session belongs to OpenCode and each call contributes tokens to the corresponding model. Page 4 lists all agents and models. Select “Models” to jump to the ranking and see which agents reported usage for each model.

The receipt lists agents with activity in the selected year. Models need a recorded name and positive token usage. Percentages use all recorded tokens, including those labeled “Model not recorded”. Prompt-only histories contribute sessions and activity times. If a proxy logs only an alias, the receipt shows that alias. Coverage depends on logs still available locally. Deleted and cloud-only conversations are outside the local scan.

Missing folders, corrupt JSONL lines, and locked databases do not crash the CLI.

## Privacy

- The scanner and receipt generator run offline, with no upload or telemetry.
- The H5 pages and poster only show aggregates, agent/model names, the persona, and the covered date range.
- Code snippets, file paths, project names, raw prompts, and secrets stay out of the review.
- Thanks / pushback phrases are stored as counts only.
- `--lan` listens on the LAN only when you ask for it, and only with the token generated for that run. The phone and computer must be on the same Wi-Fi / local network.

Claude Code keeps about 30 days of transcripts by default. Coverage follows whatever is still on disk.

## Development

The CLI supports Node.js 20+. For full scanning and tests, use Node.js 22.15+ or 24+. When built-in SQLite or Zstandard support is missing, the CLI tries the local `sqlite3` and `zstd` commands. The terminal identifies agents affected by database or compression errors.

```bash
npm install
npm test
node dist/cli.js --demo --no-open
npm start
```

`npm start` serves the sample H5 on `PORT` or `3000` for an online preview. It shows demo data only and does not read real logs from the host.

## License

MIT. The vendored QR library `qrcode-generator` is also MIT; see `vendor/LICENSE.qrcode-generator`.

If this receipt was useful, star [github.com/velist/coding-wrapped](https://github.com/velist/coding-wrapped) ⭐
