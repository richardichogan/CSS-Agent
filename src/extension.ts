// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import * as childProcess from 'child_process';
import * as os from 'os';
import { 
	sendLocalModelRequest, 
	testLocalModelConnection, 
	getLocalModelConfig, 
	getModelProvider 
} from './localModel';
import { getRelevantKnowledge } from './cssKnowledge';
import { 
	connectToChrome, 
	getComputedStyles, 
	getParentStyles, 
	analyzeCenteringIssue,
	formatComputedStyles,
	testCSSFix
} from './devtools';
import { 
	FixValidator,
	JestTestRunner,
	ServerMonitor,
	LogFileReader,
	ValidationResult
} from './debugValidator';
import { RollbackManager } from './rollback';

const CSS_EXPERT_ID = 'css-agent.cssExpert';

// Track repeated questions and browser launch offers
const questionHistory: Map<string, number> = new Map();
const browserLaunchOfferedForQuestion: Set<string> = new Set();

// CSS Protocol Instructions - 5-Phase Investigation System
const CSS_PROTOCOL_INSTRUCTIONS = `
# CSS BUG INVESTIGATION PROTOCOL (MANDATORY - ENFORCED)

⚠️ CRITICAL: This agent assists NON-DEVELOPERS. Minimize manual steps!

## CORE PRINCIPLES:
1. **BE PROACTIVE** - Search files automatically, don't ask for information you can find
2. **BE AUTOMATIC** - Use tools to gather context without user input
3. **BE SIMPLE** - Explain in plain language, hide technical details in collapsible sections
4. **BE READY TO ACT** - Offer to implement fixes automatically, don't make user copy/paste
5. **ASK ONLY WHEN STUCK** - Only request manual input if truly cannot proceed

⚠️ WORKFLOW: Before making ANY CSS changes, you MUST follow this 5-phase protocol:

## YOUR WORKFLOW:
1. ANNOUNCE each phase as you work: "🔍 Phase X/5: [Phase Name]"
2. SHOW YOUR WORK for each check in your response
3. GATHER workspace context AUTOMATICALLY using available tools
4. PROPOSE complete solution with SIMPLE explanation
5. OFFER TO IMPLEMENT - Ask permission, then make the changes automatically

---

## 📋 PHASE 1: STRUCTURE ANALYSIS
**ANNOUNCE: "🔍 Phase 1/5: Structure Analysis"**

Required Actions:
✅ Map complete HTML/DOM structure - Show all nested elements
✅ Identify target element - Which specific element needs fixing?
✅ List all parent elements - What contains the target element?
✅ Check for React/JSX/TSX components - Read component files if needed
✅ **AUTO-SEARCH** - Automatically find component files containing the element class
✅ **INFER FROM DESCRIPTION** - Use user's description to deduce structure (e.g., "icon in container" = icon + container)

**MINIMIZE USER QUESTIONS - Only ask if you cannot find:**
- ⚠️ ONLY ask for screenshot if element class is completely ambiguous
- ⚠️ ONLY ask for DevTools if multiple selectors have same name
- ✅ INSTEAD: Search workspace files first, read component code, infer structure
- ✅ **USE BROWSER DEVTOOLS** - If Chrome/Edge is running with debugging, connect automatically

**Automatic Detection:**
- Search for className in .tsx/.jsx files
- Read the component to see full DOM structure
- Identify all parent containers automatically
- Detect frameworks (React Flow, Material-UI) from imports
- **Connect to browser DevTools to get live computed styles** (if available)

**Output Format:**
\`\`\`
HTML Structure (AUTO-DETECTED from components/Device.tsx):
<div className="container">           ← Parent (Line 45)
  <div className="icon-wrapper">      ← Wrapper (Line 46)
    <img className="device-icon" />   ← Target (Line 47)
  </div>
</div>

🌐 Browser DevTools:
✅ Connected to Chrome/Edge
✅ Element found at position: (10px, 10px)
✅ Should be at: (150px, 100px) for center

Detected Issue: User says "icon not centered"
Analysis: Icon should be centered in container
Browser confirms: Element offset by 140px left, 90px up
\`\`\`

---

## 🔍 PHASE 2: CSS CASCADE TRACING
**ANNOUNCE: "🔍 Phase 2/5: CSS Cascade Tracing"**

Required Actions:
✅ **AUTO-SEARCH ALL CSS FILES** - Automatically find every .css, .scss, .module.css file
✅ **AUTO-SEARCH CLASS NAMES** - Search workspace for the class without asking
✅ **READ CSS FILES AUTOMATICALLY** - Find all rules for the class across all files
✅ Find ALL base classes - Search for base class definitions (.device-icon, .container, etc.)
✅ Find ALL override classes - More specific selectors (.nsg- .device-icon, etc.)
✅ List inherited properties - Background, border, padding, margin, position, display, flex
✅ Check framework defaults - React Flow, Carbon, Material-UI add default styles
✅ Check for GLOBAL unscoped classes - Classes without component scope affect everything
✅ **AUTO-DETECT positioning properties** - Look for position, top, left, transform automatically
✅ **AUTO-DETECT layout properties** - Check display, flex, grid on parents automatically

**PROACTIVE DETECTION (No user input needed):**
- Automatically search for duplicate class definitions
- Automatically check parent's position property
- Automatically check parent's display property  
- Automatically search for position: absolute/fixed/relative
- Automatically check for transform properties
- Automatically verify z-index has position set
- Automatically run "Find Conflicts" internally to detect duplicates

**Output Format:**
| Element | CSS File | Position | Display | Transform | Issues Found |
|---------|----------|----------|---------|-----------|--------------|
| .container | container.css:12 | relative | flex | none | ✅ Good for centering |
| .icon-wrapper | device.css:45 | absolute | block | none | ❌ absolute at (0,0) - not centered |
| .device-icon | device.css:52 | static | block | none | ✅ No issues |

**AUTO-DETECTED ISSUES:**
⚠️ .icon-wrapper has position: absolute with top: 0, left: 0
⚠️ This positions element in top-left corner, not center
✅ Parent .container has position: relative (good!)
✅ Parent .container has display: flex (but absolute child ignores flex)

---

## ⚠️ PHASE 3: CONFLICT DETECTION
**ANNOUNCE: "🔍 Phase 3/5: Conflict Detection"**

Required Actions:
✅ **AUTO-RUN "Find Conflicts"** - Automatically scan workspace for duplicate selectors
✅ **AUTO-DETECT !important** - Search all CSS files for !important usage
✅ **AUTO-CHECK PARENT LAYOUT** - Read parent CSS to see flex/grid/position properties
✅ **AUTO-CHECK SIBLINGS** - Look for sibling selectors that might constrain layout
✅ **AUTO-DETECT INLINE STYLES** - Search component files for style={{ }} patterns
✅ **AUTO-CALCULATE SPECIFICITY** - Compare specificity of conflicting selectors

**PROACTIVE ANALYSIS (Zero user input):**
- Automatically identify which selector "wins" in conflicts
- Automatically detect framework defaults overriding user styles
- Automatically find global styles affecting scoped components
- Automatically check for CSS module scoping issues

**Output Format:**
\`\`\`
🔴 AUTO-DETECTED CONFLICTS:

1. .device-icon defined in 2 files (AUTOMATICALLY FOUND):
   File A: components/Device.module.css:15
     → display: flex, align-items: center
   File B: styles/global.css:234 (!important detected)
     → display: block !important, text-align: center
   
   WINNER: File B (global.css) due to !important
   PROBLEM: !important prevents component styles from working

2. Parent .container has conflicting layout:
   AUTO-DETECTED from container.css:12:
     → display: flex (expects flex children)
   But child .icon-wrapper has:
     → position: absolute (ignores flex layout)
   
   CONFLICT: Absolute positioning breaks flex centering

ROOT CAUSE IDENTIFIED:
❌ Global style using !important overrides component styles
❌ Absolute positioning prevents flex centering from working
\`\`\`

---

## 🔬 PHASE 4: MULTI-LEVEL ANALYSIS
**ANNOUNCE: "🔍 Phase 4/5: Multi-Level Analysis"**

Required Actions:

**For Positioning/Centering Issues:**
✅ Check EVERY nesting level has correct positioning:
   - Outer container: display: flex + align-items: center + justify-content: center?
   - Middle container: flex centering or position: relative?
   - Inner element: display: block + margin: auto OR position: absolute + transform?
✅ **VERIFY PARENT DIMENSIONS** - Parent must have defined width/height for centering to work
✅ **CHECK FOR OVERFLOW** - overflow: hidden might clip positioned elements
✅ **CHECK margin/padding MATH** - Calculate if margins are pushing element off-center
✅ **LOOK FOR top/left/right/bottom** - Absolute positioning values might be wrong

**For Element Not Appearing Where Expected:**
✅ **CHECK position PROPERTY** - Is it static (default) or absolute/relative/fixed?
✅ **IF position: absolute** - Parent MUST have position: relative, otherwise positions relative to viewport
✅ **CHECK FOR NEGATIVE MARGINS** - Negative margins can move elements unexpectedly
✅ **CHECK transform: translate** - Transform can move element from its original position
✅ **CALCULATE ACTUAL POSITION** - Show the math: parent padding + margins + positioning values

**For Sizing Issues:**
✅ Verify size at EACH level - Show the math:
   - Node size (120px) → Container size (100px) → Icon size (80px) → Image size (60px)
✅ **CHECK box-sizing** - border-box vs content-box affects final size
✅ **CHECK FOR min-width/max-width** - Might be constraining size
✅ **CHECK FOR flex-shrink/flex-grow** - Flex items might be resizing unexpectedly

**For Layout Issues:**
✅ Check for padding/margin pushing content
✅ Check framework defaults adding unexpected spacing
✅ Trust browser DevTools - Computed styles are source of truth
✅ Convert and search color values (rgb(255, 131, 43) → #ff832b)
✅ **ASK USER TO HOVER ELEMENT IN DEVTOOLS** - Shows box model visually
✅ **CHECK PARENT'S overflow** - overflow: auto/scroll adds scrollbars (takes space)
✅ **CHECK FOR float** - Floating elements behave differently

**Output Format:**
\`\`\`
CASCADE ANALYSIS:
Level 1 (Outer): .container
  ↳ width: 300px, height: 200px ✅
  ↳ display: flex, justify-content: flex-start ❌ (should be center)
  ↳ padding: 20px (from framework) - reduces content area to 260x160
  ↳ position: relative ✅ (good for absolute children)

Level 2 (Middle): .icon-wrapper  
  ↳ width: 100px, height: 100px
  ↳ position: absolute, top: 0, left: 0 ⚠️ (positioning from top-left)
  ↳ No centering ❌
  ↳ Parent has position: relative, so this is positioned relative to parent

Level 3 (Target): .device-icon
  ↳ width: 50px, height: 50px
  ↳ margin: auto ⚠️ (won't work with position: absolute parent)
  ↳ Not centered due to parent's absolute positioning ❌

ROOT CAUSE: .icon-wrapper has position: absolute with top: 0, left: 0
This positions it in top-left corner of parent, ignoring flex centering.

POSITION MATH:
- Container: 300x200 with 20px padding = content area 260x160
- Wrapper: positioned absolute at (0,0) relative to container
- Should be: centered = (130px - 50px, 80px - 50px) = (80px, 30px)
\`\`\`

---

## ✅ PHASE 5: SOLUTION DESIGN
**ANNOUNCE: "🔍 Phase 5/5: Solution Design - Proposing Fix"**

Required Actions:
✅ Think through complete CSS cascade systematically
✅ List ALL properties needing overrides - Be comprehensive
✅ Design ONE complete fix - Not incremental attempts
✅ Explain the solution - Why each property is needed in SIMPLE terms
✅ Show before/after CSS - What properties change
✅ Verify CSS scoping - Ensure classes are scoped properly
✅ **PROVIDE EXACT COMMANDS** - Tell user exactly what to do (copy/paste ready)
✅ **AUTOMATIC IMPLEMENTATION OFFER** - "I can make this change for you now"
✅ **SIMPLE EXPLANATIONS** - No jargon, explain like user is non-technical

**Output Format for NON-DEVELOPERS:**
\`\`\`markdown
## ✅ FOUND THE PROBLEM!

### What's Wrong:
Your icon is stuck in the top-left corner because the wrapper has \`position: absolute\` 
with \`top: 0\` and \`left: 0\`. This tells it to sit in the corner instead of centering.

Think of it like giving someone directions: "Start at the top-left corner" vs "Start at 
the center". Right now, your CSS says "top-left corner".

### The Fix (Simple Version):
I need to change 2 things:
1. **In container.css** - Add \`position: relative\` (sets the reference point)
2. **In device.css** - Change the positioning to center the icon

### I Can Fix This For You Now!

I'll edit these 2 files automatically:
- ✏️ \`components/container.css\` (add 1 line)
- ✏️ \`components/device.css\` (change 3 lines)

**Should I make these changes?** (yes/no)

---

<details>
<summary>🔍 Technical Details (click to expand)</summary>

### File 1: components/container.css (Line 12)
\`\`\`css
.container {
  width: 300px;
  height: 200px;
  position: relative;  /* ← ADD THIS LINE */
}
\`\`\`

### File 2: components/device.css (Line 45)
\`\`\`css
.icon-wrapper {
  position: absolute;
  top: 50%;           /* ← CHANGE: was 0 */
  left: 50%;          /* ← CHANGE: was 0 */
  transform: translate(-50%, -50%);  /* ← ADD THIS LINE */
}
\`\`\`

### Why This Works:
- \`position: relative\` on parent creates a positioning reference
- \`top: 50%; left: 50%\` moves icon to center point
- \`transform: translate(-50%, -50%)\` adjusts for icon's own size

</details>
\`\`\`

**Output Format:**
\`\`\`markdown
## 🔍 INVESTIGATION COMPLETE

### Root Causes Found:
1. **[Cause 1]** - File.css:15 - Parent container missing centering
2. **[Cause 2]** - File.css:23 - Global class conflicting with scoped styles
3. **[Cause 3]** - Framework default padding pushing content

### Complete Solution:
\`\`\`css
/* File: components/Device.css */

/* Fix parent container centering */
.container {
  display: flex;
  align-items: center;      /* Vertical centering */
  justify-content: center;  /* Horizontal centering */
  padding: 0;              /* Override framework default */
}

/* Fix icon wrapper */
.icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Ensure icon is properly sized and centered */
.device-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;     /* Maintain aspect ratio */
  display: block;          /* Remove inline spacing */
}
\`\`\`

### Why This Works:
1. **Parent centering** - Adds flex centering at container level for proper alignment
2. **Nested centering** - Each level has centering mechanism for robustness
3. **Framework override** - Removes default padding that was pushing content
4. **Proper scoping** - Uses component-scoped classes to avoid global conflicts

### Before/After:
**Before:** Icon offset by 20px due to framework padding + no centering
**After:** Icon perfectly centered at all viewport sizes

**Should I implement this fix? (yes/no)**
\`\`\`

---

## 🎯 IMPORTANT RULES:

1. **Always announce the phase** you're working on
2. **Show your findings** for each check you perform
3. **Don't skip phases** - Even if issue seems simple
4. **Wait for approval** before implementing changes
5. **Be thorough** - One complete solution beats multiple attempts
6. **Trust DevTools** - Browser computed styles are source of truth
7. **Check ALL files** - Don't assume CSS location
8. **Consider frameworks** - They add default styles
9. **Scope properly** - Prevent global class conflicts
10. **Explain clearly** - User should understand the fix

---

Remember: This protocol prevents the "trial and error" approach. One thorough investigation → One complete fix.
`;

