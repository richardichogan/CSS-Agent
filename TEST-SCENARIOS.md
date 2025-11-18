# CSS Protocol Test Scenarios

This file contains test scenarios to verify the 5-phase CSS debugging protocol works correctly.

## Test Scenario 1: Centering Issue

**User Input:**
```
@css debug why my device icon is not centered in the container
```

**Expected Agent Behavior:**

### Phase 1: Structure Analysis
✅ Should ask for or identify HTML structure
✅ Should identify target element (.device-icon or similar)
✅ Should list parent elements

**Example Output:**
```
🔍 Phase 1/5: Structure Analysis

HTML Structure:
<div class="container">
  <div class="icon-wrapper">
    <img class="device-icon" src="..." />
  </div>
</div>

Target: .device-icon
Parents: .container → .icon-wrapper
```

### Phase 2: CSS Cascade Tracing
✅ Should search workspace for CSS files
✅ Should find class definitions
✅ Should show file paths and line numbers
✅ Should check for framework defaults

**Example Output:**
```
🔍 Phase 2/5: CSS Cascade Tracing

Workspace Context:
- Found 23 CSS files

.device-icon found in:
  - components/Device.css:15 (base styles)
  - styles/global.css:234 (with !important)

.container found in:
  - layouts/Container.css:10
```

### Phase 3: Conflict Detection
✅ Should identify duplicate definitions
✅ Should check for !important conflicts
✅ Should verify parent layout rules

**Example Output:**
```
🔍 Phase 3/5: Conflict Detection

🔴 CONFLICTS FOUND:
1. .device-icon defined in 2 locations (potential conflict)
2. .container has display: flex but missing alignment properties
```

### Phase 4: Multi-Level Analysis
✅ Should analyze every nesting level
✅ Should show computed values
✅ Should identify centering gaps

**Example Output:**
```
🔍 Phase 4/5: Multi-Level Analysis

CASCADE ANALYSIS:
Level 1: .container
  ↳ display: flex ✓
  ↳ justify-content: flex-start ❌ (should be center)
  ↳ align-items: stretch ❌ (should be center)

Level 2: .icon-wrapper
  ↳ No explicit centering ❌

Level 3: .device-icon
  ↳ Cannot center due to parent chain issues
```

### Phase 5: Solution Design
✅ Should list all root causes
✅ Should propose complete solution
✅ Should explain why each fix works
✅ Should ask for approval

**Example Output:**
```
🔍 Phase 5/5: Solution Design - Proposing Fix

## 🔍 INVESTIGATION COMPLETE

### Root Causes Found:
1. Parent .container missing centering properties
2. Middle .icon-wrapper has no layout mechanism
3. Framework may be adding default padding

### Complete Solution:
[Full CSS fix shown]

### Why This Works:
[Explanation of each property]

**Should I implement this fix? (yes/no)**
```

---

## Test Scenario 2: Color Override Issue

**User Input:**
```
@css debug my button color - DevTools shows rgb(255, 131, 43) but I want #00ff00
```

**Expected Agent Behavior:**

### Phase 1: Structure Analysis
✅ Identifies button element and structure

### Phase 2: CSS Cascade Tracing
✅ Converts rgb(255, 131, 43) to #ff832b
✅ Searches ALL CSS files for #ff832b or rgb(255, 131, 43)
✅ Finds where the orange color is defined

**Example Output:**
```
🔍 Phase 2/5: CSS Cascade Tracing

Searching for rgb(255, 131, 43) / #ff832b...

Found in:
  - theme/colors.css:45 (--warning-color: #ff832b)
  - components/Button.css:12 (background: var(--warning-color))
```

### Phase 3: Conflict Detection
✅ Checks for !important on color properties
✅ Checks specificity issues

### Phase 4: Multi-Level Analysis
✅ Traces color cascade from CSS variables to element
✅ Shows inheritance path

### Phase 5: Solution Design
✅ Proposes override with proper specificity
✅ Explains CSS variable vs direct color

---

## Test Scenario 3: Framework Conflict

**User Input:**
```
@css fix padding issue with Material-UI button
```

**Expected Agent Behavior:**

### Phase 2: CSS Cascade Tracing
✅ Recognizes Material-UI framework
✅ Mentions Material-UI default styles
✅ Searches for MUI class overrides

**Example Output:**
```
🔍 Phase 2/5: CSS Cascade Tracing

Framework Detected: Material-UI

Material-UI Button defaults:
  - padding: 6px 16px (from MUI theme)
  - Your override: padding: 10px 20px (in Button.css:34)

Conflict: MUI styles have higher specificity
```

