# CSS Agent Commands Guide

This extension now includes 4 powerful VS Code commands for quick CSS operations beyond chat interactions.

## Quick Access

All commands are available through:
- **Command Palette** (`Cmd+Shift+P`)
- **Right-click context menu** (when editing CSS files)

---

## 1. Quick Fix: Centering

**Command:** `CSS Agent: Quick Fix Centering`

**Usage:**
1. Select a CSS selector (including the opening `{`)
2. Run the command or right-click → "CSS: Quick Fix Centering"
3. Flexbox centering properties are automatically inserted

**Example:**

Before:
```css
.my-container {
  width: 400px;
}
```

After:
```css
.my-container {
  width: 400px;
  display: flex;
  justify-content: center;  /* horizontal centering */
  align-items: center;      /* vertical centering */
}
```

**When to use:**
- Need quick centering solution
- Don't want to open chat
- Applying standard flexbox pattern

---

## 2. Analyze Selected CSS

**Command:** `CSS Agent: Analyze Selected CSS`

**Usage:**
1. Select any CSS code (selector + properties)
2. Run the command
3. View instant analysis of common issues

**Detects 7 Issue Types:**
1. ✅ **Z-index without position** - z-index requires position: relative/absolute/fixed
2. ✅ **Centering without flex** - Detects margin: auto or text-align without proper context
3. ✅ **Fixed widths** - Warns about non-responsive fixed widths
4. ✅ **!important overuse** - Flags excessive use of !important
5. ✅ **Missing vendor prefixes** - Detects properties needing -webkit/-moz prefixes
6. ✅ **Flex without wrap** - display: flex without flex-wrap may cause overflow
7. ✅ **Absolute positioning** - Warns about brittle absolute positioning

**Example Output:**
```
🔍 CSS Analysis Results:

⚠️ Issue: Z-index without positioning
  Line 3: z-index: 10;
  → Requires position: relative, absolute, or fixed to work

⚠️ Issue: Fixed width detected
  Line 5: width: 600px;
  → Consider using max-width or relative units for responsiveness
```

**When to use:**
- Before asking questions in chat
- Quick health check of CSS code
- Learning about common issues

---

## 3. Explain in Chat

**Command:** `CSS Agent: Explain in Chat`

**Usage:**
1. Select CSS code you want explained
2. Run the command or right-click → "CSS: Explain in Chat"
3. Chat panel opens with selected code pre-loaded
4. Agent provides detailed explanation

**What it explains:**
- How each property works
- Why properties are ordered that way
- Potential issues or improvements
- Browser compatibility notes

**Example:**
```css
.tooltip {
  position: absolute;
  z-index: 9999;
  pointer-events: none;
}
```

Agent will explain:
- Why `position: absolute` is needed for tooltips
- How `z-index` stacking works
- What `pointer-events: none` does and why it's useful

**When to use:**
- Need deeper understanding of CSS code
- Want to learn from existing code
- Debugging unfamiliar styles

---

## 4. Find Conflicts

**Command:** `CSS Agent: Find Conflicts`

**Usage:**
1. Run the command (no selection needed)
2. Extension scans entire workspace
3. Shows duplicate selectors across files

**What it finds:**
- Duplicate CSS selectors in different files
- Same selectors with different properties (conflicts!)
- Potential specificity issues

**Example Output:**
```
🔍 Duplicate Selectors Found:

.button (defined 3 times):
  - styles/main.css (line 45)
  - components/Button.css (line 12)
  - theme/overrides.css (line 89)

.header-nav (defined 2 times):
  - layout.css (line 23)
  - responsive.css (line 156)

💡 These duplicates may cause unexpected styling behavior.
Consider consolidating or using more specific selectors.
```

**When to use:**
- Debugging unexpected style behavior
- Before refactoring CSS
- Auditing large codebases
- Finding source of conflicting styles

---

## Configuration Options

Control command behavior via Settings (`Cmd+,`):

### Enable/Disable Quick Fixes
```json
"cssAgent.enableQuickFixes": true
```
Enables/disables the centering and analysis commands.

### Enable/Disable Context Menu
```json
"cssAgent.enableContextMenu": true
```
Shows/hides CSS Agent commands in right-click menu.

### Auto-Detect Issues (Experimental)
```json
"cssAgent.autoDetectIssues": false
```
When enabled, automatically highlights CSS issues in real-time (coming soon).

---

## Keyboard Shortcuts (Coming Soon)

You can bind these commands to keyboard shortcuts:

1. Open **Keyboard Shortcuts** (`Cmd+K Cmd+S`)
2. Search for "CSS Agent"
3. Assign your preferred shortcuts

**Recommended shortcuts:**
- Quick Fix Centering: `Cmd+Shift+C`
- Analyze Selected CSS: `Cmd+Shift+A`
- Explain in Chat: `Cmd+Shift+E`
- Find Conflicts: `Cmd+Shift+F`

---

## Command Workflow Examples

### Scenario 1: Debugging Centering Issue

1. Select your CSS rule
2. Run **Analyze Selected CSS** → See what's wrong
3. Run **Quick Fix Centering** → Apply flexbox fix
4. If still confused, run **Explain in Chat** → Get detailed explanation

### Scenario 2: Style Not Working

1. Run **Find Conflicts** → Check for duplicate selectors
2. Select problematic CSS
3. Run **Explain in Chat** → Ask "why isn't this working?"
4. Agent uses 5-phase protocol to investigate

### Scenario 3: Code Review

1. Select CSS block
2. Run **Analyze Selected CSS** → Quick health check
3. Run **Explain in Chat** → Get improvement suggestions
4. Review agent's recommendations

### Scenario 4: Learning from Code

1. Select interesting CSS pattern
2. Run **Explain in Chat**
3. Ask follow-up questions: "why use transform instead of margin?"
4. Agent provides education-focused explanations

---

## Tips & Best Practices

✅ **Use Analyze before Chat** - Save time by checking for obvious issues first
✅ **Context Menu for Speed** - Right-click is faster than Command Palette
✅ **Find Conflicts Early** - Run periodically to prevent technical debt
✅ **Explain for Learning** - Use on unfamiliar code to understand patterns
✅ **Quick Fix as Template** - Centering fix shows proper flexbox pattern

⚠️ **Limitations:**
- Commands only work in CSS/SCSS/SASS files
- Analyze is rule-based, not AI-powered (fast but may miss context)
- Find Conflicts doesn't check CSS-in-JS or style attributes
- Quick Fix Centering assumes flexbox is appropriate

---

## Troubleshooting

**Command not appearing in menu:**
- Check `cssAgent.enableContextMenu` setting
- Ensure you're editing a `.css`, `.scss`, or `.sass` file
- Restart VS Code

**Analyze finds false positives:**
- Analysis is intentionally strict to encourage best practices
- Use your judgment - rules are guidelines, not absolutes

**Find Conflicts too slow:**
- Large projects (1000+ CSS files) may take 10-30 seconds
- Consider excluding node_modules or build folders

**Commands not working:**
- Check VS Code output panel for errors
- Ensure extension compiled successfully: `npm run compile`
- Try reloading window: `Cmd+Shift+P` → "Reload Window"

---

## Next Steps

These commands complement the **CSS Agent chat participant** (@css). For complex investigations, use the chat interface which follows the full **5-phase debugging protocol**.

**See also:**
- [CSS-PROTOCOL.md](./CSS-PROTOCOL.md) - Full 5-phase debugging protocol
- [README.md](./README.md) - Main extension documentation
- [TEST-SCENARIOS.md](./TEST-SCENARIOS.md) - Testing guide
