# coding-wrapped

`npx coding-wrapped` is a 100% local, zero-network, zero-telemetry 2026 year-end review for Coding Agents.

It reads session logs already on your machine, opens an 8-page swipeable H5 receipt in the browser, and builds a downloadable 9:16 PNG poster. The QR code is generated offline and points to [github.com/velist/coding-wrapped](https://github.com/velist/coding-wrapped).

中文说明: [README.md](./README.md)

## Quick start

```bash
npx coding-wrapped
```

No local logs yet? Preview the whole flow:

```bash
npx coding-wrapped --demo
```

| Flag | Meaning |
| --- | --- |
| `--demo` | Load sample data, marked DEMO DATA |
| `--year 2026` | Year to scan. Default: 2026 |
| `--port 4173` | Local port. Default: ephemeral |
| `--no-open` | Do not open the browser |
| `--out wrapped.html` | Write a self-contained offline HTML file |

The server binds to `127.0.0.1` only.

## Supported agents

1. Claude Code — `~/.claude/projects/**/*.jsonl`, subagents, and `history.jsonl`. Repeated `usage` on the same `message.id` is counted once.
2. Codex CLI — `~/.codex/sessions/**/rollout-*.jsonl` and `archived_sessions`, including `.jsonl.zst`. Only `last_token_usage` is summed.
3. Cursor IDE + CLI — read-only `state.vscdb` via `cursorDiskKV`, plus `~/.cursor/chats/`. `ItemTable` is never read. Sessions without token counts still contribute prompts, timestamps, and the late-night record.
4. OpenCode — `opencode.db` and legacy `storage/` JSON. Claude proxy turns are skipped when Claude Code logs were already counted.
5. Gemini CLI — `~/.gemini/tmp/`, plus Antigravity at `~/.gemini/antigravity-cli/brain/`.
6. Kimi Code — `~/.kimi-code/sessions/` and `~/.kimi/`.
7. Qwen Code — `~/.qwen/`.
8. GitHub Copilot CLI — `~/.copilot/session-state/*/events.jsonl` and `~/.copilot/otel/**/*.jsonl`.
9. Cline — VS Code `globalStorage/saoudrizwan.claude-dev/tasks/`.
10. Roo Code — VS Code `globalStorage/rooveterinaryinc.roo-cline/tasks/`.

Missing folders, corrupt JSONL lines, and locked databases do not crash the CLI.

## Privacy

- No network, no upload, no telemetry.
- The H5 pages and poster only show aggregates, agent/model names, the persona, and the covered date range.
- Code snippets, file paths, project names, raw prompts, and secrets stay out of the review.
- Thanks / pushback phrases are stored as counts only.

Claude Code keeps about 30 days of transcripts by default. Coverage follows whatever is still on disk.

## Development

Node.js 20+. SQLite uses built-in `node:sqlite`, so install does not need a native compiler.

```bash
npm install
npm test
node dist/cli.js --demo --no-open
```

## License

MIT. The vendored QR library `qrcode-generator` is also MIT; see `vendor/LICENSE.qrcode-generator`.