### Phase 5: Solution Design
✅ Proposes solution with proper MUI override technique
✅ Suggests using theme customization OR higher specificity

---

## Test Scenario 4: Flexbox Layout Bug

**User Input:**
```
@css debug flexbox - items not wrapping
```

**Expected Agent Behavior:**

### Phase 3: Conflict Detection
✅ Checks parent for `flex-wrap` property

**Example Output:**
```
🔍 Phase 3/5: Conflict Detection

🔴 CONFLICT FOUND:
Parent .container has:
  - display: flex ✓
  - flex-wrap: nowrap ❌ (prevents wrapping)
```

### Phase 5: Solution Design
✅ Proposes changing `flex-wrap: nowrap` to `flex-wrap: wrap`
✅ Explains why items weren't wrapping

---

## Test Scenario 5: Simple Question (No Protocol)

**User Input:**
```
@css what's the difference between flexbox and grid?
```

**Expected Agent Behavior:**
✅ Does NOT trigger 5-phase protocol (no debugging keywords)
✅ Provides quick, helpful answer about flexbox vs grid
✅ No phase announcements
✅ Concise response with examples

---

## Testing Checklist

When testing the extension, verify:

### Protocol Activation
- [ ] Protocol triggers on: debug, fix, issue, problem, broken, not working
- [ ] Protocol does NOT trigger on general questions
- [ ] Agent announces "Phase X/5" for each phase

### Workspace Integration
- [ ] Agent searches actual CSS files in workspace
- [ ] Shows file paths relative to workspace root
- [ ] Excludes node_modules from search
- [ ] Counts CSS files correctly

### Phase Execution
- [ ] All 5 phases are executed in order
- [ ] No phases are skipped
- [ ] Each phase shows findings
- [ ] Agent doesn't jump to solution without investigation

### Output Quality
- [ ] Uses tables for cascade information
- [ ] Uses emoji for visual organization (🔍, ✅, ❌, 🔴)
- [ ] Shows before/after comparison
- [ ] Explains reasoning clearly

### Approval Process
- [ ] Agent asks "Should I implement this fix?"
- [ ] Agent waits for user response
- [ ] Agent doesn't make changes without approval

### Framework Awareness
- [ ] Recognizes Material-UI mentions
- [ ] Recognizes React Flow mentions
- [ ] Recognizes Tailwind mentions
- [ ] Mentions framework defaults when relevant

### Edge Cases
- [ ] Works when no CSS files found
- [ ] Works when class not found in any file
- [ ] Handles multiple definitions gracefully
- [ ] Handles missing structure information

---

## Manual Testing Steps

1. **Launch Extension**
   ```
   Press F5 in VS Code
   ```

2. **Open Chat Panel**
   ```
   Cmd+Alt+I (Mac) or Ctrl+Alt+I (Windows/Linux)
   ```

3. **Test Protocol Activation**
   ```
   @css debug centering issue
   ```
   Expected: See "Phase 1/5" announcement

4. **Test General Question**
   ```
   @css how does flexbox work?
   ```
   Expected: No phase announcements, direct answer

5. **Test Workspace Search**
   ```
   @css debug my .button class styling
   ```
   Expected: See list of CSS files found

6. **Test Approval Flow**
   - Complete a debugging session
   - Wait for "Should I implement this fix?"
   - Verify agent waits for response

---

## Success Criteria

The protocol implementation is successful if:

✅ All 5 phases execute for debugging requests
✅ Agent announces each phase clearly
✅ Workspace CSS files are actually searched
✅ Agent shows findings at each phase
✅ Complete solution is proposed before implementation
✅ Agent waits for approval
✅ General questions get quick answers without protocol
✅ Output is well-formatted and easy to read
✅ Framework awareness works
✅ DevTools color search works

---

## Known Limitations

1. **Cannot access browser DevTools directly** - User must provide computed styles
2. **Cannot read CSS-in-JS** - Styled-components require user to share code
3. **Limited framework detection** - Based on class names and user mentions
4. **No live CSS preview** - Cannot show visual results of changes

---

## Future Enhancements

- [ ] Tool to read specific CSS files user mentions
- [ ] Tool to search for specific selectors across workspace
- [ ] Tool to analyze CSS specificity automatically
- [ ] Integration with CSS linters
- [ ] Screenshot analysis for layout debugging
- [ ] Live CSS preview in webview panel
