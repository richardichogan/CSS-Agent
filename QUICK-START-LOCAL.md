# 🚀 Quick Start: Local CSS Model

Get your CSS Agent running with a local model in 5 minutes!

## Step 1: Install Ollama (2 minutes)

```bash
# macOS/Linux
curl -fsSL https://ollama.com/install.sh | sh

# Or on macOS with Homebrew
brew install ollama
```

**Windows**: Download from https://ollama.com/download

---

## Step 2: Download a Model (1 minute)

```bash
# Recommended: CodeLlama 13B (good balance of speed/quality)
ollama pull codellama:13b

# Or faster alternative:
ollama pull codellama:7b
```

---

## Step 3: Configure VS Code (1 minute)

Open VS Code Settings (`Cmd+,` or `Ctrl+,`) and add:

```json
{
  "cssAgent.modelProvider": "auto",
  "cssAgent.localModel.type": "ollama",
  "cssAgent.localModel.name": "codellama:13b"
}
```

**That's it!** The extension will:
- ✅ Try your local model first
- ✅ Fallback to Copilot if local unavailable
- ✅ Use the same 5-phase debugging protocol

---

## Step 4: Test It (1 minute)

1. Press **F5** to launch extension
2. Open Chat: `Cmd+Alt+I`
3. Try: `@css debug centering issue`

You should see:
```
Using local model: codellama:13b
🔍 Phase 1/5: Structure Analysis
...
```

---

## 🎯 That's It!

You now have:
- ✅ Local CSS expert (private, fast, free)
- ✅ Same 5-phase debugging protocol
- ✅ Automatic fallback to Copilot
- ✅ No code sent to cloud

---

## 📖 More Options

See [LOCAL-MODEL-GUIDE.md](./LOCAL-MODEL-GUIDE.md) for:
- Other models (DeepSeek, Qwen, Phi3)
- LM Studio setup
- Troubleshooting
- Advanced configuration

---

## ⚡ Model Recommendations

| Model | Command | Best For |
|-------|---------|----------|
| CodeLlama 13B | `ollama pull codellama:13b` | Balanced (recommended) |
| CodeLlama 7B | `ollama pull codellama:7b` | Speed |
| DeepSeek 6.7B | `ollama pull deepseek-coder:6.7b` | CSS Focus |
| Qwen 7B | `ollama pull qwen2.5-coder:7b` | Latest/Best |

---

## 🔧 Settings Reference

```json
{
  // Try local first, fallback to Copilot
  "cssAgent.modelProvider": "auto",
  
  // Or use local only:
  // "cssAgent.modelProvider": "local",
  
  // Or use Copilot only:
  // "cssAgent.modelProvider": "copilot",
  
  "cssAgent.localModel.type": "ollama",
  "cssAgent.localModel.endpoint": "http://localhost:11434",
  "cssAgent.localModel.name": "codellama:13b"
}
```

---

## ❓ Troubleshooting

### "Cannot connect to local model"

Check if Ollama is running:
```bash
curl http://localhost:11434/api/tags
```

If not running:
```bash
ollama serve
```

### "Model not found"

Download it:
```bash
ollama list  # See what you have
ollama pull codellama:13b  # Download it
```

### Still issues?

Set to Copilot-only for now:
```json
{
  "cssAgent.modelProvider": "copilot"
}
```

---

**That's it! You're ready to debug CSS with local AI!** 🎉