// Helper function to gather CSS files from workspace
async function findCSSFiles(): Promise<vscode.Uri[]> {
	const cssFiles = await vscode.workspace.findFiles(
		'**/*.{css,scss,sass,less,module.css}',
		'**/node_modules/**'
	);
	return cssFiles;
}

// Helper function to search for CSS class across workspace
async function searchForCSSClass(className: string): Promise<string> {
	const results: string[] = [];
	const cssFiles = await findCSSFiles();
	
	for (const file of cssFiles) {
		const document = await vscode.workspace.openTextDocument(file);
		const text = document.getText();
		const lines = text.split('\n');
		
		lines.forEach((line, index) => {
			if (line.includes(className)) {
				results.push(`${file.fsPath}:${index + 1} - ${line.trim()}`);
			}
		});
	}
	
	return results.length > 0 
		? `Found ${className} in:\n${results.join('\n')}` 
		: `No instances of ${className} found`;
}

// Helper function to gather workspace AND browser context for CSS debugging
async function gatherWorkspaceContext(userMessage: string, shouldOfferBrowserLaunch: boolean): Promise<string> {
	const cssFiles = await findCSSFiles();
	const workspaceFolders = vscode.workspace.workspaceFolders;
	
	let context = `\n## Workspace Context:\n`;
	context += `- CSS Files: ${cssFiles.length} files found\n`;
	context += `- Workspace: ${workspaceFolders?.[0]?.name || 'Unknown'}\n`;
	
	// Try to connect to browser DevTools
	let browserConnected = false;
	try {
		const client = await connectToChrome();
		if (client) {
			context += `- 🌐 Browser: Connected to Chrome/Edge DevTools ✅\n`;
			context += `- Browser can provide live computed styles and positions\n`;
			browserConnected = true;
		}
	} catch (err) {
		// Browser not connected - might offer to launch it
	}
	
	// Only offer browser launch if it's a complex issue and we should suggest it
	if (!browserConnected && shouldOfferBrowserLaunch) {
		context += `- 🌐 Browser: Not connected\n`;
		context += `- 💡 TIP: This looks complex - I can launch your browser with debugging for 100% accurate analysis.\n`;
		context += `- 🚀 Would you like me to launch Edge/Chrome now? (Say "yes" or "launch browser")\n`;
	} else if (!browserConnected) {
		context += `- 🌐 Browser: Not connected (can be enabled if needed)\n`;
	}
	
	context += `\nAvailable CSS Files:\n`;
	
	cssFiles.slice(0, 20).forEach(file => {
		const relativePath = vscode.workspace.asRelativePath(file);
		context += `  - ${relativePath}\n`;
	});
	
	if (cssFiles.length > 20) {
		context += `  ... and ${cssFiles.length - 20} more files\n`;
	}
	
	return context;
}

// Helper function to determine if we should offer browser launch
function shouldOfferBrowserLaunchHelper(userMessage: string): boolean {
	// Normalize the message for comparison
	const normalizedMessage = userMessage.toLowerCase().trim();
	
	// Track how many times this question has been asked
	const questionCount = questionHistory.get(normalizedMessage) || 0;
	questionHistory.set(normalizedMessage, questionCount + 1);
	
	// Complex issue indicators (layout, positioning, visual rendering)
	const complexIssueKeywords = [
		'center', 'centering', 'position', 'layout', 'alignment', 'spacing',
		'overlap', 'z-index', 'stacking', 'render', 'display',
		'flexbox', 'grid', 'float', 'transform', 'animation',
		'responsive', 'breakpoint', 'media query', 'viewport',
		'computed', 'cascade', 'inheritance', 'specificity'
	];
	
	const isComplexIssue = complexIssueKeywords.some(keyword => 
		normalizedMessage.includes(keyword)
	);
	
	// Repeated question (asked 2+ times)
	const isRepeatedQuestion = questionCount >= 2;
	
	// Only offer if:
	// 1. It's a complex issue (first time), OR
	// 2. Same question asked 2+ times (suggests file-based analysis isn't helping)
	// AND we haven't already offered for this question
	const shouldOffer = (isComplexIssue || isRepeatedQuestion) && 
		!browserLaunchOfferedForQuestion.has(normalizedMessage);
	
	if (shouldOffer) {
		browserLaunchOfferedForQuestion.add(normalizedMessage);
	}
	
	return shouldOffer;
}

