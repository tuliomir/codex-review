import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFile, access } from "node:fs/promises";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECT_ROOT = resolve(__dirname, "..");

const log = (msg: string) => process.stderr.write(`[codex-review] ${msg}\n`);

const REASONING_EFFORTS = ["low", "medium", "high", "max"] as const;

const server = new McpServer(
  {
    name: "codex-review",
    version: "1.0.0",
  },
  {
    capabilities: { tools: {} },
  }
);

server.tool(
  "codex_review",
  "Request a code review from OpenAI Codex CLI. Analyzes the diff against a base branch and returns structured feedback.",
  {
    base_branch: z.string().default("main").describe("Branch to diff against"),
    reasoning_effort: z
      .enum(REASONING_EFFORTS)
      .default("medium")
      .describe("Codex reasoning depth"),
    instructions_file: z
      .string()
      .optional()
      .describe("Path to a file with review instructions"),
    instructions: z
      .string()
      .optional()
      .describe("Inline review instructions"),
    pr_url: z.string().optional().describe("PR URL for context"),
    working_directory: z
      .string()
      .optional()
      .describe("Repo directory to review (defaults to server cwd)"),
    timeout_ms: z
      .number()
      .default(300_000)
      .describe("Timeout in milliseconds (default: 5 minutes)"),
  },
  async (params) => {
    const {
      base_branch,
      reasoning_effort,
      instructions_file,
      instructions,
      pr_url,
      working_directory,
      timeout_ms,
    } = params;

    const cwd = working_directory || process.cwd();

    // 1. Verify codex is installed
    try {
      await execFileAsync("codex", ["--version"], { timeout: 5_000 });
    } catch (err: any) {
      if (err.code === "ENOENT") {
        return errorResult(
          "Codex CLI not found. Install it with: npm i -g @openai/codex"
        );
      }
      return errorResult(`Failed to verify Codex installation: ${err.message}`);
    }

    // 2. Check for empty diff
    try {
      const { stdout: diffStat } = await execFileAsync(
        "git",
        ["diff", `${base_branch}...HEAD`, "--stat"],
        { cwd, timeout: 10_000 }
      );
      if (!diffStat.trim()) {
        return jsonResult({
          review: "No changes to review against " + base_branch,
          exit_code: 0,
          reasoning_effort,
        });
      }
    } catch (err: any) {
      log(`Warning: could not check diff stat: ${err.message}`);
      // Continue anyway — codex review will handle this
    }

    // 3. Resolve instructions
    let instructionsText = "";

    if (instructions_file) {
      const filePath = resolve(cwd, instructions_file);
      try {
        await access(filePath);
      } catch {
        return errorResult(`Instructions file not found: ${filePath}`);
      }
      instructionsText = await readFile(filePath, "utf-8");
    }

    if (instructions) {
      instructionsText = instructionsText
        ? `${instructionsText}\n\n${instructions}`
        : instructions;
    }

    if (!instructionsText) {
      const defaultPath = join(PROJECT_ROOT, "instructions", "default-review.md");
      try {
        instructionsText = await readFile(defaultPath, "utf-8");
      } catch {
        instructionsText = "Review the code changes for bugs, security issues, and code quality.";
      }
    }

    if (pr_url) {
      instructionsText = `PR: ${pr_url}\n\n${instructionsText}`;
    }

    // 4. Build codex review command args
    const args: string[] = [
      "review",
      "--base",
      base_branch,
      "-c",
      `model_reasoning_effort="${reasoning_effort}"`,
      instructionsText,
    ];

    log(`Running: codex ${args.slice(0, 4).join(" ")} ...`);

    // 5. Execute codex review
    try {
      const { stdout, stderr } = await execFileAsync("codex", args, {
        cwd,
        timeout: timeout_ms,
        maxBuffer: 10 * 1024 * 1024, // 10 MB
        env: { ...process.env },
      });

      if (stderr) {
        log(`Codex stderr: ${stderr.slice(0, 500)}`);
      }

      return jsonResult({
        review: stdout,
        exit_code: 0,
        reasoning_effort,
      });
    } catch (err: any) {
      // Timeout
      if (err.killed) {
        return errorResult(
          `Review timed out after ${Math.round(timeout_ms / 1000)}s. Try increasing timeout_ms or reviewing a smaller diff.`
        );
      }

      // Auth errors
      const stderrLower = (err.stderr || "").toLowerCase();
      if (
        stderrLower.includes("authenticate") ||
        stderrLower.includes("login") ||
        stderrLower.includes("unauthorized")
      ) {
        return errorResult(
          "Codex is not authenticated. Run 'codex login' in your terminal to authenticate."
        );
      }

      // Other errors
      const output = err.stdout || err.stderr || err.message;
      return errorResult(`Codex review failed (exit ${err.code}): ${output}`);
    }
  }
);

function jsonResult(data: {
  review: string;
  exit_code: number;
  reasoning_effort: string;
}) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errorResult(message: string) {
  return {
    content: [{ type: "text" as const, text: message }],
    isError: true,
  };
}

// Start the server
const transport = new StdioServerTransport();
await server.connect(transport);
log("Server started");
