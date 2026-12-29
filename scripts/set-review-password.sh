#!/usr/bin/env bash
# Give ONE existing parent account a password, so store reviewers can sign in (option A in
# specs/006-build-kudicubs-platform/review-access-options.md).
#
# Run it on the server, as the person who owns the review account (Hakim). It asks for the password,
# never takes it as an argument, and never prints it or the service key.
#   ./scripts/set-review-password.sh review@yourdomain.example
set -euo pipefail
email="${1:?usage: set-review-password.sh <review-account-email>}"
cd "$(dirname "$0")/../supabase/.." # repo root on the server (~/kc)
read -r -s -p "New password for $email (min 12 characters): " pw; echo
read -r -s -p "Repeat: " pw2; echo
[ "$pw" = "$pw2" ] && [ "${#pw}" -ge 12 ] || { echo "Passwords differ or are shorter than 12 characters." >&2; exit 1; }
api="${API_URL:-http://127.0.0.1:56321}"
svc="$(supabase status -o env 2>/dev/null | sed -n 's/^SERVICE_ROLE_KEY="\(.*\)"$/\1/p')"
[ -n "$svc" ] || { echo "Could not read the service key from 'supabase status'." >&2; exit 1; }
uid="$(curl -fsS "$api/auth/v1/admin/users?per_page=1000" -H "apikey: $svc" -H "Authorization: Bearer $svc" \
  | python3 -c 'import sys,json; e=sys.argv[1].lower(); print(next((u["id"] for u in json.load(sys.stdin)["users"] if (u.get("email") or "").lower()==e), ""))' "$email")"
[ -n "$uid" ] || { echo "No account with that email. Create it first by signing in once in the app with the emailed code and finishing the setup." >&2; exit 1; }
body="$(python3 -c 'import json,sys; print(json.dumps({"password": sys.argv[1]}))' "$pw")"
curl -fsS -X PUT "$api/auth/v1/admin/users/$uid" -H "apikey: $svc" -H "Authorization: Bearer $svc" \
  -H 'Content-Type: application/json' -d "$body" >/dev/null
echo "Password set for $email. Put the email and password in the App Review fields (and Play 'App access'); do not commit them."
