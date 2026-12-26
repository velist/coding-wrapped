<p align="center">
  <a href="#see-the-dossier"><img src="./docs/readme/en/hero.webp" width="100%" alt="A 2026 Human × AI annual dossier and ID card."></a>
</p>

<h1 align="center">Coding Wrapped</h1>

<p align="center">
  Who really wrote the code this year? The logs kept score.<br>
  Scan 24 Coding Agents locally and turn your tokens, crew, rhythm and phrases into a nine-page annual dossier and one shareable ID card.
</p>

<p align="center">
  <a href="#see-the-dossier">18s demo</a> ·
  <a href="#generate-your-dossier">Generate yours</a> ·
  <a href="#supported-agents">Sources</a> ·
  <a href="./README.md">中文</a>
</p>

```bash
npx @velist/coding-wrapped
```

Run it on the computer where you code. On first use, npx downloads the tool from [npm](https://www.npmjs.com/package/@velist/coding-wrapped). Node.js 22.15+ or 24+ is recommended.

By default it merges native Agent logs, Magpie `~/.config/magpie/usage.jsonl` and CC Switch `~/.cc-switch/cc-switch.db`. When the same session appears in several ledgers, native records with prompt history win and external ledgers only fill missing token usage. Inspect one source with `--source native`, `--source magpie` or `--source cc-switch`.

## See the dossier

<p align="center">
  <a href="#generate-your-dossier"><img src="./docs/readme/en/demo.gif" width="302" alt="Nine-page Human × AI dossier walkthrough."></a>
  <img src="./docs/readme/en/poster.png" width="368" alt="English ID card example with agent, model, activity and phrase evidence.">
</p>

> **After-Hours Resident** · 41% of activity happened after hours. The latest record stopped at 08.14 03:47. The terminal stayed on until dawn.
>
> Annual line　08.14. Busiest day, latest night.

Try the built-in sample with `--demo`.

```bash
npx @velist/coding-wrapped --demo
```

Select **Open dossier**, swipe or use the arrow keys. The sample contains **412 sessions**. Tap the total to switch between tokens, novel-length reads and API estimate. Tap an Agent to expand its model evidence. Tap the verification stamp to replay its animation.

The final page generates a 1080 × 1920 Human × AI ID card. Pages without evidence are skipped. Press `Ctrl+C` in the terminal to stop the server.

<p align="center">
  <img src="./docs/readme/en/trio.webp" width="100%" alt="Command ratio, annual verdict and ID card export."
</p>

<details>
<summary><b>Open the nine-page summary</b></summary>

![Dossier cover, total, command ratio, compute ledger, Agent map, 24-hour curve, communication, annual verdict and ID card](./docs/readme/en/pages.webp)

```text
2026 HUMAN × AI DOSSIER · DEMO DATA
───────────────────────────────────
Annual verdict    After-Hours Resident
Total usage       148.6M tokens
Sessions          412
Lead crew         Claude Code · 68%
Top model         Claude Opus 4.5
Latest record     08.14 03:47
Command ratio     1 prompt / 3.4 turns
Polite / fixes    127 / 89
───────────────────────────────────
2026 archived. Compare again next year.
```

</details>

## Same total, different dossier

These three simulated ID cards use the same total token count. Their profiles change with compute structure, model topology and work rhythm.

![Three ID cards with the same total and different output, cache and multi-model profiles.](./docs/readme/en/compare.webp)

- Input, output, cache reads and cache writes create different compute labels.
- Agent count, model count, shares and cross-tool reuse create different crew maps.
- Command ratio, longest session, after-hours share, streak length and polite/fix phrases create different lines.
- The main title, two runners-up, annual line and dossier note use separate signals to reduce repetition.
- The same logs always produce the same result. Copy is deterministic.

[See title rules](./src/persona.ts) · [See dossier copy rules](./src/receipt.ts)

## Annual titles

Titles come from evidence in the local logs. The scorer selects **one main title** and up to **two runners-up**.

| Signal | Example titles | Evidence |
| --- | --- | --- |
| Collaboration | Prompt Foreman | One prompt drives at least 3.5 Agent turns |
| Rhythm | After-Hours Resident / Daylight Coder | After-hours and daylight shares |
| Communication | Final Say / Cyber Courtesy | Fix and polite phrase ratios |
| Compute | Token Heavyweight / Output Engine / Cache Architect | Volume, output share and cache hit rate |
| Crew topology | Multi-Agent Operator / Single-Model Purist / Model Balancer | Agent and model shares |
| Endurance | Marathon Session / Streak Keeper | Longest session and consecutive days |
| Density | Heavyweight Sessions | Tokens per session and session count |

With no sessions you get **Dossier Pending**. One to three sessions get **First Handshake**. A normal four-plus-session history gets **Daily Collaborator**. Titles describe log patterns. They do not infer a job, mood or external rank.

## Generate your dossier

First inspect coverage, sessions and model evidence for every source.

```bash
npx @velist/coding-wrapped --diagnose
npx @velist/coding-wrapped --lan
```

`--diagnose` lists native logs, Magpie and CC Switch independently. Model preference uses Magpie `served` and CC Switch `model`, never `provider` or a requested alias. CC Switch `input_token_semantics` is respected when reconstructing fresh input, cache reads and cache writes.

For a computer-only view, run `npx @velist/coding-wrapped`.

<details>
<summary>Download the 1.3.0 package for offline use</summary>

On an online computer, run `npm pack @velist/coding-wrapped@1.3.0`. Move the `.tgz` file to a Node.js computer and run:

```bash
npx --offline --yes ./velist-coding-wrapped-1.3.0.tgz --diagnose
npx --offline --yes ./velist-coding-wrapped-1.3.0.tgz --lan
```

</details>

### View it on a phone

> [!NOTE]
> **For your own dossier**, scan the QR printed by `--lan` or under **Send to phone** on the cover. The link works only while the local server is running.<br>
> **For friends**, export the ID card from the final page. Its QR opens the GitHub project.

1. Connect the phone and computer to the same Wi-Fi, or connect the computer to the phone’s hotspot. Keep the terminal running.
2. **Use the system camera or Google Lens and open the link in a browser.** If WeChat keeps loading, rescan with the system camera. When Chrome asks about nearby devices or local network access, select **Continue** and allow it.
3. After a network change, wait a few seconds for the computer to refresh its address, then scan the newest QR. Restarting the server also requires a new scan.

<details>
<summary>Phone still cannot open it?</summary>

| Computer status | What to check |
| --- | --- |
| Waiting for your phone | Local-network permission, VPN routing, guest-network isolation and the Node.js inbound firewall rule. |
| Link incomplete or expired | Scan again or paste the complete `?token=…` URL into a browser. |
| Dossier sent, waiting for the phone | The computer sent the page but has not received the first-screen acknowledgement. Try the system browser. |
| Phone opened the dossier | The browser confirmed the first screen. |

With multiple network adapters, choose the computer’s Wi-Fi address in the dialog or run `npx @velist/coding-wrapped --lan-ip 192.168.1.8`. If the network blocks device-to-device access, export a single file with `npx @velist/coding-wrapped --out wrapped.html` and open it on the phone.

</details>

### Common flags

| Flag | Purpose |
| --- | --- |
| `--demo` | Load built-in sample data |
| `--lan` | Share over the LAN with a QR in the terminal and on the dossier cover |
| `--lan-ip 192.168.1.8` | Prefer a specified local IPv4 address |
| `--diagnose` | List coverage, sessions, tokens and models for every source, then exit |
| `--source auto` | Merge native logs, Magpie and CC Switch, the default |
| `--source native` | Read only native Agent logs |
| `--source magpie` | Read Magpie `usage.jsonl` |
| `--source cc-switch` | Read CC Switch `proxy_request_logs` |
| `--year 2026` | Select the year, default 2026 |
| `--port 4173` | Port, default random |
| `--no-open` | Do not open the browser automatically |
| `--out wrapped.html` | Write one self-contained offline HTML file |

## Supported Agents

The scanner supports Claude Code, Codex, Cursor, OpenCode, Gemini CLI, Kimi Code, Qwen Code, GitHub Copilot CLI, Cline, Roo Code, Kilo Code, VS Code Copilot Chat, Antigravity, DeepSeek Harness, OpenClaw, Pi, Oh My Pi, Hermes Agent, Qoder, MiniMax Code, ZCode, CodeBuddy, WorkBuddy and Grok Build. That is 24 sources. Only sources with activity in the selected year appear in the dossier.

<details>
<summary><b>Open log locations and formats</b></summary>

1. Claude Code — `~/.claude/projects/**/*.jsonl`, subagents and `history.jsonl`.
2. Codex CLI — `~/.codex/sessions/**/rollout-*.jsonl`, archived sessions and `.jsonl.zst`.
3. Cursor IDE + CLI — `state.vscdb` `cursorDiskKV` and `~/.cursor/chats/`.
4. OpenCode — `opencode.db` `message` and `session_message`, plus legacy JSON storage.
5. Gemini CLI — JSON and JSONL sessions under `~/.gemini/tmp/`.
6. Kimi Code — `~/.kimi-code/sessions/`, `~/.kimi/sessions/` and desktop runtime logs.
7. Qwen Code — `~/.qwen/`.
8. GitHub Copilot CLI — `~/.copilot/session-state/*/events.jsonl` and `~/.copilot/otel/**/*.jsonl`.
9. Cline — VS Code `globalStorage/saoudrizwan.claude-dev/tasks/`.
10. Roo Code — VS Code `globalStorage/rooveterinaryinc.roo-cline/tasks/`.
11. Kilo Code — `~/.local/share/kilo/kilo.db` and task directories.
12. VS Code Copilot Chat — `workspaceStorage/*/chatSessions/` and `globalStorage/emptyWindowChatSessions/`.
13. Antigravity — session records under `~/.gemini/antigravity*/brain/`.
14. DeepSeek Harness — JSONL and compressed sessions under `~/.dsh/sessions/`.
15. OpenClaw — `~/.openclaw/agents/*/sessions/` and agent SQLite usage tables.
16. Pi — `~/.pi/agent/sessions/`.
17. Hermes Agent — `~/.hermes/state.db` and profile databases.
18. Qoder — `~/.qoder/projects/` and `~/.qoder-cn/projects/`.
19. CodeBuddy — `~/.codebuddy/projects/`.
20. WorkBuddy — `~/.workbuddy/projects/` and `~/.workbuddy-ai/projects/`.
21. Grok Build — Magpie `agent=grok-build` or CC Switch `app_type=grokbuild`.
22. Oh My Pi — Magpie `agent=oh-my-pi` or CC Switch `app_type=omp`.
23. MiniMax Code — Magpie `agent=minimax-code` or CC Switch `app_type=mcode`.
24. ZCode — Magpie `agent=zcode` or CC Switch `app_type=zcode`.

Magpie reads request-level `t`, `agent`, `served`, `in`, `out`, `cache_read`, `cache_write`, `session` and `response_id`. CC Switch reads `proxy_request_logs`, maps `app_type` to an Agent, aggregates by `session_id` and supports older columns. Cross-source records use a ten-minute deduplication window.

</details>

### DeepSeek and Kimi attribution

When a session switches models, usage is attributed per call.

```text
OpenCode · 2026-03-02 → 2026-03-02 · 1 session · 10000 tokens
  DeepSeek V3  6000
  Kimi K2.5  3000
  Model not attributed  1000
```

The remaining 1,000 tokens stay in the total and denominator, with a separate unattributed row. Missing model names are never guessed into a preference.

## Privacy

- Scanning, aggregation, rendering and QR generation happen locally. There is no upload and no telemetry.
- The dossier and ID card show summary numbers, dates, Agents, models and titles. Code, paths, project names, raw prompts and secrets stay on the computer. Polite and fix phrases are kept as counts only.
- The default server listens on the loopback address. `--lan` or `--lan-ip` enables local-network viewing, and the link expires when the terminal server stops.
- After the phone paints its first screen, it sends one empty acknowledgement to this computer. Connection state stays in memory for the current run.

## Development

The CLI supports Node.js 20+. Full scans and tests are best with Node.js 22.15+ or 24+.

```bash
npm ci
npm test
npm start
```

`npm start` serves the built-in demo on `PORT` (default `3000`). To run a personal dossier from source, use `node dist/cli.js --lan` after `npm ci`. Run `npm pack` to build a local package.

## License

[MIT](./LICENSE) · The bundled QR library [qrcode-generator](./vendor/LICENSE.qrcode-generator) is also MIT licensed.

2026 archived. Compare again next year. If this dossier is useful, [star Coding Wrapped on GitHub](https://github.com/velist/coding-wrapped).
