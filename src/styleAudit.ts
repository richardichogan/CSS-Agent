import * as vscode from 'vscode';

/**
 * Style audit scans component and CSS files for adherence to guide.
 * Since STYLING_GUIDE.md is missing, we use fallback guidelines:
 * - Buttons: class contains 'btn' and variant: 'primary' | 'secondary' | 'danger'
 * - Spacing: use multiples of 4px (4,8,12,16,20,24,32) or CSS variables (--space-*)
 * - Colors: use CSS variables (--color-*) not raw hex (except in variables definition)
 * - Typography: use semantic elements or utility classes 'text-sm','text-md','text-lg'
 */
export interface StyleIssue {
  file: string;
  line: number;
  rule: string;
  detail: string;
  severity: 'info' | 'warn' | 'error';
}

export interface StyleAuditResult {
  issues: StyleIssue[];
  summary: { buttons: number; spacing: number; colors: number; typography: number };
}

export async function runStyleAudit(limitFiles: number = 120): Promise<StyleAuditResult> {
  const componentFiles = await vscode.workspace.findFiles('**/*.{tsx,jsx,css,scss}', '**/node_modules/**');
  const issues: StyleIssue[] = [];
  let buttons = 0, spacing = 0, colors = 0, typography = 0;

  for (const file of componentFiles.slice(0, limitFiles)) {
    const content = await vscode.workspace.fs.readFile(file);
    const text = Buffer.from(content).toString('utf8');
    const rel = vscode.workspace.asRelativePath(file);
    const lines = text.split('\n');

    lines.forEach((line, idx) => {
      // Button pattern: <button className="btn btn-primary">
      if (/(<button|className=\"[^\"]*btn)/i.test(line)) {
        if (!/btn-(primary|secondary|danger)/.test(line)) {
          issues.push({ file: rel, line: idx + 1, rule: 'button-variant', detail: 'Button missing variant class (btn-primary, btn-secondary, btn-danger)', severity: 'warn' });
          buttons++;
        }
      }
      // Spacing raw px values not multiple of 4
      const spacingMatches = line.match(/(margin|padding|gap|inset|top|left|right|bottom):\s*(\d+)px/g);
      if (spacingMatches) {
        spacingMatches.forEach(match => {
          const px = parseInt(match.replace(/[^0-9]/g, ''), 10);
          if (px % 4 !== 0) {
            issues.push({ file: rel, line: idx + 1, rule: 'spacing-multiple', detail: `Spacing value ${px}px not a multiple of 4`, severity: 'info' });
            spacing++;
          }
        });
      }
      // Raw color hex usage
      const colorMatches = line.match(/#[0-9a-fA-F]{3,8}/g);
      if (colorMatches && !/--color-/.test(line)) {
        issues.push({ file: rel, line: idx + 1, rule: 'raw-color', detail: `Use CSS variable instead of raw color ${colorMatches[0]}`, severity: 'warn' });
        colors++;
      }
      // Typography misuse: large inline styles
      if (/font-size:\s*(\d+)px/.test(line)) {
        const size = parseInt(line.match(/font-size:\s*(\d+)px/)![1], 10);
        if (![12,14,16,18,20,24,32,40].includes(size)) {
          issues.push({ file: rel, line: idx + 1, rule: 'typography-scale', detail: `Font size ${size}px not on approved scale`, severity: 'info' });
          typography++;
        }
      }
    });
  }

  return { issues, summary: { buttons, spacing, colors, typography } };
}
