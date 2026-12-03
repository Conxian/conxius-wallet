#!/usr/bin/env bash
# Run ./gradlew, retrying only transient dependency/plugin resolution failures.
#
# The Kotlin/Compose Gradle plugins are resolved from Maven Central and the Gradle
# Plugin Portal on every cold build. Those lookups occasionally fail with a 5xx or a
# timeout, which fails the whole Android job for an infrastructure reason (see #1207).
# Retrying those is safe because resolution is idempotent; every other failure is
# reported immediately so a real regression is never masked.
#
# Usage (from the `android` directory, where gradlew lives):
#   ../scripts/ci/gradle_with_retry.sh :app:lintRelease --no-daemon

set -uo pipefail

MAX_ATTEMPTS="${GRADLE_MAX_ATTEMPTS:-3}"
RETRY_DELAY_SECONDS="${GRADLE_RETRY_DELAY_SECONDS:-20}"

# Only these mean "the network or a repository let us down", never "our build is wrong".
TRANSIENT_PATTERN='could not resolve plugin artifact|could not resolve all (files|dependencies)|could not GET|could not HEAD|could not download|read timed out|connect timed out|connection reset|connection refused|temporary failure in name resolution|received status code 5[0-9][0-9]|server returned HTTP response code: 5[0-9][0-9]'

attempt=1
while true; do
  log_file="$(mktemp)"

  ./gradlew "$@" 2>&1 | tee "$log_file"
  status="${PIPESTATUS[0]}"

  if [ "$status" -eq 0 ]; then
    rm -f "$log_file"
    exit 0
  fi

  if [ "$attempt" -ge "$MAX_ATTEMPTS" ]; then
    echo "::error::gradlew exited ${status} after ${attempt} attempt(s); giving up."
    rm -f "$log_file"
    exit "$status"
  fi

  if ! grep -qiE "$TRANSIENT_PATTERN" "$log_file"; then
    echo "::error::gradlew exited ${status} with a non-transient error; not retrying."
    rm -f "$log_file"
    exit "$status"
  fi

  echo "::warning::Transient dependency/plugin resolution failure (attempt ${attempt}/${MAX_ATTEMPTS}); retrying in ${RETRY_DELAY_SECONDS}s."
  rm -f "$log_file"
  attempt=$((attempt + 1))
  sleep "$RETRY_DELAY_SECONDS"
done
