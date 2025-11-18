# CSS Expert Training Guide

This guide shows you how to create or enhance models specifically for CSS work.

---

## 🎯 Quick Win: Enhance Current System

### Add CSS Knowledge Base

Create a structured CSS knowledge base that gets injected into prompts:

```typescript
// Add to src/cssKnowledge.ts

export const CSS_COMMON_ISSUES = {
  centering: {
    problem: "Element not centered",
    commonCauses: [
      "Parent missing display: flex",
      "Missing justify-content/align-items",
      "Parent has fixed width without margin: auto",
      "Text-align only works on inline/inline-block"
    ],
    solution: `
      Parent: display: flex + justify-content: center + align-items: center
      OR
      Child: margin: 0 auto (with fixed width)
    `
  },
  
  zIndex: {
    problem: "z-index not working",
    commonCauses: [
      "Missing position property (needs relative/absolute/fixed)",
      "Parent has lower z-index",
      "Not in same stacking context"
    ],
    solution: "Add position: relative/absolute/fixed to element"
  },
  
  flexbox: {
    problem: "Flexbox items not behaving as expected",
    commonCauses: [
      "Parent missing display: flex",
      "flex-wrap: nowrap preventing wrapping",
      "flex-basis/width conflicts",
      "min-width preventing shrinking"
    ]
  }
};

export const FRAMEWORK_DEFAULTS = {
  materialUI: {
    button: { padding: "6px 16px", margin: "0" },
    card: { padding: "16px", boxShadow: "elevation" }
  },
  reactFlow: {
    node: { padding: "10px", minWidth: "150px" }
  },
  tailwind: {
    spacing: { base: "0.25rem", unit: 4 }
  }
};

export const BROWSER_QUIRKS = {
  safari: [
    "Requires -webkit- prefix for some flexbox properties",
    "position: sticky requires -webkit-sticky"
  ],
  firefox: [
    "Different default font rendering",
    "Scrollbar styling limited"
  ]
};
```

Then inject this knowledge when relevant:

```typescript
// In extension.ts
import { CSS_COMMON_ISSUES } from './cssKnowledge';

// Detect issue type from user message
const issueType = detectIssueType(userMessage);
const relevantKnowledge = CSS_COMMON_ISSUES[issueType];

const enhancedPrompt = `
${CSS_PROTOCOL_INSTRUCTIONS}

${workspaceContext}

RELEVANT CSS KNOWLEDGE:
${JSON.stringify(relevantKnowledge, null, 2)}

User's issue: ${userMessage}
`;
```

---

## 🧠 Fine-Tune a Model

### Step 1: Gather Training Data

Create CSS-specific training examples:

**Format (JSONL):**
```json
{
  "instruction": "Debug this centering issue following the CSS Protocol",
  "input": "My icon in .container is not centered vertically",
  "output": "🔍 Phase 1/5: Structure Analysis\n\nLet me map the HTML structure first...\n\n[Complete protocol response]"
}

{
  "instruction": "Explain flexbox vs grid",
  "input": "When should I use flexbox vs CSS grid?",
  "output": "**Flexbox** is best for 1-dimensional layouts...\n\n**Grid** excels at 2-dimensional layouts..."
}
```

**Data Sources:**
```bash
# 1. GitHub CSS repositories
gh repo list --topic css --limit 1000
gh repo clone <repo>

# 2. Stack Overflow
# Use Stack Exchange API
curl "https://api.stackexchange.com/2.3/questions?tagged=css&sort=votes"

# 3. Your own debugging sessions
# Export chat history with the @css agent
# Convert to training format

# 4. CSS documentation
# Scrape MDN, CSS-Tricks
# Format as Q&A pairs
```

### Step 2: Choose Fine-Tuning Method

#### **Option A: Unsloth (Recommended - Fast & Memory Efficient)**

