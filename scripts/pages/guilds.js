/* Guilds page: guild directory, search and sorting. */
document.addEventListener("DOMContentLoaded", () => {
  const search = document.getElementById("guildSearch");
  const sort = document.getElementById("guildSort");
  const container = document.getElementById("guildList");
  let guilds = [];

  function renderGuilds() {
    const query = search.value.trim().toLowerCase();
    const filtered = guilds
      .filter((guild) => String(guild.name || "").toLowerCase().includes(query))
      .sort((a, b) => {
        if (sort.value === "members") return Number(b.memberCount) - Number(a.memberCount);
        if (sort.value === "name") return String(a.name).localeCompare(String(b.name));
        return Number(b.wealth) - Number(a.wealth);
      });

    container.replaceChildren();

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = guilds.length
        ? "No guilds match your search."
        : "Guilds will appear here when the API is connected.";
      container.append(empty);
      return;
    }

    filtered.forEach((guild) => {
      const card = document.createElement("article");
      const emblem = document.createElement("div");
      const title = document.createElement("h3");
      const members = document.createElement("p");
      const leader = document.createElement("p");
      const wealth = document.createElement("div");

      card.className = "guild-card";
      emblem.className = "guild-emblem";
      emblem.textContent = String(guild.name || "G").charAt(0).toUpperCase();
      title.textContent = guild.name || "Unnamed guild";
      members.textContent = `Members: ${Number(guild.memberCount || 0)}`;
      leader.textContent = `Leader: ${guild.leaderName || "Not listed"}`;
      wealth.className = "guild-wealth";
      wealth.textContent = window.Velthora.money(guild.wealth);

      card.append(emblem, title, members, leader, wealth);
      container.append(card);
    });
  }

  async function loadGuilds() {
    try {
      const result = await window.Velthora.get("/api/guilds?limit=100");
      guilds = Array.isArray(result) ? result : result.guilds || [];
    } catch (error) {
      guilds = [];
    }

    renderGuilds();
  }

  search.addEventListener("input", renderGuilds);
  sort.addEventListener("change", renderGuilds);
  loadGuilds();
});
