#!/bin/bash
# Slow 4G in the macOS kernel (dummynet), for the test host only, so the CDN sees the slow link as it would with a
# phone: its congestion window and HTTP/2 prioritisation then work as on a real network. bench/throttle-proxy.mjs
# reads from the server at full speed (the kernel buffers what it hasn't passed on), so a CDN never sees a slow client
# and sends every file as soon as it has it.
#
# One shared line, as the throttle proxy: 1.6 Mbit/s down, 0.75 up, 150 ms round trip (75 ms each way), Lighthouse's
# "slow 4G". Only traffic to and from the test host's Cloudflare addresses (port 443, TCP and UDP); the tunnel
# (port 7844) and everything else are not touched. Other sites on the same Cloudflare addresses (www.corewebvitals.io)
# are slow on this Mac while it is on.
#
# The rules live in the anchor com.apple/fieldnote, which /etc/pf.conf already reads: no system file is changed.
# Switches itself off after 3 hours.
#
#   sudo bench/kernel-line.sh on     # then: KERNEL_LINE=1 node bench/matrix.mjs https://fieldnote.corewebvitals.io 6 slow4g
#   sudo bench/kernel-line.sh off
#   sudo bench/kernel-line.sh status
set -u
HOST="${FN_HOST:-fieldnote.corewebvitals.io}"
ANCHOR="com.apple/fieldnote"
TOKEN=/var/run/fieldnote-kernel-line.token
[ "$(id -u)" = 0 ] || { echo "run with sudo"; exit 1; }

off() {
  pfctl -a "$ANCHOR" -F all 2>/dev/null
  dnctl pipe delete 41 2>/dev/null; dnctl pipe delete 42 2>/dev/null
  [ -f "$TOKEN" ] && pfctl -X "$(cat "$TOKEN")" 2>/dev/null && rm -f "$TOKEN"
  echo "kernel line off"
}

case "${1:-}" in
  on)
    off >/dev/null
    V4=$(dig +short "$HOST" A | grep -E '^[0-9.]+$' | tr '\n' ' ')
    V6=$(dig +short "$HOST" AAAA | grep ':' | tr '\n' ' ')
    [ -n "$V4$V6" ] || { echo "no addresses for $HOST"; exit 1; }
    dnctl pipe 41 config bw 1638Kbit/s delay 75   # down: 1.6 Mbit/s (x1024, as Lighthouse and the proxy)
    dnctl pipe 42 config bw 768Kbit/s delay 75    # up: 0.75 Mbit/s
    printf 'table <fn> const { %s%s}\ndummynet in quick proto { tcp udp } from <fn> port 443 to any pipe 41\ndummynet out quick proto { tcp udp } from any to <fn> port 443 pipe 42\n' "$V4" "$V6" \
      | pfctl -a "$ANCHOR" -f - || { off; exit 1; }
    pfctl -E 2>&1 | sed -n 's/^Token : //p' > "$TOKEN"
    echo "kernel line on for $HOST: $V4$V6"
    ( sleep 10800; "$0" off >/dev/null ) </dev/null >/dev/null 2>&1 &
    ;;
  off) off ;;
  status) pfctl -a "$ANCHOR" -s dummynet 2>/dev/null; dnctl list 2>/dev/null | grep -E '^0004[12]' ;;
  *) echo "usage: sudo $0 on|off|status"; exit 1 ;;
esac
