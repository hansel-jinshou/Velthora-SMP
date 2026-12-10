# Velthora Website + API

The website and API are packaged separately from the Bedrock behavior pack. The site keeps the existing Velthora dark-navy / lavender design language and includes Home, Leaderboards, Players, Shop, Auctions, Guilds, About, Statistics and Admin pages.

## Configure the public website

1. Open `scripts/config.js`.
2. Set `serverName`, `serverAddress`, `serverPort`, and `apiBaseUrl`.
3. `apiBaseUrl` must point to the deployed HTTPS API (not the Minecraft Bedrock game address/port).
4. Publish the website folder to GitHub Pages or another static host.

## Deploy the API

The `backend/` folder is a Node.js + PostgreSQL API. It cannot run on GitHub Pages. Deploy it to a Node.js host with PostgreSQL, apply `backend/sql/schema.sql`, and configure the variables in `backend/.env.example`. Set `WEB_ORIGIN` to the exact public website origin(s).

## Important security boundary

- Never put `ADMIN_TOKEN`, `ADDON_TOKEN`, `DATABASE_URL`, or other secrets in `scripts/config.js` or any public website file.
- The website shop is a read-only catalog. Purchases and sales happen in-game and must be validated by the Bedrock server.
- The Admin page requires the backend admin token; use HTTPS and keep it private.
- The Bedrock connector is intentionally not included in this website archive. Install/configure it from the separate mod archive.

## Included upgrades

- Responsive navigation with Escape/outside-click closing and accessible state labels.
- More consistent small-screen layout, metric cards, footer, and server connection panel.
- Dynamic server name/address/port from one public config file.
- Copy-server-address control with clipboard fallback messaging.
- API request timeout and clearer failure handling.
- Chest-inspired website shop catalog (display only; no browser-side currency mutation).
