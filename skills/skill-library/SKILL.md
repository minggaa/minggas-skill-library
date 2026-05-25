---
name: skill-library
description: Creates, maintains, and publishes a personal Claude Code skills library on GitHub with an npx CLI installer. Knows the full structure, registry format, CLI code, and workflow for adding/updating/installing skills autonomously.
author: minggaa
---

# Personal Claude Code Skills Library

## Initial Response

When this skill is first invoked without a specific question, respond only with:

> **Skill Library** — I can create a full personal skills library from scratch, add skills to an existing one, install skills into the current project, or help publish the library to npm. Tell me what you want to do.

Do not provide any other information until the user asks a question.

---

## 0. Locations & Sync Protocol (Read First)

When this skill is invoked on **minggaa's machine**, always reference both of these locations before doing any work:

| Location | Path | Role |
|----------|------|------|
| **Source repo** | `D:\Code Projects\minggas-skill-library\` | Canonical source of truth — all edits happen here |
| **Global installed copy** | `D:\Code Projects\@Practice@ Projects\.claude\skills\` | Skills available across all sessions in the main working directory |
| **GitHub** | https://github.com/minggaa/minggas-skill-library | Remote — what `npx github:minggaa/minggas-skill-library` pulls from |

**Why this matters:** Skills installed in a project's `.claude/skills/` are static copies. They do not auto-update from GitHub. Without explicit syncing, installed copies drift from the source silently.

### Sync protocol — follow every time a skill is added or updated

1. Edit `skills/<name>/SKILL.md` in the **source repo** (`D:\Code Projects\minggas-skill-library\`)
2. Update `registry.json` in the source repo (bump `version` if updating)
3. Run `node scripts/validate.js` in the source repo
4. Copy the updated `SKILL.md` to `D:\Code Projects\@Practice@ Projects\.claude\skills\<name>\SKILL.md`
5. Commit and push the source repo
6. For any other project using the skill, re-run `npx github:minggaa/minggas-skill-library` to pull the update

**Never edit an installed copy directly** — changes made outside the source repo will be overwritten on the next install.

---

## 1. Purpose

A personal Claude Code skills library is a GitHub repo that:
- Stores `SKILL.md` files as reusable agent instructions
- Exposes an `npx` CLI so any skill can be installed into any project with one command
- Requires no npm account to use (works via `npx github:username/repo`)
- Can optionally be published to npm for a cleaner command

Skills live in `.claude/skills/<name>/SKILL.md` inside any project. Claude Code loads them automatically at startup.

---

## 2. Full Repo Structure

```
<repo-name>/
├── package.json
├── registry.json
├── README.md
├── bin/
│   └── install.js
├── scripts/
│   └── validate.js
└── skills/
    └── <skill-name>/
        └── SKILL.md
```

**Rules:**
- Every skill is a directory under `skills/` containing exactly one `SKILL.md`
- Every skill directory must have a matching entry in `registry.json`
- The CLI reads `registry.json` — it never scans the filesystem
- No build step, no bundler — plain Node ESM

---

## 3. File Contents (create exactly as shown)

### `package.json`

```json
{
  "name": "@<username>/<repo-name>",
  "version": "1.0.0",
  "description": "Personal Claude Code skills library",
  "type": "module",
  "bin": {
    "claude-skills": "./bin/install.js"
  },
  "scripts": {
    "validate": "node scripts/validate.js"
  },
  "dependencies": {
    "@clack/prompts": "^0.9.0"
  },
  "engines": {
    "node": ">=18"
  }
}
```

Replace `<username>` with the GitHub username and `<repo-name>` with the repo name.

### `registry.json`

One entry per skill. This is the only file to edit when adding or updating a skill.

```json
[
  {
    "name": "example-skill",
    "description": "One sentence: what the skill does and when to invoke it.",
    "path": "skills/example-skill",
    "tags": ["tag1", "tag2"],
    "version": "1.0.0"
  }
]
```

**Fields:**
| Field | Required | Notes |
|-------|----------|-------|
| `name` | yes | Must match the directory name under `skills/` |
| `description` | yes | Shown in the CLI picker — keep it under 100 chars |
| `path` | yes | Relative path from repo root to the skill directory |
| `tags` | yes | Array of strings for categorisation |
| `version` | yes | Semver string — bump when SKILL.md changes |

### `bin/install.js`

```js
#!/usr/bin/env node
import { intro, multiselect, spinner, outro, isCancel } from '@clack/prompts';
import { readFileSync, mkdirSync, cpSync, existsSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const registry = JSON.parse(readFileSync(join(__dir, '../registry.json'), 'utf8'));
const targetBase = resolve(process.cwd(), '.claude/skills');

intro('Claude Skills — Personal Library');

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
const skipped = [];

for (const name of selected) {
  const skill = registry.find(r => r.name === name);
  const src  = join(__dir, '..', skill.path);
  const dest = join(targetBase, name);
  const exists = existsSync(join(dest, 'SKILL.md'));
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  exists ? skipped.push(name) : installed.push(name);
}

s.stop('Done.');

if (installed.length) console.log(`  Installed: ${installed.join(', ')}`);
if (skipped.length)   console.log(`  Overwritten: ${skipped.join(', ')}`);

outro('Restart Claude Code to pick up new skills.');
```

### `scripts/validate.js`

Run before committing to catch broken registry entries.

```js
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
  }

  const md = readFileSync(skillPath, 'utf8');
  if (!md.startsWith('---')) {
    console.error(`[${entry.name}] SKILL.md is missing frontmatter`);
    errors++;
  }
}

