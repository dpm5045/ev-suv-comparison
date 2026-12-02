#!/usr/bin/env bash
# Usage: backup-gate.sh <workflow file> <cron that fired, or empty> [title text]
#
# Prints "run" or "skip". The weekly refresh workflows are scheduled on
# Monday and again on Tuesday as a backup (GitHub's cron is best effort). A
# Tuesday backup skips when a run since Monday (UTC) already succeeded
# (ran-since.sh); anything else (Monday's run, a manual run) always runs.
#
# The backup is recognised by the cron's weekday field (' * * 2'), not by
# today's date: GitHub can start the backup a day late, and matching only the
# weekday keeps this working if the trigger is retimed.
# [title text] is passed to ran-since.sh (the data agent counts only "(inbox)" runs).
# Needs GH_TOKEN with actions: read.
set -euo pipefail
workflow="$1" cron="${2:-}" title="${3:-}"
case "$cron" in
  *' * * 2')
    if [ "$(bash "$(dirname "$0")/ran-since.sh" "$workflow" monday "$title")" = yes ]; then echo skip; exit 0; fi ;;
esac
echo run
