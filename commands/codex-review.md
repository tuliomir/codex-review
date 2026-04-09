---
allowed-tools: mcp__codex-review__codex_review, Bash(git *), Bash(gh pr view *)
description: Request a code review from OpenAI Codex CLI and implement fixes
user-invocable: true
---

# Codex Review

## Current Context

- **Branch**: !`git branch --show-current`
- **PR URL**: !`gh pr view --json url -q .url 2>/dev/null || echo "No open PR found"`
- **Base branch**: !`git rev-parse --verify main >/dev/null 2>&1 && echo "main" || echo "master"`
- **Diff summary**: !`BASE=$(git rev-parse --verify main >/dev/null 2>&1 && echo "main" || echo "master"); git diff "$BASE"...HEAD --stat 2>/dev/null || echo "Could not compute diff"`

## Arguments

This command accepts optional flags:
- `--base <branch>` — base branch to diff against (default: auto-detected above)
- `--effort <low|medium|high|max>` — Codex reasoning depth (default: `high`)
- `--rounds <N>` — max review-fix rounds (default: 2, max: 5)
- `--confirm` — require approval before implementing each batch of fixes
- `--instructions <text>` — custom review instructions
- `--instructions-file <path>` — path to a file with review instructions

## Your Task

Perform an iterative code review using Codex CLI via the `mcp__codex-review__codex_review` MCP tool. Follow these steps precisely.

### Step 1: Parse Parameters

From the arguments provided (if any) and the context above, determine:

- `base_branch`: from `--base` flag, or use the auto-detected base branch above
- `reasoning_effort`: from `--effort` flag, or default to `"high"`
- `max_rounds`: from `--rounds` flag, or default to `2`. Cap at `5`.
- `confirm_mode`: `true` if `--confirm` flag is present, `false` otherwise
- `pr_url`: from context above (if an open PR exists)
- `instructions`: from `--instructions` flag if provided
- `instructions_file`: from `--instructions-file` flag if provided

Announce the parameters you'll use before starting.

### Step 2: Run Review Loop

For each round (starting at round 1, up to `max_rounds`):

#### 2a. Request Review

Call the `mcp__codex-review__codex_review` tool with:
```
base_branch: <detected>
reasoning_effort: <detected>
pr_url: <if available>
instructions: <if provided>
instructions_file: <if provided>
```

#### 2b. Parse and Present Feedback

Parse the JSON response. Extract the `review` field.

- If the review indicates no issues or the code is clean, announce success and **stop the loop**.
- Otherwise, present a concise summary of all issues found, grouped by severity (critical > important > minor).

#### 2c. Implement Fixes

If `confirm_mode` is `true`:
- List each issue and your proposed fix
- Ask the user which fixes to apply
- Implement only approved fixes

If `confirm_mode` is `false`:
- Implement all fixes automatically
- Briefly describe each fix as you make it

#### 2d. Continue or Stop

After implementing fixes:
- If this was the last round (`current_round >= max_rounds`), proceed to Step 3
- Otherwise, announce the next round and go back to 2a

### Step 3: Final Summary

Output a summary including:
- Total rounds performed
- Issues found per round (with severity breakdown)
- Issues fixed
- Any remaining issues that were not addressed (with reasons)

**Do NOT commit changes.** Leave that decision to the user.
