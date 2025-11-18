# CSS Agent Commands - Testing Checklist

## Setup

1. ✅ Extension compiled successfully (`npm run compile`)
2. ✅ Test files created:
   - `test-commands.css` - 11 test scenarios
   - `test-conflicts.css` - Duplicate selectors for conflict detection

## How to Test

### Launch Extension Development Host
1. Press `F5` in VS Code
2. New VS Code window opens (Extension Development Host)
3. Open folder containing test files

---

## Test 1: Quick Fix Centering ⚡

**File:** `test-commands.css`

### Steps:
1. Open `test-commands.css`
2. Scroll to `.centering-test` selector (line ~7)
3. Select the selector line including opening brace: `.centering-test {`
4. Open Command Palette (`Cmd+Shift+P`)
5. Search for "CSS Agent: Quick Fix Centering"
6. Run the command

### Expected Result:
```css
.centering-test {
  width: 400px;
  height: 400px;
  background: lightblue;
  display: flex;
  justify-content: center;  /* horizontal centering */
  align-items: center;      /* vertical centering */
}
```

### Verification:
- [ ] Flexbox properties inserted after existing properties
- [ ] Proper indentation maintained
- [ ] Comments included
- [ ] Success notification appears

---

## Test 2: Analyze Selected CSS - Z-index Issue 🔍

**File:** `test-commands.css`

### Steps:
1. Scroll to `.zindex-test` (line ~14)
2. Select entire CSS rule (selector + properties + closing brace)
3. Right-click → "CSS: Analyze Selected CSS"

### Expected Result:
```
🔍 CSS Analysis Results:

⚠️ Issue: Z-index without positioning
  z-index: 100;
  → Requires position: relative, absolute, or fixed to work
```

### Verification:
- [ ] Issue detected correctly
- [ ] Line number mentioned (if applicable)
- [ ] Helpful suggestion provided
- [ ] Notification panel shows results

---

## Test 3: Analyze Selected CSS - Fixed Width 📏

**File:** `test-commands.css`

### Steps:
1. Scroll to `.fixed-width-test` (line ~21)
2. Select entire rule
3. Run "CSS: Analyze Selected CSS" via context menu

### Expected Result:
```
⚠️ Issue: Fixed width detected
  width: 600px;
  → Consider using max-width or relative units for responsiveness
```

### Verification:
- [ ] Fixed width warning appears
- [ ] Suggestion mentions max-width or relative units
- [ ] Responsive design concern highlighted

---

## Test 4: Analyze Selected CSS - !important Overuse ❗

**File:** `test-commands.css`

### Steps:
1. Scroll to `.important-test` (line ~28)
2. Select entire rule
3. Run analyze command

### Expected Result:
```
⚠️ Issue: Excessive use of !important
  Multiple properties using !important
  → Overusing !important makes CSS harder to maintain
```

### Verification:
- [ ] Multiple !important flags detected
- [ ] Warning about maintainability
- [ ] Suggestion to avoid overuse

---

## Test 5: Analyze Selected CSS - Flex without Wrap 📦

**File:** `test-commands.css`

### Steps:
1. Scroll to `.flex-test` (line ~36)
2. Select entire rule
3. Run analyze command

### Expected Result:
```
⚠️ Issue: Flex container without wrap
  display: flex;
  → Consider adding flex-wrap: wrap to prevent overflow
```

### Verification:
- [ ] Flex-wrap suggestion appears
- [ ] Overflow prevention mentioned
- [ ] Proper flexbox guidance

---

## Test 6: Analyze Selected CSS - Absolute Positioning 📍

**File:** `test-commands.css`

### Steps:
1. Scroll to `.absolute-test` (line ~43)
2. Select entire rule
3. Run analyze command

### Expected Result:
```
⚠️ Issue: Absolute positioning detected
  position: absolute;
  → Consider using flexbox or grid for more maintainable layouts
```

### Verification:
- [ ] Absolute positioning warning
- [ ] Alternative layout methods suggested
- [ ] Maintainability concern raised

---

## Test 7: Explain in Chat 💬

**File:** `test-commands.css`

### Steps:
1. Scroll to `.complex-layout` (line ~50)
2. Select entire rule (all 5 lines)
3. Right-click → "CSS: Explain in Chat"

### Expected Result:
- Chat panel opens automatically
- Selected CSS code appears in chat input
- Agent begins explaining the grid layout
- Explanation includes:
  - What `auto-fit` does
  - How `minmax()` works
  - Responsive behavior
  - Gap vs margin differences

