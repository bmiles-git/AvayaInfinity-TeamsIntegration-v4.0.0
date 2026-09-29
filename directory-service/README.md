# Avaya Infinity directory store

One container. Caddy requests a Let's Encrypt certificate for the name in `.env` and serves the directory on port 443. The database is SQLite on the `directory-data` volume. There is no test customer data.

1. Copy `.env.example` to `.env`.
2. Set `PUBLIC_IP` to this host, `FQDN` to the name agents will use, and `ACME_EMAIL` to an address Let's Encrypt can use for expiry notices.
3. Create a DNS A record from `FQDN` to `PUBLIC_IP`.
4. Open TCP 80 and 443 to this host. Port 80 is only the certificate check and the redirect to 443. The directory is not published on 8080.
5. Start it:

```bash
docker compose up -d --build
```

The container will not stay up if the name does not resolve to that IP yet.

In Infinity Administration, add a custom property on the Teams Directory element. Name it `storeUrl` and set the value to `https://FQDN` with no port and no path. Agents do not enter this. The element calls `/api/directory`.

The service checks the Teams token already in the browser with Microsoft Graph and does not store the token. Certificates and `directory.db` both live on the `directory-data` volume.
