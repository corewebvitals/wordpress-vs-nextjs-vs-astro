#!/usr/bin/env bash
# Puts 127.0.0.1:8100 on the public internet with Tailscale Funnel (port 8443 of this machine's ts.net name).
#   bin/funnel.sh       on
#   bin/funnel.sh off
TS=$(command -v tailscale || echo /Applications/Tailscale.app/Contents/MacOS/Tailscale)
if [ "${1:-}" = "off" ]; then "$TS" funnel --https=8443 off; else "$TS" funnel --bg --https=8443 http://127.0.0.1:8100; fi
"$TS" funnel status
