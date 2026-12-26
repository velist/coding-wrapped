<p align="center">
  <a href="#a-sample-receipt"><img src="./docs/readme/en/hero.webp" width="100%" alt="Your year with AI, itemized. Watch the 2026 sample receipt."></a>
</p>

<h1 align="center">Coding Wrapped</h1>

<p align="center">
  You order, AI cooks. Your year with AI on one receipt.<br>
  Up to 9 pages, one tear-off poster, 24 local sources.
</p>

<p align="center">
  <a href="#a-sample-receipt">18s demo</a> ·
  <a href="#print-your-receipt">Print yours</a> ·
  <a href="#supported-agents">Sources</a> ·
  <a href="./README.md">中文</a>
</p>

```bash
npx @velist/coding-wrapped
```

Run this in your terminal to print your own receipt. On first use, npx downloads the tool from [npm](https://www.npmjs.com/package/@velist/coding-wrapped). We recommend Node.js 22.15+ or 24+.

By default the scanner combines native Agent logs, Magpie `~/.config/magpie/usage.jsonl`, and CC Switch `~/.cc-switch/cc-switch.db`. When the same session appears in more than one ledger, the native transcript is preferred for prompt details and the external record only fills a native session that has no token counters. Use `--source native`, `--source magpie`, or `--source cc-switch` to inspect one ledger by itself.

## A sample receipt

<p align="center">
  <a href="#print-your-receipt"><img src="./docs/readme/en/demo.gif" width="302" alt="Nine-page receipt walkthrough. Select to see how to print your own."></a>
  <img src="./docs/readme/en/poster.png" width="368" alt="Exported poster. Claude Code accounted for 68% of tokens, the last night order was at 03:47, and there were 127 polite phrases and 89 fix phrases.">
</p>

> **Late-Night Regular** · 41% after hours. Last order at 08.14 03:47. The kitchen kept a light on.
>
> Order note · 08.14. Busiest day, latest night.

To try this receipt, use `--demo` to load the built-in sample.

```bash
npx @velist/coding-wrapped --demo
```

Select **Print receipt** and swipe or use the arrow keys. This sample covers **412 sessions**. Tap the total to switch units, replay an order, open an agent’s model list or stamp your title three times. Pages with no evidence are skipped. Pull down on the last page or press **Save stub PNG** to save a 1080 × 1920 poster. Press `Ctrl+C` in the terminal to stop the server.

<p align="center">
  <img src="./docs/readme/en/trio.webp" width="100%" alt="The sample order ratio, Late-Night Regular title and tear-off poster.">
</p>

<details>
<summary><b>See all nine pages as stills and read the text version</b></summary>

![Cover, total, order ratio, kitchen, agents and models, hours, table talk, title and poster](./docs/readme/en/pages.webp)

```text
2026 RECEIPT · DEMO DATA
───────────────────────────────
Title         Late-Night Regular
Tokens        148.6M
Sessions      412
Top agent     Claude Code · 68%
Top model     Claude Opus 4.5
Latest entry  08.14 03:47
Order ratio   3.4 turns per prompt
Polite / fix  127 / 89
───────────────────────────────
See you next year.
```

</details>

## Same 148.6M tokens. Three different orders.

All three simulated receipts earned **Late-Night Regular**. Even the time of the latest order matches. The first two also share a top model.

![Three receipts with the same total. The first favors output, the second has heavy cache reads, the third has six models.](./docs/readme/en/compare.webp)

Usage, model mix and working habits determine the stamps and order note. The same logs produce the same receipt.

- **Order ratio** counts only sessions that recorded both prompts and agent turns.
- **Model preference stamps** use labeled tokens. With partial usage data or at least 30% unlabeled tokens, the detailed rows remain and the preference stamp is skipped.
- **Portion sizes** range from a taster to a board seat. Partial totals get no size label.

[See how the stamps and notes work](./src/receipt.ts)

## Which title did you earn?

Are you a **Late-Night Regular** or a **Send-It-Back specialist**? The receipt awards **one title** and up to **two runners-up**. These examples come from three different sets of sample records.

| Title | On the receipt |
| --- | --- |
| All Talk, All Action | 200 prompts, 660 agent turns. That's 3.3 turns per prompt. |
| Send It Back | 265 fix and error phrases, 127 polite ones. You get the final say. |
| Long Haul | 98 turns spanning 154 minutes from first entry to last. Roll credits. |

The other seven titles are Late-Night Regular, Token Tycoon, Regular’s Rate, Agent Sampler, Model Sampler, The Usual and Streak Keeper.

<details>
<summary>Does one late night earn Late-Night Regular?</summary>

Late-Night Regular requires at least four sessions and 20 or more events between 22:00 and 05:59. Those events must account for at least 25% of all activity. When several titles qualify, the highest score wins. Session duration spans the first and last entries.

One to three sessions earn First Order. Other receipts that fall outside the ten titles get À La Carte or House Regular based on session count. [See the scoring rules](./src/persona.ts)

</details>

## Print your receipt

Open a terminal on the computer you code on. The first command lists coverage dates, sessions and models for each source. The second opens your receipt and generates a phone QR.

```bash
npx @velist/coding-wrapped --diagnose
npx @velist/coding-wrapped --lan
```

`--diagnose` lists Magpie and CC Switch as separate sources so you can verify the Agent, session, and served model records. Model preference uses Magpie's `served` field and CC Switch's `model` field. Provider names and requested aliases are not treated as models. CC Switch `input_token_semantics` is normalized into fresh input, cache reads, and cache writes using the format's own definition.

For a preview on this computer only, run `npx @velist/coding-wrapped`.

<details>
<summary>Download 1.2.0 and run offline</summary>

Run `npm pack @velist/coding-wrapped@1.2.0` on a connected computer. Transfer the `.tgz` file to a computer with Node.js installed, then run these commands in the same folder.

```bash
npx --offline --yes ./velist-coding-wrapped-1.2.0.tgz --diagnose
npx --offline --yes ./velist-coding-wrapped-1.2.0.tgz --lan
```

</details>

### View on a phone

> [!NOTE]
> **For your own receipt**, scan the QR from `--lan` in the terminal or under **Send to phone** on the cover. Anyone on your local network with that link can see this receipt while the server is running.<br>
> **For friends**, share the poster from the last page. Its QR opens this GitHub repository.

1. Use the same Wi-Fi or connect your computer to your phone’s hotspot. Keep the terminal open.
2. **Scan with the phone camera or Google Lens and open in your browser.** If WeChat stalls, scan again with the camera. In Chrome, tap **Continue** and allow **Nearby devices** or **Local network** access when prompted.
3. After switching networks, give the terminal and desktop QR a few seconds to update. Scan the newest code after a network change or a server restart.

<details>
<summary>Still waiting? Check the status in the desktop QR dialog</summary>

| Status | What to do |
| --- | --- |
| Waiting for your phone | No request has arrived. Check local network permissions, VPN routing, guest Wi-Fi isolation and your firewall’s inbound rule for Node.js. |
| Link incomplete or expired | Rescan or copy the full link including `?token=…` into your browser. |
| Sent. Waiting for the receipt to open | The computer sent the page and is waiting for confirmation. If the screen is blank, try your phone’s default browser. |
| Receipt opened on your phone | The browser has confirmed the first screen is ready. |

With multiple interfaces, choose the computer’s Wi-Fi address in the dialog or run `npx @velist/coding-wrapped --lan-ip 192.168.1.8` with its actual local IPv4 address. If your network blocks device-to-device traffic, run `npx @velist/coding-wrapped --out wrapped.html` and transfer the file to your phone to open in a browser.

</details>

### Flags

| Flag | Meaning |
| --- | --- |
| `--demo` | Load sample data, marked DEMO DATA |
| `--lan` | Share over the LAN with a QR in the terminal and desktop receipt |
| `--lan-ip 192.168.1.8` | Enable LAN viewing and prefer the specified local interface for the QR |
| `--diagnose` | Print coverage dates, sessions, tokens and models by agent, then exit |
| `--source auto` | Combine native logs, Magpie and CC Switch. Default |
| `--source native` | Read only each Agent's native local logs |
| `--source magpie` | Read only Magpie `usage.jsonl` |
| `--source cc-switch` | Read only CC Switch `proxy_request_logs` |
| `--year 2026` | Year to scan. Default: 2026 |
| `--port 4173` | Port. Default: ephemeral |
| `--no-open` | Do not open the browser |
| `--out wrapped.html` | Write a self-contained offline HTML file |

## Supported agents

The scanner supports 24 sources, including Claude Code, Codex, Cursor, OpenCode, Kimi Code and DeepSeek Harness. It also recognizes Magpie's `agent` field and CC Switch's `app_type` field. The receipt lists agents with recorded activity in the selected year.

<details>
<summary><b>View all 24 sources and their log locations</b></summary>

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
21. Grok Build — Magpie `agent=grok-build` or CC Switch `app_type=grokbuild`.
22. Oh My Pi — Magpie `agent=oh-my-pi` or CC Switch `app_type=omp`.
23. MiniMax Code — Magpie `agent=minimax-code` or CC Switch `app_type=mcode`.
24. ZCode — Magpie `agent=zcode` or CC Switch `app_type=zcode`.

Magpie rows are read per request from `t`, `agent`, `served`, `in`, `out`, `cache_read`, `cache_write`, `session`, and `response_id`. CC Switch reads `proxy_request_logs`, maps Agents from `app_type`, groups requests by `session_id`, and tolerates older databases that lack newer optional columns. `usage_daily_rollups` is not read because it contains aggregates rather than request details.

</details>

### Where do DeepSeek and Kimi show up?

On the agent page, select **Models** to see which agents recorded each model. Suppose you start an OpenCode session with DeepSeek and switch to Kimi midway through. Running `npx @velist/coding-wrapped --diagnose --year 2026` on that sample prints the following lines.

```text
OpenCode · 2026-03-02 → 2026-03-02 · 1 次会话 · 10000 Tokens
  DeepSeek V3  6000
  Kimi K2.5  3000
  未标明模型 / unattributed  1000
```

OpenCode gets one session. Each model gets its own tokens. The remaining 1,000 appear under **Model not recorded**. Percentages use all 10,000 tokens. Models need an explicit name and positive token usage to appear. If a proxy records an alias, the receipt shows that alias.

If part of the year is missing, check the coverage dates in `--diagnose`. Prompt-only history still contributes sessions and activity times. Older Kimi records with usage alone count toward the Kimi Code total. Coverage depends on logs still on the computer. Deleted and cloud-only conversations fall outside the local scan.

## Privacy

- Scanning, counting, rendering and QR generation run locally with no uploads or telemetry.
- The receipt and poster show totals, dates, agents, models and titles. Code, paths, project names, raw prompts and secrets stay on your computer. Only counts are kept for polite and fix phrases.
- The server listens on localhost by default. The `--lan` and `--lan-ip` flags enable network access for the current run. Stopping the server ends access.
- When the first screen opens, the phone sends an empty confirmation request to your computer. Connection status stays in memory for this run.

## Development

The CLI supports Node.js 20+. Use Node.js 22.15+ or 24+ for full scanning and tests. When built-in SQLite or Zstandard support is missing, the CLI tries the local `sqlite3` and `zstd` commands. The terminal identifies agents affected by database or compression errors.

```bash
npm ci
npm test
npm start
```

`npm start` serves the built-in demo on `PORT` (default `3000`). To run your personal receipt from source, use `node dist/cli.js --lan` after `npm ci`. Run `npm pack` to build a local tarball.

## License

[MIT](./LICENSE) · The bundled [qrcode-generator](./vendor/LICENSE.qrcode-generator) also uses the MIT license.

Thanks for stopping by. See you next year. [Star Coding Wrapped on GitHub](https://github.com/velist/coding-wrapped)
