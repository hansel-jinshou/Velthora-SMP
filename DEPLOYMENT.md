# Deployment

## Static website (GitHub Pages)

Publish the contents of this folder as the repository's Pages root (or configure Pages to use the folder containing `index.html`). The site is static HTML/CSS/JS.

Edit `scripts/config.js` before publishing:

- `serverName`: public server branding
- `serverAddress`: Bedrock hostname or IP
- `serverPort`: Bedrock UDP port
- `apiBaseUrl`: HTTPS URL for the Node API, with no trailing slash

## Backend API

GitHub Pages cannot execute Node.js. Deploy `backend/` to a Node.js 20+ service and provision PostgreSQL. Run `npm install`, apply `sql/schema.sql` to the database, configure `.env` using `.env.example`, then run `npm start`.

Required secrets/configuration: `DATABASE_URL`, `ADMIN_TOKEN`, `ADDON_TOKEN`, `SERVER_ID`, and `WEB_ORIGIN`. Use long random tokens and HTTPS. `SERVER_ID` and `ADDON_TOKEN` must match the separate Bedrock connector config. Do not commit `.env`.

## Bedrock server

Install the separate `Velthora Economy Mod` archive on Falix. The mod's API URL must point to this deployed backend, not to the static GitHub Pages site. Enable the required Script API / server-net capability according to your exact BDS version and host policy.
