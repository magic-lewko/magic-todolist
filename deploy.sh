#!/usr/bin/env bash
# Deploys the app to GitHub Pages: dist/ goes to the gh-pages branch of magic-lewko/magic-todolist.
# main is for the source code, gh-pages only for the built app. Based on magic-mini-fiszki/deploy.sh.
# Login: the token saved in Git Credential Manager (account magic-lewko, scope repo).
# Usage: bash deploy.sh
set -euo pipefail

OWNER=magic-lewko
REPO=magic-todolist
BRANCH=gh-pages
ROOT="$(cd "$(dirname "$0")" && pwd)"
DIST="$ROOT/dist"
API=https://api.github.com
GIT_URL="https://github.com/$OWNER/$REPO.git"
URL="https://$OWNER.github.io/$REPO/"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# Build right before pushing, so an old dist/ can never go to the server.
[ -d "$ROOT/node_modules" ] || { echo "No node_modules: run pnpm install in $ROOT first"; exit 1; }
(cd "$ROOT" && node scripts/build.ts)
[ -f "$DIST/index.html" ] && [ -f "$DIST/sw.js" ] || { echo "No built app in $DIST"; exit 1; }
VERSION=$(sed -n "s/^const VERSION = '\([0-9a-f]*\)'.*/\1/p" "$DIST/sw.js")
[ -n "$VERSION" ] || { echo "No VERSION in $DIST/sw.js"; exit 1; }

TOKEN=$(printf 'protocol=https\nhost=github.com\n\n' | GCM_INTERACTIVE=never git credential fill 2>/dev/null | sed -n 's/^password=//p')
[ -n "$TOKEN" ] || { echo "No saved GitHub login in Git Credential Manager"; exit 1; }
gh_api() { curl -s -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" "$@"; }

# The gh-pages branch is cloned; when it does not exist yet, it starts from an empty history.
if ! git clone -q --branch "$BRANCH" --single-branch "$GIT_URL" "$WORK" 2>/dev/null; then
  rm -rf "$WORK" && mkdir -p "$WORK"
  git -C "$WORK" init -q -b "$BRANCH"
  git -C "$WORK" remote add origin "$GIT_URL"
fi

find "$WORK" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r "$DIST"/. "$WORK"/
git -C "$WORK" add -A
if git -C "$WORK" diff --cached --quiet; then
  echo "$BRANCH already has version $VERSION"
else
  git -C "$WORK" commit -q -m "chore: deploy app version $VERSION"
  git -C "$WORK" push -q origin "$BRANCH"
  echo "Pushed version $VERSION to $BRANCH"
fi

# PUT updates an existing site; on a repo without Pages it returns 404, so then POST creates it.
SOURCE="{\"build_type\":\"legacy\",\"source\":{\"branch\":\"$BRANCH\",\"path\":\"/\"}}"
if [ "$(gh_api -o /dev/null -w '%{http_code}' "$API/repos/$OWNER/$REPO/pages")" = 404 ]; then
  gh_api -X POST "$API/repos/$OWNER/$REPO/pages" -d "$SOURCE" -o /dev/null -w "pages (create): %{http_code}\n" || true
else
  gh_api -X PUT "$API/repos/$OWNER/$REPO/pages" -d "$SOURCE" -o /dev/null -w "pages: %{http_code}\n" || true
fi
# The first push to gh-pages, from before the source was set, does not start a build, so we ask for one.
gh_api -X POST "$API/repos/$OWNER/$REPO/pages/builds" -o /dev/null -w "Pages build: %{http_code}\n" || true

# Wait for the address the phone uses; the Pages CDN keeps an old file for up to about 10 minutes.
echo "Waiting until $URL serves version $VERSION (up to about 12 minutes)..."
for _ in $(seq 1 120); do
  if curl -s "${URL}sw.js" | grep -q "VERSION = '$VERSION'"; then
    echo "Done: $URL (version $VERSION)"
    exit 0
  fi
  sleep 6
done
echo "Pages does not serve version $VERSION yet. Check in a few minutes: $URL"
exit 1
