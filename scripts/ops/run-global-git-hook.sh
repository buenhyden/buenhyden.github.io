#!/usr/bin/env sh
# Runs the operator's own global Git hook of the given name, when they have one.
#
# `core.hooksPath` is single-valued. This repository sets it so husky can own
# its hooks, which means a global `core.hooksPath` is shadowed rather than
# merged, and an operator's global hooks stop running here without any signal.
# This restores them: the global hook runs first, so a fast guard such as a
# secret scan rejects before the expensive local gate starts.
#
# The path is read from the operator's own global configuration rather than
# written here, so no personal path enters repository-tracked configuration.
set -e

HOOK_NAME="${1:?run-global-git-hook.sh requires a hook name}"
shift

if GLOBAL_HOOKS_PATH="$(git config --global --path --get core.hooksPath)"; then
  [ -n "$GLOBAL_HOOKS_PATH" ] || {
    echo "husky - configured global hook directory is empty" >&2
    exit 1
  }
else
  CONFIG_STATUS=$?
  [ "$CONFIG_STATUS" -eq 1 ] && exit 0
  echo "husky - cannot read global hook configuration" >&2
  exit "$CONFIG_STATUS"
fi

case "$HOOK_NAME" in
  ''|*[!a-z0-9-]*) echo "husky - invalid hook name" >&2; exit 1 ;;
esac

[ -d "$GLOBAL_HOOKS_PATH" ] || {
  echo "husky - configured global hook directory is unavailable" >&2
  exit 1
}
GLOBAL_HOOK="$GLOBAL_HOOKS_PATH/$HOOK_NAME"
# A directory can supply only some events. A missing event is optional; an
# existing broken link, directory or non-executable file is a configuration error.
if [ ! -e "$GLOBAL_HOOK" ] && [ ! -L "$GLOBAL_HOOK" ]; then exit 0; fi
[ -f "$GLOBAL_HOOK" ] && [ -x "$GLOBAL_HOOK" ] || {
  echo "husky - configured global $HOOK_NAME is not an executable file" >&2
  exit 1
}

# realpath follows directory and file symlinks. Fail if canonicalization tools
# are unavailable; never silently drop the selected guard. Keep cwd and stdin.
GLOBAL_HOOK="$(realpath -- "$GLOBAL_HOOK")"
case "
${BLOG_GLOBAL_HOOK_CHAIN-}
" in
  *"
$GLOBAL_HOOK
"*) echo "husky - recursive global hook chain: $HOOK_NAME" >&2; exit 1 ;;
esac
BLOG_GLOBAL_HOOK_CHAIN="${BLOG_GLOBAL_HOOK_CHAIN-}
$GLOBAL_HOOK"
export BLOG_GLOBAL_HOOK_CHAIN

echo "husky - running the operator's global $HOOK_NAME"
exec "$GLOBAL_HOOK" "$@"
