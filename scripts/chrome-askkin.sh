#!/bin/bash
# Launches a separate Chrome instance whose whole data dir (profile, cache, Gemini Nano model)
# lives on the external SSD, keeping the internal disk free. Clean profile = no personal data in the demo video.
DIR="${ASKKIN_CHROME_DIR:-/Volumes/Seagate/ChromeAskKin}"
[ -d /Volumes/Seagate ] || { echo "Seagate SSD not mounted"; exit 1; }
mkdir -p "$DIR"
open -na "Google Chrome" --args --user-data-dir="$DIR" --no-first-run --no-default-browser-check "$@"
