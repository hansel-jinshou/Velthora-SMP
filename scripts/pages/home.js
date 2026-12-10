/* Home page: server status and join-address copy. */
document.addEventListener("DOMContentLoaded", () => {
  const config = window.Velthora.config;
  const status = document.getElementById("serverStatus");
  const online = document.getElementById("onlinePlayers");
  const address = document.getElementById("serverAddress");
  const port = document.getElementById("serverPort");
  const copyButton = document.getElementById("copyAddress");

  address.textContent = config.serverAddress || "Server address not configured";
  port.textContent = config.serverPort || 19132;

  async function updateServerStatus() {
    try {
      const data = await window.Velthora.get("/api/server/status");
      status.textContent = data.online ? "SERVER ONLINE" : "SERVER OFFLINE";
      online.textContent = data.playersOnline ?? "—";
    } catch (error) {
      status.textContent = "STATUS NOT CONNECTED";
      online.textContent = "—";
    }
  }

  copyButton?.addEventListener("click", async () => {
    const serverAddress = config.serverAddress || "";

    if (!serverAddress || serverAddress.includes("your-server-address")) {
      window.Velthora.showMessage("Set the server address in scripts/config.js.");
      return;
    }

    try {
      await navigator.clipboard.writeText(
        `${serverAddress}:${config.serverPort || 19132}`
      );
      window.Velthora.showMessage("Server address copied.");
    } catch (error) {
      window.Velthora.showMessage("Clipboard access is unavailable.");
    }
  });

  updateServerStatus();

  if (config.apiBaseUrl) {
    window.setInterval(updateServerStatus, config.refreshIntervalMs || 30000);
  }
});
