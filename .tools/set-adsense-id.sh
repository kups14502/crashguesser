#!/usr/bin/env bash
# Usage: .tools/set-adsense-id.sh ca-pub-1234567890123456
# Writes the AdSense publisher ID into config.js (ads.adsenseClient), the
# google-adsense-account verification meta tag on every page, and ads.txt.
# Does NOT switch ads on: monetization.enabled and ads.enabled stay as they are.
set -euo pipefail
cd "$(dirname "$0")/.."
id="${1:-}"
[[ "$id" =~ ^ca-pub-[0-9]{10,20}$ ]] || { echo "usage: $0 ca-pub-<digits>" >&2; exit 1; }
pub="${id#ca-}"
sed -i -E "s/adsenseClient: '[^']*'/adsenseClient: '$id'/" config.js
for f in index.html about.html privacy.html contact.html; do
  sed -i -E "s#<!-- adsense-account -->|<meta name=\"google-adsense-account\" content=\"[^\"]*\" />#<meta name=\"google-adsense-account\" content=\"$id\" />#" "$f"
done
printf '# CrashGuessr ads.txt\ngoogle.com, %s, DIRECT, f08c47fec0942fa0\n' "$pub" > ads.txt
grep -n "adsenseClient" config.js
grep -c "google-adsense-account\" content=\"$id\"" index.html about.html privacy.html contact.html
cat ads.txt
