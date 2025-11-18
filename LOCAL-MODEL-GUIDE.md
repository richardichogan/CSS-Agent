# Local Model Integration Guide

Your CSS Agent now supports **local CSS-focused models** alongside GitHub Copilot! This gives you:

- 🏠 **Privacy**: Keep your code on your machine
- ⚡ **Speed**: No network latency
- 💰 **Cost**: No API fees
- 🎯 **Specialization**: Use CSS-focused models
- 🔄 **Flexibility**: Switch between local and cloud

---

## 🚀 Quick Start

### 1. Install a Local Model Server

Choose one:

#### **Option A: Ollama (Recommended)**
```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# Windows
# Download from https://ollama.com/download
```

#### **Option B: LM Studio**
Download from: https://lmstudio.ai/

---

### 2. Download a Model

#### For Ollama:
```bash
# General-purpose code model (recommended)
ollama pull codellama:13b

# Smaller, faster model
ollama pull codellama:7b

# CSS/web-focused alternatives
ollama pull deepseek-coder:6.7b
ollama pull phi3:medium
ollama pull qwen2.5-coder:7b
```

#### For LM Studio:
- Open LM Studio
- Search for: CodeLlama, DeepSeek Coder, or Qwen Coder
- Download your preferred model
- Start the local server

---

### 3. Configure VS Code

Open Settings (`Cmd+,`) and search for "CSS Agent":

```json
{
  // Model provider: "auto" | "local" | "copilot"
  "cssAgent.modelProvider": "auto",  // Try local first, fallback to Copilot
  
  // Local model settings
  "cssAgent.localModel.type": "ollama",
  "cssAgent.localModel.endpoint": "http://localhost:11434",
  "cssAgent.localModel.name": "codellama:13b"
}
```

---

## ⚙️ Configuration Options

### Model Provider

| Value | Behavior |
|-------|----------|
| `"auto"` | Try local first, fallback to GitHub Copilot |
| `"local"` | Use local model only (fail if unavailable) |
| `"copilot"` | Use GitHub Copilot only |

### Local Model Type

| Type | Description | Default Port |
|------|-------------|--------------|
| `"ollama"` | Ollama server | 11434 |
| `"lmstudio"` | LM Studio server | 1234 |
| `"openai-compatible"` | Any OpenAI-compatible API | Varies |

### Example Configurations

#### Ollama with CodeLlama:
```json
{
  "cssAgent.modelProvider": "auto",
  "cssAgent.localModel.type": "ollama",
  "cssAgent.localModel.endpoint": "http://localhost:11434",
  "cssAgent.localModel.name": "codellama:13b"
}
```

#### LM Studio:
```json
{
  "cssAgent.modelProvider": "auto",
  "cssAgent.localModel.type": "lmstudio",
  "cssAgent.localModel.endpoint": "http://localhost:1234",
  "cssAgent.localModel.name": "codellama-13b-instruct"
}
```

#### Local-only (no Copilot fallback):
```json
{
  "cssAgent.modelProvider": "local",
  "cssAgent.localModel.type": "ollama",
  "cssAgent.localModel.endpoint": "http://localhost:11434",
  "cssAgent.localModel.name": "deepseek-coder:6.7b"
}
```

#### Copilot-only (disable local):
```json
{
  "cssAgent.modelProvider": "copilot"
}
```

---

## 🎯 Recommended Models for CSS

### Best Overall: CodeLlama 13B
```bash
ollama pull codellama:13b
```
- Excellent for code and CSS
- Good balance of speed and quality
- 13B parameters

### Fastest: CodeLlama 7B
```bash
ollama pull codellama:7b
```
- Faster responses
- Good for quick questions
- 7B parameters

### CSS/Web Specialist: DeepSeek Coder
```bash
ollama pull deepseek-coder:6.7b
```
- Strong on web technologies
- Fast and efficient
- Great CSS understanding

### Best Quality: Qwen 2.5 Coder
```bash
ollama pull qwen2.5-coder:7b
```
- Latest and most capable
- Excellent code quality
- Strong CSS knowledge

---

## 🔧 How It Works

### Model Selection Flow

```
User sends question
    ↓
Check modelProvider setting
    ↓
┌───────────────┬────────────────┬──────────────┐
│   "auto"      │    "local"     │  "copilot"   │
└───────────────┴────────────────┴──────────────┘
        ↓               ↓                ↓
   Test local      Use local        Use Copilot
        ↓               ↓                ↓
   Available?      Success?         Success?
    ↓     ↓            ↓                ↓
   Yes    No       Yes  No            Yes No
    ↓     ↓         ↓   ↓              ↓  ↓
  Local Copilot  Local Error      Copilot Error
```

### What Gets Sent to the Model

The same comprehensive protocol prompt is sent to both local and Copilot models:

1. **For Debugging**: Full 5-phase protocol with workspace context
2. **For Questions**: CSS expert system prompt

The local model receives **exactly the same instructions** as Copilot!

---

## 📊 Performance Comparison

| Aspect | Local Model | GitHub Copilot |
|--------|-------------|----------------|
| **Speed** | Very fast (no network) | Fast (depends on network) |
| **Quality** | Good (model dependent) | Excellent (GPT-4o) |
| **Privacy** | Complete (stays local) | Cloud-based |
| **Cost** | Free (hardware only) | Requires subscription |
| **Protocol Support** | ✅ Full 5-phase | ✅ Full 5-phase |
| **Workspace Context** | ✅ Supported | ✅ Supported |
| **Offline** | ✅ Works offline | ❌ Requires internet |

