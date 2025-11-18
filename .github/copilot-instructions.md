# CSS Agent Extension - Workspace Instructions

## Project Overview
This is a VS Code chat extension that provides a CSS expert agent/participant with a **mandatory 5-phase debugging protocol** for solving complex CSS issues systematically.

## Key Features
- **5-Phase CSS Investigation Protocol**: Systematic debugging approach
- **CSS Knowledge Base**: Built-in database of common issues and solutions
- **Workspace Integration**: Searches actual CSS files in the project
- **Framework Awareness**: Recognizes Material-UI, React Flow, Tailwind defaults
- **Auto-Detection**: Protocol triggers on keywords like "debug", "fix", "issue"
- **Smart Context**: Injects relevant CSS knowledge based on user's question

## Development Guidelines
- Use TypeScript for all extension code
- Follow VS Code extension best practices
- Test chat participant responses thoroughly
- Use VS Code Chat API for agent implementation
- Maintain the 5-phase protocol structure

## The 5-Phase Protocol
1. **Phase 1**: Structure Analysis - Map HTML/DOM hierarchy
2. **Phase 2**: CSS Cascade Tracing - Find all CSS rules
3. **Phase 3**: Conflict Detection - Identify duplicates and conflicts
4. **Phase 4**: Multi-Level Analysis - Check every nesting level
5. **Phase 5**: Solution Design - Propose complete fix with explanation

## Important Files
- `src/extension.ts` - Main extension with protocol implementation
- `src/cssKnowledge.ts` - CSS knowledge base (common issues, frameworks, quirks)
- `src/localModel.ts` - Local model integration
- `CSS-PROTOCOL.md` - Full protocol documentation
- `README.md` - User-facing documentation

## Testing the Protocol
1. Press F5 to launch Extension Development Host
2. Open Chat panel (Cmd+Alt+I)
3. Test with: `@css debug why my icon is not centered`
4. Verify all 5 phases are announced and executed

## Project Status
- [x] Copilot instructions file created
- [x] Project scaffolded
- [x] CSS chat participant implemented
- [x] 5-phase debugging protocol integrated
- [x] Workspace context gathering added
- [x] CSS knowledge base implemented
- [x] Local model support added
- [x] Extension compiled and tested
- [x] Documentation completed