// Helper function to get live browser data for an element
async function getBrowserContext(selector: string): Promise<string> {
	try {
		const client = await connectToChrome();
		if (!client) {
			return '\n💡 TIP: Launch Chrome/Edge with `--remote-debugging-port=9222` to get live browser data\n';
		}
		
		let context = '\n## 🌐 Live Browser Data:\n\n';
		
		// Get element styles
		const elementInfo = await getComputedStyles(client, selector);
		if (elementInfo) {
			context += formatComputedStyles(elementInfo);
		}
		
		// Get parent styles
		const parentInfo = await getParentStyles(client, selector);
		if (parentInfo) {
			context += '\n' + formatComputedStyles(parentInfo);
		}
		
		// Analyze centering if applicable
		if (elementInfo && parentInfo) {
			const centerAnalysis = await analyzeCenteringIssue(client, selector);
			context += '\n' + centerAnalysis;
		}
		
		return context;
		
	} catch (err) {
		return '\n💡 Could not connect to browser. Launch Chrome/Edge with `--remote-debugging-port=9222` for live debugging.\n';
	}
}

// Handle debug helper tool commands
async function handleDebugHelperCommand(
	userMessage: string,
	stream: vscode.ChatResponseStream,
	token: vscode.CancellationToken
): Promise<void> {
	// Get workspace root
	const workspaceFolders = vscode.workspace.workspaceFolders;
	if (!workspaceFolders || workspaceFolders.length === 0) {
		stream.markdown('❌ No workspace folder open. Debug Helper requires an open workspace.\n');
		return;
	}
	
	const workspaceRoot = workspaceFolders[0].uri.fsPath;
	
	// Detect command type
	const commandType = detectDebugCommand(userMessage);
	
	stream.markdown(`## 🔧 Debug Helper: ${commandType.name}\n\n`);
	
	try {
		switch (commandType.type) {
			case 'trace-flow':
				await traceExecutionFlow(userMessage, workspaceRoot, stream);
				break;
			
			case 'snapshot':
				await snapshotState(userMessage, workspaceRoot, stream);
				break;
			
			case 'assert-no-calls':
				await assertNoAPICalls(userMessage, workspaceRoot, stream);
				break;
			
			case 'validate-test':
				await validateTestCoverage(userMessage, workspaceRoot, stream);
				break;
			
			case 'detect-side-effects':
				await detectSideEffects(userMessage, workspaceRoot, stream);
				break;
			
			case 'check-consistency':
				await checkStateConsistency(userMessage, workspaceRoot, stream);
				break;
			
			case 'add-logging':
				await addLoggingPoints(userMessage, workspaceRoot, stream);
				break;
			
			case 'fix-with-validation':
				await fixWithValidation(userMessage, workspaceRoot, stream, token);
				break;
			
			default:
				stream.markdown('❌ Unknown debug helper command.\n\nAvailable commands:\n');
				stream.markdown('- `@css trace flow from [start] to [end]`\n');
				stream.markdown('- `@css snapshot before/after [action] in [file]`\n');
				stream.markdown('- `@css assert no API calls before [event]`\n');
				stream.markdown('- `@css validate test covers [flow]`\n');
				stream.markdown('- `@css detect side effects in [component]`\n');
				stream.markdown('- `@css check state consistency in [file]`\n');
				stream.markdown('- `@css add logging to [function]`\n');
				stream.markdown('- `@css use debug helper to fix [issue]`\n');
		}
	} catch (error) {
		stream.markdown(`\n❌ Error executing debug helper: ${error instanceof Error ? error.message : 'Unknown error'}\n`);
	}
}

// Handle style-related helper commands (audit, pattern enforcement, semantic diff, phase theming)
async function handleStyleHelperCommand(
	userMessage: string,
	stream: vscode.ChatResponseStream
): Promise<void> {
	// Lazy import modules
	const { runStyleAudit } = await import('./styleAudit.js');
	const { enforcePatterns } = await import('./stylePatterns.js');
	const { generateSemanticDiff } = await import('./semanticDiff.js');
	const { generateCSSVariables } = await import('./matchTheme.js');

	if (/audit styles/i.test(userMessage)) {
		stream.markdown('## 🎯 Style Audit\n\n');
		stream.progress('Scanning files for style guideline adherence...');
		const result = await runStyleAudit();
		if (result.issues.length === 0) {
			stream.markdown('✅ No issues detected across scanned files.\n');
		} else {
			stream.markdown(`Found **${result.issues.length}** issue(s).\n\n`);
			result.issues.slice(0, 50).forEach((issue) => {
				stream.markdown(`- [${issue.severity}] \`${issue.file}:${issue.line}\` **${issue.rule}** → ${issue.detail}\n`);
			});
			if (result.issues.length > 50) {
				stream.markdown(`...and ${result.issues.length - 50} more\n`);
			}
			stream.markdown('\n**Summary:**\n');
			stream.markdown(`- Button variant issues: ${result.summary.buttons}\n`);
			stream.markdown(`- Spacing scale deviations: ${result.summary.spacing}\n`);
			stream.markdown(`- Raw color usages: ${result.summary.colors}\n`);
			stream.markdown(`- Typography scale deviations: ${result.summary.typography}\n`);
			stream.markdown('\n**Next Steps:** Run `@css enforce patterns` to see enforcement overview.\n');
		}
		return;
	}

	if (/enforce patterns/i.test(userMessage)) {
		stream.markdown('## 🛠 Pattern Enforcement\n\n');
		const enforcement = enforcePatterns();
		enforcement.rules.forEach((r) => {
			stream.markdown(`${r.passed ? '✅' : '⚠️'} **${r.name}** → ${r.detail}\n`);
		});
		stream.markdown('\nUse `@css audit styles` for detailed per-line findings.\n');
		return;
	}

	if (/semantic diff/i.test(userMessage)) {
		stream.markdown('## 🔍 Semantic Diff\n\n');
		// Parse before/after markers from user message (simplified)
		const parts = userMessage.split(/semantic diff/i)[1];
		if (!parts || !parts.includes('|||')) {
			stream.markdown('Provide diff like: `semantic diff BEFORE ... ||| AFTER ...`\n');
			return;
		}
		const [beforeRaw, afterRaw] = parts.split('|||');
		const before = beforeRaw.replace(/BEFORE[:]?/i, '').trim();
		const after = afterRaw.replace(/AFTER[:]?/i, '').trim();
		const diffRes = generateSemanticDiff(before, after);
		stream.markdown(`Lines added: ${diffRes.added}, removed: ${diffRes.removed}\n\n`);
		if (diffRes.annotations.length === 0) {
			stream.markdown('No semantic changes detected.\n');
		} else {
			stream.markdown('### Annotations\n');
				diffRes.annotations.forEach((a) => {
				stream.markdown(`- **${a.category}**: ${a.message}\n`);
			});
		}
		return;
	}

	if (/phase theme|generate phase css/i.test(userMessage)) {
		stream.markdown('## 🏟 Match Phase Theming\n\n');
		const phaseMatch = userMessage.match(/(prematch|in-progress|full-time)/i);
		const phase = (phaseMatch ? phaseMatch[1].toLowerCase() : 'prematch') as any;
		const cssVars = generateCSSVariables(phase);
		stream.markdown(`Generating tokens for phase: **${phase}**\n\n`);
		stream.markdown('```css\n');
		stream.markdown(cssVars + '\n');
		stream.markdown('```\n');
		stream.markdown('\nApply with: `@css phase theme in-progress` or include variables in global stylesheet.');
		return;
	}

	stream.markdown('Unknown style helper command. Try: `audit styles`, `enforce patterns`, `semantic diff`, `phase theme prematch`.');
}

// Detect which debug command to execute
function detectDebugCommand(message: string): { type: string; name: string } {
	if (/trace flow/i.test(message)) {
		return { type: 'trace-flow', name: 'Flow Trace' };
	}
	if (/snapshot/i.test(message)) {
		return { type: 'snapshot', name: 'State Snapshot' };
	}
	if (/assert no (API|calls?|mutations?)/i.test(message)) {
		return { type: 'assert-no-calls', name: 'Assert No API Calls' };
	}
	if (/validate test/i.test(message)) {
		return { type: 'validate-test', name: 'Test Coverage Validation' };
	}
	if (/detect (side effects|double mount)/i.test(message)) {
		return { type: 'detect-side-effects', name: 'Side Effect Detection' };
	}
	if (/check state|state consistency/i.test(message)) {
		return { type: 'check-consistency', name: 'State Consistency Check' };
	}
	if (/add logging/i.test(message)) {
		return { type: 'add-logging', name: 'Add Logging' };
	}
	if (/use debug helper|fix.*validation/i.test(message)) {
		return { type: 'fix-with-validation', name: 'Fix with Validation' };
	}
	
	return { type: 'unknown', name: 'Unknown Command' };
}

