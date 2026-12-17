#!/bin/sh
# Preserve the recovered trees in a standalone history even on a shallow clone.
set -eu
cd "$(dirname "$0")/.."
test -z "$(git status --porcelain --untracked-files=no)" || { echo 'Commit edits before making a checkpoint';exit 1; }
mkdir -p build
work=$(mktemp -d "$PWD/build/checkpoint.XXXXXX")
ref=refs/heads/portable-island
if git show-ref --verify --quiet "$ref";then echo "Branch $ref already exists";exit 1;fi
trap 'git update-ref -d "$ref"' EXIT
base=$(git rev-parse 4534a18)
parent=$(git commit-tree "$base^{tree}" -m "Recovered island snapshot $base")
for original in $(git rev-list --first-parent --reverse "$base..HEAD");do
  parent=$(git commit-tree "$original^{tree}" -p "$parent" -m "$(git log -1 --format=%s "$original")" -m "Source checkpoint $original")
done
git update-ref "$ref" "$parent"
git bundle create "$work/Island.bundle" "$ref"
git bundle verify "$work/Island.bundle"
git clone -q -b "${ref#refs/heads/}" "$work/Island.bundle" "$work/restored"
test "$(git rev-parse 'HEAD^{tree}')" = "$(git -C "$work/restored" rev-parse 'HEAD^{tree}')"
git -C "$work/restored" fsck --full
(cd "$work/restored" && node tests/recovery.js)
mv "$work/Island.bundle" ../Pips-Recovery.bundle
echo "Verified $(git rev-parse --short HEAD) from a fresh clone in $work/restored"
