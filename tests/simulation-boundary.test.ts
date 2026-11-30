import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// Production UI/services may only show demo data when the app is explicitly in
// simulation mode. This test ratchets that boundary: a file that references a
// MOCK_* constant must also gate on simulation mode, unless it is a known debt
// item below. Burn the debt list down; never add to it.
const KNOWN_SIMULATION_DEBT = new Set<string>([]);


const SCAN_DIRS = ['components', 'services'];

function listSourceFiles(dir: string): string[] {
  const abs = path.join(process.cwd(), dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((entry) => {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(rel);
    if (!/\.(ts|tsx)$/.test(entry.name)) return [];
    if (/\.(test|spec)\.(ts|tsx)$/.test(entry.name)) return [];
    return [rel];
  });
}

function referencesMockConstant(source: string): boolean {
  return /\bMOCK_[A-Z0-9_]+\b/.test(source);
}

function isSimulationGated(source: string): boolean {
  return /\bisSimulation\b/.test(source) || /mode\s*===\s*['"]simulation['"]/.test(source);
}

describe('simulation data boundary', () => {
  it('does not let production files render MOCK_* data without a simulation gate', () => {
    const offenders = SCAN_DIRS.flatMap(listSourceFiles).filter((rel) => {
      const source = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
      return referencesMockConstant(source) && !isSimulationGated(source);
    });

    const unexpected = offenders.filter((rel) => !KNOWN_SIMULATION_DEBT.has(rel));
    expect(unexpected).toEqual([]);
  });

  it('keeps the debt list honest so fixed files are removed', () => {
    for (const rel of KNOWN_SIMULATION_DEBT) {
      const abs = path.join(process.cwd(), rel);
      expect(fs.existsSync(abs), `${rel} no longer exists; remove it from KNOWN_SIMULATION_DEBT`).toBe(true);
      const source = fs.readFileSync(abs, 'utf8');
      expect(referencesMockConstant(source), `${rel} no longer references MOCK_*; remove it from KNOWN_SIMULATION_DEBT`).toBe(true);
      expect(isSimulationGated(source), `${rel} is now simulation-gated; remove it from KNOWN_SIMULATION_DEBT`).toBe(false);
    }
  });
});
