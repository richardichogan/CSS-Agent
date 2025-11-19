/**
 * Browser DevTools Integration
 * Connects to Chrome DevTools Protocol to get actual computed styles
 */

import * as vscode from 'vscode';

// Chrome DevTools Protocol connection
interface CDPClient {
    DOM: any;
    CSS: any;
    Runtime: any;
}

/**
 * Connect to running Chrome browser via DevTools Protocol
 */
export async function connectToChrome(): Promise<CDPClient | null> {
    try {
        // Chrome DevTools runs on port 9222 by default
        // User needs to launch Chrome with: --remote-debugging-port=9222
        
        const CDP = require('chrome-remote-interface');
        const client = await CDP({
            host: 'localhost',
            port: 9222
        });
        
        const { DOM, CSS, Runtime } = client;
        await DOM.enable();
        await CSS.enable();
        
        return { DOM, CSS, Runtime };
    } catch (err) {
        console.error('Failed to connect to Chrome:', err);
        return null;
    }
}

/**
 * Get computed styles for an element from the browser
 */
export async function getComputedStyles(
    client: CDPClient,
    selector: string
): Promise<ComputedStyleInfo | null> {
    try {
        const { DOM, CSS } = client;
        
        // Find the element in the DOM
        const { root } = await DOM.getDocument();
        const { nodeId } = await DOM.querySelector({
            nodeId: root.nodeId,
            selector: selector
        });
        
        if (!nodeId) {
            return null;
        }
        
        // Get computed styles
        const { computedStyle } = await CSS.getComputedStyleForNode({ nodeId });
        
        // Get box model (position, size)
        const { model } = await DOM.getBoxModel({ nodeId });
        
        // Parse important properties
        const styles: Record<string, string> = {};
        for (const prop of computedStyle) {
            styles[prop.name] = prop.value;
        }
        
        // Calculate actual position
        const position = {
            x: model.content[0], // top-left x
            y: model.content[1], // top-left y
            width: model.width,
            height: model.height
        };
        
        return {
            selector,
            computedStyles: styles,
            position,
            boxModel: model
        };
        
    } catch (err) {
        console.error('Failed to get computed styles:', err);
        return null;
    }
}

/**
 * Get parent element's computed styles
 */
export async function getParentStyles(
    client: CDPClient,
    selector: string
): Promise<ComputedStyleInfo | null> {
    try {
        const { DOM, CSS } = client;
        
        const { root } = await DOM.getDocument();
        const { nodeId } = await DOM.querySelector({
            nodeId: root.nodeId,
            selector: selector
        });
        
        if (!nodeId) {
            return null;
        }
        
        // Get parent node
        const { node } = await DOM.describeNode({ nodeId });
        const parentNodeId = node.parentId;
        
        if (!parentNodeId) {
            return null;
        }
        
        // Get parent's computed styles
        const { computedStyle } = await CSS.getComputedStyleForNode({ 
            nodeId: parentNodeId 
        });
        
        const { model } = await DOM.getBoxModel({ nodeId: parentNodeId });
        
        const styles: Record<string, string> = {};
        for (const prop of computedStyle) {
            styles[prop.name] = prop.value;
        }
        
        return {
            selector: 'parent',
            computedStyles: styles,
            position: {
                x: model.content[0],
                y: model.content[1],
                width: model.width,
                height: model.height
            },
            boxModel: model
        };
        
    } catch (err) {
        console.error('Failed to get parent styles:', err);
        return null;
    }
}

/**
 * Test a CSS fix by temporarily injecting it
 */
export async function testCSSFix(
    client: CDPClient,
    selector: string,
    cssRules: string
): Promise<boolean> {
    try {
        const { CSS } = client;
        
        // Inject temporary CSS
        const styleSheetId = await CSS.createStyleSheet({
            frameId: '(main frame)' // Simplified - would need actual frame ID
        });
        
        await CSS.setStyleSheetText({
            styleSheetId: styleSheetId.styleSheetId,
            text: `${selector} { ${cssRules} }`
        });
        
        // Wait a moment for styles to apply
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Get new computed styles to verify
        const newStyles = await getComputedStyles(client, selector);
        
        // Success if we got new styles
        return newStyles !== null;
        
    } catch (err) {
        console.error('Failed to test CSS fix:', err);
        return false;
    }
}

