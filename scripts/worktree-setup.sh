#!/usr/bin/env bash
# Sets up a workmux worktree (post_create; safe to rerun from the worktree root):
#   - a unique port slot N: API 8787+10N, web 5173+10N, e2e 8788+10N / 5174+10N
#   - its own databases tarkeebtool_wt_<handle> and …_test on the one devenv Postgres, with
#     DATABASE_URL / TEST_DATABASE_URL derived from devenv's own URLs (only the name changes)
#   - its own node_modules (npm ci)
# Everything goes into the worktree's gitignored .env, which .envrc loads after the devshell.
set -euo pipefail

root="${WM_PROJECT_ROOT:-$(git worktree list --porcelain | sed -n '1s/^worktree //p')}"
here="${WM_WORKTREE_PATH:-$PWD}"
handle="${WM_HANDLE:-$(basename "$here")}"
cd "$here"
if [ "$here" = "$root" ]; then
  echo "worktree-setup: run this in a worktree, not the main checkout" >&2
  exit 1
fi

direnv allow .

# 0. Source material: workmux links `research` to the worktree it was started from, so a chain of
#    links breaks when an older worktree is removed. Point it at the main checkout instead.
if [ -d "$root/research" ] && { [ -L research ] || [ ! -e research ]; }; then
  ln -sfn "$root/research" research
fi

# 1. Port slot: keep ours if already set, else the lowest free one among the worktrees.
slot=$(sed -n 's/^WT_SLOT=//p' .env 2>/dev/null || true)
if [ -z "$slot" ]; then
  # (No other worktree yet: the glob matches nothing, which must not stop the script.)
  used=$({ cat "$root"/.worktrees/*/.env 2>/dev/null || true; } | sed -n 's/^WT_SLOT=//p' | sort -n)
  slot=1
  while grep -qx "$slot" <<<"$used"; do slot=$((slot + 1)); done
fi

# 2. Databases: devenv's URLs with the name swapped (never invented settings).
name="tarkeebtool_wt_$(tr 'A-Z' 'a-z' <<<"$handle" | tr -c 'a-z0-9\n' '_' | cut -c1-40)"
base=$(direnv exec "$root" printenv DATABASE_URL 2>/dev/null)
base_test=$(direnv exec "$root" printenv TEST_DATABASE_URL 2>/dev/null)
db_url="${base%/*}/$name"
test_url="${base_test%/*}/${name}_test"

# 3. .env: the main checkout's .env (if any) without our keys, then ours.
keys='^(WT_SLOT|API_PORT|WEB_PORT|E2E_API_PORT|E2E_WEB_PORT|DATABASE_URL|TEST_DATABASE_URL)='
{
  [ -f "$root/.env" ] && grep -Ev "$keys" "$root/.env" || true
  echo "# worktree $handle (scripts/worktree-setup.sh)"
  echo "WT_SLOT=$slot"
  echo "API_PORT=$((8787 + 10 * slot))"
  echo "WEB_PORT=$((5173 + 10 * slot))"
  echo "E2E_API_PORT=$((8788 + 10 * slot))"
  echo "E2E_WEB_PORT=$((5174 + 10 * slot))"
  echo "DATABASE_URL=$db_url"
  echo "TEST_DATABASE_URL=$test_url"
} >.env.tmp
mv .env.tmp .env
direnv allow .

# 4. Claude memory, read-only: worktree sessions see the repo's auto-memory but never write to it
#    (branch hacks and tentative numbers stay out). Auto-memory is keyed by git repo, so a
#    worktree would otherwise read *and write* the shared directory; we turn it off locally and
#    import the shared index instead. Both files are gitignored.
memdir="$HOME/.claude/projects/$(sed 's|[^A-Za-z0-9]|-|g' <<<"$root")/memory"
mkdir -p .claude
python3 - .claude/settings.local.json <<'PY'
import json, os, sys
p = sys.argv[1]
d = json.load(open(p)) if os.path.exists(p) else {}
d["autoMemoryEnabled"] = False
json.dump(d, open(p, "w"), indent=2)
open(p, "a").write("\n")
PY
line="@$memdir/MEMORY.md"
if ! grep -qxF "$line" CLAUDE.local.md 2>/dev/null; then
  {
    echo ""
    echo "# Shared project memory (read-only in this worktree; see CLAUDE.md, \"Parallel worktrees\")"
    echo "The repo's auto-memory index, imported. Read the linked files in $memdir/ when relevant;"
    echo "never write there from a worktree. Branch-specific notes go in this branch's BENCHMARK.md."
    echo "$line"
  } >>CLAUDE.local.md
fi

# 5. Dependencies (its own node_modules: workspace links must point at this worktree).
direnv exec . npm ci --no-audit --no-fund

# 6. Databases on the shared devenv Postgres (started with `devenv up -D` in the main checkout).
if ! direnv exec . pg_isready -q -h 127.0.0.1 -p 5433; then
  echo "worktree-setup: Postgres is not running. Start it in the main checkout (devenv up -D)," >&2
  echo "then rerun scripts/worktree-setup.sh here to create and seed $name." >&2
  exit 0
fi
for db in "$name" "${name}_test"; do
  exists=$(direnv exec . psql -U "$USER" -h 127.0.0.1 -p 5433 -d postgres -tAc \
    "select 1 from pg_database where datname = '$db'")
  [ "$exists" = 1 ] || direnv exec . createdb -U "$USER" -h 127.0.0.1 -p 5433 -O tarkeebtool "$db"
done
direnv exec . sh -c 'npm run db:migrate && npm run db:seed'
direnv exec . sh -c 'DATABASE_URL=$TEST_DATABASE_URL npm run db:migrate && DATABASE_URL=$TEST_DATABASE_URL npm run db:seed'
echo "worktree-setup: $handle ready (slot $slot, API :$((8787 + 10 * slot)), web :$((5173 + 10 * slot)), DB $name)"
