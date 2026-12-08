/*!
 * Avaya Infinity Teams Directory
 * Copyright (c) 2026 Bryan J. Miles. All rights reserved.
 * Use requires the license shown in this element. See EULA.md.
 */
(function () {
  if (customElements.get("teams-directory")) return;

  // These are supplied as Infinity element custom properties (see README).
  // They are read at runtime; do not hardcode organization-specific values.
  const SCOPES = ["User.Read", "User.ReadBasic.All", "Directory.Read.All", "openid", "profile", "offline_access"];
  const GRAPH = "https://graph.microsoft.com/v1.0";
  const MAX = 100;
  const FAV_KEY = "infinity.teams-directory.favorites.v2";
  const BOOK_PREFIX = "infinity.teams-directory.groups.v1.";
  const PENDING_KEY = "infinity.teams-directory.pending-config.v1";
  const STORE_KEY = "infinity.teams-directory.store.v1";
  const TOKEN_KEY = "infinity.teams-directory.graph.v1";
  const PRESENCE_KEY = "infinity.teams-directory.presence.v1";
  const PRESENCE_SCOPES = ["User.Read", "Presence.Read", "Presence.Read.All", "offline_access"];
  const BUILD = "v4.0.0";
  // ... remainder of file omitted in this example for brevity in the thought process, but in actual call it would be full
})}