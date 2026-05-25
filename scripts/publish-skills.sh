#!/usr/bin/env bash
# publish-skills.sh
# Symlinks every skill in skills/ into the global Claude Code skill directories.
# Safe to re-run: replaces real directories with symlinks, skips existing correct symlinks.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILLS_DIR="$REPO_DIR/skills"
TARGETS=("$HOME/.claude/skills" "$HOME/.agents/skills")

if [[ ! -d "$SKILLS_DIR" ]]; then
  echo "No skills/ directory found at $SKILLS_DIR" >&2
  exit 1
fi

linked=0
skipped=0

for target_dir in "${TARGETS[@]}"; do
  mkdir -p "$target_dir"

  for skill_path in "$SKILLS_DIR"/*/; do
    [[ -d "$skill_path" ]] || continue
    skill_name=$(basename "$skill_path")
    target="$target_dir/$skill_name"
    # Normalize: remove trailing slash so symlink points at dir, not inside it
    src="${skill_path%/}"

    if [[ -L "$target" ]]; then
      existing=$(readlink "$target")
      if [[ "$existing" == "$src" ]]; then
        ((skipped++)) || true
        continue
      fi
      # Points elsewhere — update it
      rm "$target"
    elif [[ -d "$target" ]]; then
      # Real directory copy — replace with symlink
      rm -rf "$target"
    fi

    ln -s "$src" "$target"
    echo "  linked: $skill_name → $target_dir"
    ((linked++)) || true
  done
done

echo ""
echo "Done: $linked linked, $skipped already up-to-date"
