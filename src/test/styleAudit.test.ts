import { runStyleAudit } from '../styleAudit';

describe('styleAudit', () => {
  it('runs without throwing and returns structure', async () => {
    const result = await runStyleAudit(5); // limit for speed
    expect(result).toHaveProperty('issues');
    expect(result).toHaveProperty('summary');
    expect(Array.isArray(result.issues)).toBe(true);
  });
});