```bash
# Install
pip install unsloth

# Fine-tune script
python << 'EOF'
from unsloth import FastLanguageModel
from datasets import load_dataset

# Load base model
model, tokenizer = FastLanguageModel.from_pretrained(
    model_name = "codellama/CodeLlama-13b-hf",
    max_seq_length = 4096,
    load_in_4bit = True,
)

# Add LoRA adapters
model = FastLanguageModel.get_peft_model(
    model,
    r = 16,
    lora_alpha = 16,
    lora_dropout = 0.05,
    target_modules = ["q_proj", "k_proj", "v_proj", "o_proj"],
)

# Load your CSS dataset
dataset = load_dataset("json", data_files="css_training.jsonl")

# Train
from trl import SFTTrainer

trainer = SFTTrainer(
    model = model,
    train_dataset = dataset,
    max_seq_length = 4096,
    dataset_text_field = "text",
)

trainer.train()

# Save
model.save_pretrained("css-expert-lora")
EOF
```

#### **Option B: Axolotl (More Control)**

```yaml
# config.yml
base_model: codellama/CodeLlama-13b-hf
model_type: AutoModelForCausalLM
tokenizer_type: CodeLlamaTokenizer

datasets:
  - path: css_training.jsonl
    type: alpaca

sequence_len: 4096
adapter: lora
lora_r: 16
lora_alpha: 16

num_epochs: 3
learning_rate: 0.0002
```

```bash
# Train
accelerate launch -m axolotl.cli.train config.yml
```

### Step 3: Export to Ollama

```bash
# Merge LoRA adapters
python merge_lora.py --base codellama:13b --adapter css-expert-lora

# Create Modelfile
cat > Modelfile << 'EOF'
FROM ./css-expert-merged.gguf

PARAMETER temperature 0.7
PARAMETER top_p 0.9

SYSTEM """
You are a CSS debugging expert who follows a systematic 5-phase protocol...
"""
EOF

# Import to Ollama
ollama create css-expert -f Modelfile

# Test
ollama run css-expert "Debug my flexbox centering issue"
```

---

## 🔬 Advanced: Train from Scratch

### Requirements
- Significant compute (multi-GPU recommended)
- Large CSS corpus (100GB+)
- Training framework (PyTorch, Transformers)
- Weeks of training time

### Architecture Options

1. **Small specialized model (1-3B params)**
   - Fast inference
   - CSS-focused vocabulary
   - Good for specific tasks

2. **Medium model (7-13B params)**
   - Better understanding
   - More context
   - Balanced performance

### Training Process

```python
# Conceptual outline
from transformers import GPTNeoXForCausalLM, AutoTokenizer

# 1. Prepare tokenizer with CSS vocabulary
tokenizer = train_custom_tokenizer(
    css_corpus,
    vocab_size=32000,
    special_tokens=['<css>', '<html>', '<flexbox>', '<grid>']
)

# 2. Initialize model
model = GPTNeoXForCausalLM(config)

# 3. Pretrain on CSS corpus
train_model(
    model,
    css_training_data,
    steps=100000,
    batch_size=128
)

# 4. Fine-tune on CSS Q&A
fine_tune(
    model,
    css_qa_dataset,
    steps=10000
)
```

---

## 📊 RAG Approach: CSS Knowledge Base

Combine any model with a searchable CSS knowledge base.

### Setup Vector Database

```typescript
// Install dependencies
npm install @langchain/community chromadb

// Create knowledge base
import { Chroma } from '@langchain/community/vectorstores/chroma';
import { OpenAIEmbeddings } from '@langchain/openai';

const cssKnowledgeBase = await Chroma.fromDocuments(
  [
    { pageContent: 'Flexbox centering: display: flex...', metadata: { topic: 'centering' } },
    { pageContent: 'CSS Grid basics: display: grid...', metadata: { topic: 'grid' } },
    // ... thousands more
  ],
  new OpenAIEmbeddings(),
  { collectionName: 'css-knowledge' }
);

// Query when user asks
const relevantDocs = await cssKnowledgeBase.similaritySearch(userQuestion, 5);
```

### Integrate into Extension

