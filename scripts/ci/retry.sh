#!/usr/bin/env bash
# Repeats a preparation step (installs, database) after a short outage: at most 3 attempts, then fails.
# Never used for the tests: they run once.
for attempt in 1 2 3; do
  "$@" && exit 0
  echo "::warning::attempt ${attempt} of 3 failed: $*"
  if [ "$attempt" -lt 3 ]; then sleep 20; fi
done
exit 1
