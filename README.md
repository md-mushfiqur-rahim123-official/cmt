# cmt

**AI-powered commit message generator. Works with local Ollama models — no API key, no data leaves your machine.**

```
cmt
```

## Why cmt?

Writing good commit messages is tedious. `cmt` reads your git diff and generates a conventional commit message using a local LLM.

- **100% local** — uses Ollama, no API calls
- **No API keys** — no OpenAI, no Anthropic, no costs
- **Privacy** — your code never leaves your machine
- **Single command** — just run `cmt` in any git repo

## Quick Start

```bash
# Install
npm install -g cmt-ai

# Or run directly
npx cmt-ai

# In any git repo with changes staged:
cmt
```

You need [Ollama](https://ollama.ai) running locally with a model:

```bash
ollama pull codellama
ollama serve
```

## Examples

```bash
# Generate and commit
cmt

# Show suggested message without committing
cmt -d

# Use a specific model
cmt -m llama3.2

# Force a specific commit type
cmt -t fix

# Pass a message directly (bypasses AI)
cmt "fix: resolve login redirect issue"
```

## How It Works

1. Reads your `git diff`
2. Sends it to a local Ollama model
3. Model generates a conventional commit message
4. Applies it with `git commit -m`

## Requirements

- [Ollama](https://ollama.ai) installed and running
- A pulled model (e.g., `ollama pull codellama`)

## License

MIT
