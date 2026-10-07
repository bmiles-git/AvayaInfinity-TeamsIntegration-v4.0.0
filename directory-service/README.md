# Avaya Infinity directory store

This folder is only the container. The setup for the whole product is the [README at the repository root](../README.md).

## Directory link

Changes are written here only when the Teams Directory element in Infinity has this custom property:

| Infinity property | Value |
|---|---|
| `storeUrl` | `https://FQDN` |

`FQDN` is the name you set in `.env`. No port and no path. Example: `https://directory.example.com`.

That property is the directory link. Corrected numbers, the public note, each agent's private note, and that agent's groups are written to `https://FQDN/api/directory`. If `storeUrl` is not set, those changes stay in the browser and never reach this store.

## Run the container

One container. Caddy requests a Let's Encrypt certificate for the name in `.env` and serves the directory on port 443. The database is SQLite on the `directory-data` volume. There is no test customer data.

1. Copy `.env.example` to `.env`.
2. Set `PUBLIC_IP` to this host, `FQDN` to the name agents will use, and `ACME_EMAIL` to an address Let's Encrypt can use for expiry notices.
3. Leave `TENANT_ID` unless this deployment uses a different Entra tenant than Infinity.
4. Create a DNS A record from `FQDN` to `PUBLIC_IP`.
5. Open TCP 80 and 443 to this host. Port 80 is only the certificate check and the redirect to 443. The directory is not published on 8080.
6. Start it:

```bash
docker compose up -d --build
```

The container will not stay up if the name does not resolve to that IP yet. When it does, `https://FQDN/health` returns `{"ok": true}`.

The service checks the Teams token already in the browser with Microsoft Graph and does not store the token. Certificates and `directory.db` both live on the `directory-data` volume.
