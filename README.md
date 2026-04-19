# minggas-skill-library

Personal Claude Code skills library.

## Install a skill into your project

Run from the root of any project:

```bash
npx github:minggaa/minggas-skill-library
```

Skills are installed to `.claude/skills/`. Restart Claude Code after installing.

## Available skills

| Name | Description | Tags |
|------|-------------|------|
| `fluid-sizing` | Viewport-proportional clamp() values for font/spacing. Consistent across containers, WCAG-compliant, zero deps. | css, typography, spacing, responsive |
| `skill-library` | Creates, maintains, and publishes a personal Claude Code skills library on GitHub with an npx CLI installer. | tooling, cli, github, skills |
| `emil-design-eng` | Emil Kowalski's philosophy on UI polish, component design, animation decisions, and invisible details. | ui, animation, design, polish |
| `ui-ux-pro-max` | UI/UX design intelligence. 67 styles, 96 palettes, 57 font pairings, 25 charts, 13 stacks. | ui, ux, design, components, tailwind, shadcn |

## Adding a new skill

1. Create `skills/<name>/SKILL.md` with valid frontmatter
2. Add an entry to `registry.json`
3. Run `node scripts/validate.js` to confirm
4. Commit and push

## Updating a skill

1. Edit `skills/<name>/SKILL.md`
2. Bump `version` in the matching `registry.json` entry
3. Validate, commit, push

## Publishing to npm (optional)

```bash
npm login
npm publish --access public
# install command becomes: npx @minggaa/minggas-skill-library
```