if (errors === 0) {
  console.log(`All ${registry.length} skills valid.`);
} else {
  console.error(`${errors} error(s) found.`);
  process.exit(1);
}
```

### `README.md`

```markdown
# Claude Skills

Personal library of Claude Code agent skills.

## Install a skill into your project

```bash
npx github:<username>/<repo-name>
```

Run from the root of any project. Skills are installed to `.claude/skills/`.  
Restart Claude Code after installing.

## Available skills

<!-- auto-populated from registry.json -->
| Name | Description | Tags |
|------|-------------|------|
...

## Adding a new skill

1. Create `skills/<name>/SKILL.md` with valid frontmatter
2. Add an entry to `registry.json`
3. Run `node scripts/validate.js` to confirm
4. Commit and push

## Publishing to npm (optional)

```bash
npm login
npm publish --access public
# then use: npx @<username>/<repo-name>
```
```

---

## 4. SKILL.md Frontmatter Format

Every `SKILL.md` must begin with this exact frontmatter block:

```markdown
---
name: skill-name
description: One line — what it does and when to invoke it. Used in CLI picker.
---
```

After the frontmatter, the structure is freeform. Recommended sections:
- **Initial Response** — what to say when invoked with no context
- Numbered sections covering all knowledge the agent needs
- Concrete code blocks, not prose descriptions of code

---

## 5. Workflow: Creating the Library from Scratch

When asked to create a new skills library, follow these steps exactly:

1. **Confirm the GitHub username and desired repo name** with the user if not already known
2. **Create the repo structure** — all directories and files from §3
3. **Populate `registry.json`** with any skills that already exist
4. **Copy any existing `SKILL.md` files** into the correct `skills/<name>/` directories
5. **Run the validate script** to confirm no broken entries
6. **Initialize git** and make the initial commit
7. **Create the GitHub repo** using `gh repo create`
8. **Push**
9. **Test the CLI** with `npx github:<username>/<repo-name>`

### Shell commands for steps 6–9

```bash
cd <repo-dir>
npm install
node scripts/validate.js
git init
git add .
git commit -m "init: personal Claude Code skills library"
gh repo create <repo-name> --public --source=. --remote=origin --push
```

Confirm `gh` (GitHub CLI) is available before running. If not, instruct the user to install it or push manually.

---

## 6. Workflow: Adding a New Skill

1. Create `skills/<name>/SKILL.md` with valid frontmatter
2. Add the entry to `registry.json` — bump the root package version if publishing to npm
3. Run `node scripts/validate.js`
4. Commit: `git commit -m "feat(skills): add <name>"`
5. Push: `git push`

No CLI code changes required.

---

## 7. Workflow: Updating an Existing Skill

1. Edit `skills/<name>/SKILL.md`
2. Bump `version` in the matching `registry.json` entry
3. Validate, commit, push

Commit format: `feat(skills): update <name> to v<version>`

---

## 8. Workflow: Installing Skills into a Project

From the project root:

```bash
# Via GitHub (no npm account needed):
npx github:<username>/<repo-name>

# Via npm (if published):
npx @<username>/<repo-name>
```

The CLI presents a multi-select menu. Selected skills are copied to `.claude/skills/<name>/SKILL.md`. Existing skills are overwritten (an update).

---

## 9. Publishing to npm (Optional Upgrade)

Only do this if the user wants a shorter install command. Not required for personal use.

```bash
npm login
npm publish --access public
```

After publishing, the install command becomes:

```bash
npx @<username>/<repo-name>
```

Bump `version` in `package.json` on every publish. Use semver: `1.0.0` → `1.0.1` for skill updates, `1.1.0` for new skills.

---

## 10. Quick Reference

| Task | Command / Action |
|------|-----------------|
| Install skills into a project | `npx github:<user>/<repo>` |
| Add a new skill | Create `skills/<name>/SKILL.md` + add to `registry.json` |
| Update a skill | Edit `SKILL.md` + bump version in `registry.json` |
| Validate registry | `node scripts/validate.js` |
| Publish to npm | `npm publish --access public` |
| Test CLI locally | `node bin/install.js` from repo root |

---

## 11. Constraints and Rules

- **Never scan the filesystem for skills** — always read `registry.json`
- **Never add a build step** — the CLI must run as plain Node ESM (`"type": "module"`)
- **Never add dependencies beyond `@clack/prompts`** — keep the install footprint minimal
- **Always validate before committing** — broken registry entries silently skip skills at install time
- **One `SKILL.md` per skill directory** — no subdirectories, no extra files required
- **`name` in `registry.json` must exactly match the directory name** under `skills/`
