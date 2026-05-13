#!/usr/bin/env node
import { execSync } from "child_process";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { Command } from "commander";
import chalk from "chalk";

const program = new Command();

program
  .name("cmt")
  .description("AI-powered commit message generator. Works with local Ollama models — no API key needed.")
  .version("1.0.0")
  .argument("[message]", "Optional commit message to use directly")
  .option("-m, --model <model>", "Ollama model to use", "codellama")
  .option("-t, --type <type>", "Conventional commit type: feat, fix, chore, docs, refactor, test, style", "auto")
  .option("-d, --diff-only", "Show suggested message without committing")
  .option("-H, --no-hook", "Skip git hook (use --no-verify)")
  .action(async (message, options) => {
    try {
      if (message) {
        execSync(`git commit -m "${message}"`, { stdio: "inherit" });
        return;
      }

      const diff = getGitDiff();
      if (!diff) {
        console.log(chalk.yellow("  No changes to commit."));
        process.exit(0);
      }

      console.log(chalk.cyan("\n  cmt — generating commit message...\n"));
      console.log(chalk.dim(`  Changes detected: ${diff.split("\n").length} lines\n`));

      const aiMsg = await generateMessage(diff, options.model, options.type);

      if (options.diffOnly) {
        console.log(chalk.white(`\n${aiMsg}\n`));
        return;
      }

      console.log(chalk.cyan(`\n  Suggested: ${aiMsg}\n`));
      console.log(chalk.dim("  Committing...\n"));

      execSync(`git commit -m "${aiMsg}"`, { stdio: "inherit" });

    } catch (e: any) {
      console.error(chalk.red(`  Error: ${e.message}`));
      process.exit(1);
    }
  });

program.parse();

function getGitDiff(): string {
  try {
    execSync("git rev-parse --git-dir", { stdio: "pipe" });
  } catch {
    throw new Error("Not in a git repository");
  }

  const staged = execSync("git diff --cached --stat", { encoding: "utf-8" });
  if (staged.trim()) {
    return execSync("git diff --cached", { encoding: "utf-8" });
  }

  const unstaged = execSync("git diff --stat", { encoding: "utf-8" });
  if (unstaged.trim()) {
    return execSync("git diff", { encoding: "utf-8" });
  }

  return "";
}

async function generateMessage(diff: string, model: string, type: string): Promise<string> {
  const systemPrompt = `You are a git commit message generator. Generate a concise, conventional commit message based on the git diff provided.

Rules:
- Format: type(scope): short description
- Types: feat (new feature), fix (bug fix), chore (maintenance), docs (documentation), refactor (code change), test (tests), style (formatting)
- Keep the first line under 72 characters
- Use imperative mood ("add" not "added")
- Do NOT add a body — one line only
- Do NOT include markdown or backticks
- Be specific about what changed`;

  const userPrompt = `Generate a conventional commit message for this diff:\n\n${diff.slice(0, 3000)}`;

  if (!isOllamaRunning()) {
    throw new Error("Ollama is not running. Start it with: ollama serve");
  }

  const response = await fetch("http://localhost:11434/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    if (text.includes("model not found")) {
      throw new Error(`Model '${model}' not found. Run: ollama pull ${model}`);
    }
    throw new Error(`Ollama error: ${text}`);
  }

  const data = await response.json();
  let msg = (data.message?.content || "").trim();
  msg = msg.replace(/^["']|["']$/g, "");

  if (type && type !== "auto") {
    const prefix = `${type}: `;
    if (!msg.startsWith(prefix)) {
      msg = `${prefix}${msg}`;
    }
  }

  return msg;
}

function isOllamaRunning(): boolean {
  try {
    const result = execSync("ollama --version", { encoding: "utf-8", stdio: "pipe" });
    return result.includes("ollama");
  } catch {
    return false;
  }
}
