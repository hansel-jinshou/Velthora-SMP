# Velthora API backend

Node.js 20+ / Express / PostgreSQL. This is the trusted source for player and economy data.

## Setup
1. Create a PostgreSQL database and run `sql/schema.sql`.
2. Copy `.env.example` to `.env`; set strong, unique `ADMIN_TOKEN` and `ADDON_TOKEN` values, the database URL, website origin, and server ID.
3. Run `npm install`, then `npm start`.
4. Configure the frontend `apiBaseUrl` to the HTTPS API URL.
5. Configure the behavior pack with the same API URL, server ID, and addon token.

Do not commit `.env`. Do not put either secret in the website. Put the addon token only in the dedicated server pack configuration. Restrict CORS to your deployed website origin and use HTTPS in production.

## Endpoints
Public GET: `/health`, `/api/server/status`, `/api/leaderboards`, `/api/players`, `/api/players/:name`, `/api/shop/items`, `/api/auctions`, `/api/guilds`, `/api/stats`, `/api/notices`.

Addon POST: `/api/addon/sync` requires `X-Addon-Key` and `X-Server-Id`.

Admin endpoints require `Authorization: Bearer <ADMIN_TOKEN>`: `/api/admin/me`, `PUT /api/admin/config`, `POST /api/admin/shop/items`, `POST /api/admin/notices`.

## Data model
Player statistics are read from the scoreboard objectives configured in the behavior pack. Create objectives named `money`, `playtime`, `kills`, and `jobs` (or change `scripts/config.js`). The connector does not invent values; missing objectives return zero. Auction and guild tables are included for future server-side command/GUI integrations; the public pages remain empty until trusted data is inserted.
