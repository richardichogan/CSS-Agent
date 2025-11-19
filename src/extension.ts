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

