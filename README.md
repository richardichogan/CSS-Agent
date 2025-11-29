# CSS Agent

A VS Code chat extension that provides a CSS expert participant with a **mandatory 5-phase debugging protocol** to solve complex CSS issues systematically.

## 🎯 What Makes This Different?

**No more trial-and-error CSS fixes!**

❌ **Old Way:**  
"Try `display: flex`... didn't work... try `align-items: center`... still broken... try `margin: auto`..."

✅ **New Way:**  
One systematic investigation → One complete fix that addresses all root causes

### 🏠 Local Model Support

Now supports **local CSS-focused models**:
- ✅ **Privacy**: Keep your code on your machine (Ollama, LM Studio)
- ✅ **Speed**: No network latency, instant responses
- ✅ **Cost**: No API fees, run locally
- ✅ **Flexibility**: Auto-fallback to GitHub Copilot
- ✅ **Same Protocol**: Local models use the same 5-phase debugging protocol

📖 **[Local Model Setup Guide](./LOCAL-MODEL-GUIDE.md)** - Complete setup instructions

## Features

### 🔍 5-Phase CSS Investigation Protocol

When you ask the agent to debug/fix CSS issues, it **automatically follows** a comprehensive 5-phase protocol:

1. **📋 Phase 1: Structure Analysis** - Maps complete HTML/DOM hierarchy
2. **🔍 Phase 2: CSS Cascade Tracing** - Finds ALL CSS rules affecting your element
3. **⚠️ Phase 3: Conflict Detection** - Identifies duplicate classes, !important conflicts
4. **🔬 Phase 4: Multi-Level Analysis** - Checks every nesting level for issues
5. **✅ Phase 5: Solution Design** - Proposes ONE complete fix with full explanation

### 🛠 Debug Helper (Runtime Validation & Flow Tracing)

For bugs that span CSS + application logic, the agent now exposes **validation tooling** (see `DEBUG-VALIDATOR-GUIDE.md`):

| Capability | What It Does | Why It Matters |
|------------|--------------|----------------|
| Flow Trace (`trace flow`) | Maps user interaction → component mount → side-effect → API call | Prevents guessing, finds premature triggers (e.g. auto simulation) |
| State Snapshots (`snapshot before/after`) | Captures JSON/file state before & after actions | Confirms real mutation instead of assumed change |
| Side-Effect Detection (`assert no API calls before ...`) | Detects unintended calls before explicit user action | Stops silent lifecycle execution (React double-mount) |
| Test Coverage Validation (`validate test covers ...`) | Checks integration test matches actual flow | Ensures bugs get reproducible test before fixing |
| Fix Workflow (`use debug helper to fix ...`) | Orchestrates multi-phase validation (logs, tests, health, rollback) | Prevents premature "fixed" claims |
| Logging Suggestions (`add logging to ...`) | Identifies insertion points for structured logs | Improves observability long-term |

Call examples:
```
@css trace flow from Continue button to match simulation
@css assert no API calls before "Kick Off"
@css snapshot before "Kick Off" in fixtures.json
@css validate test covers Continue → Screen → Kick Off → Simulation
@css use debug helper to fix match already played issue
```

### 🎨 Style Governance (Proactive Quality Layer)

Beyond reactive debugging, the agent can now surface **consistency issues** to prevent future layout regressions:

| Tool | Command | Purpose |
|------|---------|---------|
| Style Audit | `audit styles` | Scans components/CSS for button variant gaps, spacing scale drift, raw colors, font scale anomalies |
| Pattern Enforcement | `enforce patterns` | High-level compliance summary (variants, spacing scale, token usage) |
| Semantic Diff | `semantic diff BEFORE ... ||| AFTER ...` | Annotates accessibility / structure / style impact of changes |
| Match Phase Theming | `phase theme prematch` / `phase theme in-progress` | Generates tokenized CSS variables for lifecycle UI states |

Example semantic diff:
```
@css semantic diff BEFORE <button>Start</button> ||| AFTER <button aria-label="Start match" class="btn btn-primary">Start</button>
```