### Verification:
- [ ] Chat panel opens
- [ ] CSS code pre-loaded
- [ ] Agent provides detailed explanation
- [ ] Can ask follow-up questions

---

## Test 8: Find Conflicts 🔎

**Files:** `test-commands.css` + `test-conflicts.css`

### Steps:
1. Ensure both test files are in workspace
2. Open Command Palette (`Cmd+Shift+P`)
3. Run "CSS Agent: Find Conflicts"
4. Wait for workspace scan (may take a few seconds)

### Expected Result:
```
🔍 Duplicate Selectors Found:

.duplicate-selector (defined 2 times):
  - test-commands.css
  - test-conflicts.css

.centering-test (defined 2 times):
  - test-commands.css
  - test-conflicts.css

💡 These duplicates may cause unexpected styling behavior.
Consider consolidating or using more specific selectors.
```

### Verification:
- [ ] Both duplicate selectors found
- [ ] File names listed correctly
- [ ] Helpful suggestion provided
- [ ] Notification appears with results

---

## Test 9: Multiple Issues Detection 🎯

**File:** `test-commands.css`

### Steps:
1. Scroll to `.multiple-issues` (line ~67)
2. Select entire rule
3. Run analyze command

### Expected Result:
Should detect **3 issues**:
1. Fixed width (800px)
2. Z-index without position
3. !important usage

### Verification:
- [ ] All 3 issues detected
- [ ] Each issue explained separately
- [ ] Multiple warnings don't conflict
- [ ] Clear, organized output

---

## Test 10: Vendor Prefixes 🌐

**File:** `test-commands.css`

### Steps:
1. Scroll to `.backdrop-test` (line ~74)
2. Select entire rule
3. Run analyze command

### Expected Result:
```
⚠️ Issue: Missing vendor prefixes
  backdrop-filter: blur(10px);
  → Add -webkit-backdrop-filter for better browser support
```

### Verification:
- [ ] Vendor prefix suggestion appears
- [ ] Specific prefix mentioned (-webkit-)
- [ ] Browser compatibility concern raised
- [ ] VS Code linter may also flag this (good!)

---

## Test 11: Good CSS (No Issues) ✅

**File:** `test-commands.css`

### Steps:
1. Scroll to `.good-css` (line ~81)
2. Select entire rule
3. Run analyze command

### Expected Result:
```
✅ No major issues detected!

This CSS follows best practices:
- Uses flexible layouts (flexbox)
- Includes flex-wrap for overflow prevention
- Uses relative units (rem, vw)
- Responsive with clamp()
- No !important overuse
```

OR minimal warnings, since this is well-written CSS.

### Verification:
- [ ] Positive feedback or minimal warnings
- [ ] Recognizes good practices
- [ ] Doesn't create false positives

---

## Test 12: Context Menu Integration 📋

**File:** Any CSS file

### Steps:
1. Right-click in any CSS file
2. Look for "CSS:" menu items

### Expected Result:
Should see 4 menu items:
- CSS: Quick Fix Centering
- CSS: Analyze Selected CSS
- CSS: Explain in Chat
- CSS: Find Conflicts

### Verification:
- [ ] All 4 commands appear
- [ ] Commands grouped under "CSS:"
- [ ] Only appear in CSS/SCSS/SASS files
- [ ] Icons/formatting look correct

---

## Test 13: Configuration Options ⚙️

### Steps:
1. Open Settings (`Cmd+,`)
2. Search "CSS Agent"
3. Find configuration options:
   - `cssAgent.enableQuickFixes`
   - `cssAgent.enableContextMenu`
   - `cssAgent.autoDetectIssues`

### Test A: Disable Quick Fixes
1. Set `cssAgent.enableQuickFixes: false`
2. Reload window
3. Try running commands

**Expected:** Commands should be disabled or show "disabled" message

### Test B: Disable Context Menu
1. Set `cssAgent.enableContextMenu: false`
2. Reload window
3. Right-click in CSS file

**Expected:** CSS Agent commands should not appear in menu

### Test C: Auto-Detect Issues (Future)
1. Set `cssAgent.autoDetectIssues: true`
2. Currently experimental - may not do anything yet

**Expected:** Placeholder for future real-time diagnostics

### Verification:
- [ ] All settings appear in Settings UI
- [ ] Settings descriptions clear
- [ ] Toggle behavior works correctly
- [ ] Changes take effect after reload

---

## Test 14: Edge Cases 🧪

