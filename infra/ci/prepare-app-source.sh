#!/usr/bin/env bash
set -euo pipefail

# Temporary fixtures until the application sources land on the target branch.
case "${1:-}" in
  backend)
    component=backend
    manifest=backend/composer.json
    lockfile=backend/composer.lock
    revision=36b01e087baf13877195f561138de00d4d55c0a3 # PR #37
    ;;
  frontend)
    component=frontend
    manifest=frontend/package.json
    lockfile=frontend/package-lock.json
    revision=261438e6b384e94f5009f84588bbd5d5ce4981b9 # PR #42
    ;;
  *)
    echo 'Usage: prepare-app-source.sh backend|frontend' >&2
    exit 2
    ;;
esac

cd "$(git rev-parse --show-toplevel)"
if [[ -f "$manifest" && -f "$lockfile" ]]; then
  echo "$component: using the application sources in the checkout."
  exit 0
fi

if [[ -e "$manifest" || -e "$lockfile" ]]; then
  echo "::error::$component is missing its manifest or lockfile."
  exit 1
fi

ensure_commit() {
  if ! git cat-file -e "$1^{commit}" 2>/dev/null; then
    git fetch --no-tags --depth=1 https://github.com/SecureClinic-Team/SecureClinic.git "$1"
  fi
}

base_sha=${CI_BASE_SHA:-}
if [[ -n "$base_sha" && "$base_sha" != 0000000000000000000000000000000000000000 ]]; then
  if [[ ! "$base_sha" =~ ^[0-9a-f]{40}$ ]]; then
    echo 'Invalid base commit.' >&2
    exit 2
  fi
  ensure_commit "$base_sha"
  if git cat-file -e "$base_sha:$manifest" 2>/dev/null ||
     git cat-file -e "$base_sha:$lockfile" 2>/dev/null; then
    echo "::error::$component sources present on the base branch are missing from the checkout."
    exit 1
  fi
fi

ensure_commit "$revision"
# Refuse to replace application files already present in the checkout.
git archive "$revision" -- "$component" | tar --keep-old-files -xf -
test -f "$manifest"
test -f "$lockfile"
echo "::notice::$component uses temporary integration sources from $revision."