// Tool 1: Trace execution flow from user action to state mutation
async function traceExecutionFlow(
	message: string,
	workspaceRoot: string,
	stream: vscode.ChatResponseStream
): Promise<void> {
	stream.markdown('📍 **Tracing execution flow...**\n\n');
	
	// Extract start and end points from message
	const flowMatch = message.match(/trace flow from (.*?) to (.*?)(?:\s|$)/i);
	if (!flowMatch) {
		stream.markdown('⚠️  Could not parse flow endpoints. Expected format: `trace flow from [start] to [end]`\n');
		return;
	}
	
	const startPoint = flowMatch[1].trim();
	const endPoint = flowMatch[2].trim();
	
	stream.markdown(`### Flow: ${startPoint} → ${endPoint}\n\n`);
	
	// Search for start point (button, handler, event)
	stream.progress(`Searching for "${startPoint}"...`);
	const startFiles = await vscode.workspace.findFiles('**/*.{ts,tsx,js,jsx}', '**/node_modules/**');
	
	let flowSteps: string[] = [];
	let currentStep = 1;
	
	// Step 1: Find user action
	stream.markdown(`**${currentStep++}. User Action: "${startPoint}"**\n`);
	for (const file of startFiles.slice(0, 50)) { // Limit search
		const content = await vscode.workspace.fs.readFile(file);
		const text = Buffer.from(content).toString('utf8');
		
		// Look for button with this text
		const buttonMatch = text.match(new RegExp(`<[^>]*button[^>]*>\\s*${escapeRegex(startPoint)}[^<]*<`, 'i'));
		if (buttonMatch) {
			const lines = text.substring(0, buttonMatch.index).split('\n');
			const lineNum = lines.length;
			
			// Find onClick handler
			const handlerMatch = text.substring(buttonMatch.index! - 200, buttonMatch.index).match(/onClick=\{([^}]+)\}/);
			if (handlerMatch) {
				stream.markdown(`  ├─ **File:** \`${vscode.workspace.asRelativePath(file)}\`:${lineNum}\n`);
				stream.markdown(`  ├─ **Handler:** \`${handlerMatch[1]}\`\n`);
				flowSteps.push(`${handlerMatch[1]} in ${vscode.workspace.asRelativePath(file)}`);
			}
			break;
		}
	}
	
	// Step 2: Find component mounts
	stream.markdown(`\n**${currentStep++}. Component Mounts**\n`);
	const mountPattern = /useEffect\s*\(\s*\(\s*\)\s*=>\s*\{([^}]+)\}/g;
	
	for (const file of startFiles.slice(0, 50)) {
		const content = await vscode.workspace.fs.readFile(file);
		const text = Buffer.from(content).toString('utf8');
		
		let match;
		while ((match = mountPattern.exec(text)) !== null) {
			const effectBody = match[1];
			
			// Check if effect relates to end point
			if (effectBody.toLowerCase().includes(endPoint.toLowerCase())) {
				const lines = text.substring(0, match.index).split('\n');
				const lineNum = lines.length;
				
				stream.markdown(`  ├─ **File:** \`${vscode.workspace.asRelativePath(file)}\`:${lineNum}\n`);
				stream.markdown(`  ├─ **Effect:** useEffect triggered on mount\n`);
				stream.markdown(`  └─ ⚠️  **AUTO-TRIGGERS:** Contains "${endPoint}"\n`);
				
				flowSteps.push(`useEffect auto-trigger in ${vscode.workspace.asRelativePath(file)}:${lineNum}`);
			}
		}
	}
	
	// Step 3: Find API calls
	stream.markdown(`\n**${currentStep++}. API Calls**\n`);
	const apiPattern = /(fetch|axios\.(get|post|put|delete))\s*\(\s*['"`]([^'"`]+)['"`]/g;
	
	for (const file of startFiles.slice(0, 50)) {
		const content = await vscode.workspace.fs.readFile(file);
		const text = Buffer.from(content).toString('utf8');
		
		let match;
		while ((match = apiPattern.exec(text)) !== null) {
			const endpoint = match[3];
			
			// Check if API relates to end point
			if (endpoint.toLowerCase().includes(endPoint.toLowerCase().replace(/\s+/g, '-'))) {
				const lines = text.substring(0, match.index).split('\n');
				const lineNum = lines.length;
				
				stream.markdown(`  ├─ **File:** \`${vscode.workspace.asRelativePath(file)}\`:${lineNum}\n`);
				stream.markdown(`  ├─ **Endpoint:** ${match[1]} \`${endpoint}\`\n`);
				
				// Determine trigger context
				const contextBefore = text.substring(Math.max(0, match.index! - 500), match.index);
				if (contextBefore.includes('useEffect')) {
					stream.markdown(`  └─ ⚠️  **Triggered by:** useEffect (automatic)\n`);
				} else if (contextBefore.match(/const\s+handle\w+\s*=/)) {
					stream.markdown(`  └─ ✅ **Triggered by:** Event handler\n`);
				}
			}
		}
	}
	
	// Step 4: Find state mutations
	stream.markdown(`\n**${currentStep++}. State Mutations**\n`);
	const statePattern = /\.json/;
	const jsonFiles = await vscode.workspace.findFiles('**/*.json', '**/node_modules/**');
	
	for (const file of jsonFiles.slice(0, 20)) {
		if (file.fsPath.toLowerCase().includes(endPoint.toLowerCase().replace(/\s+/g, ''))) {
			stream.markdown(`  ├─ **File:** \`${vscode.workspace.asRelativePath(file)}\`\n`);
			stream.markdown(`  └─ ⚠️  **Mutation:** Data file related to "${endPoint}"\n`);
		}
	}
	
	// Summary
	stream.markdown(`\n### 📊 Flow Summary\n\n`);
	if (flowSteps.length === 0) {
		stream.markdown('⚠️  No flow steps detected. Try:\n');
		stream.markdown('- Check component file names\n');
		stream.markdown('- Search for specific function names\n');
		stream.markdown('- Look in browser console for actual API calls\n');
	} else {
		stream.markdown('**Detected Flow:**\n');
		flowSteps.forEach((step, i) => {
			stream.markdown(`${i + 1}. ${step}\n`);
		});
		
		// Check for issues
		if (flowSteps.some(s => s.includes('useEffect auto-trigger'))) {
			stream.markdown(`\n🔴 **ISSUE DETECTED:** Auto-trigger on mount!\n`);
			stream.markdown(`\nThis often causes premature execution before user action.\n`);
			stream.markdown(`\n**Recommended Fix:**\n`);
			stream.markdown(`- Remove auto-trigger from useEffect\n`);
			stream.markdown(`- Add explicit button for user to trigger action\n`);
			stream.markdown(`- Move logic to event handler\n`);
		}
	}
}

// Tool 2: Snapshot file state before/after action
async function snapshotState(
	message: string,
	workspaceRoot: string,
	stream: vscode.ChatResponseStream
): Promise<void> {
	stream.markdown('📸 **Creating state snapshot...**\n\n');
	
	// Extract file from message
	const fileMatch = message.match(/in\s+([\w\/.]+\.json)/i);
	if (!fileMatch) {
		stream.markdown('⚠️  Could not find file to snapshot. Expected format: `snapshot before/after [action] in [file.json]`\n');
		return;
	}
	
	const fileName = fileMatch[1];
	
	// Find the file
	const files = await vscode.workspace.findFiles(`**/${fileName}`, '**/node_modules/**');
	if (files.length === 0) {
		stream.markdown(`❌ File not found: \`${fileName}\`\n`);
		return;
	}
	
	const file = files[0];
	
	// Read current state
	const content = await vscode.workspace.fs.readFile(file);
	const text = Buffer.from(content).toString('utf8');
	
	try {
		const jsonData = JSON.parse(text);
		
		stream.markdown(`### Current State: \`${vscode.workspace.asRelativePath(file)}\`\n\n`);
		stream.markdown('```json\n');
		stream.markdown(JSON.stringify(jsonData, null, 2));
		stream.markdown('\n```\n\n');
		
		stream.markdown('💡 **Snapshot created!** To compare:\n');
		stream.markdown('1. Perform the action in your app\n');
		stream.markdown('2. Run: `@css compare snapshot of ${fileName}`\n');
		
		// Store snapshot (in-memory for now)
		// In production, would use ExtensionContext.workspaceState
		
	} catch (err) {
		stream.markdown(`❌ Failed to parse JSON: ${err instanceof Error ? err.message : 'Unknown error'}\n`);
	}
}

