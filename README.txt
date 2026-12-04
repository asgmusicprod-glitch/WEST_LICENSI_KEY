WEST LICENSE API
================

Deploy this folder on a separate persistent Node.js 18+ host.

Environment:
  PORT=3000
  LICENSE_ADMIN_KEY=use-a-long-random-secret
  LICENSE_DB_FILE=/persistent/path/licenses.json

Start:
  node server.js

Manager environment:
  LICENSE_API_URL=https://your-api-domain
  LICENSE_ADMIN_KEY=the-same-admin-secret

Create 30-day key:
  node manager.js add 30

List keys:
  node manager.js list

Revoke key:
  node manager.js revoke WEST-XXXXXXXX-XXXXXXXX-XXXXXXXX

Main bot Pterodactyl environment:
  LICENSE_API_URL=https://your-api-domain

Then start the main bot. Console prompts for WEST key and Telegram bot token.

IMPORTANT:
- Keep LICENSE_ADMIN_KEY secret; never put it in the public main-bot archive.
- Use HTTPS in production.
- Persist licenses.json on durable storage; container-local storage may be erased.
- This is a starter API. Add rate limiting, backups, and HTTPS/reverse proxy before public production use.
