# CSS Bug Investigation Protocol

## Overview

This CSS Agent uses a **mandatory 5-phase protocol** for debugging CSS issues. This systematic approach prevents trial-and-error fixes and ensures comprehensive investigation before any code changes.

## Why This Protocol?

❌ **Old Approach:** "Let me try adding `display: flex`... that didn't work... let me try `align-items: center`... still not working..."

✅ **New Approach:** One thorough investigation → One complete fix that addresses all root causes

## The 5-Phase Protocol

### 🔍 Phase 1: Structure Analysis

**Purpose:** Understand the complete HTML/DOM structure

**What the agent does:**
- Maps all nested elements
- Identifies the target element with the issue
- Lists all parent containers
- Examines React/JSX/TSX component files

**Example Output:**
```html
HTML Structure:
<div class="container">
  <div class="icon-wrapper">
    <img class="device-icon" src="device.png" />
  </div>
</div>

Target: .device-icon (needs centering)
Parents: .container → .icon-wrapper
```

---

### 🔍 Phase 2: CSS Cascade Tracing

**Purpose:** Find ALL CSS rules affecting the element

**What the agent does:**
- Searches ALL CSS files in the workspace
- Finds base class definitions
- Finds override/more-specific selectors
- Checks framework defaults (React Flow, Material-UI, etc.)
- Identifies global unscoped classes
- Searches for exact DevTools color values

**Example Output:**
| Element | Base Classes | Override Classes | Inherited Props | Framework Defaults |
|---------|--------------|------------------|-----------------|-------------------|
| .device-icon | icons.css:10 | Device.css:45 | padding: 10px | React Flow padding |

**Key Features:**
- Searches workspace for CSS files
- Shows line numbers and file locations
- Converts color formats (rgb → hex) for searching
- Trusts browser DevTools as source of truth

---

### ⚠️ Phase 3: Conflict Detection

**Purpose:** Identify conflicting CSS rules

**What the agent does:**
- Finds duplicate class definitions across files
- Checks for `!important` conflicts
- Examines parent layout rules (flex, grid)
- Verifies no inline styles
- Checks CSS specificity issues

**Example Output:**
```
🔴 CONFLICTS FOUND:

1. .device-icon defined in 3 locations:
   - components/Device.css:15
   - styles/global.css:234 (!important) ← Overriding
   - theme/icons.module.css:89

2. Parent .container has conflicting flex:
   - display: flex + flex-wrap: nowrap (prevents wrapping)
```

---

### 🔬 Phase 4: Multi-Level Analysis

**Purpose:** Analyze CSS cascade at every nesting level

**What the agent does:**

**For Centering Issues:**
- Checks EVERY level has centering mechanism
- Verifies parent, middle, and inner containers
- Shows computed values at each level

**For Sizing Issues:**
- Traces size calculations through nesting levels
- Shows the math: Node → Container → Icon → Image

**For Layout Issues:**
- Checks padding/margin from frameworks
- Verifies DevTools computed styles
- Searches for exact property values

**Example Output:**
```
CASCADE ANALYSIS:

Level 1 (Outer): .container
  ↳ width: 300px, height: 200px
  ↳ display: flex, justify-content: flex-start ❌ (should be center)
  ↳ padding: 20px (from Material-UI framework)

Level 2 (Middle): .icon-wrapper  
  ↳ width: 100px, height: 100px
  ↳ No centering mechanism ❌

Level 3 (Target): .device-icon
  ↳ width: 50px, height: 50px
  ↳ Not centered due to parent chain issues ❌
```

---

### ✅ Phase 5: Solution Design

**Purpose:** Propose ONE complete fix that addresses all root causes

**What the agent does:**
- Thinks through complete CSS cascade
- Lists ALL properties needing changes
- Designs comprehensive solution
- Explains WHY each property is needed
- Shows before/after comparison
- Verifies proper CSS scoping

**Example Output:**
```markdown
## 🔍 INVESTIGATION COMPLETE

### Root Causes Found:
1. **Parent missing centering** - Device.css:15 - Container has flex but no justify-content
2. **Framework padding conflict** - Material-UI adds 20px default padding
3. **Global class override** - global.css:234 uses !important, overriding local styles

### Complete Solution:

```css
/* File: components/Device.css */

/* Fix parent container centering */
.container {
  display: flex;
  align-items: center;      /* Vertical centering */
  justify-content: center;  /* Horizontal centering */
  padding: 0 !important;   /* Override framework default */
}

/* Fix icon wrapper */
.icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 100px;
}