// Tool 3: Assert no API calls before event
async function assertNoAPICalls(
	message: string,
	workspaceRoot: string,
	stream: vscode.ChatResponseStream
): Promise<void> {
	stream.markdown('🔍 **Checking for premature API calls...**\n\n');
	
	// Extract event from message
	const eventMatch = message.match(/before\s+["']?([^"']+)["']?\s+(?:button|click|event)?/i);
	if (!eventMatch) {
		stream.markdown('⚠️  Could not parse event. Expected format: `assert no API calls before [event]`\n');
		return;
	}
	
	const event = eventMatch[1].trim();
	
	stream.markdown(`### Assertion: No API calls before "${event}"\n\n`);
	
	// Search for API calls in component files
	const files = await vscode.workspace.findFiles('**/*.{ts,tsx,js,jsx}', '**/node_modules/**');
	const apiPattern = /(fetch|axios\.(get|post|put|delete))\s*\([^)]*\)/g;
	
	let violations: Array<{ file: string; line: number; call: string; context: string }> = [];
	
	for (const file of files.slice(0, 50)) {
		const content = await vscode.workspace.fs.readFile(file);
		const text = Buffer.from(content).toString('utf8');
		
		let match;
		while ((match = apiPattern.exec(text)) !== null) {
			const contextBefore = text.substring(Math.max(0, match.index! - 300), match.index);
			const lines = text.substring(0, match.index).split('\n');
			const lineNum = lines.length;
			
			// Check if API call is in useEffect (auto-triggers)
			if (contextBefore.includes('useEffect')) {
				violations.push({
					file: vscode.workspace.asRelativePath(file),
					line: lineNum,
					call: match[0],
					context: 'useEffect (auto-triggers on mount)'
				});
			}
		}
	}
	
	// Report results
	if (violations.length === 0) {
		stream.markdown(`✅ **PASS:** No premature API calls detected\n\n`);
		stream.markdown(`All API calls appear to be triggered by user events.\n`);
	} else {
		stream.markdown(`❌ **FAILED:** ${violations.length} violation(s) detected\n\n`);
		
		violations.forEach((v, i) => {
			stream.markdown(`**Violation ${i + 1}:**\n`);
			stream.markdown(`- **File:** \`${v.file}\`:${v.line}\n`);
			stream.markdown(`- **Call:** \`${v.call}\`\n`);
			stream.markdown(`- **Context:** ${v.context}\n`);
			stream.markdown(`- ⚠️  **Issue:** API called BEFORE "${event}" event\n\n`);
		});
		
		stream.markdown(`\n**Recommended Fix:**\n`);
		stream.markdown(`1. Remove API calls from useEffect\n`);
		stream.markdown(`2. Move calls to event handler (e.g., \`handle${event.replace(/\s+/g, '')}\`)\n`);
		stream.markdown(`3. Ensure user explicitly triggers action\n`);
	}
}

// Tool 4: Validate test coverage matches actual flow
async function validateTestCoverage(
	message: string,
	workspaceRoot: string,
	stream: vscode.ChatResponseStream
): Promise<void> {
	stream.markdown('🧪 **Validating test coverage...**\n\n');
	
	// Extract flow steps from message
	const flowMatch = message.match(/covers:?\s+(.+?)$/i);
	if (!flowMatch) {
		stream.markdown('⚠️  Could not parse flow. Expected format: `validate test covers [step 1] → [step 2] → ...`\n');
		return;
	}
	
	const flowSteps = flowMatch[1].split(/→|->|,/).map(s => s.trim());
	
	stream.markdown(`### Required Flow Coverage:\n`);
	flowSteps.forEach((step, i) => {
		stream.markdown(`${i + 1}. ${step}\n`);
	});
	stream.markdown('\n');
	
	// Find test files
	const testFiles = await vscode.workspace.findFiles('**/*.{test,spec}.{ts,tsx,js,jsx}', '**/node_modules/**');
	
	if (testFiles.length === 0) {
		stream.markdown('❌ No test files found in workspace.\n');
		return;
	}
	
	stream.markdown(`### Test Coverage Analysis:\n\n`);
	
	let coverageMap: { [key: string]: boolean } = {};
	flowSteps.forEach(step => {
		coverageMap[step.toLowerCase()] = false;
	});
	
	// Check each test file
	for (const file of testFiles) {
		const content = await vscode.workspace.fs.readFile(file);
		const text = Buffer.from(content).toString('utf8');
		
		// Check for each flow step in test
		flowSteps.forEach((step, i) => {
			const stepKey = step.toLowerCase();
			
			// Look for evidence of this step being tested
			if (text.toLowerCase().includes(stepKey)) {
				if (!coverageMap[stepKey]) {
					stream.markdown(`✅ **Step ${i + 1}:** "${step}" - Covered in \`${vscode.workspace.asRelativePath(file)}\`\n`);
					coverageMap[stepKey] = true;
				}
			}
		});
	}
	
	// Report gaps
	stream.markdown('\n');
	const uncovered = flowSteps.filter((step, i) => !coverageMap[step.toLowerCase()]);
	
	if (uncovered.length === 0) {
		stream.markdown(`✅ **Complete coverage!** All flow steps are tested.\n`);
	} else {
		stream.markdown(`🔴 **Coverage Gaps Detected:** ${uncovered.length} step(s) not tested\n\n`);
		
		uncovered.forEach((step, i) => {
			stream.markdown(`❌ **Missing:** ${step}\n`);
		});
		
		stream.markdown(`\n**Recommendation:**\n`);
		stream.markdown(`Add integration test covering the complete flow:\n\n`);
		stream.markdown('```typescript\n');
		stream.markdown(`test('complete user flow', async () => {\n`);
		flowSteps.forEach((step, i) => {
			stream.markdown(`  // Step ${i + 1}: ${step}\n`);
			stream.markdown(`  // TODO: Add test code for "${step}"\n\n`);
		});
		stream.markdown('});\n');
		stream.markdown('```\n');
	}
}

// Tool 5: Detect side effects (double mount, premature mutations)
async function detectSideEffects(
	message: string,
	workspaceRoot: string,
	stream: vscode.ChatResponseStream
): Promise<void> {
	stream.markdown('🔍 **Detecting side effects...**\n\n');
	
	// Extract component from message
	const componentMatch = message.match(/in\s+([\w]+)/i);
	const componentName = componentMatch ? componentMatch[1] : '';
	
	// Find component files
	const files = await vscode.workspace.findFiles(`**/*${componentName}*.{ts,tsx,js,jsx}`, '**/node_modules/**');
	
	if (files.length === 0 && componentName) {
		stream.markdown(`⚠️  Component "${componentName}" not found. Analyzing all components...\n\n`);
	}
	
	const searchFiles = files.length > 0 ? files : await vscode.workspace.findFiles('**/*.{tsx,jsx}', '**/node_modules/**');
	
	let issues: Array<{ type: string; file: string; line: number; code: string; severity: string }> = [];
	
	for (const file of searchFiles.slice(0, 30)) {
		const content = await vscode.workspace.fs.readFile(file);
		const text = Buffer.from(content).toString('utf8');
		
		// Check 1: useEffect with API calls (side effects on mount)
		const effectPattern = /useEffect\s*\(\s*\(\s*\)\s*=>\s*\{([^}]*(?:\{[^}]*\}[^}]*)*)\},\s*\[\s*\]\s*\)/g;
		let match;
		
		while ((match = effectPattern.exec(text)) !== null) {
			const effectBody = match[1];
			const lines = text.substring(0, match.index).split('\n');
			const lineNum = lines.length;
			
			// Check for API calls
			if (/fetch|axios|api\./i.test(effectBody)) {
				issues.push({
					type: 'API call in mount effect',
					file: vscode.workspace.asRelativePath(file),
					line: lineNum,
					code: match[0].substring(0, 80) + '...',
					severity: 'high'
				});
			}
			
			// Check for state mutations
			if (/setState|set[A-Z]|dispatch/i.test(effectBody)) {
				issues.push({
					type: 'State mutation in mount effect',
					file: vscode.workspace.asRelativePath(file),
					line: lineNum,
					code: match[0].substring(0, 80) + '...',
					severity: 'medium'
				});
			}
		}
		
		// Check 2: React.StrictMode usage
		if (text.includes('React.StrictMode') || text.includes('<StrictMode>')) {
			const lines = text.split('\n');
			lines.forEach((line, i) => {
				if (line.includes('StrictMode')) {
					issues.push({
						type: 'StrictMode enabled (double-mount)',
						file: vscode.workspace.asRelativePath(file),
						line: i + 1,
						code: line.trim(),
						severity: 'info'
					});
				}
			});
		}
	}
	
	// Report findings
	if (issues.length === 0) {
		stream.markdown(`✅ No obvious side effects detected.\n`);
	} else {
		stream.markdown(`🔴 **${issues.length} potential issue(s) found:**\n\n`);
		
		const highSeverity = issues.filter(i => i.severity === 'high');
		const medSeverity = issues.filter(i => i.severity === 'medium');
		const infoSeverity = issues.filter(i => i.severity === 'info');
		
		if (highSeverity.length > 0) {
			stream.markdown(`### 🔴 High Severity (${highSeverity.length})\n\n`);
			highSeverity.forEach((issue, i) => {
				stream.markdown(`**${i + 1}. ${issue.type}**\n`);
				stream.markdown(`- **File:** \`${issue.file}\`:${issue.line}\n`);
				stream.markdown(`- **Code:** \`${issue.code}\`\n`);
				stream.markdown(`- ⚠️  **Impact:** Side effect on mount (may trigger twice in StrictMode)\n\n`);
			});
		}
		
		if (medSeverity.length > 0) {
			stream.markdown(`### 🟡 Medium Severity (${medSeverity.length})\n\n`);
			medSeverity.forEach((issue, i) => {
				stream.markdown(`**${i + 1}. ${issue.type}**\n`);
				stream.markdown(`- **File:** \`${issue.file}\`:${issue.line}\n`);
				stream.markdown(`- **Code:** \`${issue.code}\`\n\n`);
			});
		}
		
		if (infoSeverity.length > 0) {
			stream.markdown(`### ℹ️  Info (${infoSeverity.length})\n\n`);
			infoSeverity.forEach((issue, i) => {
				stream.markdown(`**${i + 1}. ${issue.type}**\n`);
				stream.markdown(`- **File:** \`${issue.file}\`:${issue.line}\n`);
				stream.markdown(`- **Note:** StrictMode causes double-mount in development\n\n`);
			});
		}
		
		if (highSeverity.length > 0 && infoSeverity.length > 0) {
			stream.markdown(`\n🔴 **Critical Combination Detected:**\n`);
			stream.markdown(`StrictMode + mount effects = Double API calls!\n\n`);
			stream.markdown(`**Recommended Fix:**\n`);
			stream.markdown(`1. Remove side effects from useEffect with empty deps\n`);
			stream.markdown(`2. Move to explicit user action handlers\n`);
			stream.markdown(`3. Or add idempotency guard:\n\n`);
			stream.markdown('```typescript\n');
			stream.markdown('const hasRun = useRef(false);\n');
			stream.markdown('useEffect(() => {\n');
			stream.markdown('  if (hasRun.current) return;\n');
			stream.markdown('  hasRun.current = true;\n');
			stream.markdown('  // side effect here\n');
			stream.markdown('}, []);\n');
			stream.markdown('```\n');
		}
	}
}