### 🧭 Backend Debugging Roadmap (Planned)

Planned enhancements to extend validation deeper into application logic:

| Planned Module | Goal |
|----------------|------|
| API Contract Validator | Compare runtime JSON responses to TS interfaces/OpenAPI → detect drift |
| Log Anomaly Clustering | Group similar error messages to surface truly new failures post-fix |
| Performance Snapshot Tool | Baseline & compare endpoint latency + memory before/after a change |
| Deep Endpoint Flow Trace | Map controller → service → repository chain from usage patterns |
| Integration Test Scaffolder | Auto-generate Jest test skeleton from traced flow steps |

If you want these accelerated, open an issue or request implementation in chat (`@css implement backend contract validator`).

### 🎓 Expert CSS Help

- **Powered by AI**: Uses GitHub Copilot's GPT-4o for intelligent responses
- **CSS Knowledge Base**: Built-in database of 100+ common CSS issues and solutions
- **Smart Context**: Automatically injects relevant CSS knowledge based on your question
- **Workspace Aware**: Searches YOUR actual CSS files, not generic examples
- **Framework Smart**: Recognizes Material-UI, React Flow, Tailwind, Bootstrap defaults
- **Browser Quirks**: Knows Safari, Firefox, Chrome, IE11 differences
- **DevTools Integration**: Trusts browser computed styles as source of truth

### 📊 Transparent Process

- Agent announces each phase as it works
- Shows findings at every step
- Explains WHY each fix is needed
- Waits for approval before implementing changes

## Quick Start

1. Open VS Code Chat panel (`Cmd+Alt+I` or `Ctrl+Alt+I`)
2. Type `@css` followed by your question
3. For debugging, use keywords like: `debug`, `fix`, `issue`, `problem`

### Style & Backend Helper Commands (Extended)

```
@css audit styles
@css enforce patterns
@css semantic diff BEFORE ... ||| AFTER ...
@css phase theme in-progress
@css trace flow from Continue to match simulation
@css assert no API calls before "Kick Off"
@css use debug helper to fix match already played issue
```

### ⚡ Quick Commands (New!)

Beyond chat, use these commands for instant CSS help:
- **Quick Fix Centering** - Automatically add flexbox centering
- **Analyze Selected CSS** - Detect 7 common issues instantly
- **Explain in Chat** - Get detailed explanations of selected CSS
- **Find Conflicts** - Search workspace for duplicate selectors

📖 **[Commands Guide](./COMMANDS-GUIDE.md)** - Full command documentation

## Usage Examples

### Debugging (Triggers Protocol)

```
@css debug why my device icon is not centered in the container
```

The agent will:
- ✅ Work through all 5 phases systematically
- ✅ Show you CSS files it found in your workspace
- ✅ Search for your class definitions
- ✅ Identify conflicts and root causes
- ✅ Propose complete solution with explanation
- ✅ Wait for your approval before implementing

### General Questions (Quick Answers)

```
@css what's the difference between flexbox and grid?
@css how do I create a responsive navbar?
@css best practices for CSS architecture?
```

Get quick, expert answers without the full protocol.

## The Protocol in Action

```
You: @css debug my icon centering issue

Agent: 🔍 Phase 1/5: Structure Analysis
Found structure:
<div class="container">
  <div class="icon-wrapper">
    <img class="device-icon" />

Agent: 🔍 Phase 2/5: CSS Cascade Tracing
Found 23 CSS files in workspace
.device-icon found in:
  - components/Device.css:15
  - styles/global.css:234 (!important)

Agent: 🔍 Phase 3/5: Conflict Detection
🔴 CONFLICTS FOUND:
1. Duplicate definition with !important in global.css
2. Parent missing centering mechanism

Agent: 🔍 Phase 4/5: Multi-Level Analysis
CASCADE:
Level 1: .container - No centering ❌
Level 2: .icon-wrapper - No centering ❌
Level 3: .device-icon - Cannot center due to parents ❌

Agent: 🔍 Phase 5/5: Solution Design

## 🔍 INVESTIGATION COMPLETE

Root Causes:
1. Parent container missing flex centering
2. Framework padding pushing content
3. Global class with !important overriding

Complete Solution:
[Shows full CSS fix with explanations]

Should I implement this fix? (yes/no)
```

