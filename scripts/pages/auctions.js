/* Auctions page: public listing browser and sorting controls. */
document.addEventListener("DOMContentLoaded", () => {
  const search = document.getElementById("auctionSearch");
  const sort = document.getElementById("auctionSort");
  const container = document.getElementById("auctionListings");
  let listings = [];

  function renderListings() {
    const query = search.value.trim().toLowerCase();
    const filtered = listings
      .filter((listing) => String(listing.itemName || "").toLowerCase().includes(query))
      .sort((a, b) => {
        if (sort.value === "price-low") return Number(a.price) - Number(b.price);
        if (sort.value === "price-high") return Number(b.price) - Number(a.price);
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });

    container.replaceChildren();

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = listings.length
        ? "No auction listings match your search."
        : "There are no public auction listings yet.";
      container.append(empty);
      return;
    }

    filtered.forEach((listing) => {
      const card = document.createElement("article");
      const symbol = document.createElement("div");
      const title = document.createElement("h3");
      const seller = document.createElement("p");
      const quantity = document.createElement("p");
      const price = document.createElement("div");

      card.className = "auction-card";
      symbol.className = "auction-symbol";
      symbol.textContent = "◇";
      title.textContent = listing.itemName || "Unknown item";
      seller.textContent = `Seller: ${listing.sellerName || "Unknown"}`;
      quantity.textContent = `Quantity: ${Number(listing.quantity || 1)}`;
      price.className = "auction-price";
      price.textContent = window.Velthora.money(listing.price);

      card.append(symbol, title, seller, quantity, price);
      container.append(card);
    });
  }

  async function loadAuctions() {
    try {
      const result = await window.Velthora.get("/api/auctions?status=active");
      listings = Array.isArray(result) ? result : result.listings || [];
    } catch (error) {
      listings = [];
    }

    renderListings();
  }

  search.addEventListener("input", renderListings);
  sort.addEventListener("change", renderListings);
  loadAuctions();
});
