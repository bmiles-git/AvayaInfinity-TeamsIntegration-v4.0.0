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
  const BUILD_ID = "82bf665c400494f86281bdff76467654548c15c507e406fbba327d78282eed8f";
  const EULA_TEXT = [
    "END USER LICENSE AGREEMENT",
    "Avaya Infinity Teams Directory",
    "Copyright © 2026 Bryan J. Miles. All rights reserved.",
    "",
    "This software, including the Teams Directory element, the directory store, and the accompanying documentation (the \"Software\"), is owned by Bryan J. Miles.",
    "",
    "1. License. If you accept this agreement, you receive a limited, non-exclusive, non-transferable license to use the Software inside your own Avaya Infinity deployment for your organization's internal contact-center operations.",
    "",
    "2. Consent required. You may not copy, reproduce, publish, distribute, sublicense, sell, rent, lease, or otherwise make the Software available to any other person or organization. You may not modify it or create derivative works from it. Any of those acts requires the prior written consent of Bryan J. Miles.",
    "",
    "3. No transfer of ownership. This license does not sell or transfer the Software. Copyright and all other rights stay with Bryan J. Miles.",
    "",
    "4. The license is available from Settings in this element. Use of the Software is subject to this agreement.",
    "",
    "5. Termination. This license ends if you breach it. You must then stop using the Software and delete the copies you hold.",
    "",
    "6. No warranty. The Software is provided as is, without warranty of any kind. To the extent the law allows, Bryan J. Miles is not liable for lost calls, lost data, or other damages arising from its use.",
    "",
    "7. Governing law. This agreement is governed by the laws of the State of Washington, USA."
  ].join("\n");
  const STARTUP = [];
  let PREVIOUS_LOG = "";
  try {
    PREVIOUS_LOG = (sessionStorage.getItem("teams-directory-startup") || "").split("\n").slice(-80).join("\n");
  } catch { /* ignore */ }
  function startup(message) {
    const line = new Date().toISOString() + " " + String(message || "");
    STARTUP.push(line);
    if (STARTUP.length > 200) STARTUP.shift();
    try {
      const body = [PREVIOUS_LOG, STARTUP.join("\n")].filter(Boolean).join("\n");
      sessionStorage.setItem("teams-directory-startup", body.split("\n").slice(-200).join("\n"));
    } catch { /* ignore */ }
  }
  startup("Script loaded");
  startup("build " + BUILD + "." + BUILD_ID);
  window.addEventListener("error", (event) => {
    startup("Error: " + (event && event.message ? event.message : "unknown") + (event && event.filename ? " at " + event.filename + ":" + event.lineno : ""));
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event && event.reason;
    startup("Unhandled: " + (reason && reason.stack ? reason.stack : (reason && reason.message) || reason || "unknown"));
  });

  const DEMO = [
    card("avery-lang", "Avery Lang", "avery.lang@northline.example", "Director of Customer Care", "Care", "Portland", ["+15035550110"], "Available"),
    card("jordan-hale", "Jordan Hale", "jordan.hale@northline.example", "Voice Specialist", "Care", "Portland", ["+15035550118"], "Busy"),
    card("priya-shah", "Priya Shah", "priya.shah@northline.example", "Workforce Lead", "Care", "Austin", ["+15125550121"], "Away"),
    card("mina-cho", "Mina Cho", "mina.cho@northline.example", "Account Executive", "Sales", "Seattle", ["+12065550140"], "Available")
  ];

  function card(id, displayName, mail, title, department, office, phones, availability) {
    return { id: id, displayName: displayName, mail: mail, userPrincipalName: mail, title: title, department: department, office: office, phones: phones || [], availability: availability || "" };
  }

  const CSS = `
    :host { display: block; height: 100%; min-height: 100vh; min-height: 100dvh; color-scheme: dark; }
    * { box-sizing: border-box; }
    button, input { font: inherit; color: inherit; }
    button { cursor: pointer; }
    .app { position: relative; height: 100%; min-height: inherit; display: flex; flex-direction: column; overflow: hidden; background: #10141c; color: #e7ecf5; font-family: "Segoe UI", "Avenir Next", "Trebuchet MS", sans-serif; }
    .top { padding: 14px 16px 10px; border-bottom: 1px solid #313b52; background: #171d28; }
    .title-row { display: flex; justify-content: flex-start; }
    .settings { position: relative; flex: none; width: max-content; }
    .settings-btn { min-height: 36px; width: 36px; padding: 0; display: grid; place-items: center; }
    .settings-btn svg { display: block; }
    .menu { position: absolute; left: 0; right: auto; top: calc(100% + 6px); z-index: 6; min-width: 190px; background: #1c2433; border: 1px solid #313b52; border-radius: 10px; padding: 6px; display: grid; gap: 6px; }
    .menu[hidden] { display: none; }
    .menu button { width: 100%; text-align: left; min-height: 36px; }
    .version { padding: 4px 8px 2px; color: #9eb6e0; font-size: 12px; }
    button.danger { color: #ffb4ae; border-color: #6b3030; }
    .group-actions { display: flex; gap: 8px; align-items: end; }
    h1 { margin: 0; font-size: 18px; letter-spacing: -0.02em; }
    .sub { margin: 4px 0 0; color: #93a0b8; font-size: 13px; line-height: 1.45; }
    .row { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
    input[type="search"] { flex: 1; min-width: 180px; background: #232b3d; border: 1px solid #313b52; border-radius: 10px; padding: 10px 12px; outline: none; }
    button { min-height: 44px; padding: 0 14px; border-radius: 10px; border: 1px solid #313b52; background: #232b3d; }
    button.primary { background: #e23d32; border-color: #e23d32; color: #fff7f6; font-weight: 650; }
    input[type="text"], input[type="tel"], input[type="search"], textarea, .top input:not([type="radio"]) { width: 100%; background: #232b3d; border: 1px solid #313b52; border-radius: 8px; padding: 8px 10px; }
    textarea { min-height: 72px; resize: vertical; }
    .facts { display: grid; gap: 4px; margin-top: 8px; }
    .facts button { min-height: 28px; padding: 0; border: 0; background: transparent; color: #8eb6ff; text-align: left; }
    button:focus-visible, input:focus-visible { outline: 2px solid #e23d32; outline-offset: 2px; }
    .gate { margin-top: 10px; padding: 10px 12px; background: #1c2433; border: 1px solid #313b52; border-radius: 12px; display: grid; gap: 8px; }
    .gate[hidden] { display: none; }
    .gate h3 { margin: 0; font-size: 14px; }
    .gate [data-fav-groups] { display: flex; flex-wrap: wrap; gap: 6px; }
    .status { margin: 8px 0 0; color: #f3df9a; font-size: 13px; line-height: 1.45; }
    .status[data-state="ok"] { color: #b7ebc9; }
    .scroll { flex: 1; overflow: auto; padding: 12px 16px 20px; }
    .section { margin: 0; color: #93a0b8; font-size: 12px; letter-spacing: 0; text-transform: none; font-weight: 400; }
    .section-row { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; flex-wrap: wrap; }
    .section-delete { min-height: 24px; padding: 0 8px; font-size: 12px; border-radius: 6px; }
    .action-menu { position: fixed; z-index: 30; min-width: 220px; max-width: 320px; background: #121826; color: #f7f9fc; border: 1px solid #4d5d7a; border-radius: 10px; padding: 6px; display: grid; gap: 4px; box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45); }
    .action-menu button { min-height: 34px; width: 100%; text-align: left; font-size: 13px; color: #f7f9fc; background: #243044; border-color: #3d4e6b; }
    .action-menu button:hover, .action-menu button:focus { color: #ffffff; background: #31425f; border-color: #8eb0ff; }
    .action-menu .act { color: #ffffff; font-weight: 650; }
    .action-menu .detail { color: #c5d4ee; font-weight: 500; }
    .action-menu button.choice { color: #e7eefb; padding-left: 16px; }
    .action-menu button.choice:hover { color: #ffffff; }
    .action-menu[hidden] { display: none; }
    .card { padding: 8px 10px; margin-bottom: 6px; background: #171d28; border: 1px solid #313b52; border-radius: 10px; }
    .card.compact { cursor: pointer; }
    .card.compact:hover { border-color: #5a5a5a; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px; margin-bottom: 8px; }
    .grid .card.compact { margin: 0; min-width: 0; min-height: 84px; padding: 12px 12px 12px 16px; background: #2a2a2a; border-color: #3c3c3c; border-radius: 8px; }
    .card-top { display: grid; grid-template-columns: 48px minmax(0, 1fr) 36px; gap: 12px; align-items: center; }
    .card-top > div { min-width: 0; }
    .tile { position: relative; width: 44px; height: 44px; border-radius: 8px; display: grid; place-items: center; font-weight: 750; font-size: 14px; line-height: 1; color: #142018; }
    .name, .presence, .meta, .note-line { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.35; }
    .name { font-weight: 650; font-size: 14px; }
    .presence { margin-top: 2px; color: #c5cedb; font-size: 12px; font-weight: 500; }
    .meta, .note-line { margin-top: 1px; color: #93a0b8; font-size: 12px; }
    .pip { position: absolute; top: -4px; left: -4px; width: 12px; height: 12px; border-radius: 3px; border: 2px solid #2a2a2a; background: #6b778c; }
    .pip[data-availability="Available"], .pip[data-availability="AvailableIdle"] { background: #1f9d55; }
    .pip[data-availability="Busy"], .pip[data-availability="DoNotDisturb"], .pip[data-availability="BusyIdle"], .pip[data-availability="InACall"], .pip[data-availability="InAMeeting"] { background: #e23d32; }
    .pip[data-availability="Away"], .pip[data-availability="BeRightBack"] { background: #d4a017; }
    .pip[data-availability="Offline"], .pip[data-availability="OffWork"] { background: #e23d32; }
    .status-line { color: #d5dbe6; font-size: 12px; }
    .count { margin: 0 0 8px; color: #93a0b8; font-size: 12px; }
    label.status-filter { display: grid; gap: 4px; color: #93a0b8; font-size: 12px; min-width: 150px; }
    .card-top > div { min-width: 0; }
    .avatar { width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; background: #2a3348; color: #f3df9a; font-weight: 700; font-size: 12px; }
    .meta, .note-line { color: #93a0b8; }
    .note-line { color: #c5d0e0; }
    .dot[data-availability="Available"] { background: #1f9d55; }
    .dot[data-availability="Busy"], .dot[data-availability="DoNotDisturb"], .dot[data-availability="BusyIdle"] { background: #e23d32; }
    .dot[data-availability="Away"], .dot[data-availability="BeRightBack"] { background: #d4a017; }
    .presence { color: #93a0b8; font-size: 12px; font-weight: 500; }
    .numbers { display: grid; gap: 6px; margin-top: 8px; }
    .number { display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto auto; gap: 6px; align-items: center; }
    .corrected { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px; align-items: center; margin-top: 6px; }
    .num-label { color: #93a0b8; font-size: 12px; min-width: 52px; }
    .number input[type="tel"] { min-height: 36px; padding: 6px 8px; }
    .number button, .card .star, .card .actions button, .back { min-height: 28px; padding: 0 8px; font-size: 12px; }
    .star { min-width: 32px; }
    .star[aria-pressed="true"] { color: #f3df9a; border-color: #d4a017; }
    .actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .actions button { min-height: 36px; padding: 0 10px; font-size: 13px; }
    .context { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 8px; margin-top: 10px; align-items: end; }
    .context label { display: grid; gap: 4px; color: #93a0b8; font-size: 12px; }
    select { width: 100%; min-height: 40px; background: #232b3d; color: #e7ecf5; border: 1px solid #313b52; border-radius: 10px; padding: 6px 8px; color-scheme: dark; }
    .toast { margin: 0 16px 12px; background: #232b3d; border: 1px solid #313b52; border-radius: 10px; padding: 8px 12px; color: #e7ecf5; }
    .toast[hidden] { display: none; }
    .filters { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .call-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; }
    .call-bar[hidden] { display: none; }
    .call-bar span { color: #c5d0e0; font-size: 13px; }
    .call-bar button { min-height: 36px; }
    .dialpad { display: grid; grid-template-columns: repeat(3, 48px); gap: 6px; margin-top: 8px; width: max-content; }
    .dialpad[hidden] { display: none; }
    .dialpad button { min-height: 36px; padding: 0; }
    .call-notes { display: grid; gap: 6px; margin-top: 8px; }
    .call-notes[hidden] { display: none; }
    .call-notes label { display: grid; gap: 4px; color: #93a0b8; font-size: 12px; }
    .call-from { display: none; gap: 8px; align-items: center; margin-top: 10px; }
    .call-from.open { display: flex; flex-wrap: wrap; }
    .call-from span { color: #93a0b8; font-size: 12px; }
    .call-from select { flex: 1; min-width: 140px; min-height: 36px; }
    .group-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
    .group-buttons[hidden] { display: none; }
    .group-buttons button[aria-pressed="true"] { background: #e23d32; border-color: #e23d32; color: #fff7f6; }
    .editor[hidden] { display: none; }
    .note { color: #c5d0e0; font-size: 13px; margin: 0; white-space: pre-wrap; }
    .org { display: flex; justify-content: space-between; gap: 10px; align-items: center; }
    .eula { position: absolute; inset: 0; z-index: 40; background: #10141c; display: flex; flex-direction: column; padding: 16px; overflow: hidden; }
    .eula[hidden] { display: none; }
    .eula-card { width: min(720px, 100%); flex: 1 1 auto; min-height: 0; max-height: 100%; margin: 0 auto; overflow: hidden; background: #171d28; border: 1px solid #313b52; border-radius: 12px; padding: 16px; display: flex; flex-direction: column; gap: 10px; }
    .eula-card h2 { margin: 0; font-size: 16px; flex: none; }
    .eula-body { flex: 1 1 auto; min-height: 0; margin: 0; white-space: pre-wrap; color: #d5dbe6; font: 13px/1.45 "Segoe UI", sans-serif; overflow: auto; background: #10141c; border: 1px solid #313b52; border-radius: 8px; padding: 10px; }
    .eula-card .row, .eula-card .status { flex: none; margin: 0; }
    @media (max-width: 640px) { .context { grid-template-columns: 1fr; } }
  `;

  class TeamsDirectory extends HTMLElement {
    static get observedAttributes() {
      return [
        "storeurl", "store-url", "apiendpoint", "api-endpoint", "directorystore", "directory-store",
        "clientid", "client-id",
        "tenantid", "tenant-id",
        "redirecturi", "redirect-uri"
      ];
    }

    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.preview = false;
      this.token = "";
      this.upn = "";
      this.favorites = [];
      this.book = emptyBook();
      this.shared = {};
      this.privateNotes = {};
      this.storeUrl = "";
      this.sharedDirty = false;
      this.activeGroupId = "";
      this.scope = "people";
      this.orgHits = [];
      this.opened = null;
      this.results = [];
      this.query = "";
      this.busy = false;
      this.oauth = null;
      this.queues = [];
      this.interactions = [];
      this.queueId = "";
      this.interactionId = "";
      this.queuePinned = false;
      this.interactionPinned = false;
      this.presence = {};
      this.presenceBlocked = false;
      this.presenceToken = "";
      this.presenceClientId = this.clientId;
      this.presenceDismissed = false;
      this.focusId = "";
      this.dirty = false;
      this.draft = null;
      this.homeLoaded = false;
      this.statusFilter = "";
      this.onLeave = (event) => {
        if (!this.dirty && !this.unsavedGroup() && !this.sharedDirty) return;
        event.preventDefault();
        event.returnValue = "";
      };
    }

    attributeChangedCallback() {
      const next = this.infinityStoreUrl();
      if (!next || next === this.storeUrl) return;
      this.storeUrl = next;
      if (this.token && this.ui) this.pullStore();
    }

    infinityStoreUrl() {
      const names = TeamsDirectory.observedAttributes;
      for (let i = 0; i < names.length; i += 1) {
        const value = String(this.getAttribute(names[i]) || "").trim().replace(/\/$/, "");
        if (value) return value;
      }
      return "";
    }

    infinityConfig(name) {
      const aliases = {
        clientid: ["clientid", "client-id"],
        tenantid: ["tenantid", "tenant-id"],
        redirecturi: ["redirecturi", "redirect-uri"]
      };
      const keys = aliases[name] || [name];
      for (const key of keys) {
        const value = String(this.getAttribute(key) || "").trim();
        if (value) return value;
      }
      return "";
    }

    get clientId() { return this.infinityConfig("clientid"); }
    get tenantId() { return this.infinityConfig("tenantid"); }
    get redirectUri() { return this.infinityConfig("redirecturi"); }
    get authority() {
      const tid = this.tenantId;
      return tid ? "https://login.microsoftonline.com/" + tid : "";
    }

    // Attempt to discover clientId / tenantId / redirectUri from the current Infinity session
    // when they were not supplied as element properties.
    discoverFromSession() {
      const found = { clientId: "", tenantId: "", redirectUri: "" };

      // 1. Look for an existing access/id token Infinity or Teams already stored
      try {
        const keys = Object.keys(localStorage);
        for (const key of keys) {
          if (!/token|msal|entra|azure|infinity|teams/i.test(key)) continue;
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          let parsed = null;
          try { parsed = JSON.parse(raw); } catch { parsed = raw; }
          const token = (parsed && (parsed.accessToken || parsed.idToken || parsed.token || parsed.secret)) || (typeof parsed === "string" ? parsed : "");
          if (token && token.split(".").length === 3) {
            try {
              const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
              if (payload.tid && !found.tenantId) found.tenantId = payload.tid;
              if (payload.appid && !found.clientId) found.clientId = payload.appid;
              if (payload.aud && !found.clientId) found.clientId = payload.aud;
            } catch { /* ignore */ }
          }
        }
      } catch { /* ignore */ }

      // 2. Current page URL may already contain the redirect or tenant hints
      try {
        const url = new URL(location.href);
        if (url.searchParams.get("client_id") && !found.clientId) found.clientId = url.searchParams.get("client_id");
        const tidMatch = location.href.match(/login\.microsoftonline\.com\/([0-9a-f-]{36})/i);
        if (tidMatch && !found.tenantId) found.tenantId = tidMatch[1];
        if (location.pathname.includes("/app/agent/") && !found.redirectUri) {
          found.redirectUri = location.origin + "/app/agent/redirect.html";
        }
      } catch { /* ignore */ }

      // 3. Common Infinity / MSAL storage patterns
      try {
        const msalKeys = Object.keys(localStorage).filter(k => /msal|infinity.*auth|teams.*auth/i.test(k));
        for (const key of msalKeys) {
          const raw = localStorage.getItem(key) || "";
          const cid = raw.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
          if (cid && !found.clientId) found.clientId = cid[0];
        }
      } catch { /* ignore */ }

      return found;
    }

    ensureConfig() {
      // Prefer explicit Infinity properties. Fill any gaps from existing session storage.
      const discovered = this.discoverFromSession();
      if (!this.clientId && discovered.clientId) this.setAttribute("clientid", discovered.clientId);
      if (!this.tenantId && discovered.tenantId) this.setAttribute("tenantid", discovered.tenantId);
      if (!this.redirectUri && discovered.redirectUri) this.setAttribute("redirecturi", discovered.redirectUri);
      // Always return true so sign-in can proceed; missing values will be learned from the login itself.
      return true;
    }

    captureFromAuthorizeUrl(url) {
      try {
        const u = new URL(url);
        const cid = u.searchParams.get("client_id");
        const redir = u.searchParams.get("redirect_uri");
        const tidMatch = u.pathname.match(/\/([0-9a-f-]{36})/i) || u.href.match(/login\.microsoftonline\.com\/([0-9a-f-]{36})/i);
        if (cid && !this.clientId) this.setAttribute("clientid", cid);
        if (redir && !this.redirectUri) this.setAttribute("redirecturi", redir);
        if (tidMatch && !this.tenantId) this.setAttribute("tenantid", tidMatch[1]);
      } catch { /* ignore */ }
    }

    captureFromToken(token) {
      if (!token || token.split(".").length !== 3) return;
      try {
        const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        if (payload.tid && !this.tenantId) this.setAttribute("tenantid", payload.tid);
        if ((payload.appid || payload.aud) && !this.clientId) this.setAttribute("clientid", payload.appid || payload.aud);
      } catch { /* ignore */ }
    }


    connectedCallback() {
      startup("Element opened");
      this.preview = this.getAttribute("mode") === "preview";
      const fromInfinity = this.infinityStoreUrl();
      if (fromInfinity) this.storeUrl = fromInfinity;
      else {
        try { this.storeUrl = localStorage.getItem(STORE_KEY) || ""; } catch { /* ignore */ }
        if (this.preview && !this.storeUrl) this.storeUrl = location.origin;
      }
      const saved = readToken();
      startup(saved && (saved.token || saved.refresh) ? "Saved sign-in found" + (saved.upn ? " for " + saved.upn : "") : "No saved sign-in");
      if (saved && saved.token) {
        this.token = saved.token;
        this.upn = saved.upn || "";
      }
      this.directoryReady = this.restoreDirectory();
      this.book = readBook(this.upn);
      startup(this.book.groups.length ? "Loaded " + this.book.groups.length + " saved groups" : "No saved groups in this browser");
      this.restoreBookFromDatabase();
      if (this.preview && !this.book.groups.length) {
        const sample = makeGroup("Care", "manual", "", DEMO);
        sample.id = "sample";
        this.book.groups = [sample];
        this.book.defaultGroupId = "sample";
      }
      this.activeGroupId = this.book.defaultGroupId || (this.book.groups[0] && this.book.groups[0].id) || "";
      this.presenceReady = this.restorePresence();
      this.renderShell();
      this.paintAuth();
      this.startWork();
    }

    startWork() {
      this.directoryReady.then(() => {
        if (!this.token) return;
        this.book = readBook(this.upn);
        this.activeGroupId = this.book.defaultGroupId || this.activeGroupId || (this.book.groups[0] && this.book.groups[0].id) || "";
        this.paintAuth();
        this.fillGroups();
        this.setStatus("Signed in" + (this.upn ? " as " + this.upn : "") + ".", true);
        if (!this.query.trim()) this.renderLists();
        if (this.token) this.pullStore().then(() => { if (!this.preview) return this.ensureHomeGroup(); });
      }).catch(() => {});
      this.presenceReady.then(() => {
        if (this.presenceClientId && this.presenceClientId !== this.clientId && this.ui.presenceClient) this.ui.presenceClient.value = this.presenceClientId;
      }).catch(() => {});
      if (this.token) this.setStatus("Signed in" + (this.upn ? " as " + this.upn : "") + ".", true);
      else this.setStatus("Not signed in. Click Sign in.", false);
      window.addEventListener("beforeunload", this.onLeave);
      if (!this.onHostMessage) {
        this.onHostMessage = (event) => this.handleHostEvent(event);
        window.addEventListener("message", this.onHostMessage);
      }
      startup("Listening for actions from the Infinity agent");
      this.renderLists();
      if (this.preview) {
        this.queues = [{ id: "care", name: "Care", loggedIn: true }, { id: "sales", name: "Sales", loggedIn: false }];
        this.interactions = [{ id: "int-1", label: "phone · Active caller", queueId: "care", commType: "phone" }];
        this.queueId = "care";
        this.interactionId = "int-1";
        this.fillContext();
      } else if (!this.liveStarted) {
        this.liveStarted = true;
        this.loadContext();
        this.contextTimer = setInterval(() => this.loadContext(), 20000);
        this.callStateTimer = setInterval(() => {
          if (!this.interactionId || this.needsWrap) return;
          this.readLiveCall(this.interactionId).then(() => this.paintCallBar());
        }, 5000);
        this.presencePoll = setInterval(() => this.refreshPresence(), 15000);
      }
    }

    showEula() {
      if (!this.ui || !this.ui.eula) return;
      this.ui.eulaText.textContent = EULA_TEXT;
      this.ui.eula.hidden = false;
    }

    disconnectedCallback() {
      if (this.oauth) this.oauth.cancel();
      if (this.onHostMessage) window.removeEventListener("message", this.onHostMessage);
      clearTimeout(this.hostReload);
      clearInterval(this.contextTimer);
      clearInterval(this.callStateTimer);
      clearInterval(this.presencePoll);
      clearTimeout(this.presenceTimer);
      this.closeActionMenu();
      if (this.cardObserver) this.cardObserver.disconnect();
      window.removeEventListener("beforeunload", this.onLeave);
    }

    renderShell() {
      const style = document.createElement("style");
      style.textContent = CSS;
      const app = document.createElement("div");
      app.className = "app";
      app.innerHTML = `
        <div class="top">
          <div class="title-row">
            <div class="settings">
              <button class="settings-btn" type="button" data-settings aria-label="Settings" aria-expanded="false" title="Settings">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.7.9 1.2 1.6 1.3H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1.1z"/></svg>
              </button>
              <div class="menu" data-settings-menu hidden>
                <button type="button" data-signout hidden>Sign out</button>
                <button type="button" data-export>Download config</button>
                <button type="button" data-import>Restore config</button>
                <button type="button" data-log-download>Download startup log</button>
                <button type="button" data-log-email>Email startup log</button>
                <button type="button" data-license>License</button>
                <div class="version">teams-directory.js ${BUILD}.${BUILD_ID.slice(0, 7)}</div>
              </div>
            </div>
          </div>
          <div class="row">
            <button class="primary" type="button" data-signin>Sign in</button>
            <input type="search" data-search placeholder="Search name, email, phone, or department" aria-label="Search the directory" />
            <label class="status-filter">Filter by Status
              <select data-status-filter aria-label="Filter by status">
                <option value="">All</option>
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="away">Away</option>
                <option value="offline">Offline</option>
                <option value="unknown">Unknown</option>
              </select>
            </label>
          </div>
          <div class="row">
            <div class="group-buttons" data-group-buttons></div>
            <button type="button" data-new>New group</button>
            <input type="file" data-import-file accept="application/json,.json" hidden />
          </div>
          <div class="context">
            <label data-group-picker hidden>Saved group
              <select data-groups aria-label="Saved group"></select>
            </label>
            <label>Group name
              <input data-group-name aria-label="Group name" />
            </label>
            <label>Group note
              <input data-group-note aria-label="Group note" />
            </label>
          </div>
          <div class="row">
            <button type="button" data-save-group hidden>Save changes</button>
          </div>
          <div class="gate" data-export-panel hidden>
            <h3>Save the config file</h3>
            <p data-export-help>The automatic download did not leave a file you can open. Choose a folder, or copy the config and paste it into a text file named teams-directory-config.json.</p>
            <div class="row">
              <button class="primary" type="button" data-export-choose>Choose folder</button>
              <button type="button" data-export-copy>Copy config</button>
              <button type="button" data-export-close>Close</button>
            </div>
          </div>
          <div class="call-from" data-call-from>
            <span>Call from</span>
            <select data-queue aria-label="Queue"></select>
            <select data-interaction aria-label="Interaction"></select>
            <button type="button" class="primary" data-call-go>Continue</button>
          </div>
          <div class="call-bar" data-call-bar hidden>
            <span data-call-label>This call</span>
            <button type="button" data-hold>Hold</button>
            <button type="button" data-mute>Mute</button>
            <button type="button" data-dialpad-toggle>Dialpad</button>
            <button type="button" data-complete-transfer hidden>Complete transfer</button>
            <button type="button" data-cancel-consult hidden>Cancel consult</button>
            <button type="button" data-complete hidden>Complete conference</button>
            <button type="button" data-end-call>End call</button>
            <button type="button" class="primary" data-wrap hidden>Wrap up</button>
          </div>
          <div class="dialpad" data-dialpad hidden></div>
          <div class="call-notes" data-call-notes hidden>
            <label>Call notes
              <textarea data-call-note rows="3" aria-label="Call notes" placeholder="Saved on this Infinity interaction"></textarea>
            </label>
            <p class="note" data-action-log></p>
          </div>
          <div class="gate" data-wrap-panel hidden>
            <h3>Finish this call</h3>
            <div class="row" data-wrap-actions></div>
            <label>Disposition
              <select data-disposition aria-label="Disposition"></select>
              <input data-disposition-text aria-label="Disposition code" placeholder="Disposition code, if this queue requires one" />
            </label>
            <div class="row">
              <button type="button" data-wrap-cancel>Cancel</button>
            </div>
          </div>
          <p class="status" data-status></p>
          <div class="gate" data-fav hidden>
            <h3 data-fav-title>Add to a group</h3>
            <div class="row" data-fav-groups></div>
            <div class="row">
              <button type="button" data-fav-new>New group</button>
              <button type="button" data-fav-cancel>Cancel</button>
            </div>
          </div>
          <div class="gate" data-presence hidden>
            <h3>Presence account</h3>
            <p data-presence-copy></p>
            <div class="row">
              <button class="primary" type="button" data-presence-signin>Sign in for presence</button>
              <button type="button" data-presence-dismiss>Not now</button>
            </div>
            <label class="meta" data-presence-client-wrap hidden>Presence app client ID
              <input data-presence-client aria-label="Presence app client ID" placeholder="Only if the directory app is rejected" />
            </label>
          </div>
        </div>
        <div class="scroll" data-list></div>
        <p class="toast" data-toast hidden></p>
        <div class="eula" data-eula hidden>
          <div class="eula-card">
            <h2>License agreement</h2>
            <div class="eula-body" data-eula-text></div>
            <div class="row">
              <button type="button" data-eula-close>Close</button>
            </div>
          </div>
        </div>
      `;
      this.shadowRoot.replaceChildren(style, app);
      this.ui = {
        signIn: app.querySelector("[data-signin]"),
        signOut: app.querySelector("[data-signout]"),
        search: app.querySelector("[data-search]"),
        statusFilter: app.querySelector("[data-status-filter]"),
        status: app.querySelector("[data-status]"),
        list: app.querySelector("[data-list]"),
        queue: app.querySelector("[data-queue]"),
        interaction: app.querySelector("[data-interaction]"),
        toast: app.querySelector("[data-toast]"),
        groups: app.querySelector("[data-groups]"),
        groupPicker: app.querySelector("[data-group-picker]"),
        groupButtons: app.querySelector("[data-group-buttons]"),
        groupName: app.querySelector("[data-group-name]"),
        groupNote: app.querySelector("[data-group-note]"),
        saveGroup: app.querySelector("[data-save-group]"),
        presence: app.querySelector("[data-presence]"),
        presenceCopy: app.querySelector("[data-presence-copy]"),
        presenceClient: app.querySelector("[data-presence-client]"),
        presenceClientWrap: app.querySelector("[data-presence-client-wrap]"),
        fav: app.querySelector("[data-fav]"),
        favTitle: app.querySelector("[data-fav-title]"),
        favGroups: app.querySelector("[data-fav-groups]"),
        exportPanel: app.querySelector("[data-export-panel]"),
        exportHelp: app.querySelector("[data-export-help]"),
        settings: app.querySelector("[data-settings]"),
        settingsMenu: app.querySelector("[data-settings-menu]"),
        deleteGroup: app.querySelector("[data-delete]"),
        callFrom: app.querySelector("[data-call-from]"),
        callGo: app.querySelector("[data-call-go]"),
        callBar: app.querySelector("[data-call-bar]"),
        callLabel: app.querySelector("[data-call-label]"),
        complete: app.querySelector("[data-complete]"),
        completeTransfer: app.querySelector("[data-complete-transfer]"),
        cancelConsult: app.querySelector("[data-cancel-consult]"),
        hold: app.querySelector("[data-hold]"),
        mute: app.querySelector("[data-mute]"),
        dialpad: app.querySelector("[data-dialpad]"),
        dialpadToggle: app.querySelector("[data-dialpad-toggle]"),
        endCall: app.querySelector("[data-end-call]"),
        wrap: app.querySelector("[data-wrap]"),
        wrapPanel: app.querySelector("[data-wrap-panel]"),
        wrapActions: app.querySelector("[data-wrap-actions]"),
        disposition: app.querySelector("[data-disposition]"),
        dispositionText: app.querySelector("[data-disposition-text]"),
        wrapNotes: app.querySelector("[data-call-note]"),
        actionLogView: app.querySelector("[data-action-log]"),
        eula: app.querySelector("[data-eula]"),
        eulaText: app.querySelector("[data-eula-text]"),
        callNotes: app.querySelector("[data-call-notes]"),
      };
      this.ui.groups.addEventListener("change", () => this.selectGroup(this.ui.groups.value));
      this.ui.groupName.addEventListener("input", () => this.paintGroupSave());
      this.ui.groupNote.addEventListener("input", () => this.paintGroupSave());
      this.ui.saveGroup.addEventListener("click", () => this.saveGroup());
      app.querySelector("[data-new]").addEventListener("click", () => this.createGroup());
      app.querySelector("[data-settings]").addEventListener("click", (event) => {
        event.stopPropagation();
        const open = this.ui.settingsMenu.hidden;
        this.ui.settingsMenu.hidden = !open;
        this.ui.settings.setAttribute("aria-expanded", open ? "true" : "false");
      });
      app.addEventListener("click", (event) => {
        if (!this.ui.settingsMenu || this.ui.settingsMenu.hidden) return;
        if (event.target.closest("[data-settings], [data-settings-menu]")) return;
        this.ui.settingsMenu.hidden = true;
        this.ui.settings.setAttribute("aria-expanded", "false");
      });
      const closeSettings = () => {
        this.ui.settingsMenu.hidden = true;
        this.ui.settings.setAttribute("aria-expanded", "false");
      };
      app.querySelector("[data-export]").addEventListener("click", () => { closeSettings(); this.downloadConfig(); });
      app.querySelector("[data-export-choose]").addEventListener("click", () => this.chooseConfigFolder());
      app.querySelector("[data-export-copy]").addEventListener("click", () => this.copyConfig());
      app.querySelector("[data-export-close]").addEventListener("click", () => { this.ui.exportPanel.hidden = true; });
      app.querySelector("[data-import]").addEventListener("click", () => { closeSettings(); app.querySelector("[data-import-file]").click(); });
      app.querySelector("[data-log-download]").addEventListener("click", () => { closeSettings(); this.downloadStartupLog(); });
      app.querySelector("[data-log-email]").addEventListener("click", () => { closeSettings(); this.emailStartupLog(); });
      app.querySelector("[data-license]").addEventListener("click", () => { closeSettings(); this.showEula(); });
      app.querySelector("[data-eula-close]").addEventListener("click", () => { this.ui.eula.hidden = true; });
      app.querySelector("[data-import-file]").addEventListener("change", (event) => {
        const file = event.target.files && event.target.files[0];
        event.target.value = "";
        if (file) this.restoreConfig(file);
      });
      app.querySelector("[data-presence-signin]").addEventListener("click", () => this.signInPresence());
      app.querySelector("[data-presence-dismiss]").addEventListener("click", () => {
        this.presenceDismissed = true;
        this.ui.presence.hidden = true;
      });
      app.querySelector("[data-fav-cancel]").addEventListener("click", () => {
        this.pendingFavorite = null;
        this.ui.fav.hidden = true;
      });
      app.querySelector("[data-fav-new]").addEventListener("click", () => {
        const person = this.pendingFavorite;
        const group = makeGroup("New group", "manual", "", person ? [slim(person)] : []);
        this.book.groups.push(group);
        this.activeGroupId = group.id;
        this.pendingFavorite = null;
        this.ui.fav.hidden = true;
        this.saveBook();
        this.fillGroups();
        this.renderLists();
        if (this.ui.groupName) this.ui.groupName.focus();
      });
      this.ui.statusFilter.addEventListener("change", (event) => {
        if (this.focusId && this.dirty && !this.leaveFocus()) {
          event.target.value = this.statusFilter;
          return;
        }
        this.focusId = "";
        this.dirty = false;
        this.draft = null;
        this.statusFilter = event.target.value;
        this.renderLists();
      });
      this.ui.signIn.addEventListener("click", () => this.signIn());
      this.ui.signOut.addEventListener("click", () => {
        closeSettings();
        this.signOut();
      });
      this.ui.search.addEventListener("input", () => {
        if (this.focusId && !this.leaveFocus()) {
          this.ui.search.value = this.query;
          return;
        }
        this.focusId = "";
        this.query = this.ui.search.value;
        this.opened = null;
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.runSearch(), 220);
      });
      this.ui.queue.addEventListener("change", () => {
        this.queueId = this.ui.queue.value;
        this.queuePinned = true;
      });
      this.ui.interaction.addEventListener("change", () => {
        this.interactionId = this.ui.interaction.value;
        this.interactionPinned = true;
        const chosen = this.interactions.find((item) => item.id === this.interactionId);
        if (chosen && chosen.queueId && !this.queuePinned) {
          this.queueId = chosen.queueId;
          this.ui.queue.value = chosen.queueId;
        }
      });
      this.ui.callGo.addEventListener("click", () => {
        const run = this.pendingCall;
        if (!run) {
          this.ui.callFrom.classList.remove("open");
          return;
        }
        if (this.pendingCallNeeds === "queue" && !this.queueId) {
          this.toast("Select a queue first.");
          return;
        }
        if (this.pendingCallNeeds === "interaction" && !this.interactionId) {
          this.toast("Select an interaction first.");
          return;
        }
        this.pendingCall = null;
        this.ui.callFrom.classList.remove("open");
        run();
      });
      app.querySelector("[data-end-call]").addEventListener("click", () => this.endCall());
      app.querySelector("[data-complete]").addEventListener("click", () => this.conference());
      app.querySelector("[data-complete-transfer]").addEventListener("click", () => this.completeTransfer());
      app.querySelector("[data-cancel-consult]").addEventListener("click", () => this.cancelConsult());
      app.querySelector("[data-hold]").addEventListener("click", () => this.holdCall());
      app.querySelector("[data-mute]").addEventListener("click", () => this.muteCall());
      app.querySelector("[data-dialpad-toggle]").addEventListener("click", () => {
        this.ui.dialpad.hidden = !this.ui.dialpad.hidden;
      });
      "123456789*0#".split("").forEach((digit) => {
        const key = document.createElement("button");
        key.type = "button";
        key.textContent = digit;
        key.addEventListener("click", () => this.sendDigit(digit));
        this.ui.dialpad.appendChild(key);
      });
      app.querySelector("[data-wrap]").addEventListener("click", () => { this.ui.wrapPanel.hidden = false; this.paintWrapActions(); });
      app.querySelector("[data-wrap-cancel]").addEventListener("click", () => { this.ui.wrapPanel.hidden = true; });
      this.ui.wrapNotes.addEventListener("input", () => {
        this.callNote = this.ui.wrapNotes.value;
        this.pushCallNotes();
      });
      this.fillContext();
      this.fillGroups();
    }

    async signIn() {
      if (this.busy) return;
      this.ensureConfig(); // fill what we can; login will supply the rest
      if (!window.crypto || !crypto.subtle) {
        this.setStatus("This frame cannot run the Microsoft sign-in.", false);
        return;
      }
      this.busy = true;
      this.ui.signIn.disabled = true;
      try {
        this.setStatus("Opening Microsoft sign-in…", false);
        startup("Sign-in opened");
        if (this.oauth) this.oauth.cancel();
        const verifier = randomVerifier(64);
        const challenge = await codeChallenge(verifier);
        const state = randomVerifier(16);
        const auth = new URL(this.authority + "/oauth2/v2.0/authorize");
        auth.searchParams.set("client_id", this.clientId);
        auth.searchParams.set("response_type", "code");
        auth.searchParams.set("response_mode", "query");
        auth.searchParams.set("redirect_uri", this.redirectUri);
        auth.searchParams.set("scope", SCOPES.join(" "));
        auth.searchParams.set("code_challenge", challenge);
        auth.searchParams.set("code_challenge_method", "S256");
        auth.searchParams.set("state", state);
        this.captureFromAuthorizeUrl(auth.toString());
        auth.searchParams.set("prompt", "select_account");
        const popup = window.open(auth.toString(), "teams_directory_oauth", "width=520,height=680");
        if (!popup) {
          this.setStatus("The browser blocked the sign-in window. Allow popups for Infinity, then click Sign in again.", false);
          return;
        }
        const token = await this.waitForHelper(popup, verifier, this.clientId);
        await this.acceptDirectoryToken(token);
      } catch (error) {
        if (!(error && error.cancelled)) this.setStatus(error && error.message ? error.message : "Sign-in did not finish.", false);
      } finally {
        this.busy = false;
        this.ui.signIn.disabled = false;
      }
    }

    async acceptDirectoryToken(token) {
      const payload = decodeJwt(token.access_token);
      this.token = token.access_token;
      this.upn = (payload && (payload.preferred_username || payload.upn)) || "";
      const exp = (payload && payload.exp) || (token.expires_in ? Math.floor(Date.now() / 1000) + Number(token.expires_in) : 0);
      writeToken(this.token, this.upn, exp, token.refresh_token || "");
      this.paintAuth();
      this.setStatus("Signed in" + (this.upn ? " as " + this.upn : "") + ".", true);
      this.book = readBook(this.upn);
      this.activeGroupId = this.book.defaultGroupId || this.activeGroupId || (this.book.groups[0] && this.book.groups[0].id) || "";
      this.homeLoaded = false;
      this.fillGroups();
      if (this.query.trim().length >= 2) await this.runSearch();
      else {
        this.renderLists();
        await this.pullStore();
        await this.ensureHomeGroup();
      }
    }

    async silentSignIn() {
      if (this.token || this.preview || this.busy) return;
      if (!window.crypto || !crypto.subtle) return;
      startup("Trying to restore the Microsoft session");
      const frame = document.createElement("iframe");
      frame.setAttribute("aria-hidden", "true");
      frame.title = "Restore sign-in";
      frame.style.cssText = "position:absolute;width:0;height:0;border:0;";
      this.shadowRoot.appendChild(frame);
      try {
        const verifier = randomVerifier(64);
        const challenge = await codeChallenge(verifier);
        const auth = new URL(this.authority + "/oauth2/v2.0/authorize");
        auth.searchParams.set("client_id", this.clientId);
        auth.searchParams.set("response_type", "code");
        auth.searchParams.set("response_mode", "query");
        auth.searchParams.set("redirect_uri", this.redirectUri);
        auth.searchParams.set("scope", SCOPES.join(" "));
        auth.searchParams.set("code_challenge", challenge);
        auth.searchParams.set("code_challenge_method", "S256");
        auth.searchParams.set("state", randomVerifier(16));
        auth.searchParams.set("prompt", "none");
        const hint = readLoginHint();
        if (hint) auth.searchParams.set("login_hint", hint);
        const pending = this.waitForHelper(frame, verifier, this.clientId, { timeout: 12000, quiet: true });
        frame.src = auth.toString();
        const token = await pending;
        startup("Microsoft session restored");
        await this.acceptDirectoryToken(token);
      } catch (error) {
        const message = (error && error.message) || "";
        startup("Saved sign-in was not restored. " + message);
        if (!/login_required|interaction_required|consent_required|timeout|timed out|cancel/i.test(message)) {
          this.setStatus("Click Sign in.", false);
        }
      } finally {
        frame.remove();
      }
    }

    waitForHelper(popup, verifier, clientId, options) {
      const config = {
        tokenEndpoint: this.authority + "/oauth2/v2.0/token",
        clientId: clientId || this.clientId,
        redirectUri: this.redirectUri,
        authMethod: "none",
      };
      return new Promise((resolve, reject) => {
        let settled = false;
        const finish = (error, value) => {
          if (settled) return;
          settled = true;
          window.removeEventListener("message", onMessage);
          clearTimeout(timer);
          this.oauth = null;
          if (error) reject(error);
          else resolve(value);
        };
        const onMessage = (event) => {
          const data = event.data;
          if (!data || typeof data !== "object") return;
          if (data.type === "oauth-config-request" && event.source) {
            startup("OAuth helper asked for the sign-in config");
            if (!(options && options.quiet)) this.setStatus("Microsoft accepted the account. Finishing sign-in…", false);
            event.source.postMessage({ type: "oauth-config-response", config: config, codeVerifier: verifier }, "*");
            return;
          }
          if (data.type !== "oauth-callback") return;
          const params = data.params || data;
          if (params.error) {
            finish(new Error(params.error_description || params.error));
            return;
          }
          if (!params.access_token) {
            finish(new Error("The OAuth helper did not return a token."));
            return;
          }
          try { if (popup && popup.close) popup.close(); } catch { /* ignore */ }
          finish(null, params);
        };
        window.addEventListener("message", onMessage);
        const timer = setTimeout(() => finish(new Error(options && options.quiet ? "timed out" : "Sign-in timed out. Close the Microsoft window and click Sign in again.")), (options && options.timeout) || 180000);
        this.oauth = { cancel: () => finish(Object.assign(new Error("cancelled"), { cancelled: true })) };
      });
    }

    signOut() {
      if (this.oauth) this.oauth.cancel();
      this.token = "";
      this.upn = "";
      this.results = [];
      this.orgHits = [];
      this.opened = null;
      this.homeLoaded = false;
      writeToken("", "", 0);
      this.paintAuth();
      this.renderLists();
      this.setStatus("Signed out.", false);
    }

    paintAuth() {
      const signedIn = !!this.token;
      this.ui.signIn.hidden = signedIn;
      this.ui.signOut.hidden = !signedIn;
    }

    async runSearch() {
      const query = this.query.trim();
      if (query.length < 2) {
        this.results = [];
        this.orgHits = [];
        this.renderLists();
        return;
      }
      if (!this.token) {
        this.setStatus("Click Sign in before searching the directory.", false);
        this.renderLists();
        return;
      }
      const stamp = query;
      this.setStatus("Searching the directory…", false);
      try {
        const found = await searchAll(this.token, query);
        if (this.query.trim() !== stamp) return;
        this.results = found.people;
        this.orgHits = found.orgHits;
        const parts = [];
        if (found.orgHits.length) parts.push(found.orgHits.length + " departments or groups");
        if (found.people.length) parts.push(found.people.length + " people");
        this.setStatus(parts.length ? parts.join(", ") + "." : "No matches.", true);
      } catch (error) {
        if (this.query.trim() !== stamp) return;
        this.results = [];
        this.orgHits = [];
        this.setStatus(error && error.message ? error.message : "Directory search failed.", false);
      }
      this.renderLists();
    }

    renderLists() {
      const list = this.ui.list;
      if (this.cardObserver) this.cardObserver.disconnect();
      list.replaceChildren();
      if (this.focusId) {
        const person = this.findPerson(this.focusId);
        if (person) {
          list.appendChild(this.expandedCard(person));
          this.schedulePresence();
          return;
        }
        this.focusId = "";
      }
      if (this.opened) {
        list.appendChild(section(this.opened.name + (this.opened.loading ? " · loading" : "")));
        if (this.opened.loading) {
          const empty = document.createElement("p");
          empty.className = "empty";
          empty.textContent = "Loading the people in this " + this.opened.kind + "…";
          list.appendChild(empty);
          return;
        }
        this.appendPeople(list, this.opened.people || []);
        return;
      }
      const searching = this.query.trim().length >= 2;
      if (!searching) {
        const group = this.openGroup();
        list.appendChild(this.groupHeading(group));
        if (group && group.note) {
          const note = document.createElement("p");
          note.className = "note";
          note.textContent = group.note;
          list.appendChild(note);
        }
        const people = group ? group.people.map((person) => applyEdits(group, person)) : [];
        if (!people.length) {
          const empty = document.createElement("p");
          empty.className = "empty";
          empty.textContent = group ? "This group is empty. Search to find people, departments, or groups." : "Search to find people, departments, or groups.";
          list.appendChild(empty);
        } else this.appendPeople(list, people);
        return;
      }
      const departments = this.orgHits.filter((hit) => hit.kind === "department");
      const groups = this.orgHits.filter((hit) => hit.kind === "group");
      const units = this.orgHits.filter((hit) => hit.kind === "ou");
      this.appendOrgSection(list, "Departments", departments);
      this.appendOrgSection(list, "Groups", groups);
      this.appendOrgSection(list, "Administrative units", units);
      list.appendChild(section("People"));
      if (!this.results.length) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "No people match.";
        list.appendChild(empty);
      } else this.appendPeople(list, this.results);
    }

    appendOrgSection(list, title, hits) {
      if (!hits.length) return;
      list.appendChild(section(title));
      hits.forEach((hit) => list.appendChild(this.orgCard(hit)));
    }

    appendPeople(list, people) {
      const filtered = this.statusFilter ? people.filter((person) => this.statusBucket(person) === this.statusFilter) : people.slice();
      if (this.statusFilter) {
        const count = document.createElement("p");
        count.className = "count";
        count.textContent = "Showing " + filtered.length + " of " + people.length;
        list.appendChild(count);
      }
      if (!filtered.length) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = this.statusFilter ? "No contacts match this status." : "";
        if (empty.textContent) list.appendChild(empty);
        return;
      }
      const grid = document.createElement("div");
      grid.className = "grid";
      list.appendChild(grid);
      const step = 12;
      const state = { index: 0 };
      const more = () => {
        const slice = filtered.slice(state.index, state.index + step);
        state.index += slice.length;
        slice.forEach((person) => grid.appendChild(this.personCard(applyEdits(this.openGroup(), person), this.inGroup(person.id))));
        const old = list.querySelector("[data-more]");
        if (old) old.remove();
        if (state.index < filtered.length) {
          const sentinel = document.createElement("p");
          sentinel.className = "empty";
          sentinel.dataset.more = "1";
          sentinel.textContent = (filtered.length - state.index) + " more load as you scroll.";
          list.appendChild(sentinel);
          if (this.cardObserver) this.cardObserver.observe(sentinel);
        }
        this.schedulePresence();
      };
      this.cardObserver = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) more();
      }, { root: list, rootMargin: "240px" });
      more();
    }

    statusBucket(person) {
      const value = String(((this.presence[person.id] || person).availability) || "").toLowerCase();
      if (!value || value === "presenceunknown") return "unknown";
      if (value === "available" || value === "availableidle") return "available";
      if (value === "away" || value === "berightback") return "away";
      if (value === "offline" || value === "offwork") return "offline";
      if (value === "busy" || value === "busyidle" || value === "donotdisturb" || value === "inacall" || value === "inameeting" || value === "presenting") return "busy";
      return "unknown";
    }

    inGroup(id) {
      const group = this.openGroup();
      return !!(group && group.people.some((person) => person.id === id));
    }

    orgCard(hit) {
      const row = document.createElement("article");
      row.className = "card compact";
      row.addEventListener("click", () => this.showOrg(hit));
      const top = document.createElement("div");
      top.className = "org";
      const body = document.createElement("div");
      const name = document.createElement("div");
      name.className = "name";
      name.textContent = hit.name;
      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = (hit.kind === "ou" ? "Administrative unit" : hit.kind) + (hit.description ? " · " + hit.description : "");
      body.append(name, meta);
      const save = document.createElement("button");
      save.type = "button";
      save.className = "primary";
      save.textContent = "Save";
      save.addEventListener("click", (event) => {
        event.stopPropagation();
        this.saveOrg(hit);
      });
      const show = document.createElement("button");
      show.type = "button";
      show.textContent = "Show";
      show.addEventListener("click", (event) => {
        event.stopPropagation();
        this.showOrg(hit);
      });
      const buttons = document.createElement("div");
      buttons.className = "actions";
      buttons.append(show, save);
      top.append(body, buttons);
      row.appendChild(top);
      return row;
    }

    personCard(person, favorite) {
      const row = document.createElement("article");
      row.className = "card compact";
      row.dataset.person = person.id;
      row.addEventListener("mouseenter", () => this.refreshPresence(person.id));
      row.addEventListener("contextmenu", (event) => this.openActionMenu(person, event));
      row.addEventListener("click", (event) => {
        if (event.target.closest("button, input, textarea, a, select")) return;
        this.openContact(person);
      });
      const shown = this.presence[person.id] || person;
      const top = document.createElement("div");
      top.className = "card-top";
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.style.background = tileColor(person.displayName);
      const pip = document.createElement("span");
      pip.className = "pip";
      pip.dataset.availability = shown.availability || "";
      pip.dataset.person = person.id;
      tile.append(pip, document.createTextNode(initials(person.displayName)));
      const body = document.createElement("div");
      const name = document.createElement("div");
      name.className = "name";
      name.textContent = person.displayName || "Unknown";
      const presence = document.createElement("div");
      presence.className = "presence status-line";
      presence.dataset.person = person.id;
      presence.textContent = presenceLabel(shown);
      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = [person.title, person.department].filter(Boolean).join(" · ");
      body.append(name, presence, meta);
      const star = document.createElement("button");
      star.className = "star";
      star.type = "button";
      star.textContent = favorite ? "★" : "☆";
      star.setAttribute("aria-pressed", favorite ? "true" : "false");
      star.setAttribute("aria-label", favorite ? "Remove from this group" : "Add to this group");
      star.addEventListener("click", (event) => {
        event.stopPropagation();
        this.toggleMember(person);
      });
      top.append(tile, body, star);
      row.appendChild(top);
      return row;
    }

    expandedCard(person) {
      const draft = this.draft && this.draft.id === person.id ? this.draft : {
        id: person.id,
        displayName: person.displayName || "",
        note: this.privateNote(person),
        phones: phoneParts(person.phones),
      };
      if (!draft.phones.length) draft.phones = [{ label: "Phone", number: "" }];
      this.draft = draft;
      const row = document.createElement("article");
      row.className = "card";
      row.addEventListener("contextmenu", (event) => this.openActionMenu(person, event));
      const back = document.createElement("button");
      back.type = "button";
      back.className = "back";
      back.textContent = "Back to list";
      back.addEventListener("click", () => {
        if (!this.leaveFocus()) return;
        this.renderLists();
      });
      const name = document.createElement("label");
      name.className = "field";
      name.append("Display name");
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.value = draft.displayName;
      nameInput.addEventListener("input", () => {
        draft.displayName = nameInput.value;
        this.markContactDirty();
      });
      name.appendChild(nameInput);
      const note = document.createElement("label");
      note.className = "field";
      note.append("Private note");
      const noteInput = document.createElement("textarea");
      noteInput.rows = 2;
      noteInput.value = this.privateNote(person);
      noteInput.placeholder = "Add a note";
      noteInput.addEventListener("input", () => {
        draft.note = noteInput.value;
        this.markContactDirty();
      });
      note.appendChild(noteInput);
      const facts = document.createElement("div");
      facts.className = "facts";
      this.paintFacts(facts, person);
      const sharedBox = this.sharedEditor(person);
      const numbers = this.numberList(person, draft);
      const actions = document.createElement("div");
      actions.className = "actions";
      [["Call", () => this.placeCall(person, person.dial)], ["Transfer", () => this.transfer(person)], ["Consult", () => this.consult(person)], ["Conference", () => this.conferenceWith(person, person.dial)], ["IM", () => this.openTeams(person, "chat")], ["Email", () => this.email(person)], ["Meeting", () => this.openTeams(person, "meeting")]].forEach(([label, run]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", run);
        actions.appendChild(button);
      });
      const save = document.createElement("button");
      save.type = "button";
      save.className = "primary";
      save.dataset.contactSave = "1";
      save.hidden = true;
      save.textContent = "Save changes";
      save.addEventListener("click", () => this.saveContact(person, draft));
      row.append(back, name, note, facts, sharedBox, numbers, actions, save);
      const summary = this.personCard(person, this.inGroup(person.id));
      summary.classList.remove("compact");
      row.prepend(summary);
      return row;
    }

    markContactDirty() {
      this.dirty = true;
      const button = this.ui && this.ui.list && this.ui.list.querySelector("[data-contact-save]");
      if (button) button.hidden = false;
    }

    openContact(person) {
      if (this.focusId === person.id) return;
      if (this.focusId && !this.leaveFocus()) return;
      this.focusId = person.id;
      this.dirty = false;
      this.sharedDirty = false;
      this.draft = null;
      this.renderLists();
      this.loadContactDetail(person);
    }

    paintFacts(facts, person) {
      facts.replaceChildren();
      if (person.manager && person.manager.displayName) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Manager: " + person.manager.displayName;
        button.addEventListener("click", () => this.openManager(person.manager));
        facts.appendChild(button);
      }
      (person.emails || []).forEach((mail) => {
        const link = document.createElement("a");
        link.className = "meta";
        link.href = "mailto:" + mail;
        link.textContent = mail;
        facts.appendChild(link);
      });
    }

    openManager(manager) {
      if (!manager || !manager.id) return;
      let person = this.findPerson(manager.id);
      if (!person) {
        person = card(manager.id, manager.displayName || "Manager", manager.mail || "", "", "", "", []);
        this.results = [person].concat(this.results || []);
      }
      this.focusId = "";
      this.openContact(person);
    }

    async loadContactDetail(person) {
      const stored = this.storedPerson(person.id) || person;
      if (!this.token || !isGuid(person.id) || stored.detailLoaded) return;
      stored.detailLoaded = true;
      try {
        const user = await readUserDetail(this.token, person.id);
        const extras = extensionNumbers(user);
        const seen = new Set((stored.phones || []).map((value) => String(value).replace(/\D/g, "")));
        extras.forEach((value) => {
          const digits = value.replace(/\D/g, "");
          if (seen.has(digits)) return;
          seen.add(digits);
          stored.phones = (stored.phones || []).concat(value);
        });
        stored.emails = extraEmails(user, stored.mail || stored.userPrincipalName);
        stored.manager = user.manager && user.manager.id ? {
          id: user.manager.id,
          displayName: user.manager.displayName || "",
          mail: user.manager.mail || user.manager.userPrincipalName || "",
        } : null;
        if (this.focusId === person.id && !this.dirty) {
          this.draft = null;
          this.renderLists();
        }
      } catch {
        stored.detailLoaded = false;
      }
    }

    storedPerson(id) {
      const pools = [this.openGroup() ? this.openGroup().people : [], this.results, this.opened ? this.opened.people : []];
      for (let i = 0; i < pools.length; i += 1) {
        const found = (pools[i] || []).find((item) => item.id === id);
        if (found) return found;
      }
      return null;
    }

    leaveFocus() {
      if ((this.dirty || this.sharedDirty) && !window.confirm("Leave without saving? Edits on this contact will be lost.")) return false;
      this.dirty = false;
      this.sharedDirty = false;
      this.draft = null;
      this.focusId = "";
      return true;
    }

    findPerson(id) {
      const pools = [this.openGroup() ? this.openGroup().people : [], this.results, this.opened ? this.opened.people : []];
      for (let i = 0; i < pools.length; i += 1) {
        const found = (pools[i] || []).find((person) => person.id === id);
        if (found) return applyEdits(this.openGroup(), found);
      }
      return null;
    }

    async saveContact(person, draft) {
      const phones = (draft.phones || []).map((phone) => String(typeof phone === "string" ? phone : (phone && phone.number) || "").trim()).filter(Boolean);
      person.displayName = draft.displayName;
      person.note = draft.note;
      person.phones = phones;
      this.privateNotes[person.id] = draft.note || "";
      this.editMember(person.id, draft.displayName, draft.note);
      this.savePhones(person, phones);
      this.dirty = false;
      this.draft = null;
      const stored = await this.pushStore({ contactId: person.id, privateNote: this.privateNotes[person.id] });
      this.toast(stored ? "Private note saved for you." : "Saved in this browser. Set the directory store address to keep it after a cache clear.");
      this.renderLists();
    }

    numberList(person, draft) {
      const numbers = document.createElement("div");
      numbers.className = "numbers";
      const items = (draft && draft.phones && draft.phones.length) ? draft.phones : phoneParts(person.phones);
      const shown = items.length ? items : [{ label: "Phone", number: "" }];
      if (!person.dial) person.dial = shown.map((item) => typeof item === "string" ? item : item.number).find(Boolean) || "";
      const remember = () => {
        if (!draft) return;
        draft.phones = Array.from(numbers.querySelectorAll("input[type=tel]")).map((field) => field.value);
        this.markContactDirty();
      };
      const addRow = (item) => {
        const value = typeof item === "string" ? item : (item.number || "");
        const kind = typeof item === "string" ? "Phone" : (item.label || "Phone");
        const line = document.createElement("div");
        line.className = "number";
        const pick = document.createElement("input");
        pick.type = "radio";
        pick.name = "dial-" + person.id;
        pick.checked = !!value && value === person.dial;
        pick.setAttribute("aria-label", "Select " + kind);
        const label = document.createElement("span");
        label.className = "num-label";
        label.textContent = kind;
        const field = document.createElement("input");
        field.type = "tel";
        field.value = value;
        field.placeholder = "Phone number";
        field.setAttribute("aria-label", "Phone number");
        const call = document.createElement("button");
        call.type = "button";
        call.textContent = "Call";
        const drop = document.createElement("button");
        drop.type = "button";
        drop.textContent = "Remove";
        pick.addEventListener("change", () => { person.dial = field.value.trim(); });
        field.addEventListener("input", () => {
          if (pick.checked) person.dial = field.value.trim();
          remember();
        });
        call.addEventListener("click", () => {
          person.dial = field.value.trim();
          pick.checked = true;
          this.placeCall(person, person.dial, kind === "Ext");
        });
        drop.addEventListener("click", () => {
          line.remove();
          remember();
        if (!numbers.querySelector(".number")) addRow({ label: "Phone", number: "" });
        });
        line.append(pick, label, field, call, drop);
        numbers.appendChild(line);
      };
      shown.forEach((item, index) => {
        addRow(item);
        if (index === 0 && !numbers.querySelector("input[type=radio]:checked")) {
          const first = numbers.querySelector("input[type=radio]");
          if (first) first.checked = true;
        }
      });
      const add = document.createElement("button");
      add.type = "button";
      add.textContent = "Add number";
      add.addEventListener("click", () => {
        addRow({ label: "Phone", number: "" });
        remember();
      });
      numbers.appendChild(add);
      return numbers;
    }

    savePhones(person, phones) {
      const clean = phones.map((phone) => String(phone || "").trim()).filter(Boolean);
      person.phones = clean;
      const group = this.ensureGroup();
      let member = group.people.find((item) => item.id === person.id);
      if (!member) {
        member = slim(person);
        group.people = [member].concat(group.people).slice(0, MAX);
        group.extra = [slim(person)].concat(group.extra || []).slice(0, MAX);
      }
      member.phones = clean.slice();
      group.edits = group.edits || {};
      group.edits[person.id] = Object.assign({}, group.edits[person.id], { phones: clean.slice() });
      this.saveBook();
    }

    async loadContext() {
      if (this.preview || window.parent === window) return;
      const info = await infinityRequest("getUserInfo", {}).catch(() => null);
      const live = await infinityRequest("getUserInteractions", { details: true }).catch(() => null);
      const queues = new Map();
      const loggedIn = new Set();
      this.queueConfig = {};
      const rememberQueue = (queue) => {
        const id = queue && (queue.queueId || queue.id);
        if (!id) return;
        this.queueConfig[id] = Object.assign({}, this.queueConfig[id] || {}, queue);
      };
      [].concat((live && live.queue && live.queue.loggedIn) || []).forEach((queue) => {
        const id = queue.queueId || queue.id;
        if (!id) return;
        loggedIn.add(id);
        queues.set(id, queue.name || id);
        rememberQueue(queue);
      });
      [].concat((info && info.queues) || [], (live && live.queue && live.queue.access) || []).forEach((queue) => {
        const id = queue.queueId || queue.id;
        if (!id) return;
        if (!queues.has(id)) queues.set(id, queue.name || id);
        rememberQueue(queue);
      });
      this.queues = Array.from(queues, ([id, name]) => ({ id: id, name: name, loggedIn: loggedIn.has(id) }));
      const raw = [].concat((live && live.interactions) || [], (live && live.viewing) || []);
      const seen = new Set();
      this.interactions = raw.filter((item) => {
        if (!item || item.isCompleted) return false;
        const id = item.interactionId || item.id;
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
      }).map((item) => ({
        id: item.interactionId || item.id,
        label: interactionLabel(item),
        queueId: (item.queue && (item.queue.queueId || item.queue.id)) || "",
        commType: item.commType || "",
        codes: dispositionCodes(item),
        notes: String((item.details && item.details.notes) || item.notes || ""),
        phone: String((item.sourceDetails && (item.sourceDetails.phoneNumber || item.sourceDetails.phone)) || (item.customer && item.customer.phone) || ""),
        status: String(item.status || item.interactionStatus || "").toLowerCase(),
        isHold: item.isHold,
        isMute: item.isMute,
        isMuted: item.isMuted,
        isCompleted: item.isCompleted,
        consultStatus: item.consultStatus || "",
      }));
      if (!this.interactionPinned || this.interactionId === this.skipId) {
        const active = this.interactions.find((item) => item.id !== this.skipId);
        this.interactionId = active ? active.id : "";
        this.interactionPinned = false;
        if (active && active.queueId) this.queueId = active.queueId;
      } else if (this.interactionId && !this.interactions.some((item) => item.id === this.interactionId)) {
        if (this.needsWrap && this.wrapping === this.interactionId) {
          this.needsWrap = true;
        } else {
          this.interactionId = "";
          this.interactionPinned = false;
          this.needsWrap = false;
          this.wrapping = "";
        }
      }
      if (!this.queuePinned || !this.queues.some((queue) => queue.id === this.queueId)) {
        const preferred = this.queues.find((queue) => queue.loggedIn) || this.queues[0];
        if (!this.interactionId || !this.queues.some((queue) => queue.id === this.queueId)) this.queueId = preferred ? preferred.id : "";
        this.queuePinned = false;
      }
      if (this.interactionId) {
        const listed = this.interactions.find((item) => item.id === this.interactionId);
        if (listed) this.applyLive(listed);
        await this.readLiveCall(this.interactionId);
      }
      this.fillContext();
    }

    releaseCall(message) {
      this.skipId = this.interactionId || this.wrapping || this.skipId || "";
      this.handedOffUntil = Date.now() + 8000;
      this.wrapping = "";
      this.needsWrap = false;
      this.wrapPrompted = false;
      this.consulting = false;
      this.consultStep = "";
      this.holding = false;
      this.muted = false;
      this.interactionId = "";
      this.interactionPinned = false;
      this.callNote = "";
      this.actionLog = [];
      if (this.ui && this.ui.wrapPanel) this.ui.wrapPanel.hidden = true;
      if (this.ui && this.ui.wrapNotes) this.ui.wrapNotes.value = "";
      this.paintCallBar();
      if (message) this.toast(message);
    }

    markWrap() {
      if (!this.needsWrap) this.needsWrap = true;
      if (!this.wrapping) this.wrapping = this.interactionId;
      this.holding = false;
      this.consulting = false;
      this.consultStep = "";
      this.muted = false;
    }

    noteLocalAction() {
      this.localActionUntil = Date.now() + 2000;
    }

    queueReload() {
      clearTimeout(this.hostReload);
      this.hostReload = setTimeout(() => {
        if (!this.preview) this.loadContext();
      }, 300);
    }

    sameCall(id) {
      if (!id || !this.interactionId) return true;
      return id === this.interactionId || id === this.wrapping;
    }

    followInteraction(id) {
      if (!id || id === this.interactionId) return;
      this.interactionId = id;
      this.interactionPinned = true;
    }

    handleHostEvent(event) {
      const data = event.data;
      if (!data || typeof data !== "object" || !data.type) return;
      if (data.type === "api-response" || data.type === "api-request" || data.type === "oauth-callback" || data.type === "oauth-config-request") return;
      if (data.type === "interaction-status-changed") {
        if (!this.sameCall(data.interactionId)) return;
        this.applyRemoteStatus(data.interactionId, data.status);
        return;
      }
      if (data.type === "on-interaction-ended") {
        if (!this.sameCall(data.interactionId)) return;
        this.noteEnded(data.interactionId);
        return;
      }
      if (data.type === "on-interaction-accepted" || data.type === "on-interaction-focus-changed") {
        if (!data.interactionId || data.interactionId === this.wrapping) return;
        this.followInteraction(data.interactionId);
        this.needsWrap = false;
        this.queueReload();
        return;
      }
      if (data.type === "on-interaction-updated") {
        const body = data.payload || {};
        const id = data.interactionId || body.interactionId || body.id;
        if (!this.sameCall(id)) return;
        this.applyLive(body);
        this.paintCallBar();
        return;
      }
      if (data.type === "interaction-data-reload") {
        if (!this.sameCall(data.interactionId)) return;
        this.queueReload();
        return;
      }
      if (data.type === "consult-status-changed") {
        if (!this.sameCall(data.interactionId)) return;
        this.applyRemoteConsult(data);
        return;
      }
      if (data.type === "on-complete-as-conference") {
        this.consulting = false;
        this.needsWrap = false;
        this.wrapping = "";
        this.wrapPrompted = false;
        this.interactionPinned = false;
        if (this.ui && this.ui.wrapPanel) this.ui.wrapPanel.hidden = true;
        this.paintCallBar();
        this.queueReload();
        if (Date.now() >= (this.localActionUntil || 0)) this.toast("Conference completed.");
      }
    }

    applyRemoteStatus(id, status) {
      this.followInteraction(id);
      const wasHolding = !!this.holding;
      this.applyLive({ status: status });
      this.paintCallBar();
      this.queueReload();
      if (Date.now() < (this.localActionUntil || 0)) return;
      if (this.holding !== wasHolding) this.toast(this.holding ? "Call is on hold." : "Call resumed.");
    }

    applyRemoteConsult(data) {
      this.followInteraction(data.interactionId);
      const was = !!this.consulting;
      this.applyLive({ consultStatus: data.consultStatus, status: "" });
      this.paintCallBar();
      this.queueReload();
      if (Date.now() < (this.localActionUntil || 0)) return;
      if (data.error) this.toast(String(data.error));
      else if (this.consulting !== was) this.toast(this.consultStep === "connected" ? "Consult connected." : (this.consulting ? "Consult ringing." : "Consult ended."));
    }

    async noteEnded(id) {
      if (Date.now() < (this.handedOffUntil || 0)) {
        this.releaseCall();
        return;
      }
      const data = await infinityRequest("getInteraction", { interactionId: id }).catch(() => null);
      const status = String((data && (data.status || data.interactionStatus)) || "").toLowerCase();
      if (/^(wrapup|wrap-up|acw)$/.test(status)) {
        this.followInteraction(id);
        this.markWrap();
        this.paintCallBar();
        return;
      }
      if (this.needsWrap) return;
      this.releaseCall("Call ended.");
    }

    applyLive(data) {
      if (!data || typeof data !== "object") return;
      const status = String(data.status || data.interactionStatus || "").toLowerCase();
      if (typeof data.isHold === "boolean") this.holding = data.isHold;
      else if (status === "held" || status === "hold" || status === "onhold") this.holding = true;
      else if (status === "connected" || status === "resumed") {
        if (!(this.needsWrap && Date.now() < (this.localActionUntil || 0) + 4000)) this.holding = false;
      }
      if (typeof data.isMute === "boolean") this.muted = data.isMute;
      else if (typeof data.isMuted === "boolean") this.muted = data.isMuted;
      else if (typeof data.muted === "boolean") this.muted = data.muted;
      const consult = String(data.consultStatus || "").toLowerCase();
      if (consult === "connected") {
        this.consulting = true;
        this.consultStep = "connected";
      } else if (consult === "ringing" || consult === "dialing" || consult === "initiated" || consult === "consulting") {
        this.consulting = true;
        this.consultStep = "ringing";
      } else if (consult === "ended" || consult === "failed" || consult === "cancelled" || consult === "canceled" || consult === "idle") {
        this.consulting = false;
        this.consultStep = "";
      }
      if (/^(wrapup|wrap-up|acw)$/i.test(status)) {
        if (Date.now() < (this.handedOffUntil || 0)) return;
        this.markWrap();
      } else if (data.isCompleted === true || /^(ended|disconnected|completed)$/i.test(status)) {
        if (Date.now() < (this.handedOffUntil || 0) || this.needsWrap) return;
        this.releaseCall("Call ended.");
      }
    }

    async readLiveCall(id) {
      const data = await infinityRequest("getInteraction", { interactionId: id }).catch(() => null);
      if (!data || typeof data !== "object") return;
      this.applyLive(data);
      const extra = dispositionCodes(data);
      const live = this.interactions.find((item) => item.id === id);
      if (live && extra.length) live.codes = Array.from(new Set((live.codes || []).concat(extra)));
    }

    async useLiveCall() {
      await this.loadContext();
      if (this.interactionId && this.interactions.some((item) => item.id === this.interactionId)) return true;
      const voice = this.interactions.find((item) => !item.commType || /voice|phone|call/i.test(item.commType)) || this.interactions[0];
      if (!voice) return false;
      this.interactionId = voice.id;
      this.interactionPinned = true;
      if (voice.queueId) this.queueId = voice.queueId;
      this.fillContext();
      return true;
    }

    async rememberPlacedCall(before, created) {
      const nested = created && created.interaction;
      const createdId = String((created && (created.interactionId || created.id)) || (nested && (nested.interactionId || nested.id)) || "");
      let fresh = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (attempt) await new Promise((resolve) => setTimeout(resolve, 700));
        await this.loadContext();
        fresh = this.interactions.find((item) => item.id === createdId) || this.interactions.find((item) => !before.has(item.id));
        if (fresh) break;
      }
      if (!fresh && createdId) {
        this.interactionId = createdId;
        this.interactionPinned = true;
        return;
      }
      if (!fresh) return;
      this.interactionId = fresh.id;
      this.interactionPinned = true;
      if (fresh.queueId) this.queueId = fresh.queueId;
      this.fillContext();
    }

    fillContext() {
      if (!this.ui) return;
      const queue = this.ui.queue;
      const interaction = this.ui.interaction;
      queue.replaceChildren();
      interaction.replaceChildren();
      const noneQueue = document.createElement("option");
      noneQueue.value = "";
      noneQueue.textContent = this.queues.length ? "Select a queue" : "No queues";
      queue.appendChild(noneQueue);
      this.queues.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.name + (item.loggedIn ? " (logged in)" : "");
        queue.appendChild(option);
      });
      const noneCall = document.createElement("option");
      noneCall.value = "";
      noneCall.textContent = this.interactions.length ? "No interaction" : "No active interaction";
      interaction.appendChild(noneCall);
      this.interactions.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.label;
        interaction.appendChild(option);
      });
      queue.value = this.queues.some((item) => item.id === this.queueId) ? this.queueId : "";
      interaction.value = this.interactions.some((item) => item.id === this.interactionId) ? this.interactionId : "";
      this.paintCallBar();
    }

    paintCallBar() {
      if (!this.ui || !this.ui.callBar) return;
      const id = this.wrapping || this.interactionId;
      const live = this.interactions.find((item) => item.id === id);
      this.ui.callBar.hidden = !id;
      if (this.ui.callNotes) this.ui.callNotes.hidden = !id;
      const base = this.needsWrap ? "Call ended. Wrap it up." : (live ? live.label : "This call");
      const flags = this.needsWrap ? [] : [this.holding ? "On hold" : "", this.muted ? "Muted" : "", this.consultStep === "connected" ? "Consult connected" : "", this.consultStep === "ringing" ? "Consult ringing" : ""].filter(Boolean);
      this.ui.callLabel.textContent = flags.length ? base + " · " + flags.join(" · ") : base;
      const ended = !!this.needsWrap;
      if (this.ui.wrap) this.ui.wrap.hidden = !ended;
      if (this.ui.endCall) this.ui.endCall.hidden = ended;
      if (this.ui.hold) this.ui.hold.hidden = ended;
      if (this.ui.mute) this.ui.mute.hidden = ended;
      if (this.ui.dialpadToggle) this.ui.dialpadToggle.hidden = ended;
      if (ended && this.ui.dialpad) this.ui.dialpad.hidden = true;
      if (ended && this.ui.wrapPanel && !this.wrapPrompted) {
        this.wrapPrompted = true;
        this.ui.wrapPanel.hidden = false;
        this.toast("Call ended. Wrap it up.");
      }
      if (!ended) this.wrapPrompted = false;
      const consultReady = this.consultStep === "connected";
      const consultLive = consultReady || this.consultStep === "ringing";
      if (this.ui.complete) this.ui.complete.hidden = !consultLive;
      if (this.ui.completeTransfer) this.ui.completeTransfer.hidden = !consultLive;
      if (this.ui.cancelConsult) this.ui.cancelConsult.hidden = !consultLive;
      if (this.ui.hold) this.ui.hold.textContent = this.holding ? "Resume" : "Hold";
      if (this.ui.mute) this.ui.mute.textContent = this.muted ? "Unmute" : "Mute";
      if (!id && this.ui.dialpad) this.ui.dialpad.hidden = true;
      this.paintWrapActions();
      if (live && this.priorFor !== live.id && live.notes.indexOf("Teams Directory") < 0) {
        this.priorFor = live.id;
        this.priorNotes = live.notes.trim();
      }
      this.paintActionLog();
      const codes = (live && live.codes) || [];
      const select = this.ui.disposition;
      const previous = select.value;
      select.replaceChildren();
      const blank = document.createElement("option");
      blank.value = "";
      blank.textContent = codes.length ? "No disposition" : "No list from this queue";
      select.appendChild(blank);
      codes.forEach((code) => {
        const option = document.createElement("option");
        option.value = code;
        option.textContent = code;
        select.appendChild(option);
      });
      if (codes.indexOf(previous) >= 0) select.value = previous;
      select.hidden = !codes.length;
      this.ui.dispositionText.hidden = !!codes.length;
    }

    paintActionLog() {
      if (!this.ui || !this.ui.actionLogView) return;
      const lines = this.actionLog || [];
      this.ui.actionLogView.hidden = !lines.length;
      this.ui.actionLogView.textContent = lines.length ? "Teams Directory\n" + lines.join("\n") : "";
    }

    noteAction(line) {
      const stamp = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      this.actionLog = (this.actionLog || []).concat(stamp + " " + line).slice(-20);
      this.paintActionLog();
      this.pushCallNotes();
    }

    composedNotes() {
      const typed = String(this.callNote || "").trim();
      const log = (this.actionLog || []).join("\n");
      const block = log ? "Teams Directory\n" + log : "";
      return [String(this.priorNotes || "").trim(), typed, block].filter(Boolean).join("\n\n");
    }

    pushCallNotes() {
      const id = this.wrapping || this.interactionId;
      if (!id) return;
      clearTimeout(this.noteTimer);
      this.noteTimer = setTimeout(() => {
        const notes = this.composedNotes();
        if (!notes) return;
        infinityRequest("updateInteraction", { interactionId: id, notes: notes }).catch(() => {});
      }, 500);
    }

    forgetDefaultAtt() {
      const next = (this.book.groups || []).filter((group) => String(group.name || "").trim().toLowerCase() !== "default att");
      if (next.length === (this.book.groups || []).length) return;
      this.book.groups = next;
      if (!next.some((group) => group.id === this.book.defaultGroupId)) this.book.defaultGroupId = (next[0] && next[0].id) || "";
      if (!next.some((group) => group.id === this.activeGroupId)) this.activeGroupId = this.book.defaultGroupId || (next[0] && next[0].id) || "";
      this.saveBook();
    }

    async endCall() {
      if (!this.interactionId) await this.useLiveCall();
      const id = this.interactionId || this.wrapping;
      if (!id) {
        this.toast("There is no call to end.");
        return;
      }
      this.noteLocalAction();
      this.toast("Ending the call…");
      try {
        await infinityRequest("endInteraction", { interactionId: id });
        this.wrapping = id;
        this.needsWrap = true;
        this.wrapPrompted = true;
        this.interactionPinned = true;
        this.holding = false;
        this.consulting = false;
        this.noteAction("Ended the call");
        this.ui.wrapPanel.hidden = false;
        this.paintWrapActions();
        this.paintCallBar();
        this.toast("Call ended. Finish the wrap-up here.");
        await this.loadContext();
        this.needsWrap = true;
        this.wrapping = this.wrapping || id;
        this.paintCallBar();
      } catch (error) {
        this.toast(error.message || "Could not end the call.");
      }
    }

    paintWrapActions() {
      const box = this.ui && this.ui.wrapActions;
      if (!box) return;
      const id = this.wrapping || this.interactionId;
      const live = this.interactions.find((item) => item.id === id);
      const config = (live && this.queueConfig && this.queueConfig[live.queueId]) || {};
      box.replaceChildren();
      const add = (choice, label) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        if (choice === "resolved") button.className = "primary";
        button.addEventListener("click", () => this.finishChoice(choice));
        box.appendChild(button);
      };
      add("resolved", "Close resolved");
      add("unresolved", "Close unresolved");
      if (queueAllows(config, ["voiceCallback", "callback", "showVoiceCallback", "showCallback"])) add("callback", "Callback");
      ((live && live.codes) || []).forEach((code) => add("code:" + code, code));
    }

    async finishChoice(choice) {
      const id = this.wrapping || this.interactionId;
      if (!id) {
        this.toast("There is no call to finish.");
        return;
      }
      const live = this.interactions.find((item) => item.id === id);
      const notes = this.composedNotes();
      try {
        try { await infinityRequest("endInteraction", { interactionId: id }); } catch { /* already ended */ }
        if (choice === "unresolved") {
          await infinityRequest("closeUnresolved", { interactionId: id });
          this.noteAction("Closed unresolved");
        } else if (choice === "callback") {
          const phone = this.lastDialed || (live && live.phone) || "";
          if (!phone) throw new Error("This call has no number to schedule a callback.");
          await infinityRequest("createInteraction", {
            commType: "voice",
            subCommType: "callback",
            queueId: (live && live.queueId) || this.queueId,
            to: phone,
            phone: phone,
            navigateTo: false,
          });
          try {
            const params = { interactionId: id };
            if (notes) params.notes = notes;
            await infinityRequest("wrapUpInteraction", params);
          } catch { /* the callback was created */ }
          this.noteAction("Scheduled a callback to " + phone);
        } else {
          const coded = choice.indexOf("code:") === 0 ? choice.slice(5) : "";
          const typed = ((this.ui.disposition && this.ui.disposition.value) || (this.ui.dispositionText && this.ui.dispositionText.value) || "").trim();
          const params = { interactionId: id };
          const dispositionCode = coded || typed;
          if (dispositionCode) params.dispositionCode = dispositionCode;
          if (notes) params.notes = notes;
          await infinityRequest("wrapUpInteraction", params);
          this.noteAction(dispositionCode ? "Closed resolved: " + dispositionCode : "Closed resolved");
        }
        this.wrapping = "";
        this.consulting = false;
        this.holding = false;
        this.muted = false;
        this.needsWrap = false;
        this.wrapPrompted = false;
        if (this.interactionId === id) {
          this.interactionId = "";
          this.interactionPinned = false;
        }
        this.ui.wrapPanel.hidden = true;
        this.callNote = "";
        this.actionLog = [];
        this.priorNotes = "";
        this.priorFor = "";
        if (this.ui.wrapNotes) this.ui.wrapNotes.value = "";
        this.toast("Call finished.");
        await this.loadContext();
        this.paintCallBar();
      } catch (error) {
        const message = (error && error.message) || "";
        if (/not found|unknown interaction|already|completed|no interaction|does not exist|invalid/i.test(message)) {
          this.releaseCall("That call is already finished.");
          return;
        }
        this.wrapping = id;
        this.toast(message || "Infinity refused that option.");
      }
    }

    async finishWrap() {
      return this.finishChoice("resolved");
    }

    schedulePresence() {
      if (this.preview || this.presenceBlocked) return;
      if (!this.presenceToken && !this.token) return;
      clearTimeout(this.presenceTimer);
      this.presenceTimer = setTimeout(() => this.refreshPresence(), 200);
    }

    async restoreBookFromDatabase() {
      const saved = await idbGet("book");
      if (bookScore(saved) <= bookScore(this.book)) return;
      this.book = saved;
      this.activeGroupId = this.book.defaultGroupId || (this.book.groups[0] && this.book.groups[0].id) || this.activeGroupId || "";
      startup("Restored " + this.book.groups.length + " groups from the browser database");
      if (this.ui) {
        this.fillGroups();
        if (!this.query.trim()) this.renderLists();
      }
    }

    async restoreDirectory() {
      let saved = readToken();
      if (!saved) saved = await idbGet(TOKEN_KEY);
      if (!saved || (!saved.token && !saved.refresh)) return;
      const expMs = Number(saved.exp || 0) * 1000;
      const usable = saved.token && (!expMs || expMs > Date.now() + 120000);
      if (usable) {
        this.token = saved.token;
        this.upn = saved.upn || this.upn || "";
        return;
      }
      if (!saved.refresh) {
        if (saved.token) {
          this.token = saved.token;
          this.upn = saved.upn || "";
        }
        return;
      }
      try {
        const data = await refreshDirectoryToken(saved);
        const payload = decodeJwt(data.access_token);
        this.token = data.access_token;
        this.captureFromToken(data.access_token);
        this.upn = (payload && (payload.preferred_username || payload.upn)) || saved.upn || "";
        const exp = (payload && payload.exp) || (data.expires_in ? Math.floor(Date.now() / 1000) + Number(data.expires_in) : 0);
        writeToken(this.token, this.upn, exp, data.refresh_token || saved.refresh);
      } catch {
        if (saved.token) {
          this.token = saved.token;
          this.upn = saved.upn || "";
        }
      }
    }

    async restorePresence() {
      const saved = readPresence();
      if (!saved) return;
      this.presenceClientId = saved.clientId || this.clientId;
      if (this.ui && this.ui.presenceClient) this.ui.presenceClient.value = saved.clientId && saved.clientId !== this.clientId ? saved.clientId : "";
      if (saved.token && (!saved.exp || saved.exp * 1000 > Date.now() + 60000)) {
        this.presenceToken = saved.token;
        return;
      }
      if (!saved.refresh) return;
      try {
        const data = await refreshPresenceToken(saved);
        const payload = decodeJwt(data.access_token);
        this.presenceToken = data.access_token;
        this.presenceClientId = saved.clientId || this.clientId;
        writePresence({
          token: data.access_token,
          refresh: data.refresh_token || saved.refresh,
          exp: (payload && payload.exp) || 0,
          upn: (payload && (payload.preferred_username || payload.upn)) || saved.upn || "",
          clientId: this.presenceClientId,
        });
      } catch { /* the panel opens if a live presence call is refused */ }
    }

    async signInPresence() {
      if (this.busy) return;
      const clientId = (this.ui.presenceClient.value || "").trim() || this.presenceClientId || this.clientId;
      this.busy = true;
      this.ui.presenceCopy.textContent = "Opening Microsoft sign-in for presence…";
      try {
        if (this.oauth) this.oauth.cancel();
        const verifier = randomVerifier(64);
        const challenge = await codeChallenge(verifier);
        const state = randomVerifier(16);
        const auth = new URL(this.authority + "/oauth2/v2.0/authorize");
        auth.searchParams.set("client_id", clientId);
        auth.searchParams.set("response_type", "code");
        auth.searchParams.set("response_mode", "query");
        auth.searchParams.set("redirect_uri", this.redirectUri);
        auth.searchParams.set("scope", PRESENCE_SCOPES.join(" "));
        auth.searchParams.set("code_challenge", challenge);
        auth.searchParams.set("code_challenge_method", "S256");
        auth.searchParams.set("state", state);
        this.captureFromAuthorizeUrl(auth.toString());
        auth.searchParams.set("prompt", "consent");
        const popup = window.open(auth.toString(), "teams_directory_presence", "width=520,height=680");
        if (!popup) {
          this.ui.presenceCopy.textContent = "The browser blocked the sign-in window. Allow popups for Infinity, then try again.";
          return;
        }
        const token = await this.waitForHelper(popup, verifier, clientId);
        const payload = decodeJwt(token.access_token);
        const scopes = String((payload && payload.scp) || "");
        if (!/Presence\.Read/.test(scopes)) {
          this.ui.presenceClientWrap.hidden = false;
          this.ui.presenceCopy.textContent = "Microsoft signed that account in, but the token does not include Presence.Read.All. Use an app registration that has that permission, enter its client ID, and sign in again.";
          return;
        }
        this.presenceToken = token.access_token;
        this.presenceClientId = clientId;
        this.presenceBlocked = false;
        this.presenceDismissed = false;
        writePresence({
          token: token.access_token,
          refresh: token.refresh_token || "",
          exp: (payload && payload.exp) || 0,
          upn: (payload && (payload.preferred_username || payload.upn)) || "",
          clientId: clientId,
        });
        this.ui.presence.hidden = true;
        this.toast("Presence account saved" + (payload && payload.preferred_username ? " for " + payload.preferred_username : "") + ".");
        this.refreshPresence();
      } catch (error) {
        if (error && error.cancelled) return;
        const message = (error && error.message) || "Presence sign-in did not finish.";
        if (/scope|AADSTS|consent|application|client/i.test(message)) this.ui.presenceClientWrap.hidden = false;
        this.ui.presenceCopy.textContent = message;
      } finally {
        this.busy = false;
      }
    }

    showPresenceGate(message) {
      if (!this.ui || !this.ui.presence || this.presenceDismissed) return;
      this.ui.presence.hidden = false;
      this.ui.presenceCopy.textContent = message;
    }

    async refreshPresence(onlyId) {
      if (this.presenceReady) {
        try { await this.presenceReady; } catch { /* ignore */ }
        this.presenceReady = null;
      }
      const now = Date.now();
      if (onlyId && this.presenceFetched && now - (this.presenceFetched[onlyId] || 0) < 3000) return;
      const ids = onlyId
        ? [onlyId].filter(isGuid)
        : (this.ui ? Array.from(this.ui.list.querySelectorAll(".pip[data-person], .dot[data-person]")).map((dot) => dot.dataset.person).filter(isGuid).slice(0, MAX) : []);
      const token = this.presenceToken || this.token;
      if (!token || !ids.length || this.presenceBlocked) return;
      this.presenceFetched = this.presenceFetched || {};
      ids.forEach((id) => { this.presenceFetched[id] = now; });
      try {
        const response = await fetch(GRAPH + "/communications/getPresencesByUserId", {
          method: "POST",
          headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
          body: JSON.stringify({ ids: ids }),
        });
        const body = await response.json().catch(() => ({}));
        if (response.status === 401 || response.status === 403) {
          this.presenceBlocked = true;
          const detail = (body.error && body.error.message) || "Microsoft refused the presence request.";
          const who = this.presenceToken ? "The saved presence account was refused. " : "The directory sign-in cannot read other people's presence. ";
          this.showPresenceGate(who + detail + " Sign in with an account that has Presence.Read.All. That account is saved in this browser.");
          return;
        }
        if (!response.ok) return;
        (body.value || []).forEach((item) => {
          this.presence[item.id] = { availability: item.availability || "", activity: item.activity || "" };
        });
        this.paintPresence();
      } catch { /* presence is optional */ }
    }

    paintPresence() {
      if (!this.ui) return;
      this.ui.list.querySelectorAll(".pip[data-person], .dot[data-person]").forEach((dot) => {
        const shown = this.presence[dot.dataset.person];
        if (!shown) return;
        dot.dataset.availability = shown.availability || "";
        const card = dot.closest("article");
        const label = card && card.querySelector(".presence");
        if (label) label.textContent = presenceLabel(shown);
        if (card && card.classList.contains("compact") && this.statusFilter) card.hidden = this.statusBucket({ id: dot.dataset.person }) !== this.statusFilter;
      });
    }

    async placeCall(person, phone, asExtension) {
      const typed = String(phone || person.dial || (person.phones && person.phones[0]) || "").trim();
      const digits = typed.replace(/\D/g, "");
      const extension = asExtension || (digits.length >= 2 && digits.length <= 6 && typed.replace(/[^\d]/g, "") === digits);
      const number = extension ? digits : toE164(typed);
      if (!number) {
        this.toast(typed ? "Add an area code. Infinity dials that number as E.164." : "Enter a phone number to call.");
        return;
      }
      if (!this.queueId) {
        this.askCallFrom("queue", "Call", () => this.placeCall(person, phone, asExtension));
        return;
      }
      try {
        const before = new Set(this.interactions.map((item) => item.id));
        const created = await infinityRequest("createInteraction", {
          commType: "voice",
          queueId: this.queueId,
          to: number,
          phone: number,
          name: person.displayName,
          navigateTo: false,
        });
        await this.rememberPlacedCall(before, created);
        if (this.notedCall !== this.interactionId) {
          this.notedCall = this.interactionId;
          this.actionLog = [];
          this.callNote = "";
          if (this.ui.wrapNotes) this.ui.wrapNotes.value = "";
        }
        this.consulting = false;
        this.holding = false;
        this.muted = false;
        this.needsWrap = false;
        this.wrapPrompted = false;
        this.lastDialed = number;
        this.noteAction("Called " + (person.displayName || "contact") + " at " + number);
        this.toast("Calling " + number + ". Right-click the next person to transfer or conference this call.");
      } catch (error) {
        this.toast(error.message || "Call failed.");
      }
    }

    async transfer(person, chosen) {
      const started = await this.consult(person, chosen, true);
      if (!started) return;
      this.toast("First caller is on hold. When " + (person.displayName || "they") + " answers, click Complete transfer.");
    }

    async consult(person, chosen, quiet) {
      if (!await this.useLiveCall()) {
        this.askCallFrom("interaction", "Consult", () => this.consult(person, chosen, quiet));
        return false;
      }
      const typed = String(chosen || person.dial || (person.phones && person.phones[0]) || "").trim();
      const email = typed.indexOf("@") >= 0 ? typed : "";
      const digits = typed.replace(/\D/g, "");
      const extension = !email && digits.length >= 2 && digits.length <= 6 && typed.replace(/[^\d]/g, "") === digits;
      const phone = email ? "" : (extension ? digits : toE164(typed));
      const mail = email || person.mail || person.userPrincipalName || "";
      if (typed && !email && !phone) {
        this.toast("Add an area code. Infinity dials that number as E.164.");
        return false;
      }
      this.noteLocalAction();
      try {
        await infinityRequest("consultCall", phone
          ? { interactionId: this.interactionId, phoneNumber: phone }
          : { interactionId: this.interactionId, transferTo: mail });
        if (!quiet) {
          this.noteAction("Consulted " + (person.displayName || "contact") + (phone ? " at " + phone : ""));
          this.toast("Consulting " + (phone || person.displayName) + ". When they answer, complete the transfer, complete the conference, or cancel.");
        }
        this.consulting = true;
        this.consultStep = "ringing";
        this.paintCallBar();
        return true;
      } catch (error) {
        this.toast(error.message || "Consult failed.");
        return false;
      }
    }

    async conferenceWith(person, chosen) {
      const started = await this.consult(person, chosen, true);
      if (!started) return;
      this.consulting = true;
      this.consultStep = "ringing";
      this.paintCallBar();
      this.toast("Consulting " + (person.displayName || "them") + ". When they answer, complete the transfer, complete the conference, or cancel.");
    }

    async conference() {
      if (!await this.useLiveCall()) {
        this.askCallFrom("interaction", "Complete conference", () => this.conference());
        return;
      }
      this.noteLocalAction();
      try {
        await infinityRequest("completeConference", { interactionId: this.interactionId });
        this.consulting = false;
        this.consultStep = "";
        this.needsWrap = false;
        this.wrapping = "";
        this.wrapPrompted = false;
        this.interactionPinned = false;
        if (this.ui && this.ui.wrapPanel) this.ui.wrapPanel.hidden = true;
        this.noteAction("Completed the conference");
        this.toast("Conference completed. You are still on the call.");
        await this.loadContext();
        if (this.interactionId) this.interactionPinned = true;
        this.paintCallBar();
      } catch (error) {
        this.toast(error.message || "Could not complete the conference. They may still need to answer.");
      }
    }

    async completeTransfer() {
      if (!await this.useLiveCall()) {
        this.askCallFrom("interaction", "Complete transfer", () => this.completeTransfer());
        return;
      }
      this.noteLocalAction();
      try {
        await infinityRequest("completeAttendedTransfer", { interactionId: this.interactionId });
        this.consulting = false;
        this.noteAction("Completed the transfer");
        this.releaseCall("Transfer completed.");
        await this.loadContext();
      } catch (error) {
        this.toast(error.message || "Could not complete the transfer. They may still need to answer.");
      }
    }

    async cancelConsult() {
      if (!this.interactionId) return;
      this.noteLocalAction();
      try {
        await infinityRequest("attendedTransferCancel", { interactionId: this.interactionId });
        this.consulting = false;
        this.consultStep = "";
        this.noteAction("Canceled the consult");
        this.toast("Consult canceled. You are back with the caller.");
        this.paintCallBar();
      } catch (error) {
        this.toast(error.message || "Could not cancel the consult.");
      }
    }

    async holdCall() {
      if (!this.interactionId) return;
      this.noteLocalAction();
      try {
        if (this.holding) {
          await infinityRequest("resumeInteraction", { interactionId: this.interactionId });
          this.holding = false;
          this.noteAction("Resumed the call");
          this.toast("Call resumed.");
        } else {
          await infinityRequest("holdInteraction", { interactionId: this.interactionId });
          this.holding = true;
          this.noteAction("Placed the call on hold");
          this.toast("Call on hold.");
        }
        this.paintCallBar();
      } catch (error) {
        this.toast(error.message || "Could not change hold.");
      }
    }

    async muteCall() {
      if (!this.interactionId) return;
      this.noteLocalAction();
      try {
        if (this.muted) {
          await infinityRequest("unmuteInteraction", { interactionId: this.interactionId });
          this.muted = false;
          this.toast("Microphone on.");
        } else {
          await infinityRequest("muteInteraction", { interactionId: this.interactionId });
          this.muted = true;
          this.toast("Microphone muted.");
        }
        this.paintCallBar();
      } catch (error) {
        this.toast(error.message || "Could not change mute.");
      }
    }

    async sendDigit(digit) {
      if (!this.interactionId) {
        this.toast("There is no call for the dialpad.");
        return;
      }
      try {
        await infinityRequest("sendDialpadDigit", { digit: digit, interactionId: this.interactionId, noSendDialTone: false });
      } catch (error) {
        this.toast(error.message || "Could not send " + digit + ".");
      }
    }

    email(person) {
      const mail = person.mail || person.userPrincipalName;
      if (!mail) {
        this.toast("This contact has no email address.");
        return;
      }
      const link = document.createElement("a");
      link.href = "mailto:" + mail;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
    }

    openTeams(person, kind) {
      const mail = person.mail || person.userPrincipalName;
      if (!mail) {
        this.toast("This contact has no email for Teams.");
        return;
      }
      if (kind === "meeting") {
        window.open("https://teams.microsoft.com/l/meeting/new?attendees=" + encodeURIComponent(mail) + "&subject=" + encodeURIComponent("Meeting with " + (person.displayName || mail)), "_blank", "noopener");
        return;
      }
      const tab = window.open("https://teams.microsoft.com/l/chat/0/0?users=" + encodeURIComponent(mail), "_blank", "noopener");
      if (!tab) this.toast("Allow popups to open the Teams chat.");
    }

    askCallFrom(needs, label, run) {
      this.pendingCallNeeds = needs;
      this.pendingCall = run;
      if (!this.ui || !this.ui.callFrom) return;
      this.ui.callGo.textContent = label;
      this.ui.callFrom.classList.add("open");
      this.toast(needs === "queue" ? "Choose the queue to call from, then continue." : "Choose the interaction, then continue.");
    }

    contactChoices(person) {
      const shared = (this.shared[person.id] && this.shared[person.id].phones) || [];
      const phones = phoneParts([].concat(person.phones || [], shared));
      const emails = [];
      const seen = new Set();
      [person.mail, person.userPrincipalName].concat(person.emails || []).forEach((mail) => {
        const value = String(mail || "").trim();
        const key = value.toLowerCase();
        if (!value || value.indexOf("@") < 0 || seen.has(key)) return;
        seen.add(key);
        emails.push(value);
      });
      return { phones: phones, emails: emails };
    }

    openActionMenu(person, event) {
      if (event.target.closest("input, textarea")) return;
      event.preventDefault();
      event.stopPropagation();
      this.closeActionMenu();
      const choices = this.contactChoices(person);
      const menu = document.createElement("div");
      menu.className = "action-menu";
      menu.dataset.actionMenu = "1";
      const addAction = (label, items, run) => {
        if (!items.length) return;
        if (items.length === 1) {
          const button = document.createElement("button");
          button.type = "button";
          const name = document.createElement("span");
          name.className = "act";
          name.textContent = label;
          const detail = document.createElement("span");
          detail.className = "detail";
          detail.textContent = " · " + items[0].label;
          button.append(name, detail);
          button.addEventListener("click", () => {
            this.closeActionMenu();
            run(items[0].value);
          });
          menu.appendChild(button);
          return;
        }
        const button = document.createElement("button");
        button.type = "button";
        const name = document.createElement("span");
        name.className = "act";
        name.textContent = label;
        button.appendChild(name);
        const list = document.createElement("div");
        list.hidden = true;
        items.forEach((item) => {
          const choice = document.createElement("button");
          choice.type = "button";
          choice.className = "choice";
          choice.textContent = item.label;
          choice.addEventListener("click", () => {
            this.closeActionMenu();
            run(item.value);
          });
          list.appendChild(choice);
        });
        button.addEventListener("click", () => { list.hidden = !list.hidden; });
        menu.append(button, list);
      };
      const phoneItems = choices.phones.map((phone) => ({ label: phone.label + " " + phone.number, value: phone }));
      const mailItems = choices.emails.map((mail) => ({ label: mail, value: mail }));
      addAction("Call", phoneItems, (phone) => this.placeCall(person, phone.number, phone.label === "Ext"));
      addAction("Transfer", phoneItems.concat(mailItems), (item) => this.transfer(person, item.number || item));
      addAction("Consult", phoneItems.concat(mailItems), (item) => this.consult(person, item.number || item));
      addAction("Chat", mailItems, (mail) => this.openTeams(Object.assign({}, person, { mail: mail }), "chat"));
      addAction("Email", mailItems, (mail) => this.email(Object.assign({}, person, { mail: mail })));
      addAction("Meeting", mailItems, (mail) => this.openTeams(Object.assign({}, person, { mail: mail }), "meeting"));
      addAction("Conference", phoneItems.concat(mailItems), (item) => this.conferenceWith(person, item.number || item));
      if (this.consultStep === "ringing" || this.consultStep === "connected") {
        const complete = document.createElement("button");
        complete.type = "button";
        const completeName = document.createElement("span");
        completeName.className = "act";
        completeName.textContent = "Complete conference";
        complete.appendChild(completeName);
        complete.addEventListener("click", () => {
          this.closeActionMenu();
          this.conference();
        });
        const transfer = document.createElement("button");
        transfer.type = "button";
        const transferName = document.createElement("span");
        transferName.className = "act";
        transferName.textContent = "Complete transfer";
        transfer.appendChild(transferName);
        transfer.addEventListener("click", () => {
          this.closeActionMenu();
          this.completeTransfer();
        });
        const cancel = document.createElement("button");
        cancel.type = "button";
        const cancelName = document.createElement("span");
        cancelName.className = "act";
        cancelName.textContent = "Cancel consult";
        cancel.appendChild(cancelName);
        cancel.addEventListener("click", () => {
          this.closeActionMenu();
          this.cancelConsult();
        });
        menu.append(complete, transfer, cancel);
      }
      addAction("Copy", phoneItems.map((item) => ({ label: item.label, value: item.value.number })).concat(mailItems), (text) => this.copyText(text));
      if (!menu.children.length) {
        const note = document.createElement("button");
        note.type = "button";
        note.disabled = true;
        note.textContent = "No number or email";
        menu.prepend(note);
      }
      this.shadowRoot.appendChild(menu);
      const width = 240;
      const left = Math.max(8, Math.min(event.clientX, window.innerWidth - width - 8));
      const top = Math.max(8, Math.min(event.clientY, window.innerHeight - 40));
      menu.style.left = left + "px";
      menu.style.top = top + "px";
      this.actionMenu = menu;
      const closer = (click) => {
        if (click.target && click.target.closest && click.target.closest("[data-action-menu]")) return;
        this.closeActionMenu();
      };
      this.actionCloser = closer;
      setTimeout(() => this.shadowRoot.addEventListener("click", closer), 0);
    }

    async copyText(text) {
      const value = String(text || "");
      if (!value) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(value);
        else throw new Error("clipboard");
      } catch {
        const area = document.createElement("textarea");
        area.value = value;
        this.shadowRoot.appendChild(area);
        area.select();
        try { document.execCommand("copy"); } catch { /* the toast still tells them what was selected */ }
        area.remove();
      }
      this.toast("Copied " + value);
    }

    closeActionMenu() {
      if (this.actionMenu) this.actionMenu.remove();
      this.actionMenu = null;
      if (this.actionCloser) this.shadowRoot.removeEventListener("click", this.actionCloser);
      this.actionCloser = null;
    }

    groupHeading(group) {
      const row = document.createElement("div");
      row.className = "section-row";
      row.appendChild(section(group ? group.name : "Saved groups"));
      if (!group) return row;
      if (this.pendingDeleteId === group.id) {
        const yes = document.createElement("button");
        yes.type = "button";
        yes.className = "section-delete danger";
        yes.textContent = "Delete " + (group.name || "this group") + "?";
        yes.addEventListener("click", (event) => {
          event.stopPropagation();
          this.removeGroup(group);
        });
        const no = document.createElement("button");
        no.type = "button";
        no.className = "section-delete";
        no.textContent = "Cancel";
        no.addEventListener("click", (event) => {
          event.stopPropagation();
          this.pendingDeleteId = "";
          this.renderLists();
        });
        row.append(yes, no);
        return row;
      }
      const del = document.createElement("button");
      del.type = "button";
      del.className = "section-delete";
      del.textContent = "Delete group";
      del.addEventListener("click", (event) => {
        event.stopPropagation();
        this.pendingDeleteId = group.id;
        this.renderLists();
      });
      row.appendChild(del);
      return row;
    }

    toast(message) {
      const node = this.ui && this.ui.toast;
      if (!node) return;
      node.hidden = false;
      node.textContent = message;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => { node.hidden = true; }, 6000);
    }

    toggleMember(person) {
      const current = this.openGroup();
      const inCurrent = current && current.people.some((item) => item.id === person.id);
      if (inCurrent) {
        this.removeFromGroup(current, person);
        return;
      }
      if (this.book.groups.length) {
        this.pendingFavorite = person;
        this.showFavoritePicker(person);
        return;
      }
      this.addToGroup(this.ensureGroup(), person);
    }

    showFavoritePicker(person) {
      const box = this.ui.favGroups;
      box.replaceChildren();
      this.ui.favTitle.textContent = "Add " + (person.displayName || "this contact") + " to which group?";
      this.book.groups.forEach((group) => {
        const button = document.createElement("button");
        button.type = "button";
        const already = group.people.some((item) => item.id === person.id);
        button.textContent = already ? "Already in " + group.name : group.name;
        button.disabled = already;
        button.addEventListener("click", () => {
          this.addToGroup(group, person);
          this.pendingFavorite = null;
          this.ui.fav.hidden = true;
        });
        box.appendChild(button);
      });
      this.ui.fav.hidden = false;
    }

    addToGroup(group, person) {
      const hidden = new Set(group.hidden || []);
      hidden.delete(person.id);
      if (!group.people.some((item) => item.id === person.id)) {
        group.people = [slim(person)].concat(group.people).slice(0, MAX);
        group.extra = [slim(person)].concat(group.extra || []).slice(0, MAX);
      }
      group.hidden = Array.from(hidden);
      this.activeGroupId = group.id;
      this.saveBook();
      this.fillGroups();
      this.renderLists();
      this.toast("Saved in " + group.name + ".");
    }

    removeFromGroup(group, person) {
      const hidden = new Set(group.hidden || []);
      group.people = group.people.filter((item) => item.id !== person.id);
      group.extra = (group.extra || []).filter((item) => item.id !== person.id);
      hidden.add(person.id);
      group.hidden = Array.from(hidden);
      this.saveBook();
      this.renderLists();
    }

    editMember(id, displayName, note) {
      const group = this.ensureGroup();
      group.edits = group.edits || {};
      group.edits[id] = Object.assign({}, group.edits[id], { displayName: displayName, note: note });
      if (!group.people.some((item) => item.id === id)) {
        const found = this.results.concat((this.opened && this.opened.people) || []).find((item) => item.id === id);
        if (found) group.people = [slim(found)].concat(group.people).slice(0, MAX);
      }
      this.saveBook();
    }

    createGroup() {
      if (!this.keepGroupEdits()) return;
      const group = makeGroup("New group", "manual", "", []);
      this.book.groups.push(group);
      this.activeGroupId = group.id;
      this.saveBook();
      this.fillGroups();
      this.renderLists();
      if (this.ui.groupName) this.ui.groupName.focus();
    }

    saveGroup() {
      const group = this.openGroup();
      if (!group) return;
      group.name = (this.ui.groupName.value || "").trim() || "Untitled group";
      group.note = this.ui.groupNote.value || "";
      this.ui.groupName.value = group.name;
      this.saveBook();
      this.fillGroups();
      this.renderLists();
      this.paintGroupSave();
      this.toast("Saved " + group.name + ".");
    }

    unsavedGroup() {
      const group = this.openGroup();
      if (!group || !this.ui || !this.ui.groupName) return false;
      return (this.ui.groupName.value || "") !== (group.name || "") || (this.ui.groupNote.value || "") !== (group.note || "");
    }

    paintGroupSave() {
      if (!this.ui || !this.ui.saveGroup) return;
      const dirty = this.unsavedGroup();
      this.ui.saveGroup.hidden = !dirty;
      this.ui.saveGroup.textContent = "Save changes";
      this.ui.saveGroup.classList.toggle("primary", dirty);
    }

    keepGroupEdits() {
      if (!this.unsavedGroup()) return true;
      return window.confirm("Group name or note is not saved. Leave and lose those changes?");
    }

    renameGroup(name) {
      this.ui.groupName.value = name;
      this.paintGroupSave();
    }

    noteGroup(note) {
      const group = this.openGroup();
      if (!group) return;
      group.note = note;
      this.saveBook();
    }

    makeLanding() {
      const group = this.openGroup();
      if (!group) {
        this.toast("Create or select a group first.");
        return;
      }
      this.book.defaultGroupId = group.id;
      this.saveBook();
      this.fillGroups();
      this.renderLists();
      this.toast(group.name + " will open the next time you sign in.");
    }

    configPayload() {
      return JSON.stringify({
        kind: "infinity-teams-directory-config",
        version: 1,
        exportedAt: new Date().toISOString(),
        savedFor: this.upn || "",
        storeUrl: this.storeBase(),
        note: "Restore onto any sign-in. The username does not have to match.",
        book: this.book,
      }, null, 2);
    }

    startupText() {
      const head = [
        "Teams Directory startup log",
        "Page: " + location.href,
        "Browser: " + navigator.userAgent,
        "Signed in as: " + (this.upn || "not signed in"),
      ];
      return head.concat(PREVIOUS_LOG ? ["", "Earlier:", PREVIOUS_LOG, "", "This session:"] : []).concat(STARTUP).join("\n");
    }

    async downloadStartupLog() {
      const text = this.startupText();
      const name = "teams-directory-startup-log.txt";
      if (window.showSaveFilePicker) {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: name,
            types: [{ description: "Text", accept: { "text/plain": [".txt"] } }],
          });
          const writable = await handle.createWritable();
          await writable.write(text);
          await writable.close();
          this.toast("Saved " + (handle.name || name) + ".");
          return;
        } catch (error) {
          if (error && error.name === "AbortError") return;
        }
      }
      this.configText = text;
      this.ui.exportHelp.textContent = "Choose a folder, or copy the log and paste it into a text file named " + name + ".";
      this.ui.exportPanel.hidden = false;
      this.showConfigText(text);
      this.toast("No file was saved. Choose a folder, or copy the log.");
    }

    emailStartupLog() {
      const text = this.startupText();
      const limit = 1500;
      const body = text.length > limit ? text.slice(-limit) + "\n\nThe log was cut to fit an email. Download the startup log and attach that file if they need the whole thing." : text;
      const link = document.createElement("a");
      link.href = "mailto:?subject=" + encodeURIComponent("Teams Directory startup log") + "&body=" + encodeURIComponent(body);
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
    }

    async downloadConfig() {
      this.configText = this.configPayload();
      if (this.ui.exportHelp) this.ui.exportHelp.textContent = "The automatic download did not leave a file you can open. Choose a folder, or copy the config and paste it into a text file named teams-directory-config.json.";
      const result = await this.writeConfigFile(this.configText);
      if (result === true) return;
      this.ui.exportPanel.hidden = false;
      if (result !== "cancel") this.toast("No file was saved. Choose a folder, or copy the config.");
    }

    async chooseConfigFolder() {
      this.configText = this.configText || this.configPayload();
      if (await this.writeConfigFile(this.configText) === true) {
        this.ui.exportPanel.hidden = true;
        return;
      }
      this.toast("This window cannot open a folder picker. Use Copy config instead.");
    }

    async writeConfigFile(text) {
      const name = "teams-directory-config.json";
      if (!window.showSaveFilePicker) return false;
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: name,
          types: [{ description: "Teams Directory config", accept: { "application/json": [".json"] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(text);
        await writable.close();
        this.toast("Saved " + (handle.name || name) + ". Open the folder you just selected to confirm it is there.");
        return true;
      } catch (error) {
        if (error && error.name === "AbortError") return "cancel";
        return false;
      }
    }

    async copyConfig() {
      const text = this.configText || this.configPayload();
      try {
        await navigator.clipboard.writeText(text);
        this.toast("Copied. Paste it into Notepad and save it as teams-directory-config.json.");
      } catch {
        this.toast("Copy was blocked. Select the text in the box below and copy it yourself.");
        this.showConfigText(text);
      }
    }

    showConfigText(text) {
      let box = this.ui.exportPanel.querySelector("textarea");
      if (!box) {
        box = document.createElement("textarea");
        box.rows = 8;
        box.readOnly = true;
        this.ui.exportPanel.appendChild(box);
      }
      box.value = text;
      box.focus();
      box.select();
    }

    restoreConfig(file) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result || ""));
          const book = data && data.book && Array.isArray(data.book.groups) ? data.book : (data && Array.isArray(data.groups) ? data : null);
          if (!book) throw new Error("That file is not a Teams Directory config.");
          const previous = (data && (data.savedFor || data.upn)) || "";
          const current = this.upn || "";
          let message = "Restore groups, notes, and numbers onto this browser?";
          if (previous && current && previous.toLowerCase() !== current.toLowerCase()) {
            message = "This file was saved for " + previous + ". You are signed in as " + current + ". Restore it for " + current + "? The username does not have to match.";
          } else if (previous && !current) {
            message = "This file was saved for " + previous + ". Restore it here? It will follow the next sign-in even if the username changed.";
          } else if (current) {
            message = "Restore groups, notes, and numbers for " + current + "?";
          }
          if (!window.confirm(message)) return;
          this.book = { defaultGroupId: book.defaultGroupId || "", groups: book.groups };
          if (data && data.storeUrl && !this.infinityStoreUrl()) {
            this.storeUrl = String(data.storeUrl).trim().replace(/\/$/, "");
            try { localStorage.setItem(STORE_KEY, this.storeUrl); } catch { /* ignore */ }
          }
          this.activeGroupId = this.book.defaultGroupId || (this.book.groups[0] && this.book.groups[0].id) || "";
          this.focusId = "";
          this.dirty = false;
          this.draft = null;
          this.opened = null;
          this.saveBook();
          writePending(this.book);
          this.fillGroups();
          this.renderLists();
          this.toast(current ? "Config restored for " + current + "." : "Config restored. It will follow the next sign-in.");
        } catch (error) {
          this.toast((error && error.message) || "Could not read that config file.");
        }
      };
      reader.readAsText(file);
    }

    removeGroup(group) {
      const name = group.name || "Group";
      this.pendingDeleteId = "";
      this.book.groups = this.book.groups.filter((item) => item.id !== group.id);
      if (this.book.defaultGroupId === group.id) this.book.defaultGroupId = "";
      this.activeGroupId = this.book.defaultGroupId || (this.book.groups[0] && this.book.groups[0].id) || "";
      this.focusId = "";
      this.dirty = false;
      this.draft = null;
      this.saveBook();
      this.fillGroups();
      this.renderLists();
      this.toast("Deleted " + name + ".");
    }

    deleteGroup() {
      const group = this.openGroup();
      if (!group) {
        this.toast("Select a group first.");
        return;
      }
      this.pendingDeleteId = group.id;
      this.renderLists();
    }

    async showOrg(hit) {
      if (!this.token) {
        this.toast("Sign in before opening a department or group.");
        return;
      }
      this.opened = { name: hit.name, kind: hit.kind, sourceId: hit.id, people: [], loading: true };
      this.renderLists();
      try {
        const people = await membersOf(this.token, hit);
        if (!this.opened || this.opened.sourceId !== hit.id) return;
        this.opened.people = people.slice(0, MAX);
        this.opened.loading = false;
        this.renderLists();
      } catch (error) {
        this.opened = null;
        this.toast((error && error.message) || "Could not load that group.");
        this.renderLists();
      }
    }

    async saveOrg(hit) {
      if (!this.token) {
        this.toast("Sign in before saving a directory group.");
        return;
      }
      this.toast("Saving " + hit.name + "…");
      try {
        const people = await membersOf(this.token, hit);
        const group = makeGroup(hit.name, hit.kind, hit.id, people);
        this.book.groups.push(group);
        this.activeGroupId = group.id;
        if (!this.book.defaultGroupId) this.book.defaultGroupId = group.id;
        this.saveBook();
        this.query = "";
        this.ui.search.value = "";
        this.orgHits = [];
        this.fillGroups();
        this.renderLists();
        this.schedulePresence();
        this.toast("Saved " + group.people.length + " people in " + group.name + ".");
      } catch (error) {
        this.toast(error.message || "Could not save that group.");
      }
    }

    async ensureHomeGroup() {
      if (!this.token || this.preview || this.homeLoaded) return;
      this.homeLoaded = true;
      try {
        const me = await graphGet(this.token, GRAPH + "/me?$select=" + USER_SELECT + ",onPremisesDistinguishedName");
        const department = String(me.department || "").trim();
        const ou = firstOu(me.onPremisesDistinguishedName);
        const name = department || ou;
        if (!name) return;
        let group = this.book.groups.find((item) => item.kind === "department" && (item.sourceId === name || item.name === name));
        if (!group) {
          const people = await membersOf(this.token, { id: name, name: name, kind: "department" });
          const self = userCard(me);
          if (self.id && !people.some((person) => person.id === self.id)) people.unshift(self);
          group = makeGroup(name, "department", name, people);
          if (!group.note && ou && ou !== name) group.note = "OU: " + ou;
          this.book.groups.unshift(group);
          this.book.defaultGroupId = group.id;
          this.activeGroupId = group.id;
          this.saveBook();
          this.fillGroups();
          if (!this.query.trim()) this.renderLists();
          this.toast(name + " is your landing group.");
          return;
        }
        if (!this.book.defaultGroupId) {
          this.book.defaultGroupId = group.id;
          this.activeGroupId = group.id;
          this.saveBook();
          this.fillGroups();
        }
        await this.refreshLanding();
      } catch (error) {
        this.homeLoaded = false;
        this.toast((error && error.message) || "Could not load your department.");
      }
    }

    async refreshLanding() {
      const group = this.openGroup();
      if (!this.token || !group || group.kind === "manual" || !group.sourceId) return;
      try {
        const people = await membersOf(this.token, { id: group.sourceId, name: group.name, kind: group.kind });
        const hidden = new Set(group.hidden || []);
        const extras = group.extra || [];
        const seen = new Set();
        group.people = people.concat(extras).filter((person) => {
          if (!person || hidden.has(person.id) || seen.has(person.id)) return false;
          seen.add(person.id);
          return true;
        }).slice(0, MAX);
        this.saveBook();
        if (!this.query.trim()) this.renderLists();
      } catch (error) {
        this.toast((error && error.message) || "Showing the last saved cards for this group.");
      }
    }

    openGroup() {
      return this.book.groups.find((group) => group.id === this.activeGroupId) || null;
    }

    ensureGroup() {
      let group = this.openGroup();
      if (group) return group;
      group = makeGroup("Favorites", "manual", "", []);
      this.book.groups.push(group);
      this.activeGroupId = group.id;
      if (!this.book.defaultGroupId) this.book.defaultGroupId = group.id;
      this.fillGroups();
      return group;
    }

    selectGroup(id) {
      if (id === this.activeGroupId) return;
      if (!this.keepGroupEdits()) {
        if (this.ui.groups) this.ui.groups.value = this.activeGroupId;
        return;
      }
      if (this.focusId && !this.leaveFocus()) {
        if (this.ui.groups) this.ui.groups.value = this.activeGroupId;
        return;
      }
      this.focusId = "";
      this.activeGroupId = id;
      this.query = "";
      if (this.ui.search) this.ui.search.value = "";
      this.opened = null;
      this.fillGroups();
      this.renderLists();
      this.refreshLanding();
    }

    fillGroups() {
      if (!this.ui || !this.ui.groups) return;
      this.forgetDefaultAtt();
      const select = this.ui.groups;
      select.replaceChildren();
      if (!this.book.groups.length) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No saved groups";
        select.appendChild(option);
      }
      this.book.groups.forEach((group) => {
        const option = document.createElement("option");
        option.value = group.id;
        option.textContent = group.name;
        select.appendChild(option);
      });
      if (this.book.groups.some((group) => group.id === this.activeGroupId)) select.value = this.activeGroupId;
      this.fillGroupFields();
      this.paintGroupButtons();
      this.paintGroupSave();
    }

    paintGroupButtons() {
      const bar = this.ui && this.ui.groupButtons;
      if (!bar) return;
      const many = this.book.groups.length > 6;
      bar.hidden = many;
      if (this.ui.groupPicker) this.ui.groupPicker.hidden = !many;
      bar.replaceChildren();
      if (many) return;
      this.book.groups.forEach((group) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = group.name || "Untitled group";
        button.setAttribute("aria-pressed", group.id === this.activeGroupId ? "true" : "false");
        button.addEventListener("click", () => this.selectGroup(group.id));
        bar.appendChild(button);
      });
    }

    fillGroupFields() {
      const group = this.openGroup();
      if (!this.ui.groupName) return;
      this.ui.groupName.value = group ? group.name : "";
      this.ui.groupNote.value = group ? (group.note || "") : "";
      this.ui.groupName.disabled = !group;
      this.ui.groupNote.disabled = !group;
      if (this.ui.deleteGroup) this.ui.deleteGroup.disabled = !group;
    }

    visiblePeople() {
      if (this.query.trim().length >= 2 && this.scope === "people") return this.results;
      const group = this.openGroup();
      return group ? group.people : [];
    }

    saveBook() {
      writeBook(this.upn, this.book);
      clearTimeout(this.bookPush);
      this.bookPush = setTimeout(() => this.pushStore({ book: this.book }), 600);
    }

    storeBase() {
      return this.infinityStoreUrl() || String(this.storeUrl || "").trim().replace(/\/$/, "");
    }

    privateNote(person) {
      if (this.privateNotes && Object.prototype.hasOwnProperty.call(this.privateNotes, person.id)) return this.privateNotes[person.id];
      return person.note || "";
    }

    sharedEditor(person) {
      const box = document.createElement("div");
      const current = this.shared[person.id] || { phones: [], note: "" };
      const note = document.createElement("label");
      note.className = "field";
      note.append("Public note");
      const noteInput = document.createElement("textarea");
      noteInput.rows = 2;
      noteInput.value = current.note || "";
      noteInput.placeholder = "Seen by every agent";
      note.appendChild(noteInput);
      const phones = document.createElement("div");
      phones.className = "numbers";
      const values = (current.phones || []).slice();
      const paint = () => {
        phones.replaceChildren();
        const title = document.createElement("div");
        title.className = "meta";
        title.textContent = "Corrected numbers — directory numbers stay above";
        phones.appendChild(title);
        (values.length ? values : [""]).forEach((value, index) => {
          const line = document.createElement("div");
          line.className = "corrected";
          const label = document.createElement("span");
          label.className = "num-label";
          label.textContent = "Corrected";
          const field = document.createElement("input");
          field.type = "tel";
          field.value = value;
          field.addEventListener("input", () => {
            values[index] = field.value;
            this.sharedDirty = true;
            save.hidden = false;
          });
          const call = document.createElement("button");
          call.type = "button";
          call.textContent = "Call";
          call.addEventListener("click", () => this.placeCall(person, field.value.trim()));
          line.append(label, field, call);
          phones.appendChild(line);
        });
      };
      const save = document.createElement("button");
      save.type = "button";
      save.className = "primary";
      save.hidden = true;
      save.textContent = "Save for everyone";
      save.addEventListener("click", () => this.saveShared(person, noteInput.value, values));
      noteInput.addEventListener("input", () => {
        this.sharedDirty = true;
        save.hidden = false;
      });
      const add = document.createElement("button");
      add.type = "button";
      add.textContent = "Add corrected number";
      add.addEventListener("click", () => {
        values.push("");
        this.sharedDirty = true;
        save.hidden = false;
        paint();
      });
      paint();
      box.append(note, phones, add, save);
      return box;
    }

    async saveShared(person, note, phones) {
      const cleaned = phones.map((value) => String(value || "").trim()).filter(Boolean);
      this.shared[person.id] = { phones: cleaned, note: note || "" };
      this.sharedDirty = false;
      const stored = await this.pushStore({ contactId: person.id, phones: cleaned, publicNote: note || "" });
      this.toast(stored ? "Saved for every agent." : "Not saved to the directory store. Check the store address and sign-in.");
      if (stored && this.focusId === person.id) this.renderLists();
    }

    async freshDirectoryToken(force) {
      let saved = readToken();
      if (!saved) saved = await idbGet(TOKEN_KEY);
      if (!saved) return this.token;
      const expMs = Number(saved.exp || 0) * 1000;
      const usable = !force && saved.token && (!expMs || expMs > Date.now() + 120000);
      if (usable) {
        this.token = saved.token;
        return this.token;
      }
      if (!saved.refresh) return this.token || saved.token || "";
      const data = await refreshDirectoryToken(saved);
      const payload = decodeJwt(data.access_token);
      this.token = data.access_token;
        this.captureFromToken(data.access_token);
      this.upn = (payload && (payload.preferred_username || payload.upn)) || saved.upn || this.upn || "";
      const exp = (payload && payload.exp) || (data.expires_in ? Math.floor(Date.now() / 1000) + Number(data.expires_in) : 0);
      writeToken(this.token, this.upn, exp, data.refresh_token || saved.refresh);
      return this.token;
    }

    async storeRequest(method, body) {
      const base = this.storeBase();
      if (!base) return null;
      const send = async () => {
        const headers = { Authorization: "Bearer " + this.token };
        const init = { method: method, headers: headers };
        if (body) {
          headers["Content-Type"] = "application/json";
          init.body = JSON.stringify(body);
        }
        return fetch(base + "/api/directory", init);
      };
      try {
        await this.freshDirectoryToken(false);
      } catch { /* the current token is tried once */ }
      if (!this.token) return null;
      let response = await send();
      if (response.status !== 401) return response;
      try {
        await this.freshDirectoryToken(true);
      } catch {
        return response;
      }
      if (!this.token) return response;
      return send();
    }

    async pullStore() {
      const base = this.storeBase();
      if (!base || !this.token) return;
      try {
        const response = await this.storeRequest("GET");
        if (!response || !response.ok) throw new Error("store");
        const data = await response.json();
        this.shared = data.shared || {};
        this.privateNotes = data.privateNotes || {};
        const book = data.book;
        if (book && Array.isArray(book.groups) && (book.groups.length || !this.book.groups.length)) {
          this.book = { defaultGroupId: book.defaultGroupId || "", groups: book.groups };
          this.activeGroupId = this.book.defaultGroupId || (this.book.groups[0] && this.book.groups[0].id) || "";
          writeBook(this.upn, this.book);
          if (this.ui) {
            this.fillGroups();
            if (!this.query.trim()) this.renderLists();
          }
        } else if (this.book.groups.length) {
          this.pushStore({ book: this.book });
        }
      } catch {
        this.toast("Directory store is offline. Using the copy saved in this browser.");
      }
    }

    async pushStore(body) {
      const base = this.storeBase();
      if (!base || !this.token || !body) return false;
      try {
        const response = await this.storeRequest("PUT", body);
        return !!(response && response.ok);
      } catch {
        return false;
      }
    }

    toggleFavorite(person) {
      this.toggleMember(person);
    }

    setStatus(text, ok) {
      startup((ok ? "OK: " : "Notice: ") + text);
      if (!this.ui || !this.ui.status) return;
      this.ui.status.textContent = text;
      this.ui.status.dataset.state = ok ? "ok" : "pending";
    }
  }

  function tileColor(name) {
    const colors = ["#7b61ff", "#3ddc84", "#4aa3ff", "#f0a202", "#e85d75", "#2ec4b6"];
    let index = 0;
    const text = String(name || "");
    for (let i = 0; i < text.length; i += 1) index = (index + text.charCodeAt(i)) % colors.length;
    return colors[index];
  }

  function presenceLabel(person) {
    if (!person || !person.availability) return "Presence unknown";
    return person.activity && person.activity !== person.availability ? person.availability + " · " + person.activity : person.availability;
  }

  function callEnded(status) {
    const text = String(status || "").toLowerCase();
    if (!text) return false;
    if (/connect|talk|active|establish|hold|alert|ring|consult/.test(text) && !/disconnect/.test(text)) return false;
    return /wrap|ended|disconnect|complete|after|acw|idle|finished/.test(text);
  }

  function queueAllows(config, names) {
    const keys = Object.keys(config || {});
    const hit = keys.find((key) => names.some((name) => key.toLowerCase() === name.toLowerCase()));
    if (!hit) return true;
    return !!config[hit];
  }

  function dispositionCodes(item) {
    const found = [];
    const add = (value) => {
      if (!value) return;
      if (Array.isArray(value)) {
        value.forEach(add);
        return;
      }
      if (typeof value === "string") {
        const text = value.trim();
        if (text) found.push(text);
        return;
      }
      const label = value.name || value.label || value.code || value.dispositionCode || value.result;
      if (label) found.push(String(label));
    };
    add(item.dispositionCodes);
    add(item.resultCodes);
    add(item.wrapUpCodes);
    add(item.queue && (item.queue.dispositionCodes || item.queue.results || item.queue.resultCodes));
    return Array.from(new Set(found)).slice(0, 40);
  }

  function interactionLabel(item) {
    const customer = item.customer || {};
    const source = item.sourceDetails || {};
    const who = customer.name || source.name || source.phoneNumber || customer.email || "";
    const kind = item.commType || item.initialCommType || "interaction";
    return [kind, who].filter(Boolean).join(" · ") || (item.interactionId || item.id);
  }

  function isGuid(value) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || ""));
  }

  function tokenText(value) {
    if (!value) return "";
    if (typeof value === "string") return value;
    return value.access_token || value.accessToken || value.token || value.jwt || "";
  }

  function infinityRequest(method, params, timeoutMs) {
    return new Promise((resolve, reject) => {
      const requestId = "td-" + randomVerifier(12);
      const timer = setTimeout(() => {
        window.removeEventListener("message", onMessage);
        reject(new Error("Infinity did not answer " + method + "."));
      }, timeoutMs || 8000);
      function onMessage(event) {
        const data = event.data;
        if (!data || data.type !== "api-response" || data.requestId !== requestId) return;
        clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        if (data.success === false || data.error) {
          const text = typeof data.error === "string" ? data.error : (data.error && data.error.message) || "Infinity refused that action.";
          reject(new Error(text));
          return;
        }
        resolve(data.data);
      }
      window.addEventListener("message", onMessage);
      const target = window.parent && window.parent !== window ? window.parent : window;
      target.postMessage({ type: "api-request", requestId: requestId, method: method, params: params || {} }, "*");
    });
  }

  function isPhone(value) {
    return String(value || "").replace(/\D/g, "").length >= 7 && !/@/.test(String(value || ""));
  }

  function toE164(input) {
    const raw = String(input || "").trim();
    if (!raw) return "";
    const withoutExt = raw.replace(/\s*(?:ext\.?|extension|x)\s*\d+\s*$/i, "");
    const hasPlus = /^\s*\+/.test(withoutExt);
    let digits = withoutExt.replace(/\D/g, "");
    if (!digits) return "";
    if (!hasPlus && digits.startsWith("011") && digits.length > 11) digits = digits.slice(3);
    else if (!hasPlus && digits.startsWith("00") && digits.length > 10) digits = digits.slice(2);
    if (!hasPlus && digits.length === 10) digits = "1" + digits;
    else if (!hasPlus && digits.length === 11 && digits.charAt(0) === "1") digits = digits;
    else if (!hasPlus && (digits.length < 11 || digits.length > 15)) return "";
    if (digits.length < 8 || digits.length > 15) return "";
    return "+" + digits;
  }

  function phoneParts(values) {
    const found = [];
    const seen = new Set();
    const add = (label, number) => {
      const clean = String(number || "").replace(/\s+/g, " ").trim().replace(/[,;]+$/, "");
      const digits = clean.replace(/\D/g, "");
      if (label === "Ext") {
        if (digits.length < 2 || digits.length > 8 || seen.has("ext:" + digits)) return;
        seen.add("ext:" + digits);
        found.push({ label: "Ext", number: digits });
        return;
      }
      if (digits.length < 7) return;
      const key = digits.slice(-10);
      if (seen.has(key)) return;
      seen.add(key);
      found.push({ label: label, number: clean });
    };
    const labelFor = (token) => {
      const text = String(token || "").toLowerCase().replace(/\./g, "");
      if (text === "o" || text === "office" || text === "work" || text === "w") return "Office";
      if (text === "m" || text === "mobile" || text === "cell" || text === "c") return "Mobile";
      if (text === "h" || text === "home") return "Home";
      if (text === "f" || text === "fax") return "Fax";
      if (text === "x" || text === "ext" || text === "extension") return "Ext";
      return "Phone";
    };
    [].concat(values || []).forEach((raw) => {
      const text = String(raw || "").replace(/\s+/g, " ").trim();
      if (!text) return;
      if (/^ext\b/i.test(text)) {
        add("Ext", text);
        return;
      }
      const chunks = text.split(/(?=(?:^|\s)(?:office|work|mobile|cell|home|fax|[omhwfc])(?:\.|\s|:))/i).map((part) => part.trim()).filter(Boolean);
      chunks.forEach((piece) => {
        const labeled = piece.match(/^(office|work|mobile|cell|home|fax|[omhwfc])\.?\s*[:.]?\s*(.+)$/i);
        const source = labeled ? labeled[2] : piece;
        const kind = labeled ? labelFor(labeled[1]) : "Phone";
        const nums = source.match(/(?:\+?1[\s.-]*)?(?:\(?\d{3}\)?[\s.-]*)\d{3}[\s.-]\d{4}/g);
        if (nums && nums.length) nums.forEach((number) => add(kind, number));
        else add(kind, source);
      });
    });
    return found;
  }

  function section(text) {
    const node = document.createElement("p");
    node.className = "section";
    node.textContent = text;
    return node;
  }

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "?";
  }

  function randomVerifier(length) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return base64url(bytes);
  }

  async function codeChallenge(verifier) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    return base64url(new Uint8Array(digest));
  }

  function base64url(bytes) {
    let text = "";
    bytes.forEach((byte) => { text += String.fromCharCode(byte); });
    return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function decodeJwt(token) {
    try {
      const part = token.split(".")[1];
      const json = atob(part.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((part.length + 3) % 4));
      return JSON.parse(json);
    } catch { return null; }
  }

  async function searchAll(token, query) {
    const [people, departments, groups, units] = await Promise.all([
      searchGraph(token, query).catch(() => []),
      searchOrg(token, "department", query).catch(() => []),
      searchOrg(token, "group", query).catch(() => []),
      searchOrg(token, "ou", query).catch(() => []),
    ]);
    const seen = new Set(departments.map((hit) => hit.name.toLowerCase()));
    people.forEach((person) => {
      const name = person.department || "";
      if (!name || seen.has(name.toLowerCase())) return;
      seen.add(name.toLowerCase());
      departments.push({ id: name, name: name, kind: "department", description: "From matching people" });
    });
    return { people: people, orgHits: departments.concat(groups, units) };
  }

  async function searchGraph(token, query) {
    const safe = query.replace(/"/g, "").trim();
    const digits = safe.replace(/\D/g, "");
    const text = ["displayName", "givenName", "surname", "mail", "userPrincipalName"].map((field) => '"' + field + ":" + safe + '"').join(" OR ");
    const org = ["department", "jobTitle", "officeLocation"].map((field) => '"' + field + ":" + safe + '"').join(" OR ");
    const jobs = [fetchUsers(token, text), fetchUsers(token, org).catch(() => [])];
    if (digits.length >= 3) {
      const phoneSearch = '"mobilePhone:' + safe + '" OR "businessPhones:' + safe + '"' + (digits !== safe ? ' OR "mobilePhone:' + digits + '" OR "businessPhones:' + digits + '"' : "");
      jobs.push(fetchUsers(token, phoneSearch).catch(() => []));
      jobs.push(fetchPhones(token, safe).catch(() => []));
      if (digits !== safe) jobs.push(fetchPhones(token, digits).catch(() => []));
    }
    const lists = await Promise.all(jobs);
    const seen = new Set();
    const people = [];
    lists.forEach((list) => list.forEach((person) => {
      if (!person || seen.has(person.id)) return;
      seen.add(person.id);
      people.push(person);
    }));
    return people.slice(0, 25);
  }

  async function fetchUsers(token, search) {
    const select = "id,displayName,mail,businessPhones,mobilePhone,userPrincipalName,jobTitle,department,officeLocation";
    const url = GRAPH + "/users?$count=true&$top=25&$orderby=displayName&$select=" + encodeURIComponent(select) + "&$search=" + encodeURIComponent(search);
    const body = await graphGet(token, url);
    return (body.value || []).map(userCard);
  }

  async function fetchPhones(token, value) {
    const safe = String(value).replace(/'/g, "''");
    const filter = "startswith(mobilePhone,'" + safe + "') or businessPhones/any(p:startswith(p,'" + safe + "'))";
    const select = "id,displayName,mail,businessPhones,mobilePhone,userPrincipalName,jobTitle,department,officeLocation";
    const url = GRAPH + "/users?$count=true&$top=25&$select=" + encodeURIComponent(select) + "&$filter=" + encodeURIComponent(filter);
    const body = await graphGet(token, url);
    return (body.value || []).map(userCard);
  }

  function emptyBook() {
    return { defaultGroupId: "", groups: [] };
  }

  function makeGroup(name, kind, sourceId, people) {
    return {
      id: "g-" + Math.random().toString(36).slice(2, 10),
      name: name,
      kind: kind,
      sourceId: sourceId || "",
      note: "",
      hidden: [],
      extra: [],
      edits: {},
      people: (people || []).slice(0, MAX).map(slim),
    };
  }

  function slim(person) {
    return {
      id: person.id,
      displayName: person.displayName || "",
      mail: person.mail || "",
      userPrincipalName: person.userPrincipalName || person.mail || "",
      title: person.title || "",
      department: person.department || "",
      office: person.office || "",
      phones: person.phones || [],
      note: person.note || "",
    };
  }

  function applyEdits(group, person) {
    const edit = group && group.edits && group.edits[person.id];
    if (!edit) return person;
    const phones = Array.isArray(edit.phones) ? edit.phones : (edit.phone ? [edit.phone].concat(person.phones || []).filter((value, index, list) => value && list.indexOf(value) === index) : (person.phones || []));
    return Object.assign({}, person, {
      displayName: edit.displayName || person.displayName,
      phones: phones,
      note: edit.note || person.note || "",
    });
  }

  function bookScore(book) {
    if (!book || !Array.isArray(book.groups)) return -1;
    return book.groups.reduce((count, group) => count + 1 + ((group.people && group.people.length) || 0), 0);
  }

  function readBook(upn) {
    let best = null;
    let bestScore = -1;
    const consider = (book) => {
      const score = bookScore(book);
      if (score > bestScore) {
        best = book;
        bestScore = score;
      }
    };
    consider(loadBook(BOOK_PREFIX + (upn || "local")));
    consider(loadBook(PENDING_KEY));
    consider(loadBook(BOOK_PREFIX + "local"));
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i) || "";
        if (key.indexOf(BOOK_PREFIX) === 0) consider(loadBook(key));
      }
    } catch { /* ignore */ }
    try {
      for (let i = 0; i < sessionStorage.length; i += 1) {
        const key = sessionStorage.key(i) || "";
        if (key.indexOf(BOOK_PREFIX) === 0 || key === PENDING_KEY) consider(loadBook(key));
      }
    } catch { /* ignore */ }
    if (!best) {
      const old = readFavorites();
      if (old.length) {
        const group = makeGroup("Favorites", "manual", "", old);
        best = { defaultGroupId: group.id, groups: [group] };
      }
    }
    if (!best) return emptyBook();
    if (upn) writeBook(upn, best);
    return best;
  }

  function loadBook(key) {
    try {
      const local = JSON.parse(localStorage.getItem(key) || "null");
      if (local && Array.isArray(local.groups)) return local;
    } catch { /* ignore */ }
    try {
      const session = JSON.parse(sessionStorage.getItem(key) || "null");
      if (session && Array.isArray(session.groups)) return session;
    } catch { /* ignore */ }
    return null;
  }

  function writeBook(upn, book) {
    if (!book || !Array.isArray(book.groups)) return;
    if (!book.groups.length) {
      const existing = loadBook(BOOK_PREFIX + (upn || "local")) || loadBook(PENDING_KEY);
      if (existing && existing.groups && existing.groups.length) return;
    }
    const text = JSON.stringify(book);
    [BOOK_PREFIX + (upn || "local"), BOOK_PREFIX + "local", PENDING_KEY].forEach((key) => {
      try { localStorage.setItem(key, text); } catch { /* ignore */ }
      try { sessionStorage.setItem(key, text); } catch { /* ignore */ }
    });
    idbSet("book", book);
  }

  function writePending(book) {
    try { localStorage.setItem(PENDING_KEY, JSON.stringify(book)); } catch { /* ignore */ }
  }

  const USER_SELECT = "id,displayName,mail,businessPhones,mobilePhone,userPrincipalName,jobTitle,department,officeLocation";

  async function searchOrg(token, scope, query) {
    const safe = query.replace(/"/g, "").trim();
    if (scope === "department") {
      const url = GRAPH + "/users?$count=true&$top=25&$select=department&$search=" + encodeURIComponent('"department:' + safe + '"');
      const body = await graphGet(token, url);
      const names = [];
      (body.value || []).forEach((user) => {
        const name = user.department || "";
        if (name && names.indexOf(name) === -1) names.push(name);
      });
      return names.map((name) => ({ id: name, name: name, kind: "department", description: "Department" }));
    }
    const path = scope === "ou" ? "/directory/administrativeUnits" : "/groups";
    const url = GRAPH + path + "?$count=true&$top=15&$select=id,displayName,description&$search=" + encodeURIComponent('"displayName:' + safe + '"');
    const body = await graphGet(token, url);
    return (body.value || []).map((item) => ({
      id: item.id,
      name: item.displayName || "Untitled",
      kind: scope === "ou" ? "ou" : "group",
      description: item.description || "",
    }));
  }

  function firstOu(dn) {
    const match = String(dn || "").match(/OU=([^,]+)/i);
    return match ? match[1].replace(/\\,/g, ",").trim() : "";
  }

  async function membersOf(token, hit) {
    if (hit.kind === "department") {
      const filter = "department eq '" + String(hit.id).replace(/'/g, "''") + "'";
      const url = GRAPH + "/users?$count=true&$top=" + MAX + "&$orderby=displayName&$select=" + USER_SELECT + "&$filter=" + encodeURIComponent(filter);
      const body = await graphGet(token, url);
      return (body.value || []).map(userCard);
    }
    const path = hit.kind === "ou"
      ? "/directory/administrativeUnits/" + encodeURIComponent(hit.id) + "/members/microsoft.graph.user"
      : "/groups/" + encodeURIComponent(hit.id) + "/members/microsoft.graph.user";
    const url = GRAPH + path + "?$top=" + MAX + "&$select=" + USER_SELECT;
    const body = await graphGet(token, url);
    return (body.value || []).map(userCard);
  }

  function extensionNumbers(user) {
    const found = [];
    const pushExt = (value) => {
      const text = String(value || "").trim();
      if (!text || /[a-z@]/i.test(text)) return;
      const digits = text.replace(/\D/g, "");
      if (digits.length < 2 || digits.length > 8) return;
      if (text.replace(/[^\d]/g, "") !== digits) return;
      found.push("ext " + digits);
    };
    pushExt(user && user.ipPhone);
    const attrs = (user && user.onPremisesExtensionAttributes) || {};
    for (let i = 1; i <= 15; i += 1) pushExt(attrs["extensionAttribute" + i]);
    return found;
  }

  function extraEmails(user, primary) {
    const seen = new Set();
    const list = [];
    const add = (value) => {
      const mail = String(value || "").trim();
      const key = mail.toLowerCase();
      if (!mail || mail.indexOf("@") === -1 || seen.has(key)) return;
      if (primary && key === String(primary).toLowerCase()) return;
      seen.add(key);
      list.push(mail);
    };
    [].concat((user && user.otherMails) || []).forEach(add);
    [].concat((user && user.proxyAddresses) || []).forEach((item) => {
      const match = String(item || "").match(/^smtp:(.+)$/i);
      if (match) add(match[1]);
    });
    return list;
  }

  async function readUserDetail(token, id) {
    const select = "ipPhone,otherMails,proxyAddresses,onPremisesExtensionAttributes,mail";
    const expanded = GRAPH + "/users/" + encodeURIComponent(id) + "?$select=" + select + "&$expand=" + encodeURIComponent("manager($select=id,displayName,mail,userPrincipalName)");
    try {
      return await graphGet(token, expanded);
    } catch {
      return graphGet(token, GRAPH + "/users/" + encodeURIComponent(id) + "?$select=" + select);
    }
  }

  function userCard(user) {
    return card(
      user.id,
      user.displayName,
      user.mail || "",
      user.jobTitle || "",
      user.department || "",
      user.officeLocation || "",
      [].concat(user.businessPhones || [], user.mobilePhone || []).flatMap((value) => phoneParts(value).map((item) => item.number))
    );
  }

  async function graphGet(token, url) {
    const response = await fetch(url, { headers: { Authorization: "Bearer " + token, ConsistencyLevel: "eventual" } });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error((body.error && body.error.message) || "Directory lookup failed.");
    return body;
  }

  function readFavorites() {
    try {
      const list = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      return Array.isArray(list) ? list.slice(0, MAX) : [];
    } catch { return []; }
  }

  function writeFavorites(list) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list.slice(0, MAX))); } catch { /* ignore */ }
  }

  function readToken() {
    return readStore(TOKEN_KEY);
  }

  function writeToken(token, upn, exp, refresh) {
    if (!token) {
      removeStore(TOKEN_KEY);
      return;
    }
    const prior = readStore(TOKEN_KEY) || {};
    writeStore(TOKEN_KEY, {
      token: token,
      upn: upn || "",
      exp: exp || 0,
      refresh: refresh || prior.refresh || "",
    });
  }

  function readStore(key) {
    try {
      const local = JSON.parse(localStorage.getItem(key) || "null");
      if (local && (local.token || local.refresh)) return local;
    } catch { /* ignore */ }
    try {
      const session = JSON.parse(sessionStorage.getItem(key) || "null");
      if (session && (session.token || session.refresh)) return session;
    } catch { /* ignore */ }
    if (key === TOKEN_KEY) return readCookieToken();
    return null;
  }

  function writeStore(key, value) {
    const text = JSON.stringify(value);
    try { localStorage.setItem(key, text); } catch { /* ignore */ }
    try { sessionStorage.setItem(key, text); } catch { /* ignore */ }
    idbSet(key, value);
    if (key === TOKEN_KEY) writeCookieToken(value);
  }

  function removeStore(key) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
    try { sessionStorage.removeItem(key); } catch { /* ignore */ }
    idbSet(key, null);
    if (key === TOKEN_KEY) writeCookieToken(null);
  }

  function readCookieToken() {
    try {
      const parts = String(document.cookie || "").split("; ");
      const row = parts.find((part) => part.indexOf("td_graph=") === 0);
      if (!row) return null;
      const saved = JSON.parse(decodeURIComponent(row.slice("td_graph=".length)));
      if (!saved || (!saved.token && !saved.refresh)) return null;
      return saved;
    } catch { return null; }
  }

  function writeCookieToken(value) {
    try {
      if (!value || (!value.token && !value.refresh)) {
        document.cookie = "td_graph=; Max-Age=0; Path=/; Secure; SameSite=Lax";
        document.cookie = "td_hint=; Max-Age=0; Path=/; Secure; SameSite=Lax";
        return;
      }
      const packed = encodeURIComponent(JSON.stringify({
        refresh: value.refresh || "",
        upn: value.upn || "",
        exp: value.exp || 0,
        token: value.token && value.token.length < 2800 ? value.token : "",
      }));
      if (packed.length < 3900) document.cookie = "td_graph=" + packed + "; Max-Age=1209600; Path=/; Secure; SameSite=Lax";
      if (value.upn) document.cookie = "td_hint=" + encodeURIComponent(value.upn) + "; Max-Age=1209600; Path=/; Secure; SameSite=Lax";
    } catch { /* ignore */ }
  }

  function readLoginHint() {
    const saved = readToken();
    if (saved && saved.upn) return saved.upn;
    try {
      const parts = String(document.cookie || "").split("; ");
      const row = parts.find((part) => part.indexOf("td_hint=") === 0);
      return row ? decodeURIComponent(row.slice("td_hint=".length)) : "";
    } catch { return ""; }
  }

  function idbStore() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("infinity-teams-directory", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("kv");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function idbSet(key, value) {
    idbStore().then((db) => {
      const tx = db.transaction("kv", "readwrite");
      const store = tx.objectStore("kv");
      if (value) store.put(value, key);
      else store.delete(key);
    }).catch(() => {});
  }

  function idbGet(key) {
    return idbStore().then((db) => new Promise((resolve) => {
      const tx = db.transaction("kv", "readonly");
      const request = tx.objectStore("kv").get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => resolve(null);
    })).catch(() => null);
  }

  async function refreshDirectoryToken(saved) {
    const body = new URLSearchParams();
    body.set("client_id", this.clientId);
    body.set("grant_type", "refresh_token");
    body.set("refresh_token", saved.refresh);
    body.set("scope", SCOPES.join(" "));
    const response = await fetch(this.authority + "/oauth2/v2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) throw new Error(data.error_description || data.error || "Sign-in could not be restored.");
    return data;
  }

  function readPresence() {
    try {
      const saved = JSON.parse(localStorage.getItem(PRESENCE_KEY) || "null");
      if (!saved || (!saved.token && !saved.refresh)) return null;
      return saved;
    } catch { return null; }
  }

  function writePresence(record) {
    try {
      if (!record || !record.token) localStorage.removeItem(PRESENCE_KEY);
      else localStorage.setItem(PRESENCE_KEY, JSON.stringify(record));
    } catch { /* ignore */ }
  }

  async function refreshPresenceToken(saved) {
    const body = new URLSearchParams();
    body.set("client_id", saved.clientId || this.clientId);
    body.set("grant_type", "refresh_token");
    body.set("refresh_token", saved.refresh);
    body.set("scope", PRESENCE_SCOPES.join(" "));
    const response = await fetch(this.authority + "/oauth2/v2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) throw new Error((data.error_description || data.error || "Presence token could not be refreshed."));
    return data;
  }

  customElements.define("teams-directory", TeamsDirectory);
})();
