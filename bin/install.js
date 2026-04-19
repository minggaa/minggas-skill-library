#!/usr/bin/env node
import { intro, multiselect, spinner, outro, isCancel } from '@clack/prompts';
import { readFileSync, mkdirSync, cpSync, existsSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const registry = JSON.parse(readFileSync(join(__dir, '../registry.json'), 'utf8'));
const targetBase = resolve(process.cwd(), '.claude/skills');

intro('Claude Skills — minggas-skill-library');

const choices = registry.map(s => ({
  value: s.name,
  label: s.name,
  hint: s.description,
}));

const selected = await multiselect({
  message: 'Select skills to install (space to toggle, enter to confirm):',
  options: choices,
  required: false,
});

if (isCancel(selected) || !selected?.length) {
  outro('No skills selected. Exiting.');
  process.exit(0);
}

const s = spinner();
s.start('Installing...');

const installed = [];
const overwritten = [];

for (const name of selected) {
  const skill = registry.find(r => r.name === name);
  const src  = join(__dir, '..', skill.path);
  const dest = join(targetBase, name);
  const exists = existsSync(join(dest, 'SKILL.md'));
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  exists ? overwritten.push(name) : installed.push(name);
}

s.stop('Done.');

if (installed.length)   console.log(`  Installed:    ${installed.join(', ')}`);
if (overwritten.length) console.log(`  Overwritten:  ${overwritten.join(', ')}`);

outro('Restart Claude Code to pick up new skills.');