```typescript
// In extension.ts
async function enhancePromptWithRAG(userMessage: string): Promise<string> {
  // Search knowledge base
  const relevantCSS = await cssKnowledgeBase.similaritySearch(userMessage, 5);
  
  // Build enhanced context
  const context = relevantCSS.map(doc => doc.pageContent).join('\n\n');
  
  return `
${CSS_PROTOCOL_INSTRUCTIONS}

RELEVANT CSS KNOWLEDGE:
${context}

User question: ${userMessage}
  `;
}
```

---

## 🎯 Recommended Path

### Short Term (Days)
1. ✅ Add CSS knowledge base to current extension
2. ✅ Inject common issues/solutions into prompts
3. ✅ Build framework defaults database

### Medium Term (Weeks)
1. Collect CSS training data (GitHub, Stack Overflow)
2. Fine-tune CodeLlama 13B with LoRA
3. Test and iterate on training data
4. Deploy fine-tuned model to Ollama

### Long Term (Months)
1. Build comprehensive CSS RAG system
2. Train specialized 3B CSS model from scratch
3. Continuous learning from user sessions
4. Multi-model ensemble (general + specialized)

---

## 💡 Quick Wins You Can Do Now

### 1. Enhanced System Prompt

Add CSS-specific context:
```typescript
const CSS_EXPERT_CONTEXT = `
You are a CSS debugging expert with deep knowledge of:

COMMON ISSUES DATABASE:
- Centering: 90% of issues are parent missing flex properties
- Z-index: Usually missing position property
- Flexbox: Check flex-wrap and parent width first
- Grid: Verify grid-template-columns/rows defined

FRAMEWORK KNOWLEDGE:
- Material-UI buttons: default padding 6px 16px
- React Flow nodes: default padding 10px
- Tailwind: spacing scale is 0.25rem per unit

BROWSER QUIRKS:
- Safari: needs -webkit- for some flex properties
- Firefox: different scrollbar styling
- IE11: no CSS Grid support
`;
```

### 2. Structured Examples

Add example debugging sessions:
```typescript
const CSS_EXAMPLES = [
  {
    issue: "Icon not centered",
    investigation: "Phase 1: Check HTML structure...",
    solution: "Add display: flex to parent..."
  }
];
```

### 3. Workspace Learning

Store successful debugging sessions:
```typescript
// Save to .vscode/css-agent-history.json
{
  "sessions": [
    {
      "issue": "centering problem",
      "solution": "added flex to parent",
      "timestamp": "2025-11-18"
    }
  ]
}

// Load and inject into context
const pastSolutions = loadWorkspaceHistory();
```

---

## 📚 Resources

### Fine-Tuning Tools
- **Unsloth**: https://github.com/unslothai/unsloth (fastest)
- **Axolotl**: https://github.com/OpenAccess-AI-Collective/axolotl (flexible)
- **LLaMA-Factory**: https://github.com/hiyouga/LLaMA-Factory (user-friendly)

### Base Models
- **CodeLlama**: https://huggingface.co/codellama
- **DeepSeek Coder**: https://huggingface.co/deepseek-ai
- **Qwen Coder**: https://huggingface.co/Qwen

### Training Data
- **GitHub CSS Repos**: Use GitHub API
- **Stack Overflow**: Stack Exchange API
- **MDN**: Web scraping (check terms)
- **CSS-Tricks**: Archive

### Vector Databases (RAG)
- **ChromaDB**: https://www.trychroma.com/
- **Pinecone**: https://www.pinecone.io/
- **Weaviate**: https://weaviate.io/

---

## 🎓 Next Steps

1. **Start simple**: Add CSS knowledge base to current extension
2. **Collect data**: Save your debugging sessions as training data
3. **Fine-tune**: Use Unsloth to create CSS-expert model
4. **Test**: Compare base model vs fine-tuned on CSS tasks
5. **Iterate**: Improve training data based on results

---

**The best CSS model is one that learns from YOUR debugging patterns!** 🎯
