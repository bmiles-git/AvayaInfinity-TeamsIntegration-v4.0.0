# Avaya Infinity Teams Integration 3.0.0

Teams Directory element for the Avaya Infinity desktop, and the container that stores shared number corrections, public notes, private notes, and each agent's groups.

| Path | What it is |
|---|---|
| `element/teams-directory.js` | Upload this file in Infinity Administration. Name the element Teams Directory. Element id `teams-directory`. |
| `directory-service/` | One container. Let's Encrypt on port 443, SQLite on a volume. See its README. |

On the element, add a custom property named `storeUrl`. Set it to `https://` plus the directory name, with no port and no path. Agents do not enter the address.
