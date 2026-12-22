#!/bin/bash
set -euo pipefail

# Cloud sessions only. On a local machine the developer manages their own dependencies.
if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

# The site itself is plain HTML/CSS/JS with nothing to install. The only dependency
# manifest is server/ (the Twitch/Kick API), so that is all this installs.
cd "${CLAUDE_PROJECT_DIR:-.}/server"

# Run the install only if a listed file changed since it last succeeded. The hash file lives in
# node_modules, so it disappears with the packages (and node_modules is gitignored).
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  # Delete the old hashes first, so a failed install runs again next time
  rm -f "$hashes"

  # npm install rather than npm ci: the container state is cached after the hook, so a warm install is cheap
  npm install --no-audit --no-fund

  # This script and every file that decides what gets installed
  sha256sum ../.claude/hooks/session-start.sh package.json package-lock.json > "$hashes" || rm -f "$hashes"
fi
