#!/usr/bin/env node
// Cross-platform quality-gate runner. Reads quality.config.json and runs only
// the capabilities that are enabled, honoring each one's mode:
//   - "blocking": a failure fails this command (non-zero exit).
//   - "report":   it runs and prints, but never fails the command.
// This lets a fork (e.g. the template) turn gates on/off per client need
// without editing package.json scripts.
//
// Usage:
//   node scripts/quality.mjs run <cap>      run one capability (e.g. a11y)
//   node scripts/quality.mjs gate           run every enabled capability
//   node scripts/quality.mjs enable <cap>   flip a capability on  (+ persist)
//   node scripts/quality.mjs disable <cap>  flip a capability off (+ persist)
'use strict';

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG = join(root, 'quality.config.json');

// How each capability actually runs (an npm script in this project).
const COMMANDS = {
  unit: 'test:cov',
  e2e: 'test:e2e',
  a11y: 'test:a11y',
  lighthouse: 'audit:lh',
};

function readConfig() {
  const config = JSON.parse(readFileSync(CONFIG, 'utf8'));
  for (const [name, cap] of Object.entries(config.capabilities ?? {})) {
    if (
      !(name in COMMANDS) ||
      typeof cap.enabled !== 'boolean' ||
      !['report', 'blocking'].includes(cap.mode)
    ) {
      throw new Error(`Invalid quality capability: ${name}`);
    }
  }
  return config;
}

function writeConfig(cfg) {
  writeFileSync(CONFIG, JSON.stringify(cfg, null, 2) + '\n');
}

function runNpm(script) {
  // shell:true so Windows resolves `npm` -> `npm.cmd` correctly and the child's
  // real exit code is returned (spawning npm.cmd without a shell can mis-report).
  const res = spawnSync('npm', ['run', script], { cwd: root, stdio: 'inherit', shell: true });
  return res.status ?? 1;
}

function runCapability(name) {
  const cfg = readConfig();
  const cap = cfg.capabilities?.[name];
  if (!cap) {
    console.error(`Unknown capability: ${name}`);
    return 1;
  }
  if (!cap.enabled) {
    console.log(`[quality] ${name}: disabled — skipping.`);
    return 0;
  }
  const script = COMMANDS[name];
  if (!script) {
    console.error(`No command mapped for capability: ${name}`);
    return 1;
  }
  console.log(`[quality] ${name}: running (${cap.mode})…`);
  const code = runNpm(script);
  if (code !== 0 && cap.mode === 'report') {
    console.log(`[quality] ${name}: failed but mode=report — not blocking.`);
    return 0;
  }
  return code;
}

function runGate() {
  const cfg = readConfig();
  let failed = 0;
  for (const name of Object.keys(cfg.capabilities ?? {})) {
    const code = runCapability(name);
    if (code !== 0) failed = code;
  }
  return failed;
}

function setEnabled(name, enabled) {
  const cfg = readConfig();
  if (!cfg.capabilities?.[name]) {
    console.error(`Unknown capability: ${name}`);
    return 1;
  }
  cfg.capabilities[name].enabled = enabled;
  writeConfig(cfg);
  console.log(`[quality] ${name}: ${enabled ? 'enabled' : 'disabled'}.`);
  return 0;
}

const [cmd, arg] = process.argv.slice(2);
let exit = 0;
switch (cmd) {
  case 'run':
    exit = runCapability(arg);
    break;
  case 'gate':
    exit = runGate();
    break;
  case 'enable':
    exit = setEnabled(arg, true);
    break;
  case 'disable':
    exit = setEnabled(arg, false);
    break;
  default:
    console.error('Usage: quality.mjs <run <cap>|gate|enable <cap>|disable <cap>>');
    exit = 1;
}
process.exit(exit);