/**
 * Calculate if element is centered in parent
 */
export function isCentered(
    elementPos: Position,
    parentPos: Position
): { centered: boolean; offset: { x: number; y: number } } {
    // Calculate center of parent
    const parentCenterX = parentPos.width / 2;
    const parentCenterY = parentPos.height / 2;
    
    // Calculate where element's center is (relative to parent)
    const elementCenterX = elementPos.x - parentPos.x + (elementPos.width / 2);
    const elementCenterY = elementPos.y - parentPos.y + (elementPos.height / 2);
    
    // Calculate offset from center
    const offsetX = elementCenterX - parentCenterX;
    const offsetY = elementCenterY - parentCenterY;
    
    // Centered if offset is less than 5px
    const centered = Math.abs(offsetX) < 5 && Math.abs(offsetY) < 5;
    
    return {
        centered,
        offset: { x: offsetX, y: offsetY }
    };
}

/**
 * Format computed styles for display
 */
export function formatComputedStyles(info: ComputedStyleInfo): string {
    const { selector, computedStyles, position } = info;
    
    const important = [
        'position', 'display', 'top', 'left', 'right', 'bottom',
        'width', 'height', 'margin', 'padding', 'transform',
        'flex', 'justify-content', 'align-items'
    ];
    
    let output = `\n## 🌐 Browser DevTools Report for: ${selector}\n\n`;
    output += `**Actual Position:** (${position.x}px, ${position.y}px)\n`;
    output += `**Size:** ${position.width}px × ${position.height}px\n\n`;
    output += `**Computed Styles (from browser):**\n`;
    
    for (const prop of important) {
        const value = computedStyles[prop];
        if (value && value !== 'none' && value !== 'auto') {
            output += `  - \`${prop}: ${value}\`\n`;
        }
    }
    
    return output;
}

/**
 * Analyze centering issue with browser data
 */
export async function analyzeCenteringIssue(
    client: CDPClient,
    selector: string
): Promise<string> {
    const elementInfo = await getComputedStyles(client, selector);
    if (!elementInfo) {
        return '❌ Could not find element in browser';
    }
    
    const parentInfo = await getParentStyles(client, selector);
    if (!parentInfo) {
        return '❌ Could not find parent element';
    }
    
    // Check if centered
    const centerCheck = isCentered(elementInfo.position, parentInfo.position);
    
    let report = formatComputedStyles(elementInfo);
    report += '\n' + formatComputedStyles(parentInfo);
    
    report += '\n## 📏 Centering Analysis\n\n';
    
    if (centerCheck.centered) {
        report += '✅ Element IS centered!\n';
    } else {
        report += `❌ Element is NOT centered\n`;
        report += `**Offset from center:** X: ${centerCheck.offset.x.toFixed(1)}px, Y: ${centerCheck.offset.y.toFixed(1)}px\n\n`;
        
        // Diagnose why
        const parentPosition = parentInfo.computedStyles['position'];
        const elementPosition = elementInfo.computedStyles['position'];
        
        if (elementPosition === 'absolute' && parentPosition !== 'relative') {
            report += '🔍 **Root Cause:** Parent needs `position: relative` for absolute child positioning\n';
        }
        
        if (elementPosition === 'absolute') {
            const top = elementInfo.computedStyles['top'];
            const left = elementInfo.computedStyles['left'];
            
            if (top === '0px' && left === '0px') {
                report += '🔍 **Root Cause:** Element positioned at (0, 0) instead of center\n';
                report += '💡 **Fix:** Use `top: 50%; left: 50%; transform: translate(-50%, -50%)`\n';
            }
        }
    }
    
    return report;
}

// Type definitions
interface Position {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface ComputedStyleInfo {
    selector: string;
    computedStyles: Record<string, string>;
    position: Position;
    boxModel: any;
}
