/* Read-only website catalog styled as a Minecraft chest inventory. Transactions stay in-game. */
document.addEventListener("DOMContentLoaded", () => {
  const search = document.getElementById("shopSearch");
  const category = document.getElementById("shopCategory");
  const container = document.getElementById("shopItems");
  if (!search || !category || !container) return;
  let items = [];
  function renderItems() {
    const query = search.value.trim().toLowerCase();
    const selected = category.value;
    const filtered = items.filter(item => String(item.name || "").toLowerCase().includes(query) && (selected === "all" || String(item.category || "").toLowerCase() === selected));
    container.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("div"); empty.className = "chest-empty";
      empty.textContent = items.length ? "No items match these filters." : "The catalog is waiting for the API connection.";
      container.append(empty); return;
    }
    filtered.forEach(item => {
      const slot = document.createElement("article"); slot.className = "chest-slot";
      const icon = document.createElement("span"); icon.className = "chest-item-icon"; icon.textContent = item.symbol || "◇";
      const name = document.createElement("strong"); name.textContent = item.name || "Unnamed item";
      const categoryText = document.createElement("small"); categoryText.textContent = String(item.category || "General").replaceAll("-", " ");
      const price = document.createElement("span"); price.className = "chest-price"; price.textContent = `${window.Velthora.money(item.buyPrice)} BUY`;
      slot.append(icon, name, categoryText, price);
      if (Number(item.sellPrice) > 0) { const sell = document.createElement("span"); sell.className = "chest-sell"; sell.textContent = `${window.Velthora.money(item.sellPrice)} SELL`; slot.append(sell); }
      container.append(slot);
    });
  }
  async function loadCatalog() {
    container.innerHTML = '<div class="chest-empty">Connecting to the Velthora catalog…</div>';
    try { const result = await window.Velthora.get("/api/shop/items"); items = Array.isArray(result) ? result : (result.items || []); }
    catch { items = []; }
    renderItems();
  }
  search.addEventListener("input", renderItems);
  category.addEventListener("change", renderItems);
  loadCatalog();
});