---

## 🧪 Testing Local Model

### Test Connection

Press F5 to launch the extension, then try:

```
@css debug centering issue
```

You'll see one of:
- ✅ `Using local model: codellama:13b` (local working)
- ⚠️ `Local model unavailable, using GitHub Copilot...` (fallback)
- ❌ Error message (if local-only and unavailable)

### Verify Model Status

#### Ollama:
```bash
# List downloaded models
ollama list

# Test model
ollama run codellama:13b "What is flexbox?"
```

#### LM Studio:
- Open LM Studio
- Check "Local Server" tab
- Verify model is loaded and server is running

---

## 🐛 Troubleshooting

### "Cannot connect to local model"

1. **Check if server is running:**
   ```bash
   # Ollama
   curl http://localhost:11434/api/tags
   
   # LM Studio
   curl http://localhost:1234/v1/models
   ```

2. **Verify endpoint in settings:**
   - Ollama: `http://localhost:11434`
   - LM Studio: `http://localhost:1234`

3. **Check model name:**
   ```bash
   ollama list  # See available models
   ```

4. **Start the server:**
   ```bash
   # Ollama runs automatically, but you can test:
   ollama serve
   ```

### "Model not found"

Download the model:
```bash
ollama pull codellama:13b
```

### Slow Responses

Try a smaller model:
```bash
ollama pull codellama:7b
```

Then update settings:
```json
{
  "cssAgent.localModel.name": "codellama:7b"
}
```

### Protocol Not Working

The same protocol works with both local and Copilot models. If issues occur:

1. **Check model capability**: Some very small models (<3B) may struggle
2. **Try larger model**: CodeLlama 13B or DeepSeek Coder 6.7B+
3. **Fallback to Copilot**: Set `modelProvider` to `"copilot"`

---

## 💡 Best Practices

### When to Use Local Models

✅ **Good for:**
- Privacy-sensitive projects
- Offline development
- Learning/experimentation
- Rapid iterations (no network latency)
- Cost-conscious usage

❌ **Consider Copilot for:**
- Most complex CSS investigations
- Production debugging
- Best possible quality
- Latest CSS features knowledge

### Optimal Setup

**Recommended configuration:**
```json
{
  "cssAgent.modelProvider": "auto"
}
```

This gives you:
- Local speed when available
- Copilot quality as fallback
- Best of both worlds

### Model Selection Guide

| Your Priority | Recommended Model | Size |
|---------------|-------------------|------|
| Best Quality | Qwen 2.5 Coder | 7B |
| Balanced | CodeLlama | 13B |
| Speed | CodeLlama | 7B |
| CSS Focus | DeepSeek Coder | 6.7B |
| Smallest | Phi3 Medium | 14B* |

*Note: Phi3 is highly compressed

---

## 🔐 Privacy Benefits

With local models:

- ✅ No code sent to cloud
- ✅ No API calls logged
- ✅ Works on isolated networks
- ✅ Complete data sovereignty
- ✅ Complies with strict security policies

Perfect for:
- Enterprise environments
- Confidential projects
- Security-sensitive code
- Air-gapped systems

---

## 🚀 Advanced Usage

### Custom Model Endpoints

Point to any OpenAI-compatible API:

```json
{
  "cssAgent.localModel.type": "openai-compatible",
  "cssAgent.localModel.endpoint": "http://your-server:8080",
  "cssAgent.localModel.name": "custom-model"
}
```

### Remote Local Models

Run Ollama on a powerful server, access from laptop:

```json
{
  "cssAgent.localModel.endpoint": "http://192.168.1.100:11434",
  "cssAgent.localModel.name": "codellama:70b"
}
```

### Multiple Model Setups

Use VS Code profiles or workspace settings:

```json
// .vscode/settings.json in project
{
  "cssAgent.localModel.name": "deepseek-coder:6.7b"
}
```

---

## 📈 What's Next?

Future enhancements:
- [ ] Model performance metrics
- [ ] Automatic model selection based on query type
- [ ] Custom fine-tuned CSS models
- [ ] Model comparison mode
- [ ] Token usage tracking

---

## 🤝 Contributing

Have suggestions for:
- Better model recommendations?
- Additional model server support?
- Optimization tips?

Please contribute!

---

## 📚 Resources

### Ollama
- Website: https://ollama.com
- Models: https://ollama.com/library
- Docs: https://github.com/ollama/ollama

### LM Studio
- Website: https://lmstudio.ai
- Docs: https://lmstudio.ai/docs

### Recommended Models
- CodeLlama: https://ollama.com/library/codellama
- DeepSeek Coder: https://ollama.com/library/deepseek-coder
- Qwen Coder: https://ollama.com/library/qwen2.5-coder
- Phi3: https://ollama.com/library/phi3

---

## ✅ Quick Checklist

Setup complete when you can check all these:

- [ ] Ollama or LM Studio installed
- [ ] Model downloaded (e.g., `ollama pull codellama:13b`)
- [ ] Server running (check with curl)
- [ ] VS Code settings configured
- [ ] Extension working (`@css debug centering`)
- [ ] Seeing "Using local model: ..." message

---

**Now you have the best of both worlds: local privacy + cloud quality!** 🎉
