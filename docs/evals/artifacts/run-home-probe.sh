#!/bin/sh
# Run with a disposable, extracted checkout as the first argument.
set -eu
probe=$(cd "$(dirname "$0")" && pwd)/home_probe.dart
cd "$1"
target=test/divein_eval_home_test.dart
if [ -e "$target" ]; then
  echo "Probe target already exists" >&2
  exit 2
fi
cp "$probe" "$target"
trap 'rm -f "$target"' EXIT
flutter test --no-pub --reporter expanded "$target"