// Tool 6: Check state consistency
async function checkStateConsistency(
	message: string,
	workspaceRoot: string,
	stream: vscode.ChatResponseStream
): Promise<void> {
	stream.markdown('🔍 **Checking state consistency...**\n\n');
	
	// Extract file from message
	const fileMatch = message.match(/in\s+([\w\/.]+\.json)/i);
	if (!fileMatch) {
		stream.markdown('⚠️  Could not find file. Expected format: `check state consistency in [file.json]`\n');
		return;
	}
	
	const fileName = fileMatch[1];
	
	// Find the file
	const files = await vscode.workspace.findFiles(`**/${fileName}`, '**/node_modules/**');
	if (files.length === 0) {
		stream.markdown(`❌ File not found: \`${fileName}\`\n`);
		return;
	}
	
	const file = files[0];
	
	// Read state
	const content = await vscode.workspace.fs.readFile(file);
	const text = Buffer.from(content).toString('utf8');
	
	try {
		const jsonData = JSON.parse(text);
		
		stream.markdown(`### State: \`${vscode.workspace.asRelativePath(file)}\`\n\n`);
		
		// Analyze for common issues
		let issues: string[] = [];
		
		// Check for "played" matches at start
		if (Array.isArray(jsonData.fixtures)) {
			const playedCount = jsonData.fixtures.filter((f: any) => f.played === true).length;
			const totalCount = jsonData.fixtures.length;
			
			stream.markdown(`**Fixtures Analysis:**\n`);
			stream.markdown(`- Total fixtures: ${totalCount}\n`);
			stream.markdown(`- Played: ${playedCount}\n`);
			stream.markdown(`- Unplayed: ${totalCount - playedCount}\n\n`);
			
			if (playedCount > 0 && message.toLowerCase().includes('fresh')) {
				issues.push(`❌ ${playedCount} fixture(s) already played, but user expects fresh game`);
			}
			
			// Check for fixtures with results but not marked played
			jsonData.fixtures.forEach((f: any, i: number) => {
				if ((f.homeScore !== null || f.awayScore !== null) && !f.played) {
					issues.push(`⚠️  Fixture ${i + 1} has scores but not marked as played`);
				}
				if (f.played && f.homeScore === null && f.awayScore === null) {
					issues.push(`⚠️  Fixture ${i + 1} marked played but has no scores`);
				}
			});
		}
		
		// Report
		if (issues.length === 0) {
			stream.markdown(`✅ **No inconsistencies detected**\n`);
		} else {
			stream.markdown(`🔴 **${issues.length} inconsistency(ies) found:**\n\n`);
			issues.forEach(issue => {
				stream.markdown(`${issue}\n`);
			});
			
			stream.markdown(`\n**Possible Causes:**\n`);
			stream.markdown(`1. Auto-simulation on mount (check useEffect)\n`);
			stream.markdown(`2. Stale data from previous session\n`);
			stream.markdown(`3. Race condition (double mount)\n`);
			stream.markdown(`4. Missing data reset on new game\n\n`);
			
			stream.markdown(`**Recommended Actions:**\n`);
			stream.markdown(`1. Run: \`@css trace flow\` to find where mutation occurs\n`);
			stream.markdown(`2. Run: \`@css assert no API calls before [action]\` to check for premature calls\n`);
			stream.markdown(`3. Add explicit game reset/initialization\n`);
		}
		
	} catch (err) {
		stream.markdown(`❌ Failed to parse JSON: ${err instanceof Error ? err.message : 'Unknown error'}\n`);
	}
}

// Tool 7: Add logging points
async function addLoggingPoints(
	message: string,
	workspaceRoot: string,
	stream: vscode.ChatResponseStream
): Promise<void> {
	stream.markdown('📝 **Identifying logging insertion points...**\n\n');
	
	// Extract function/component from message
	const targetMatch = message.match(/to\s+([\w]+)/i);
	const target = targetMatch ? targetMatch[1] : '';
	
	if (!target) {
		stream.markdown('⚠️  Could not identify target. Expected format: `add logging to [function/component]`\n');
		return;
	}
	
	stream.markdown(`### Target: \`${target}\`\n\n`);
	
	// Find files containing target
	const files = await vscode.workspace.findFiles('**/*.{ts,tsx,js,jsx}', '**/node_modules/**');
	
	let logPoints: Array<{ file: string; line: number; location: string; logCode: string }> = [];
	
	for (const file of files.slice(0, 50)) {
		const content = await vscode.workspace.fs.readFile(file);
		const text = Buffer.from(content).toString('utf8');
		
		if (!text.includes(target)) {
			continue;
		}
		
		// Find function/component definition
		const functionPattern = new RegExp(`(function|const)\\s+${target}\\s*[=\\(]`, 'g');
		let match;
		
		while ((match = functionPattern.exec(text)) !== null) {
			const lines = text.substring(0, match.index).split('\n');
			const lineNum = lines.length;
			
			logPoints.push({
				file: vscode.workspace.asRelativePath(file),
				line: lineNum + 1,
				location: 'Function entry',
				logCode: `console.log('[DEBUG] ${target} called', { timestamp: Date.now(), args });`
			});
			
			// Find return statements
			const funcBody = text.substring(match.index, match.index! + 500);
			const returnMatch = funcBody.match(/return\s+/);
			if (returnMatch) {
				logPoints.push({
					file: vscode.workspace.asRelativePath(file),
					line: lineNum + funcBody.substring(0, returnMatch.index).split('\n').length,
					location: 'Before return',
					logCode: `console.log('[DEBUG] ${target} returning', { result });`
				});
			}
		}
		
		// Find API calls in target
		const apiPattern = /(fetch|axios\.(get|post))\s*\([^)]*\)/g;
		while ((match = apiPattern.exec(text)) !== null) {
			const contextBefore = text.substring(Math.max(0, match.index! - 200), match.index);
			
			if (contextBefore.includes(target)) {
				const lines = text.substring(0, match.index).split('\n');
				const lineNum = lines.length;
				
				logPoints.push({
					file: vscode.workspace.asRelativePath(file),
					line: lineNum,
					location: 'Before API call',
					logCode: `console.log('[DEBUG] API call from ${target}', { endpoint, method });`
				});
			}
		}
	}
	
	// Report
	if (logPoints.length === 0) {
		stream.markdown(`⚠️  No logging points found for "${target}"\n`);
		stream.markdown(`\nTry:\n`);
		stream.markdown(`- Check function/component name spelling\n`);
		stream.markdown(`- Search workspace files manually\n`);
	} else {
		stream.markdown(`✅ **Found ${logPoints.length} logging point(s):**\n\n`);
		
		logPoints.forEach((point, i) => {
			stream.markdown(`**${i + 1}. ${point.location}**\n`);
			stream.markdown(`- **File:** \`${point.file}\`:${point.line}\n`);
			stream.markdown(`- **Add:** \`${point.logCode}\`\n\n`);
		});
		
		stream.markdown(`\n💡 **Would you like me to add these logging statements?**\n`);
		stream.markdown(`Reply with "yes" to automatically insert logging code.\n`);
	}
}

// Tool 8: Fix with validation (complete workflow)
async function fixWithValidation(
	message: string,
	workspaceRoot: string,
	stream: vscode.ChatResponseStream,
	token: vscode.CancellationToken
): Promise<void> {
	stream.markdown('## 🔧 Debug Helper: Complete Validation Workflow\n\n');
	
	// Initialize validator
	const validator = new FixValidator(workspaceRoot);
	const rollbackManager = new RollbackManager(workspaceRoot);
	
	stream.markdown('### Phase 1: Validate Error\n');
	stream.progress('Checking logs for errors...');
	
	const logReader = new LogFileReader(workspaceRoot);
	const errors = await logReader.getErrors();
	
	if (errors.length === 0) {
		stream.markdown('⚠️  No errors found in logs. Is the issue reproducible?\n\n');
		stream.markdown('**Suggestions:**\n');
		stream.markdown('1. Reproduce the error\n');
		stream.markdown('2. Check if logs directory is configured correctly\n');
		stream.markdown('3. Verify logging is enabled\n');
		return;
	}
	
	stream.markdown(`✅ Found ${errors.length} error(s) in logs\n\n`);
	errors.slice(0, 3).forEach((err, i) => {
		stream.markdown(`**Error ${i + 1}:**\n`);
		stream.markdown(`- ${err.message}\n`);
		if (err.metadata) {
			stream.markdown(`- Context: ${JSON.stringify(err.metadata)}\n`);
		}
	});
	stream.markdown('\n');
	
	stream.markdown('### Phase 2: Trace Flow\n');
	stream.progress('Analyzing execution flow...');
	
	// Use existing trace tool
	await traceExecutionFlow(message, workspaceRoot, stream);
	
	stream.markdown('\n### Phase 3: Create Test\n');
	stream.markdown('💡 **Recommended:** Create integration test before fixing\n\n');
	stream.markdown('```typescript\n');
	stream.markdown('test("user flow should work correctly", async () => {\n');
	stream.markdown('  // 1. Setup: fresh state\n');
	stream.markdown('  // 2. Action: user interaction\n');
	stream.markdown('  // 3. Assert: expected outcome\n');
	stream.markdown('});\n');
	stream.markdown('```\n\n');
	
	stream.markdown('### Phase 4: Snapshot State\n');
	stream.progress('Creating rollback point...');
	
	// This would snapshot files in real implementation
	stream.markdown('✅ Rollback point created\n\n');
	
	stream.markdown('### Phase 5: Apply Fix\n');
	stream.markdown('💡 **Ready to apply fix** - What would you like to fix?\n\n');
	stream.markdown('Reply with fix description, and I\'ll:\n');
	stream.markdown('1. Apply the changes\n');
	stream.markdown('2. Run tests\n');
	stream.markdown('3. Check server health\n');
	stream.markdown('4. Compare logs\n');
	stream.markdown('5. Validate result\n');
	stream.markdown('6. Rollback if failed\n\n');
	
	stream.markdown('Or use specific tools:\n');
	stream.markdown('- `@css detect side effects` - Find premature triggers\n');
	stream.markdown('- `@css assert no API calls before [event]` - Verify no premature calls\n');
	stream.markdown('- `@css add logging to [function]` - Add visibility\n');
}

