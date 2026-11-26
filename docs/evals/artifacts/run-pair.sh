#!/bin/sh
# Run from the private repository; both input revisions are immutable reads.
set -eu
export LC_ALL=C
if [ "$#" -ne 1 ]; then echo "Usage: $0 NEW_OUTPUT_DIRECTORY" >&2; exit 2; fi
mkdir "$1"
out=$(cd "$1" && pwd)
repo=$(git rev-parse --show-toplevel)
harness=$(cd "$(dirname "$0")" && pwd)
scratch=$(mktemp -d /tmp/divein-eval.XXXXXX)
trap 'rm -rf "$scratch"' EXIT
flutter --version > "$out/environment.txt"
uname -sm >> "$out/environment.txt"
check() {
  label=$1
  shift
  code=0
  "$@" > "$out/$label.txt" 2>&1 || code=$?
  printf '%s %s\n' "$label" "$code" >> "$out/exit-codes.txt"
}
for variant in baseline refactor; do
  ref=backup1126
  if [ "$variant" = refactor ]; then ref=refactor/1126; fi
  src="$scratch/$variant"
  mkdir "$src"
  git -C "$repo" rev-parse "$ref" >> "$out/revisions.txt"
  git -C "$repo" archive "$ref" > "$scratch/source.tar"
  tar -xf "$scratch/source.tar" -C "$src"
  (
    cd "$src"
    flutter pub get --offline --enforce-lockfile > "$out/$variant-packages.txt" 2>&1
    check "$variant-suite" flutter test --no-pub --concurrency=1 --reporter expanded
    check "$variant-analyze" flutter analyze --no-pub lib/ test/
    check "$variant-home" "$harness/run-home-probe.sh" .
  )
done
digest=$(shasum -a 256 "$harness/home_probe.dart")
printf '%s\n' "${digest%% *}" > "$out/probe.sha256"
# Keep the expected baseline failures observable, but fail if the refactor regresses.
awk '$1 ~ /^refactor-/ && $2 != 0 { exit 1 }' "$out/exit-codes.txt"
