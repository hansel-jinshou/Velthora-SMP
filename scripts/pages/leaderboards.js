/* Live leaderboard page and configurable right-side panel. */
document.addEventListener("DOMContentLoaded", () => {
  const selector = document.getElementById("leaderboardType");
  const tableBody = document.getElementById("leaderboardRows");
  const updated = document.getElementById("leaderboardUpdated");
  const controls = {
    enabled: document.getElementById("panelEnabled"),
    title: document.getElementById("panelTitle"),
    category: document.getElementById("panelCategory"),
    limit: document.getElementById("panelLimit"),
    refresh: document.getElementById("panelRefresh")
  };
  const preview = document.getElementById("panelPreview");
  let refreshTimer;

  function format(type, value) {
    if (type === "balance" || type === "jobs") return window.Velthora.money(value);
    const amount = Number(value || 0).toLocaleString();
    return type === "playtime" ? `${amount} min` : amount;
  }

  async function fetchEntries(type, limit) {
    const result = await window.Velthora.get(`/api/leaderboards?type=${encodeURIComponent(type)}&limit=${limit}`);
    return Array.isArray(result) ? result : result.entries || [];
  }

  async function loadMain() {
    try {
      const entries = await fetchEntries(selector.value, 50);
      tableBody.replaceChildren();
      if (!entries.length) window.Velthora.showEmpty(tableBody, "No rankings are available yet.", 3);
      entries.slice(0, 50).forEach((entry, index) => {
        const row = document.createElement("tr");
        [String(entry.rank ?? index + 1).padStart(2, "0"), entry.playerName || entry.name || "Unknown", format(selector.value, entry.value)]
          .forEach((value, cellIndex) => { const cell = document.createElement("td"); cell.textContent = value; if (cellIndex === 0) cell.className = "rank"; row.append(cell); });
        tableBody.append(row);
      });
      updated.textContent = `Updated ${new Date().toLocaleTimeString()}`;
    } catch (error) {
      window.Velthora.showEmpty(tableBody, "Live rankings are unavailable. Configure the backend API to continue.", 3);
      updated.textContent = "API not connected";
    }
  }

  async function loadPanel() {
    if (!preview) return;
    const enabled = controls.enabled.value === "on";
    preview.textContent = enabled ? `${controls.title.value || "TOP PLAYERS"} · ${controls.limit.value} players · refresh every ${controls.refresh.value}s` : "The compact leaderboard panel is disabled.";
    if (!enabled) return;
    try {
      const entries = await fetchEntries(controls.category.value, Number(controls.limit.value));
      const list = document.createElement("ol");
      list.style.paddingLeft = "20px";
      entries.slice(0, Number(controls.limit.value)).forEach((entry) => {
        const item = document.createElement("li");
        item.style.margin = "8px 0";
        item.textContent = `${entry.playerName || entry.name} — ${format(controls.category.value, entry.value)}`;
        list.append(item);
      });
      preview.replaceChildren();
      const heading = document.createElement("strong"); heading.textContent = controls.title.value || "TOP PLAYERS";
      preview.append(heading, list);
    } catch { preview.textContent = "Panel awaits a live API connection."; }
  }

  function schedule() {
    clearInterval(refreshTimer);
    refreshTimer = setInterval(() => { loadMain(); loadPanel(); }, Number(controls.refresh.value) * 1000);
  }
  selector.addEventListener("change", loadMain);
  Object.values(controls).forEach((control) => control.addEventListener("change", () => { loadPanel(); schedule(); }));
  controls.title.addEventListener("input", loadPanel);
  loadMain(); loadPanel(); schedule();
});