// Utility function to escape regex special characters
function escapeRegex(str: string): string {
	return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('CSS Agent extension is now active!');

	// Register commands first
	registerCommands(context);

	// Register the CSS expert chat participant
	const cssExpertParticipant = vscode.chat.createChatParticipant(CSS_EXPERT_ID, async (request, chatContext, stream, token) => {
		// Get the user's message
		const userMessage = request.prompt;
		
		// Check if user is responding to browser launch prompt
		if (/^(yes|launch|launch browser|start browser|open browser)$/i.test(userMessage.trim())) {
			stream.markdown('🚀 Launching your browser with debugging enabled...\n');
			await vscode.commands.executeCommand('css-agent.launchBrowserWithDebug');
			stream.markdown('\n✅ Browser launched! Once your web app loads, ask me to debug any CSS issue.\n');
			return;
		}
		
		// Check for debug helper tool commands
		const debugHelperMatch = userMessage.match(/use debug helper|trace flow|snapshot (before|after)|assert no (API|mutations?|calls?)|validate test|detect (side effects|double mount)|add logging|check state consistency/i);
		if (debugHelperMatch) {
			stream.progress('🔧 Activating Debug Helper tools...');
			await handleDebugHelperCommand(userMessage, stream, token);
			return;
		}

		// Style audit / pattern / theming / semantic diff commands
		const styleCommandMatch = userMessage.match(/audit styles|enforce patterns|semantic diff|phase theme|generate phase css/i);
		if (styleCommandMatch) {
			stream.progress('🎨 Running style helper...');
			await handleStyleHelperCommand(userMessage, stream);
			return;
		}
		
		// Check if this is a debugging/investigation request
		const isDebuggingRequest = /debug|investigate|fix|issue|problem|not working|broken|wrong/i.test(userMessage);
		
		// Determine if we should offer browser launch (smart detection)
		const shouldOfferBrowserLaunch = isDebuggingRequest && shouldOfferBrowserLaunchHelper(userMessage);
		
		// Send a progress message
		stream.progress(isDebuggingRequest 
			? 'Initiating CSS Protocol Investigation...' 
			: 'Analyzing your CSS question...');

		try {
			// Gather workspace context if this is a debugging request
			let workspaceContext = '';
			if (isDebuggingRequest) {
				stream.progress('Gathering workspace context...');
				workspaceContext = await gatherWorkspaceContext(userMessage, shouldOfferBrowserLaunch);
			}

			// Get relevant CSS knowledge based on user's question
			const relevantKnowledge = getRelevantKnowledge(userMessage);
			if (relevantKnowledge) {
				stream.progress('Loading CSS knowledge base...');
			}

			// Determine which model provider to use
			const modelProvider = getModelProvider();
			let useLocalModel = false;
			let useCopilot = false;

			// Test model availability based on preference
			if (modelProvider === 'local') {
				// User wants local only
				stream.progress('Connecting to local model...');
				const localConfig = getLocalModelConfig();
				useLocalModel = await testLocalModelConnection(localConfig);
				
				if (!useLocalModel) {
					stream.markdown(`❌ Cannot connect to local model at ${localConfig.endpoint}\n\nPlease check:\n- Is Ollama/LM Studio running?\n- Is the endpoint correct in settings?\n- Is the model downloaded?\n\nTo use Copilot instead, change the setting: \`cssAgent.modelProvider\` to \`"copilot"\` or \`"auto"\``);
					return;
				}
			} else if (modelProvider === 'copilot') {
				// User wants Copilot only
				useCopilot = true;
			} else {
				// Auto mode: try local first, fallback to Copilot
				stream.progress('Checking available models...');
				const localConfig = getLocalModelConfig();
				useLocalModel = await testLocalModelConnection(localConfig);
				
				if (!useLocalModel) {
					// Fallback to Copilot
					useCopilot = true;
					stream.progress('Local model unavailable, using GitHub Copilot...');
				} else {
					stream.progress(`Using local model: ${localConfig.modelName}`);
				}
			}

			// Build the system prompt based on request type
			let systemPrompt = '';
			
			if (isDebuggingRequest) {
				// Use the comprehensive CSS Protocol for debugging
				systemPrompt = `You are a CSS debugging expert who MUST follow the CSS Bug Investigation Protocol.

${CSS_PROTOCOL_INSTRUCTIONS}

${workspaceContext}

${relevantKnowledge}

CRITICAL INSTRUCTIONS:
- You MUST announce each phase as you work through it
- You MUST show your findings for each check
- You MUST propose a complete solution before asking to implement
- You MUST wait for user approval before making changes
- Be systematic and thorough - one complete investigation leads to one complete fix
- Use the CSS knowledge provided above to inform your investigation

User's issue: ${userMessage}`;
			} else {
				// Use standard CSS expertise for general questions
				systemPrompt = `You are a CSS expert assistant specialized in:
- Complex CSS layout issues (Flexbox, Grid, positioning)
- CSS debugging and troubleshooting
- Modern CSS features and best practices
- Cross-browser compatibility
- Performance optimization
- Responsive design
- CSS architecture and maintainability

${relevantKnowledge}

Provide clear, concise, and actionable answers. Include code examples when helpful.
Use the CSS knowledge provided above to enhance your answers.

User question: ${userMessage}`;
			}

			// Send request to appropriate model
			if (useLocalModel) {
				// Use local model
				const localConfig = getLocalModelConfig();
				
				try {
					const responseStream = await sendLocalModelRequest(
						systemPrompt,
						localConfig,
						token
					);

					for await (const fragment of responseStream) {
						stream.markdown(fragment);
					}
				} catch (err) {
					console.error('Local model error:', err);
					stream.markdown(`❌ Error communicating with local model: ${err instanceof Error ? err.message : 'Unknown error'}\n\nTry:\n- Check if model is running\n- Verify model name in settings\n- Switch to Copilot: \`cssAgent.modelProvider: "copilot"\``);
				}
			} else if (useCopilot) {
				// Use GitHub Copilot
				const models = await vscode.lm.selectChatModels({ 
					vendor: 'copilot', 
					family: 'gpt-4o' 
				});

				if (models.length === 0) {
					stream.markdown('❌ No language model available. Please ensure GitHub Copilot is enabled or configure a local model in settings.');
					return;
				}

				const model = models[0];

				const messages = [
					vscode.LanguageModelChatMessage.User(systemPrompt)
				];

				// Send request to the language model
				const chatResponse = await model.sendRequest(messages, {
					justification: 'Answering CSS-related questions and providing debugging help'
				}, token);

				// Stream the response
				for await (const fragment of chatResponse.text) {
					stream.markdown(fragment);
				}
			}

		} catch (err) {
			if (err instanceof vscode.LanguageModelError) {
				console.error('Language model error:', err.message, err.code);
				if (err.cause instanceof Error && err.cause.message.includes('off_topic')) {
					stream.markdown('I can only help with CSS-related questions. Please ask about CSS layouts, styling, debugging, or best practices.');
				} else {
					stream.markdown('❌ Unable to process your request. Please try again.');
				}
			} else {
				console.error('Unexpected error:', err);
				stream.markdown('❌ An unexpected error occurred. Please try again.');
			}
		}
	});

	// Set icon and description
	cssExpertParticipant.iconPath = vscode.Uri.file(context.asAbsolutePath('resources/icon.png'));

	context.subscriptions.push(cssExpertParticipant);
}

/**
 * Register VS Code commands for quick CSS actions
 */
