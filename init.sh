#!/usr/bin/env bash
set -u

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

warn() {
  printf 'WARN: %s\n' "$1"
}

run_step() {
  local label="$1"
  local command="$2"

  printf '==> %s: %s\n' "$label" "$command"
  if ! bash -lc "$command"; then
    printf 'FAIL: %s\n' "$label"
    return 1
  fi
}

if ! command -v python3 >/dev/null 2>&1; then
  echo "FAIL: python3 is required to run scripts/validate_harness.py"
  exit 1
fi

run_step "validate_harness" "python3 scripts/validate_harness.py" || exit 1

if ! command -v python3 >/dev/null 2>&1; then
  echo "FAIL: python3 disappeared unexpectedly"
  exit 1
fi

while IFS= read -r line; do
  kind="${line%%|*}"
  payload="${line#*|}"

  case "$kind" in
    WARN)
      warn "$payload"
      ;;
    RUN)
      label="${payload%%|*}"
      command="${payload#*|}"
      run_step "$label" "$command" || exit 1
      ;;
    *)
      echo "FAIL: unknown validator directive: $line"
      exit 1
      ;;
  esac
done < <(python3 scripts/validate_harness.py --emit-commands)

echo "OK: init.sh completed successfully"
