import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const testsRoot = new URL('../../tests/', import.meta.url).pathname;
const forbidden = /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\b(?:it|test|describe)\.concurrent\.(?:skip|only)\b/;

// Existing native/transport boundary mocks. Any new internal-module mock must
// exercise the real module instead; external package mocks are not restricted.
const allowedInternalMocks = new Set([
  '../components/AssetDetailModal',
  '../components/SilentPayments',
  '../components/UTXOManager',
  '../services/bitcoin-broadcast',
  '../services/enclave-storage',
  '../services/fees',
  '../services/lightning',
  '../services/network',
  '../services/ntt',
  '../services/protocol',
  '../services/psbt',
  '../services/signer',
  '../services/value-operation-evidence-verifier',
  '../services/value-operations',
  '../services/value-signer',
  '../services/worker-manager',
]);

const walk = (directory) => readdirSync(directory).flatMap((entry) => {
  const path = join(directory, entry);
  return statSync(path).isDirectory() ? walk(path) : [path];
});

const violations = [];
for (const path of walk(testsRoot)) {
  if (!/\.(?:test|spec)\.(?:ts|tsx|js|mjs)$/.test(path)) continue;
  const source = readFileSync(path, 'utf8');
  if (forbidden.test(source)) {
    violations.push(`${relative(process.cwd(), path)}: skipped, focused, or todo test`);
  }
  for (const match of source.matchAll(/vi\.mock\(\s*['"]([^'"]+)['"]/g)) {
    const target = match[1];
    if (target.startsWith('.') && !allowedInternalMocks.has(target)) {
      violations.push(`${relative(process.cwd(), path)}: new internal mock '${target}' replaces production code`);
    }
  }
}

if (violations.length > 0) {
  console.error('Test integrity check failed:');
  for (const violation of violations) console.error(`- ${violation}`);
  process.exit(1);
}

console.log('Test integrity check passed.');
