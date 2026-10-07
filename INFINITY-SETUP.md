# Setting up Teams Directory in Avaya Infinity

The variable list, store settings, and element constants are in [README.md](README.md). This page is the short administrator checklist.

This is the administrator setup. Agents do not enter a server address. They sign in once inside the element.

You need two pieces:

| Piece | Where it runs |
|---|---|
| `element/teams-directory.js` | Uploaded into Infinity and shown in the agent desktop |
| `directory-service/` | Your own host. It keeps corrected numbers, the public note, each agent's private note, and that agent's groups |

Infinity already has the Entra ID and Teams integrations. This element uses that same sign-in. It does not replace those integrations.

## 1. Start the directory store

On the host that will keep the notes:

1. Copy `directory-service/.env.example` to `directory-service/.env`.
2. Set `PUBLIC_IP` to that host's public address.
3. Set `FQDN` to the name agents' browsers will use, such as `directory.example.com`.
4. Set `ACME_EMAIL` to an address Let's Encrypt can use for expiry notices.
5. Leave `TENANT_ID` as the Entra tenant already used by Infinity, unless this deployment uses a different tenant.
6. Create a DNS A record from `FQDN` to `PUBLIC_IP`.
7. Open TCP 80 and 443 to the host. Port 80 is only the certificate check and the redirect to 443.
8. From `directory-service/`, run:

```bash
docker compose up -d --build
```

The container stops if the name does not resolve to that IP yet. When it stays up, `https://FQDN/health` returns `{"ok": true}`.

Certificates and the database stay on the `directory-data` volume. A restart does not request a new certificate and does not wipe notes.

## 2. Upload the element

In Infinity Administration:

1. Create an Infinity Element and upload `element/teams-directory.js`.
2. Name it **Teams Directory**.
3. Make it an **application** element, not an interaction-only element. Agents need it when no call is active. Calls still use the active interaction when one exists.
4. Add a custom property:

| Name | Value |
|---|---|
| `storeUrl` | `https://FQDN` |

No port. No path. Example: `https://directory.example.com`.

5. Assign the element to the agents or teams who should see it. It shows in the left side of the desktop, with the other applications.

`storeUrl` is read when the element loads. Agents never type it. After you change the property, have the agent refresh the desktop.

## 3. What the agent does the first time

1. Open **Teams Directory**.
2. Allow popups for the Infinity site. Sign-in opens a Microsoft window.
3. Click **Sign in** and use the same Entra account they already use for Teams in Infinity.
4. Their department is loaded as the landing group when the directory returns one.

Presence uses the same sign-in when that account is allowed to read presence. If Microsoft refuses presence, the element says so and offers a second sign-in. That second account is saved in the browser and is only used for presence. Directory search and calls still work without it.

## 4. What is stored where

| Item | Kept in |
|---|---|
| Corrected phone numbers and the public note | Directory store. Every agent who can sign in sees them |
| Private note, groups, and the landing group | Directory store, for that Entra user only |
| A copy of the groups | The agent's browser, so the page still opens if the store is briefly down |
| Microsoft tokens | The browser only. The store checks the token and does not save it |

A renamed username still matches, because the store uses the Entra user id, not the username.

The gear at the top right downloads or restores a config file. Use that when a PC is replaced and the store is not available. Restoring does not require the same username.

## 5. Calls

Call, Transfer, Consult, and Conference use the active queue or interaction when the agent already has one. If none is selected, a **Call from** line opens so they can choose, then continue.

Numbers are dialed as E.164. A short number marked as an extension is dialed as an extension.

## 6. If sign-in opens the wrong Infinity host

The element returns the Microsoft login to:

`https://infinity.example.com/app/agent/redirect.html`

That is the redirect already used by the built-in Teams directory on this instance. On another Infinity host, change `REDIRECT_URI` at the top of `element/teams-directory.js` to that host's `/app/agent/redirect.html`, then upload the file again.

The Microsoft application id in the file is the directory app Infinity is already registered with (``). Do not create a second app unless presence is refused and you have been given a different app registration that has `Presence.Read.All`.
