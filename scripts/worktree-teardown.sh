#!/usr/bin/env bash
# workmux pre_remove: drop the worktree's own databases. Only ever names that start with
# tarkeebtool_wt_; never fails the removal (a stopped Postgres just leaves them for later).
set -uo pipefail
cd "${WM_WORKTREE_PATH:-$PWD}"
for key in DATABASE_URL TEST_DATABASE_URL; do
  url=$(sed -n "s/^$key=//p" .env 2>/dev/null)
  db="${url##*/}"
  case "$db" in
    tarkeebtool_wt_*) ;;
    *) continue ;;
  esac
  if direnv exec . dropdb --if-exists -U "$USER" -h 127.0.0.1 -p 5433 "$db" 2>/dev/null; then
    echo "worktree-teardown: dropped $db"
  else
    echo "worktree-teardown: could not drop $db (is Postgres running?); drop it later by hand" >&2
  fi
done
exit 0