## Requirements

- VS Code version 1.106.1 or higher
- **One of:**
  - GitHub Copilot extension (for cloud models)
  - Local LLM server (Ollama, LM Studio) - see [Local Model Guide](./LOCAL-MODEL-GUIDE.md)
  - Both (automatic fallback)

## How It Works

### Automatic Protocol Detection

The protocol **automatically activates** when your question contains:
- `debug` / `investigate` / `troubleshoot`
- `fix` / `solve` / `resolve`
- `issue` / `problem` / `broken` / `not working`

### Workspace Integration

The agent:
- Searches all CSS/SCSS/SASS files in your project
- Excludes node_modules
- Shows file paths and line numbers
- Reads actual code from your workspace

### Framework Awareness

Recognizes default styles from:
- React Flow
- Material-UI / MUI
- Carbon Design System
- Tailwind CSS
- Bootstrap
- Ant Design

## Why Use This Protocol?

### 🎯 Benefits

| Old Approach | CSS Protocol |
|--------------|--------------|
| 5+ attempts to fix | 1 complete fix |
| Trial and error | Systematic investigation |
| Unclear root cause | All causes identified |
| Partial fixes | Comprehensive solution |
| No explanation | Full reasoning provided |

### ✅ Protocol Guarantees

The agent MUST:
1. Work through all 5 phases (no skipping)
2. Announce each phase clearly
3. Show findings at each step
4. Propose solution before implementing
5. Wait for your approval
6. Search ALL CSS files
7. Trust DevTools computed styles
8. Check framework defaults
9. Verify CSS scoping

## Documentation

📖 **[Full Protocol Documentation](./CSS-PROTOCOL.md)** - Detailed explanation of all 5 phases

## Development

### Running the Extension

1. Press **F5** to open Extension Development Host
2. Open Chat panel in new window
3. Use `@css` to interact with the agent

### Building

```bash
npm run compile
```

### Watch Mode

```bash
npm run watch
```

### Testing

```bash
npm test
```

To run only style audit test:
```bash
npx jest styleAudit.test.ts
```

## Tips for Best Results

### ✅ Provide Context
```
@css debug centering in NetworkTopology.tsx - icon is offset
```

### ✅ Share DevTools Info
```
@css computed color is rgb(255, 131, 43) but should be #00ff00
```

### ✅ Mention Framework
```
@css fix Material-UI button padding issue
```

### ✅ Be Specific
```
@css the .device-container icon is not centered vertically
```

## Examples by Issue Type

### Centering Issues
```
@css debug why my div is not centered both horizontally and vertically
```

### Layout Problems
```
@css fix my flexbox layout - items not wrapping correctly
```

### Cascade Conflicts
```
@css investigate why my button color is wrong despite my CSS
```

### Sizing Issues
```
@css debug why my icon is cut off in the container
```

### Framework Conflicts
```
@css fix padding conflict between my styles and Material-UI
```

## Release Notes

### 0.0.1

Initial release of CSS Agent:
- 🔍 5-phase CSS debugging protocol
- 🎓 Expert CSS knowledge
- 🔧 Workspace integration
- 📊 Framework awareness
- ✅ Approval-based changes
- 📖 Comprehensive documentation

### 0.0.2 (Unreleased)
*Added internal tooling & governance layer*
- 🛠 Debug Helper: flow tracing, snapshots, side-effect & test coverage validation
- 🎨 Style governance: audit, pattern enforcement, semantic diff
- 🏟 Match phase theming token generator
- 🧭 Backend validation roadmap documented

> Note: 0.0.2 features are active but version bump/tag pending—request a release when ready.

## Contributing

Issues, suggestions, and pull requests welcome!

### Ideas for Contribution
- Add more framework defaults
- Enhance workspace context gathering
- Improve output formatting
- Add more checks to phases

## License

MIT

---

**Stop guessing. Start investigating. Get CSS right the first time.**

