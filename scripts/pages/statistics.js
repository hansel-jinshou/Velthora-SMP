/* Statistics dashboard: API-only values, no fabricated counters. */
document.addEventListener("DOMContentLoaded", () => {
  const fields = { online: document.getElementById("statOnline"), players: document.getElementById("statPlayers"), balance: document.getElementById("statBalance"), auctions: document.getElementById("statAuctions"), updated: document.getElementById("statsUpdated") };
  async function load() {
    try { const data = await window.Velthora.get("/api/stats"); fields.online.textContent = Number(data.playersOnline || 0).toLocaleString(); fields.players.textContent = Number(data.registeredPlayers || 0).toLocaleString(); fields.balance.textContent = window.Velthora.money(data.totalBalance); fields.auctions.textContent = Number(data.activeAuctions || 0).toLocaleString(); fields.updated.textContent = `Updated ${new Date().toLocaleTimeString()}`; }
    catch { fields.updated.textContent = "API not connected — live statistics are unavailable."; }
  }
  load(); if (window.Velthora.config.apiBaseUrl) setInterval(load, window.Velthora.config.refreshIntervalMs || 30000);
});
