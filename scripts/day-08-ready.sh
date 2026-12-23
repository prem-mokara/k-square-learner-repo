#!/usr/bin/env bash
# Day 8 setup check. Run it in Cloud Shell:  bash ~/fde/scripts/day-08-ready.sh
# It installs nothing. It starts the Day 8 systems for a moment, asks each one a question, then stops them.
# Safe to run again.
set -uo pipefail

DAY="$(cd "$(dirname "$0")/.." && pwd)/days/day-08"

echo "1/3 Checking the Day 8 files..."
for f in task.md it-guide.md pull_claim.py check_limit.py start-systems.sh systems-map.md mismatches.md \
  message-to-it.md report-template.md systems/claimdesk.py systems/customerhub.py systems/policymaster.py \
  systems/data/claims.json systems/data/customers.json systems/data/policies.json \
  finance-drop/premiums_paid_2026-12-22.csv; do
  [ -f "$DAY/$f" ] || { echo "Day 8 file missing: $f. Do Step 2 of the setup guide again, then run this again."; exit 1; }
done

echo "2/3 Starting the three systems..."
bash "$DAY/start-systems.sh" > /dev/null || { echo "The systems did not start. Post this message in the cohort channel."; exit 1; }

echo "3/3 Pulling one claim from all four systems (takes a few seconds)..."
OUT="$(cd "$DAY" && python3 pull_claim.py C-1201)"
bash "$DAY/start-systems.sh" stop > /dev/null
echo "$OUT" | grep -q "Priya Nair" || { echo "Something is wrong: the claim did not come back. Post this message in the cohort channel."; exit 1; }

echo "Day 8 ready: all four systems answered."