/* Ensure icon is properly sized and centered */
.device-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;     /* Maintain aspect ratio */
  display: block;          /* Remove inline spacing */
}
```

### Why This Works:
1. **Parent centering** - Both align-items and justify-content ensure perfect centering
2. **Nested centering** - Each level has its own centering for robustness
3. **Framework override** - !important overcomes Material-UI defaults
4. **Proper scoping** - Component-scoped classes prevent global conflicts

### Before/After:
**Before:** Icon offset by 20px due to framework padding + no centering at parent level
**After:** Icon perfectly centered at all viewport sizes and nesting levels

**Should I implement this fix? (yes/no)**
```

---

## How to Use

### Triggering the Protocol

The protocol **automatically activates** when you use keywords like:
- `debug`
- `investigate`
- `fix`
- `issue`
- `problem`
- `not working`
- `broken`

### Example Usage

```
@css debug why my device icon is not centered in the container
```

The agent will:
1. ✅ Scan your workspace for CSS files
2. ✅ Work through all 5 phases systematically
3. ✅ Announce each phase as it works
4. ✅ Show findings at each step
5. ✅ Propose complete solution
6. ✅ Wait for your approval before implementing

### For General CSS Questions

Simple questions still get quick, helpful answers:

```
@css what's the difference between flexbox and grid?
```

The protocol is **only used for debugging/investigation requests**.

---

## Benefits

### 🎯 One Complete Fix
No more incremental attempts. One investigation → One comprehensive solution.

### 🔍 Thorough Investigation
All 5 phases ensure nothing is missed: structure, cascade, conflicts, multi-level, solution.

### 📊 Transparent Process
See exactly what the agent is checking at each phase.

### ✅ Approval Required
Agent waits for your approval before making changes.

### 🛠️ Workspace Aware
Searches your actual CSS files, not generic examples.

---

## Protocol Rules

The agent MUST:
1. ✅ Announce each phase
2. ✅ Show findings for each check
3. ✅ Complete all phases (no skipping)
4. ✅ Propose solution before implementing
5. ✅ Wait for approval
6. ✅ Be thorough over fast
7. ✅ Trust DevTools computed styles
8. ✅ Search ALL CSS files
9. ✅ Consider framework defaults
10. ✅ Verify CSS scoping

---

## Tips for Best Results

### Provide Context
```
@css debug centering issue - the device icon in NetworkTopology.tsx is offset
```

### Share DevTools Info
```
@css the computed color is rgb(255, 131, 43) but I want #00ff00
```

### Mention Framework
```
@css debug my Material-UI component padding is wrong
```

### Be Specific
```
@css the icon in .device-container class is not centered vertically
```

---

## Advanced Features

### Workspace Context Gathering
The agent automatically:
- Finds all CSS/SCSS/SASS files
- Shows file count and locations
- Searches across your entire project

### DevTools Integration
When you mention computed styles, the agent:
- Converts color formats for searching
- Searches for exact property values
- Trusts browser computed values

### Framework Awareness
Recognizes default styles from:
- React Flow
- Material-UI
- Carbon Design
- Tailwind
- Bootstrap
- And more...

---

## Troubleshooting

### "Agent isn't following protocol"
Make sure your question includes debugging keywords: `debug`, `fix`, `issue`, `problem`

### "Agent skipped a phase"
This shouldn't happen - the protocol is mandatory. If it does, report it as a bug.

### "Agent made changes without approval"
The protocol requires waiting for approval. This shouldn't happen.

### "Agent didn't find my CSS file"
The agent searches `**/*.{css,scss,sass,less}` excluding node_modules. Check your file extension.

---

## Comparison: Before vs After

### Before Protocol
```
User: My icon isn't centered
Agent: Try adding display: flex
User: Still not centered
Agent: Try align-items: center
User: Still not working
Agent: Try justify-content: center
User: STILL NOT WORKING
Agent: Maybe add margin: auto?
```

### After Protocol
```
User: @css debug my icon centering issue

Agent: 🔍 Phase 1/5: Structure Analysis
[Shows complete HTML structure]

Agent: 🔍 Phase 2/5: CSS Cascade Tracing
[Shows all CSS rules affecting the icon]

Agent: 🔍 Phase 3/5: Conflict Detection
[Found: Framework padding + parent missing centering]

Agent: 🔍 Phase 4/5: Multi-Level Analysis
[Shows cascade at each nesting level]

Agent: 🔍 Phase 5/5: Solution Design
Root causes: [Lists 3 issues found]
Complete solution: [Shows all CSS changes needed]
Why this works: [Explains each change]
Should I implement this fix? (yes/no)

User: yes
Agent: ✅ Implemented complete fix
```

---

## Next Steps

1. Press **F5** to launch the extension
2. Open Chat panel (`Cmd+Alt+I` or `Ctrl+Alt+I`)
3. Try: `@css debug why my button is not centered`
4. Watch the 5-phase protocol in action!

---

## Contributing

Have suggestions for improving the protocol? Please contribute!

- Add new checks to phases
- Improve output formatting
- Add more framework awareness
- Enhance workspace context gathering