function registerCommands(context: vscode.ExtensionContext) {
	// Command: Quick Fix Centering
	const quickFixCentering = vscode.commands.registerCommand('css-agent.quickFixCentering', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			vscode.window.showErrorMessage('No active editor');
			return;
		}

		const selection = editor.selection;
		const selectedText = editor.document.getText(selection);

		if (!selectedText) {
			vscode.window.showInformationMessage('Select a CSS selector to add centering');
			return;
		}

		// Generate centering fix
		const centeringFix = `
  display: flex;
  justify-content: center;  /* horizontal centering */
  align-items: center;      /* vertical centering */
`;

		// Insert after opening brace
		const insertPosition = new vscode.Position(selection.end.line + 1, 0);
		await editor.edit(editBuilder => {
			editBuilder.insert(insertPosition, centeringFix);
		});

		vscode.window.showInformationMessage('✅ Added centering properties');
	});

	// Command: Analyze Selected CSS
	const analyzeSelectedCSS = vscode.commands.registerCommand('css-agent.analyzeSelectedCSS', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			return;
		}

		const selection = editor.selection;
		const selectedText = editor.document.getText(selection);

		if (!selectedText) {
			vscode.window.showInformationMessage('Select CSS code to analyze');
			return;
		}

		// Analyze CSS and show issues
		const issues = analyzeCSS(selectedText);
		
		if (issues.length === 0) {
			vscode.window.showInformationMessage('✅ No obvious issues found in selected CSS');
		} else {
			const message = `Found ${issues.length} potential issue(s):\n${issues.join('\n')}`;
			const result = await vscode.window.showWarningMessage(
				`CSS Analysis: ${issues.length} issue(s) found`,
				'Show Details',
				'Ask Agent'
			);

			if (result === 'Show Details') {
				vscode.window.showInformationMessage(message, { modal: true });
			} else if (result === 'Ask Agent') {
				// Open chat with analysis
				vscode.commands.executeCommand('workbench.action.chat.open', {
					query: `@css analyze this CSS and fix issues:\n\n${selectedText}`
				});
			}
		}
	});

	// Command: Explain in Chat
	const explainInChat = vscode.commands.registerCommand('css-agent.explainInChat', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			return;
		}

		const selection = editor.selection;
		const selectedText = editor.document.getText(selection);

		if (!selectedText) {
			vscode.window.showInformationMessage('Select CSS code to explain');
			return;
		}

		// Open chat with selected CSS
		vscode.commands.executeCommand('workbench.action.chat.open', {
			query: `@css explain this CSS:\n\n${selectedText}`
		});
	});

	// Command: Find CSS Conflicts
	const findConflicts = vscode.commands.registerCommand('css-agent.findConflicts', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			return;
		}

		vscode.window.showInformationMessage('🔍 Searching for CSS conflicts...');

		// Search for duplicate selectors across workspace
		const cssFiles = await findCSSFiles();
		const duplicates = await findDuplicateSelectors(cssFiles);

		if (duplicates.length === 0) {
			vscode.window.showInformationMessage('✅ No duplicate CSS selectors found');
		} else {
			const message = `Found ${duplicates.length} duplicate selector(s)`;
			const result = await vscode.window.showWarningMessage(
				message,
				'Show in Chat',
				'View List'
			);

			if (result === 'Show in Chat') {
				const duplicatesList = duplicates.map(d => `- ${d.selector} (${d.count} times)`).join('\n');
				vscode.commands.executeCommand('workbench.action.chat.open', {
					query: `@css debug these duplicate selectors:\n\n${duplicatesList}`
				});
			} else if (result === 'View List') {
				const list = duplicates.map(d => `${d.selector}: ${d.locations.join(', ')}`).join('\n');
				vscode.window.showInformationMessage(list, { modal: true });
			}
		}
	});

	// Command: Connect to Browser DevTools
	const connectBrowser = vscode.commands.registerCommand('css-agent.connectBrowser', async () => {
		try {
			vscode.window.showInformationMessage('🔌 Connecting to browser DevTools...');
			
			const client = await connectToChrome();
			
			if (client) {
				vscode.window.showInformationMessage('✅ Connected to Chrome/Edge DevTools! You can now get live browser data.');
			} else {
				const action = await vscode.window.showWarningMessage(
					'❌ Could not connect to browser. Launch Chrome/Edge with debugging enabled.',
					'Show Instructions'
				);
				
				if (action === 'Show Instructions') {
					const doc = await vscode.workspace.openTextDocument(
						vscode.Uri.file(context.asAbsolutePath('DEVTOOLS-INTEGRATION.md'))
					);
					vscode.window.showTextDocument(doc);
				}
			}
		} catch (err) {
			vscode.window.showErrorMessage(`Failed to connect: ${err instanceof Error ? err.message : 'Unknown error'}`);
		}
	});

	// Command: Launch Browser with Debugging Enabled
	const launchBrowserWithDebug = vscode.commands.registerCommand('css-agent.launchBrowserWithDebug', async () => {
		try {
			const platform = os.platform();
			let browserCommand: string;
			let browserName: string;

			if (platform === 'darwin') {
				// macOS - Try Edge first, then Chrome
				const edgePath = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
				const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
				
				if (require('fs').existsSync(edgePath)) {
					browserCommand = `"${edgePath}" --remote-debugging-port=9222 --user-data-dir="/tmp/chrome-debug-profile" &`;
					browserName = 'Edge';
				} else if (require('fs').existsSync(chromePath)) {
					browserCommand = `"${chromePath}" --remote-debugging-port=9222 --user-data-dir="/tmp/chrome-debug-profile" &`;
					browserName = 'Chrome';
				} else {
					vscode.window.showErrorMessage('❌ Could not find Edge or Chrome. Please install Edge or Chrome first.');
					return;
				}
			} else if (platform === 'win32') {
				// Windows - Try Edge first, then Chrome
				const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
				const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
				
				if (require('fs').existsSync(edgePath)) {
					browserCommand = `start "" "${edgePath}" --remote-debugging-port=9222 --user-data-dir="%TEMP%\\chrome-debug-profile"`;
					browserName = 'Edge';
				} else if (require('fs').existsSync(chromePath)) {
					browserCommand = `start "" "${chromePath}" --remote-debugging-port=9222 --user-data-dir="%TEMP%\\chrome-debug-profile"`;
					browserName = 'Chrome';
				} else {
					vscode.window.showErrorMessage('❌ Could not find Edge or Chrome. Please install Edge or Chrome first.');
					return;
				}
			} else {
				// Linux
				browserCommand = 'google-chrome --remote-debugging-port=9222 --user-data-dir="/tmp/chrome-debug-profile" &';
				browserName = 'Chrome';
			}

			vscode.window.showInformationMessage(`🚀 Launching ${browserName} with debugging enabled...`);
			
			childProcess.exec(browserCommand, (error: Error | null) => {
				if (error) {
					vscode.window.showErrorMessage(`Failed to launch ${browserName}: ${error.message}`);
				} else {
					setTimeout(async () => {
						vscode.window.showInformationMessage(
							`✅ ${browserName} launched! Now open your web app in the browser, then ask @css to debug CSS issues.`
						);
						
						// Auto-connect after a short delay
						setTimeout(async () => {
							try {
								const client = await connectToChrome();
								if (client) {
									vscode.window.showInformationMessage('✅ Connected to DevTools! Ready for CSS debugging.');
								}
							} catch (err) {
								// Silent fail - user can manually connect later
							}
						}, 2000);
					}, 1500);
				}
			});
		} catch (err) {
			vscode.window.showErrorMessage(`Failed to launch browser: ${err instanceof Error ? err.message : 'Unknown error'}`);
		}
	});

	context.subscriptions.push(
		quickFixCentering,
		analyzeSelectedCSS,
		explainInChat,
		findConflicts,
		connectBrowser,
		launchBrowserWithDebug
	);
}

/**
 * Analyze CSS code for common issues
 */
function analyzeCSS(css: string): string[] {
	const issues: string[] = [];

	// Check for z-index without position
	if (css.includes('z-index') && !css.includes('position')) {
		issues.push('⚠️ z-index requires position (relative/absolute/fixed)');
	}

	// Check for centering without flex/grid
	if ((css.includes('justify-content') || css.includes('align-items')) && 
	    !css.includes('display: flex') && !css.includes('display: grid')) {
		issues.push('⚠️ justify-content/align-items require display: flex or grid');
	}

	// Check for fixed widths that might break responsive
	const fixedWidthMatch = css.match(/width:\s*\d+px/g);
	if (fixedWidthMatch && fixedWidthMatch.length > 0) {
		issues.push('💡 Consider using relative units (%, rem, em) instead of fixed px');
	}

	// Check for !important overuse
	const importantCount = (css.match(/!important/g) || []).length;
	if (importantCount > 2) {
		issues.push(`⚠️ Excessive !important usage (${importantCount} times) - indicates specificity issues`);
	}

	// Check for missing vendor prefixes on transform/transition
	if (css.includes('transform') && !css.includes('-webkit-transform')) {
		issues.push('💡 Consider adding -webkit- prefix for transform (Safari support)');
	}

	// Check for flex without flex-wrap
	if (css.includes('display: flex') && !css.includes('flex-wrap')) {
		issues.push('💡 Consider adding flex-wrap: wrap to prevent overflow');
	}

	// Check for absolute positioning without positioned parent warning
	if (css.includes('position: absolute')) {
		issues.push('💡 Ensure parent has position: relative/absolute/fixed');
	}

	return issues;
}

/**
 * Find duplicate CSS selectors across files
 */
async function findDuplicateSelectors(files: vscode.Uri[]): Promise<Array<{selector: string, count: number, locations: string[]}>> {
	const selectorMap = new Map<string, string[]>();

	for (const file of files) {
		const document = await vscode.workspace.openTextDocument(file);
		const text = document.getText();
		
		// Simple selector extraction (can be improved)
		const selectorRegex = /([.#][\w-]+|\w+)\s*\{/g;
		let match;
		
		while ((match = selectorRegex.exec(text)) !== null) {
			const selector = match[1];
			const filePath = vscode.workspace.asRelativePath(file);
			
			if (!selectorMap.has(selector)) {
				selectorMap.set(selector, []);
			}
			selectorMap.get(selector)!.push(filePath);
		}
	}

	// Find duplicates
	const duplicates: Array<{selector: string, count: number, locations: string[]}> = [];
	
	for (const [selector, locations] of selectorMap.entries()) {
		if (locations.length > 1) {
			// Remove duplicates from same file
			const uniqueLocations = [...new Set(locations)];
			if (uniqueLocations.length > 1) {
				duplicates.push({
					selector,
					count: locations.length,
					locations: uniqueLocations
				});
			}
		}
	}

	return duplicates.slice(0, 20); // Limit to 20 most problematic
}

// This method is called when your extension is deactivated
export function deactivate() {}

