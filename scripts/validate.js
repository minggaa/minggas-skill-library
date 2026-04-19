import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const registry = JSON.parse(readFileSync(join(__dir, '../registry.json'), 'utf8'));

let errors = 0;

for (const entry of registry) {
  const required = ['name', 'description', 'path', 'tags', 'version'];
  for (const field of required) {
    if (!entry[field]) {
      console.error(`[${entry.name}] Missing field: ${field}`);
      errors++;
    }
  }

  const skillPath = join(__dir, '..', entry.path, 'SKILL.md');
  if (!existsSync(skillPath)) {
    console.error(`[${entry.name}] SKILL.md not found at: ${entry.path}/SKILL.md`);
    errors++;
  } else {
    const md = readFileSync(skillPath, 'utf8');
    if (!md.startsWith('---')) {
      console.error(`[${entry.name}] SKILL.md is missing frontmatter`);
      errors++;
    }
  }
}

if (errors === 0) {
  console.log(`All ${registry.length} skills valid.`);
} else {
  console.error(`${errors} error(s) found.`);
  process.exit(1);
}
