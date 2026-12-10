/* Players page: directory loading and client-side name filtering. */
document.addEventListener("DOMContentLoaded", () => {
  const search = document.getElementById("playerSearch");
  const list = document.getElementById("playerList");
  const count = document.getElementById("playerCount");
  let players = [];

  function renderPlayers() {
    const query = search.value.trim().toLowerCase();
    const filtered = players.filter((player) => {
      const name = player.name || player.playerName || "";
      return name.toLowerCase().includes(query);
    });

    list.replaceChildren();
    count.textContent = `${filtered.length} PLAYER${filtered.length === 1 ? "" : "S"}`;

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = players.length
        ? "No players match your search."
        : "No player profiles are available yet.";
      list.append(empty);
      return;
    }

    filtered.forEach((player, index) => {
      const row = document.createElement("article");
      const avatar = document.createElement("span");
      const name = document.createElement("strong");
      const balance = document.createElement("span");
      const rank = document.createElement("small");
      const playerName = player.name || player.playerName || "Unknown player";

      row.className = "player-entry";
      avatar.className = "player-avatar";
      avatar.textContent = playerName.charAt(0).toUpperCase();
      name.textContent = playerName;
      balance.className = "balance";
      balance.textContent = window.Velthora.money(player.balance);
      rank.textContent = `#${String(player.rank ?? index + 1).padStart(2, "0")}`;

      row.append(avatar, name, balance, rank);
      list.append(row);
    });
  }

  async function loadPlayers() {
    try {
      const result = await window.Velthora.get("/api/players?limit=100");
      players = Array.isArray(result) ? result : result.players || [];
    } catch (error) {
      players = [];
    }

    renderPlayers();
  }

  search.addEventListener("input", renderPlayers);
  loadPlayers();
});
