#!/usr/bin/env bash
set -euo pipefail

script_dir=$(cd "$(dirname "$0")" && pwd)
repo_root=$(cd "$script_dir/.." && pwd)
tmp_dir=$(mktemp -d)
trap 'rm -rf "$tmp_dir"' EXIT

# A symlinked .meteor parent must not let clean.sh delete a sibling directory.
outside="$tmp_dir/outside"
symlinked_repo="$tmp_dir/symlinked-repo"
mkdir -p "$outside/local" "$symlinked_repo"
cp "$repo_root/scripts/clean.sh" "$symlinked_repo/clean.sh"
ln -s "$outside" "$symlinked_repo/.meteor"
: > "$outside/local/sentinel"
(cd "$symlinked_repo" && bash ./clean.sh)
test -f "$outside/local/sentinel"
test -L "$symlinked_repo/.meteor"

# A real .meteor directory and node_modules directory are still cleaned.
normal_repo="$tmp_dir/normal-repo"
mkdir -p "$normal_repo/.meteor/local" "$normal_repo/node_modules"
cp "$repo_root/scripts/clean.sh" "$normal_repo/clean.sh"
: > "$normal_repo/.meteor/local/sentinel"
: > "$normal_repo/node_modules/sentinel"
(cd "$normal_repo" && bash ./clean.sh)
test ! -e "$normal_repo/.meteor/local/sentinel"
test ! -e "$normal_repo/node_modules"

echo "clean.sh symlink confinement tests passed"
