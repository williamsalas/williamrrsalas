#!/bin/bash
# Runs every check for this repo. Exits with 1 if any of them fails.
# Used by CI and by the Stop hook, so it has to work from a fresh clone.
set -u
cd "$(dirname "$0")/.." || exit 1
export CI=true NO_COLOR=1 PYTHONDONTWRITEBYTECODE=1

for tool in node npm python3; do
  command -v "$tool" > /dev/null || { echo "$tool is not installed"; exit 1; }
done

# Reinstall only when the lockfile changed since the last install
stamp=node_modules/.check-lock
if ! cmp -s package-lock.json "$stamp"; then
  npm ci --no-audit --no-fund || { echo "npm ci failed"; exit 1; }
  cp package-lock.json "$stamp" || exit 1
fi

logs=$(mktemp -d) || exit 1
trap 'rm -rf "$logs"' EXIT

# The checks don't depend on each other, so they run at the same time
names=() pids=()
start() {
  local name=$1
  shift
  "$@" > "$logs/$name" 2>&1 &
  names+=("$name") pids+=("$!")
}
start lint npm run lint
start test npm test
start python python3 -m unittest discover -s tools -p "test_*.py"
start build npm run build

failed=()
for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then
    echo "ok   ${names[$i]}"
  else
    echo "FAIL ${names[$i]}"
    failed+=("${names[$i]}")
  fi
done

[ "${#failed[@]}" -eq 0 ] && exit 0

# The Stop hook only shows the end of this output, so keep each log short
for name in "${failed[@]}"; do
  echo "--- $name"
  tail -n $((72 / ${#failed[@]})) "$logs/$name"
done
echo "Failed: ${failed[*]}"
exit 1
