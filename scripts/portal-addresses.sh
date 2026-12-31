#!/bin/sh
# The portal's addresses in a real build, three ways:
#   1. a build without the portal's switches: the addresses are not there, whatever is set at run time;
#   2. a build with them, run without the server's settings: "unavailable";
#   3. the same build with made-up settings: the first checks, as far as a stranger gets.
# It also checks that nothing of the server's code is in a script a browser loads.
# No database, no account, no network: the address below is made up and nothing gets past the tag.
# Two builds: locally, run it through the heavy-run line. It replaces .next.
set -u
PORT="${PORTAL_CHECK_PORT:-3131}"
ADDRESS='postgresql://portal:npg_madeUpForTests01@db.example.test/portal'
KEY='a made-up passphrase of forty characters!'
failed=0

serve() { # serve <mode> <settings...>
    mode="$1"; shift
    # A site left running from before would answer in place of this one, with another build's code.
    if curl -s -o /dev/null "http://localhost:$PORT/api/portal/session"; then
        echo "something already answers on port $PORT: nothing was asked of this build"; failed=1; return
    fi
    # Next itself, not through npx: the process that is stopped below is then the site, not a parent of it.
    env -u NEXT_PUBLIC_PORTAL -u NEXT_PUBLIC_PORTAL_SIGN_IN -u PORTAL_ADDRESSES -u PORTAL_DATABASE_URL -u PORTAL_OWNER_KEY -u PORTAL_HOST "$@" ./node_modules/.bin/next start -p "$PORT" > /dev/null 2>&1 &
    server=$!
    tries=0
    until curl -s -o /dev/null "http://localhost:$PORT/api/portal/session"; do
        tries=$((tries + 1)); [ "$tries" -gt 60 ] && break; sleep 1
    done
    node scripts/check-portal-addresses.mjs "$PORT" "$mode" || failed=1
    kill "$server" 2> /dev/null; wait "$server" 2> /dev/null
    tries=0
    while curl -s -o /dev/null "http://localhost:$PORT/api/portal/session"; do
        tries=$((tries + 1))
        [ "$tries" -gt 20 ] && { echo "the site on port $PORT did not stop: what follows would ask the wrong build"; exit 1; }
        sleep 1
    done
}

# Words that only the server's code holds: its tags and settings, its tables, its cookie, the driver's header.
SERVER_WORDS='portal-code-v1|portal-session-v1|tags-v1|PORTAL_DATABASE_URL|PORTAL_OWNER_KEY|portal_session|portal_company|__Host-xyian-portal|Neon-Connection-String'

browser_scripts() { # nothing of the server's code may be in a script a browser loads
    # They are in the server's part of the build, or this check could not fail. Each kind is looked for apart.
    for word in portal-code-v1 portal_session __Host-xyian-portal Neon-Connection-String; do
        grep -rlF -e "$word" .next/server > /dev/null || { echo "\"$word\" is not in this build's server code: the check below proves less than it says"; failed=1; }
    done
    # And there are browser scripts to look through: a missing folder must not read as "nothing found".
    [ -n "$(find .next/static -name '*.js' 2> /dev/null | head -1)" ] || { echo "this build has no browser scripts to look through"; failed=1; return; }
    if grep -rlE -e "$SERVER_WORDS" .next/static; then
        echo "the server's code is in a script a browser loads (files above)"; failed=1
    else
        echo "browser scripts: nothing of the server's code"
    fi
}

LOG="$(mktemp)"
echo "== 1. a build without the switches"
env -u NEXT_PUBLIC_PORTAL -u NEXT_PUBLIC_PORTAL_SIGN_IN -u PORTAL_ADDRESSES npx next build > "$LOG" 2>&1 || { echo "the build failed"; tail -40 "$LOG"; exit 1; }
serve absent NEXT_PUBLIC_PORTAL=on NEXT_PUBLIC_PORTAL_SIGN_IN=codes PORTAL_ADDRESSES=on PORTAL_HOST="localhost:$PORT" PORTAL_DATABASE_URL="$ADDRESS" PORTAL_OWNER_KEY="$KEY"
browser_scripts

echo "== 2. a build with the switches, run without the server's settings"
env -u PORTAL_ADDRESSES NEXT_PUBLIC_PORTAL=on NEXT_PUBLIC_PORTAL_SIGN_IN=codes npx next build > "$LOG" 2>&1 || { echo "the build failed"; tail -40 "$LOG"; exit 1; }
serve unset PORTAL_HOST="localhost:$PORT"

echo "== 3. the same build with made-up settings"
serve on PORTAL_HOST="localhost:$PORT" PORTAL_DATABASE_URL="$ADDRESS" PORTAL_OWNER_KEY="$KEY"
browser_scripts

exit "$failed"
