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
