/* Shared navigation, API helpers, server identity and UI utilities. */
(() => {
  "use strict";
  const config = window.VELTHORA_CONFIG || {};
  const apiBase = String(config.apiBaseUrl || "").replace(/\/$/, "");
  const moneyFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

  window.Velthora = {
    config,
    async get(path) {
      if (!apiBase) throw new Error("The Velthora API has not been configured.");
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(apiBase + path, {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || `Request failed (${response.status}).`);
        return payload;
      } finally { window.clearTimeout(timeout); }
    },
    money(value) {
      const amount = Number(value);
      if (!Number.isFinite(amount)) return "—";
      return `${config.currencySymbol || "$"}${moneyFormat.format(amount)}`;
    },
    showMessage(message) {
      const toast = document.getElementById("toast");
      if (!toast) return;
      toast.textContent = message;
      toast.classList.add("visible");
      window.clearTimeout(toast._timer);
      toast._timer = window.setTimeout(() => toast.classList.remove("visible"), 2400);
    },
    showEmpty(container, message, colspan = 1) {
      if (!container) return;
      container.replaceChildren();
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = colspan; cell.className = "empty-state"; cell.textContent = message;
      row.append(cell); container.append(row);
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const menuButton = document.getElementById("menuToggle");
    const navigation = document.getElementById("mainNav");
    const closeMenu = () => {
      navigation?.classList.remove("open");
      menuButton?.setAttribute("aria-expanded", "false");
      menuButton?.setAttribute("aria-label", "Open navigation");
      if (menuButton) menuButton.textContent = "☰";
    };
    menuButton?.addEventListener("click", () => {
      const open = navigation?.classList.toggle("open") || false;
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      menuButton.textContent = open ? "×" : "☰";
    });
    navigation?.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
    document.addEventListener("click", event => {
      if (navigation?.classList.contains("open") && !navigation.contains(event.target) && !menuButton?.contains(event.target)) closeMenu();
    });
    document.querySelectorAll("[data-server-name]").forEach(el => el.textContent = config.serverName || "VELTHORA");
    document.querySelectorAll("[data-server-tagline]").forEach(el => el.textContent = config.serverTagline || "BEDROCK SURVIVAL NETWORK");
    document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
    const address = document.getElementById("serverAddress");
    const port = document.getElementById("serverPort");
    if (address) address.textContent = config.serverAddress || "Configure server address in scripts/config.js";
    if (port) port.textContent = String(config.serverPort || 19132);
    document.getElementById("copyAddress")?.addEventListener("click", async () => {
      const value = String(config.serverAddress || "").trim();
      if (!value || value.includes("your-server")) return window.Velthora.showMessage("Set the server address in scripts/config.js first.");
      try {
        await navigator.clipboard.writeText(value);
        window.Velthora.showMessage("Server address copied.");
      } catch { window.Velthora.showMessage(`Server address: ${value}`); }
    });
  });
})();