### Test A: No Selection
1. Don't select anything
2. Run "Quick Fix Centering"

**Expected:** Error message "Select a CSS selector to add centering"

### Test B: Empty File
1. Create empty CSS file
2. Run "Find Conflicts"

**Expected:** "No CSS files found" or "No conflicts detected"

### Test C: Non-CSS File
1. Open JavaScript file
2. Try to run CSS commands via Command Palette

**Expected:** Commands should work but may not make sense OR show warning

### Test D: Very Large File
1. Create CSS file with 1000+ rules
2. Run analyze on a rule

**Expected:** Should still work, performance acceptable

### Verification:
- [ ] Error messages helpful
- [ ] No crashes
- [ ] Graceful degradation
- [ ] Performance acceptable

---

## Test 15: Integration with Chat 🔄

### Steps:
1. Open chat panel
2. Type: `@css debug this centering issue`
3. Run "Analyze Selected CSS" on same code
4. Compare results

### Expected Result:
- Chat provides 5-phase deep investigation
- Analyze command provides quick issue detection
- Both complement each other
- Analyze is faster, chat is more thorough

### Verification:
- [ ] Both approaches work
- [ ] Chat still follows 5-phase protocol
- [ ] Commands provide quick alternative
- [ ] Workflow feels natural

---

## Performance Benchmarks 📊

### Speed Expectations:
- **Quick Fix Centering:** < 100ms (instant)
- **Analyze Selected CSS:** < 500ms (very fast)
- **Explain in Chat:** 1-3 seconds (depends on model)
- **Find Conflicts:** 2-10 seconds (depends on workspace size)

### Verification:
- [ ] Commands feel responsive
- [ ] No noticeable lag
- [ ] Progress indicators for long operations
- [ ] Can cancel long-running operations

---

## Known Issues / Limitations ⚠️

### Expected Limitations:
1. **Analyze is rule-based** - May miss context-dependent issues
2. **Find Conflicts is simple** - Doesn't check CSS-in-JS or inline styles
3. **Quick Fix Centering** - Assumes flexbox is appropriate (may not always be)
4. **Context menu** - Only appears in `.css`, `.scss`, `.sass` files

### Not Bugs:
- Analyze may flag code that's actually fine (be intentionally strict)
- Find Conflicts may be slow on huge projects (expected)
- Commands don't understand framework-specific CSS (limitation)

---

## Success Criteria ✅

All tests passing means:
- [ ] All 4 commands work as expected
- [ ] Analysis detects 7 types of issues correctly
- [ ] Context menu integration works
- [ ] Configuration options functional
- [ ] Edge cases handled gracefully
- [ ] Performance acceptable
- [ ] Integration with chat seamless
- [ ] Documentation matches behavior

---

## Troubleshooting 🔧

### Commands not appearing:
1. Check if extension is active: Look for "CSS Agent extension is now active!" in Output panel
2. Reload window: `Cmd+Shift+P` → "Reload Window"
3. Check settings: Ensure `enableQuickFixes` is true

### Analyze not detecting issues:
1. Verify you selected entire CSS rule (selector + properties + closing brace)
2. Check if rule actually has detectable issues
3. Look in notification panel for results

### Find Conflicts slow/hangs:
1. Check workspace size (1000+ CSS files may take time)
2. Look in Output panel for progress
3. Wait 30 seconds before assuming it's stuck

### Chat integration not working:
1. Ensure GitHub Copilot is enabled
2. Check chat panel is accessible
3. Verify @css participant registered

---

## Reporting Issues 🐛

If tests fail, gather:
1. VS Code version
2. Extension version
3. Test scenario that failed
4. Expected vs actual behavior
5. Console/Output panel logs
6. Screenshots if UI issue

---

## Next Steps After Testing

Once all tests pass:
1. Document any issues found
2. Fix critical bugs
3. Consider adding keyboard shortcuts
4. Implement hover tooltips (next enhancement)
5. Add code actions provider (lightbulb fixes)
6. Consider diagnostics provider (real-time warnings)

---

## Summary

**Total Tests:** 15 test scenarios  
**Test Files:** 2 CSS files with 11 scenarios  
**Commands:** 4 commands to test  
**Configuration:** 3 settings to verify  
**Edge Cases:** 4 scenarios  

**Estimated Testing Time:** 30-45 minutes for thorough testing

**Critical Tests:** 1-8 (core functionality)  
**Important Tests:** 9-13 (configuration and integration)  
**Nice-to-Have Tests:** 14-15 (edge cases and performance)
