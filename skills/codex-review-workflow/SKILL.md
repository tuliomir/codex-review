---
name: codex-review-workflow
description: Use when the user asks to "get a codex review", "request review from codex", "run codex review", "have openai review my code", "get a second opinion from codex", "cross-model review", or mentions using Codex for code review. Orchestrates multi-round automated code review using the Codex CLI.
---

# Codex Review Workflow

Use the `/codex-review` command to request a code review from OpenAI's Codex CLI. The review feedback flows back into this session so fixes can be implemented automatically.

## Quick Start

- `/codex-review` — run a 2-round review at high reasoning effort
- `/codex-review --effort max` — maximum reasoning depth
- `/codex-review --rounds 3` — up to 3 review-fix rounds
- `/codex-review --confirm` — approve each fix before applying
- `/codex-review --base develop` — diff against a specific branch
- `/codex-review --instructions "Focus on security vulnerabilities"`
- `/codex-review --instructions-file ./review-guidelines.md` — use a custom instructions file

## How It Works

1. Detects current branch, base branch, and PR URL automatically
2. Calls Codex via the `codex_review` MCP tool
3. Parses structured feedback from Codex
4. Implements fixes (automatically or with confirmation)
5. Re-runs review for the next round
6. Repeats until clean or max rounds reached

## Troubleshooting

- **"Codex CLI not found"** — install with `npm i -g @openai/codex`
- **"Not authenticated"** — run `codex login` in your terminal
- **Timeout errors** — use a larger `timeout_ms` or review a smaller diff
- **Empty diff** — make sure changes are committed, or use `--base` to specify the correct base branch
