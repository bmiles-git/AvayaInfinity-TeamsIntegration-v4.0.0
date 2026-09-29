#!/bin/sh
set -eu

if [ "$(id -u)" = "0" ]; then
  mkdir -p /app/data/caddy
  chown -R diruser:diruser /app/data
  exec runuser -u diruser -- "$0"
fi

: "${FQDN:?Set FQDN in .env}"
: "${PUBLIC_IP:?Set PUBLIC_IP in .env}"
: "${ACME_EMAIL:?Set ACME_EMAIL in .env}"

resolved=$(getent ahostsv4 "$FQDN" 2>/dev/null | awk '{print $1}' | sort -u || true)
if ! printf '%s\n' "$resolved" | grep -qx "$PUBLIC_IP"; then
  echo "DNS for ${FQDN} does not point at ${PUBLIC_IP}."
  echo "Create an A record for ${FQDN} to ${PUBLIC_IP}, wait for it to resolve, then start again."
  if [ -n "$resolved" ]; then
    echo "It currently resolves to: $(printf '%s' "$resolved" | tr '\n' ' ')"
  fi
  exit 1
fi

export XDG_DATA_HOME=/app/data/caddy
export XDG_CONFIG_HOME=/app/data/caddy/config
mkdir -p "$XDG_DATA_HOME" "$XDG_CONFIG_HOME"

cat > /app/data/Caddyfile <<'EOF'
{
	email {$ACME_EMAIL}
}
{$FQDN} {
	reverse_proxy 127.0.0.1:8080
}
EOF

python -m uvicorn app.main:app --host 127.0.0.1 --port 8080 &
exec caddy run --config /app/data/Caddyfile --adapter caddyfile
