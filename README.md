# Avaya Infinity Teams Directory

Setup for this repository. This file is on the `main` branch, in the root, next to the `element` and `directory-service` folders. Open the repository home page and this text is shown under the file list.

Teams Directory is a custom element for the Avaya Infinity agent desktop. Agents search the Teams directory, see presence, and place, transfer, consult, and conference calls from the element. A container you run stores corrected numbers, the public note, each agent's private note, and that agent's groups.

Infinity already has the Entra ID and Teams integrations. This element uses that same sign-in. It does not replace those integrations.

Use of this software requires acceptance of the [End User License Agreement](EULA.md). Copyright © 2026 Bryan J. Miles. All rights reserved. Copying or redistribution requires prior written consent.

| Piece | Where it runs |
|---|---|
| `element/teams-directory.js` | Upload this file in Infinity Administration. It is shown in the agent desktop. |
| `directory-service/` | Your own host. One container. HTTPS on port 443. SQLite on a volume. |

Agents do not type a server address.

## Directory link

This is the variable that writes changes to the directory. Set it as a custom property on the Teams Directory element in Infinity Administration.

| Infinity property | Value |
|---|---|
| `storeUrl` | `https://FQDN` |

`FQDN` is the name you set in `directory-service/.env`. No port. No path. Example: `https://directory.example.com`.

Corrected numbers, the public note, each agent's private note, and that agent's groups are written to `https://FQDN/api/directory`. If `storeUrl` is empty, those changes stay in the agent's browser and never reach the directory.

The element also accepts the same value under `store-url`, `apiEndpoint`, `api-endpoint`, `directoryStore`, or `directory-store`. Use `storeUrl`.

`storeUrl` is read when the element loads. After you change it, the agent refreshes the desktop.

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
| `FQDN` | Yes | DNS name agents' browsers will use, such as `directory.example.com`. No `https://` and no path. This is the host you put in `storeUrl`. |
| `ACME_EMAIL` | Yes | Address Let's Encrypt uses for certificate expiry notices. |
| `TENANT_ID` | No | Entra tenant id. Default is the tenant already used by this Infinity instance, ``. Change it only when this deployment uses a different tenant. The store rejects a token from another tenant. |
| `LOG_LEVEL` | No | Passed into the container. Default `info`. The service does not read it. Leave it. |

`DATA_DIR` is set by the container to `/app/data`. That folder on the volume holds `directory.db`. Do not put `DATA_DIR` in `.env`.

The store checks the agent's existing Teams token with `GET https://graph.microsoft.com/v1.0/me`. It does not store the token. Notes are keyed by the Entra object id, so a renamed username still matches.

## 2. Upload the element

In Infinity Administration:

1. Create an Infinity Element and upload `element/teams-directory.js`.
2. Name it **Teams Directory**. Element id `teams-directory`.
3. Make it an **application** element, not an interaction-only element. Agents need it when no call is active. An active call is still used when one exists.
4. Add the custom property `storeUrl` from the table at the top of this file.
5. Assign the element to the agents or teams who should see it. It shows on the left side of the desktop, with the other applications.

### Values inside `element/teams-directory.js`

Change these only when the element is moved to a different Infinity host or a different Entra tenant. Then upload the file again. Do not put the directory link in this file. The directory link is the Infinity property `storeUrl`.

| Constant | Current value | When to change it |
|---|---|---|
| `CLIENT_ID` | `` | Leave this. It is the directory application Infinity is already registered with. Do not create a second app unless presence is refused and you were given a different registration that has `Presence.Read.All`. |
| `TENANT_ID` | `` | Change it to match `TENANT_ID` in `.env` if this deployment uses another tenant. |
| `REDIRECT_URI` | `https://infinity.example.com/app/agent/redirect.html` | This is the redirect already used by the built-in Teams directory on this instance. On another Infinity host, set it to that host's `/app/agent/redirect.html`. |
| `SCOPES` | `User.Read`, `User.ReadBasic.All`, `Directory.Read.All`, `openid`, `profile`, `offline_access` | Leave these. They are the directory sign-in. |
| `PRESENCE_SCOPES` | `User.Read`, `Presence.Read`, `Presence.Read.All`, `offline_access` | Leave these. They are used only for the optional presence sign-in. |
| `MAX` | `100` | Maximum contacts loaded for a search or a group. Leave it unless you have a reason to show fewer. |

`AUTHORITY` is built from `TENANT_ID`. Do not edit it separately.

## 3. First time an agent opens it

1. Open **Teams Directory**.
2. Accept the license. That acceptance is stored in a cookie named `teams-directory-eula` for one year in that browser. It is not asked again unless the cookie is cleared or the license text changes.
3. Allow popups for the Infinity site. Sign-in opens a Microsoft window.
4. Click **Sign in** and use the same Entra account they already use for Teams in Infinity.
5. Their department is loaded as the landing group when the directory returns one.

Presence uses that same sign-in when the account is allowed to read presence. If Microsoft refuses presence, the element says so and offers a second sign-in. That second account is saved in the browser and is only used for presence. Directory search and calls still work without it.

## 4. What is stored where

| Item | Kept in |
|---|---|
| Corrected phone numbers and the public note | Directory store, when `storeUrl` is set. Every agent who can sign in sees them. |
| Private note, groups, and the landing group | Directory store, for that Entra user only, when `storeUrl` is set. A copy of the groups stays in the browser so the page still opens if the store is briefly down. |
| License acceptance | Cookie `teams-directory-eula` for one year, plus a copy in the browser database. |
| Microsoft tokens | The browser only. The store checks the token and does not save it. |
| Config download | A file the agent saves from the gear menu. Use it when a PC is replaced and the store is not available. Restore does not require the same username. |

The gear at the top right downloads or restores that config file.

## 5. Calls

Call, Transfer, Consult, and Conference use the active queue or interaction when the agent already has one. If none is selected, a **Call from** line opens so they can choose, then continue.

Transfer and Conference put the first caller on hold and dial the second person. **Complete transfer**, **Complete conference**, and **Cancel consult** appear on the call bar.

Numbers are dialed as E.164. A short number marked as an extension is dialed as an extension.

Wrap-up opens when Infinity says the call is in wrap-up, or after **End call** succeeds. A completed transfer leaves the call bar. A conference stays on the call until Infinity says that interaction ended.
