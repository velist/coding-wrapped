# coding-wrapped

If this year-end receipt helped, star the repo ⭐  
[github.com/velist/coding-wrapped](https://github.com/velist/coding-wrapped)

`npx coding-wrapped-2026` is a 100% local, zero-network, zero-telemetry 2026 year-end review for Coding Agents.

It reads session logs already on your machine, opens an 8-page swipeable H5 receipt in the browser, and builds a downloadable 9:16 PNG poster. The QR code is generated offline and points to the open-source repo.

中文说明: [README.md](./README.md)

## Quick start

After the npm publish:

```bash
npx coding-wrapped-2026
npx coding-wrapped-2026 --lan
npx coding-wrapped-2026 --demo
```

Prebuilt GitHub Release tarball (no local build, and no npm `EALLOWGIT` block):

```bash
npx --yes https://github.com/velist/coding-wrapped/releases/download/v1.0.0/coding-wrapped-2026-1.0.0.tgz
npx --yes https://github.com/velist/coding-wrapped/releases/download/v1.0.0/coding-wrapped-2026-1.0.0.tgz --lan
npx --yes https://github.com/velist/coding-wrapped/releases/download/v1.0.0/coding-wrapped-2026-1.0.0.tgz --demo
```

`--lan`: Make sure your phone and computer are on the same Wi-Fi / local network before scanning.

- The default bind address is `127.0.0.1`.
- `--lan` binds the LAN and prints a terminal QR code with a one-time token, so a phone on the same Wi-Fi / local network can open the receipt. The phone and computer must be on the same Wi-Fi / local network. Requests without the token are rejected.
- `--demo` loads sample data, marked DEMO DATA.

| Flag | Meaning |
| --- | --- |
| `--demo` | Load sample data, marked DEMO DATA |
| `--lan` | LAN viewing with a terminal QR code and access token. Phone and computer must be on the same Wi-Fi / local network |
| `--year 2026` | Year to scan. Default: 2026 |
| `--port 4173` | Port. Default: ephemeral |
| `--no-open` | Do not open the browser |
| `--out wrapped.html` | Write a self-contained offline HTML file |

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
- `--lan` listens on the LAN only when you ask for it, and only with the token generated for that run. The phone and computer must be on the same Wi-Fi / local network.

Claude Code keeps about 30 days of transcripts by default. Coverage follows whatever is still on disk.

## Development

Node.js 20+. SQLite uses built-in `node:sqlite`, so install does not need a native compiler.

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
