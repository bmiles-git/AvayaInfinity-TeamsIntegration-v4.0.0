# Avaya Infinity Teams Directory

**Version 4.0.0**

Custom element for the Avaya Infinity agent desktop. Agents search the Microsoft Teams directory, see presence, and place, transfer, consult, or conference calls from the element. A container you run stores corrected numbers, the public note, each agent’s private note, and that agent’s groups.

Infinity already has the Entra ID and Teams integrations. This element uses that same sign-in. It does not replace those integrations.

Use of this software requires acceptance of the [End User License Agreement](EULA.md). Copyright © 2026 Bryan J. Miles. All rights reserved. Copying or redistribution requires prior written consent.

| Piece | Where it runs |
|---|---|
| `element/teams-directory.js` | Upload this file in Infinity Administration. It is shown in the agent desktop. |
| `directory-service/` | Your own host. One container. HTTPS on port 443. SQLite on a volume. |

Agents do not type a server address.

## Required Infinity custom properties

Set these as custom properties on the Teams Directory element in Infinity Administration when you want to override discovery. The element reads them at runtime. There are no hardcoded tenant, client, or redirect values in the source.

If the properties are not set, the element first looks for them in the existing browser session. If they are still missing, sign-in proceeds normally and the values are learned from the Microsoft login itself (the authorize URL and the token that is returned). Explicit Infinity properties always take precedence over anything discovered.

| Property | Required | Example / Notes |
|---|---|---|
| `clientId` | Recommended | Application (client) ID of the Entra app registration used for directory access. Discovered from an existing token or session when omitted. |
| `tenantId` | Recommended | Directory (tenant) ID of your Entra tenant. Discovered from an existing token or the authorize URL when omitted. |
| `redirectUri` | Recommended | Must match a redirect URI registered on the Entra app. Typically the Infinity host’s `/app/agent/redirect.html`. Inferred from the current page when omitted. |
| `storeUrl` | Recommended | `https://FQDN` of the directory store (no port, no path). If empty, notes stay in the browser only. |

Aliases also accepted: `client-id`, `tenant-id`, `redirect-uri`, `store-url`, `apiEndpoint`, `directoryStore`.

After changing any property, agents must refresh the desktop.

## Directory link

`storeUrl` is the variable that writes changes to the directory.

Corrected numbers, the public note, each agent’s private note, and that agent’s groups are written to `https://FQDN/api/directory`. If `storeUrl` is empty, those changes stay in the agent’s browser and never reach the directory.

## 1. Start the directory store

On the host that will keep the notes:

1. Copy `directory-service/.env.example` to `directory-service/.env`.
2. Set the variables in the table below.
3. Create a DNS A record from `FQDN` to `PUBLIC_IP`.
4. Open TCP 80 and TCP 443 to that host. Port 80 is only the certificate check and the redirect to 443. The directory is not published on 8080.
5. From `directory-service/`, run:

```bash
docker compose up -d --build
```

The container exits if `FQDN` does not resolve to `PUBLIC_IP` yet. When it stays up, `https://FQDN/health` returns `{"ok": true}`.

Certificates and `directory.db` stay on the `directory-data` volume. A restart does not request a new certificate and does not wipe notes.

### Store variables (`directory-service/.env`)

| Variable | Required | What to set |
|---|---|---|
| `PUBLIC_IP` | Yes | Public IPv4 address of the host. The container checks that `FQDN` resolves to this address before it stays up. |
| `FQDN` | Yes | DNS name agents’ browsers will use, such as `directory.example.com`. No `https://` and no path. This is the host you put in `storeUrl`. |
| `ACME_EMAIL` | Yes | Address Let’s Encrypt uses for certificate expiry notices. |
| `TENANT_ID` | Yes | Same Entra tenant ID you set as the `tenantId` Infinity property. The store rejects tokens from any other tenant. |
| `LOG_LEVEL` | No | Passed into the container. Default `info`. |

`DATA_DIR` is set by the container to `/app/data`. That folder on the volume holds `directory.db`. Do not put `DATA_DIR` in `.env`.

The store checks the agent’s existing Teams token with `GET https://graph.microsoft.com/v1.0/me`. It does not store the token. Notes are keyed by the Entra object id, so a renamed username still matches.

## 2. Upload the element

In Infinity Administration:

1. Create an Infinity Element and upload `element/teams-directory.js`.
2. Name it **Teams Directory**. Element id `teams-directory`.
3. Make it an **application** element, not an interaction-only element. Agents need it when no call is active. An active call is still used when one exists.
4. Add the custom properties from the table above (`clientId`, `tenantId`, `redirectUri`, and optionally `storeUrl`).
5. Assign the element to the agents or teams who should see it. It shows on the left side of the desktop, with the other applications.

## 3. First time an agent opens it

1. Open **Teams Directory**. The license is not shown at startup. It is under Settings, then License.
2. Allow popups for the Infinity site. Sign-in opens a Microsoft window.
3. Click **Sign in** and use the same Entra account they already use for Teams in Infinity.
4. Their department is loaded as the landing group when the directory returns one.

Presence uses that same sign-in when the account is allowed to read presence. If Microsoft refuses presence, the element says so and offers a second sign-in. That second account is saved in the browser and is only used for presence. Directory search and calls still work without it.

## 4. What is stored where

| Item | Kept in |
|---|---|
| Corrected phone numbers and the public note | Directory store, when `storeUrl` is set. Every agent who can sign in sees them. |
| Private note, groups, and the landing group | Directory store, for that Entra user only, when `storeUrl` is set. A copy of the groups stays in the browser so the page still opens if the store is briefly down. |
| License | Settings, under **License**. It does not block the directory. |
| Microsoft tokens | The browser only. The store checks the token and does not save it. |
| Config download | A file the agent saves from the gear menu. Use it when a PC is replaced and the store is not available. Restore does not require the same username. |

The gear at the top right downloads or restores that config file.

## 5. Calls

Call, Transfer, Consult, and Conference use the active queue or interaction when the agent already has one. If none is selected, a **Call from** line opens so they can choose, then continue.

Transfer and Conference put the first caller on hold and dial the second person. **Complete transfer**, **Complete conference**, and **Cancel consult** appear on the call bar.

Numbers are dialed as E.164. A short number marked as an extension is dialed as an extension.

Wrap-up opens when Infinity says the call is in wrap-up, or after **End call** succeeds. A completed transfer leaves the call bar. A conference stays on the call until Infinity says that interaction ended.

## Diagrams

Authentication and data flow:

![Authentication and data flow](docs/auth-flow.jpg)

High-level architecture:

![Architecture](docs/architecture.jpg)
