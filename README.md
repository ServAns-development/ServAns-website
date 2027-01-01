# ServAns Website

![ServAns banner](https://raw.githubusercontent.com/ServAns-development/assets/main/png/banner_background.png)

[![CI](https://github.com/ServAns-development/ServAns-website/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ServAns-development/ServAns-website/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

The central dashboard for ServAns. It owns accounts, server records, API keys, per-server settings,
analytics history and the public roadmap. Minecraft servers connect to it from the outside; nothing
in this repository runs inside a game server.

Live instance: <https://servans.matumaka.com>

This is the main repository of the ServAns ecosystem:

| Repository | What it is |
| --- | --- |
| [ServAns-website](https://github.com/ServAns-development/ServAns-website) | This dashboard, API and admin panel |
| [ServAns](https://github.com/ServAns-development/ServAns) | The Paper/Purpur/Folia telemetry plugin |
| [ServAns-discord-bot](https://github.com/ServAns-development/ServAns-discord-bot) | Support tickets, web chat and moderation |
| [assets](https://github.com/ServAns-development/assets) | Logos, banners and teaser videos |

## What it does

ServAns is a self-hosted alternative to bolting Grafana, Prometheus and a port-forwarded web server
onto a Minecraft setup. A small plugin pushes samples out over HTTPS; the dashboard stores them and
turns them into history, player insights and alerts.

### Server analytics

- **Overview** — live players, TPS, MSPT, memory, CPU, disk, uptime, health and alert status.
- **History** — charts for TPS, players, memory, CPU, disk and MSPT over configurable ranges.
- **Worlds** — loaded worlds with chunks, entities and players.
- **Lag detective** — groups TPS and MSPT dips into episodes and compares per-world load before and
  during each drop. It highlights the world whose entities or chunks rose the most, ties in player
  joins, reports the hour-of-day baseline from the previous week and shows in-game time.
- **Alerts** — thresholds for low TPS, offline detection, restarts, disk limits, memory-leak trends,
  disk-full forecasts, sustained CPU and player-count anomalies. Alerts appear on the overview and
  are delivered to an optional Discord webhook (Premium).
- **Plugin inventory** — installed plugins with versions, `api-version`, authors, websites and
  descriptions.

### Player insights

- Online players with world, ping and optional current IP.
- A player directory and profiles with first/last seen, days active, session length and playtime.
- New-versus-returning growth and daily-cohort retention charts.
- A **Geolocations** map and country leaderboard built from stored player IPs. Country lookups send
  only the address to `api.country.is`; results are cached in MongoDB. Map geometry comes from
  [`@svg-maps/world`](https://github.com/VictorCazanave/svg-maps) under CC BY 4.0.
- Suspected alt accounts that share an address (Premium, with IP storage enabled).

### Addons

Plugins and scripts can add their own tabs to a server's dashboard. An addon registers an id, name,
version and a list of tabs (title, icon, order, optional badge, refresh interval, visibility
section) and pushes blocks of typed UI — stats, key/value details, text, tables, lists, progress
bars, bar charts, badges, links, JSON, headings and dividers. Each tab appears in the server sidebar
and as a quick link on the overview, respects sharing permissions (or is limited to managers with
`manageOnly`), and refreshes automatically when `refreshSeconds` is at least 10.

The plugin publishes addons through the Java `ServAnsAddons` service; any other tool can use the
HTTP endpoints with the server key. Registration upserts keep existing tab data when blocks are
omitted, so a restarting plugin does not blank the dashboard. Payloads are size-limited (256 KB),
normalised and clamped (20 addons per server, 12 tabs per addon, 32 blocks per tab), and only
`http(s)` or dashboard-relative links are accepted.

- `POST /api/addons` — register or update an addon and its tab definitions.
- `POST /api/addons/data` — replace the blocks of one declared tab (`{ addon, tab, blocks }`).
- `GET /api/addons`, `GET /api/addons/<addonId>`, `DELETE /api/addons/<addonId>` — inspect or
  remove addons.

See `ServAns-plugin/ADDONS.md` in the plugin repository for the full field and block reference.

### Sharing and access

Owners can share a server with another ServAns account and choose exactly which sections it can see:
Overview, History, Worlds, Players, Geolocations and Plugins. Shares are stored on the server
document and checked on every page and API request. Shared accounts are view-only and see a
**Shared** badge.

Owners can also create single-use invite links. Each link is valid for 24 hours, can be revoked
before use, and a server can have at most four active links at once. Only a SHA-256 hash of the
invite token is stored. Free accounts can share a server with two people; Premium and staff have no
invite limit.

### Networks

A network links a Velocity or BungeeCord proxy with any number of backend servers through one shared
network key (`svn_…`). The proxy plugin posts heartbeats to `POST /api/network/ingest` with the key as
a bearer token and the backend plugins include the same key on their normal uploads to join.

**Availability:** networks work like servers. Accounts see and manage the networks they own, staff
can see and manage every network on the instance, and the All/Your scope toggle in the dashboard
filters both servers and networks. The key-based ingest endpoints stay reachable for proxies and
backends.

- **Network overview** at `/dashboard/networks/[id]` — network-wide player count, online players
  with their current backend, per-server health (online state, players, TPS), backend player totals,
  average TPS and shared-IP groups.
- **Proxy-only servers** — servers the proxy reports but no backend plugin has linked yet are listed
  separately so setup gaps are visible.
- **Identity** — players are tracked across servers by Mojang UUID. Player IPs from proxy heartbeats
  are stored only for players whose current backend has IP storage enabled, and shared-IP groups are
  derived only from those stored addresses.
- **Keys** — the plain network key is shown once at creation or rotation; only its SHA-256 hash and
  a 12-character prefix are stored. Rotating invalidates the old key immediately.
- **Plans** — Free includes 1 active network. If a Premium account drops back to Free, the oldest
  network stays active and any extra networks are paused and read-only (proxy heartbeats are
  rejected, new backends cannot join) until Premium is restored; nothing is deleted. Premium and
  staff have unlimited networks. A network can hold unlimited servers, and member servers still count
  toward their owner's own 3-server Free limit. Networks are managed by their owner (staff can view
  and manage all of them).

### Public pages

- **Landing page** with the product tour and rotating teaser videos.
- **Roadmap** at `/roadmap`, combining a feature roadmap with a pixel-art repository universe that
  reads real commits from the public GitHub API and groups them into Foundations, Main features and
  Polish & fixes. The universe uses the 32-frame planet sprite sheets, highlighted 128×128
  cross-sections, nebula/orbit backgrounds and FX under `public/roadmap-art`, rendered on a
  nearest-neighbour canvas with reduced-motion support. The page keeps the site's standard
  typography, theme and card styling. `/roadmap/features` and `/roadmap/universe` redirect there.
- **Applications** at `/apply` for staff recruitment. Admins create forms with up to 25 questions,
  set a cooldown between 6 and 72 hours, and review submissions from `/admin/applications`.
  Applying requires a linked Discord identity.
- **Privacy policy** and **terms** pages that describe the data the hosted instance stores.

### Accounts

- Sign in with an email address or a unique display name.
- Up to three signed-in accounts are remembered per browser for quick switching.
- Profile and password changes from `/dashboard/settings`; changing a password signs out every other
  session.
- Optional Discord linking with the `identify` scope, plus role sync that adds or removes the
  configured Premium Discord role.
- Appearance and language settings. The interface ships in English, Estonian and German.
- Plan limits: **Free** includes 3 servers and 2 invites per server. **Premium** is a one-time
  €4.99 upgrade with unlimited servers, invites and networks. Staff are not capped. Premium can also be granted
  as a time-limited trial (1–365 days); when it ends the account falls back to Free automatically.
  Checkout is not connected yet, so an administrator grants Premium manually.

### Admin tools

- `/admin/accounts` — create, edit and promote accounts, grant or revoke Premium and trials, reset
  passwords.
- `/admin/servers` and `/admin/servers/[id]` — inspect or manage any server, rotate keys, reassign
  the owner and view the latest raw samples.
- `/admin/network` — a world map of where servers are hosted, with country and per-server breakdowns.
  It uses the public address each server uploads from, never player IPs.
- `/admin/connections` — every linked Discord identity, with force-unlink.
- `/admin/applications` — application forms and submission review.
- `/admin/roadmap` — the protected feature roadmap editor.
- `/admin/announcements` — one site-wide dismissible banner (danger/info/good, landing/dashboard/both).
- `/admin/usage` — sample volume, growth, stale servers and MongoDB storage stats.
- `/admin/finance` — owner-only Polar read-only view when `POLAR_ACCESS_TOKEN` is set. Regular staff
  never see it.

An email listed in `ADMIN_EMAILS` is the instance owner: it always signs in as staff, cannot be
demoted and is shown with an **Owner** badge.

### Per-server settings

Each server has its own configuration, applied by the plugin on its next five-minute refresh:

- **Collection** — sample interval, world stats, online players, plugin inventory and scan interval.
- **Retention** — raw, minute and hour retention for the plugin's local database.
- **Maintenance** — rollup and retention frequency.
- **Privacy and diagnostics** — opt-in player IP collection and debug logging.
- **Alerts and storage** — alert thresholds, restart notices, forecasts and an optional Discord
  webhook (Premium).
- **Theme** — title, accent colour and logo URL. The settings page previews changes live, and the
  theme brands the server's dashboard pages and is delivered to the plugin.

The dashboard also prunes its own raw samples per server using that server's `rawDays` retention.

## How the pieces fit

1. An owner creates a server in the dashboard and receives a key ending in a short prefix.
2. The plugin stores the key in `plugins/ServAns/config.yml` and sends samples to
   `POST /api/ingest` with `Authorization: Bearer <key>`.
3. The dashboard looks the key up by its SHA-256 hash, validates the payload and writes the sample.
4. The plugin fetches `GET /api/plugin/settings` at startup and every five minutes with the same key.
5. For a network, the same backend upload also carries the shared network key and proxy server name
   under `network`; the proxy plugin sends its own heartbeat to `POST /api/network/ingest` with the
   network key. A backend joins the matching active network once and is never moved to a different
   network automatically.

Ingest is rate-limited per source address and per server; network ingest is rate-limited per source
address and per network. Samples must move forward in time, so a plugin with a lagging clock cannot
insert history behind samples the dashboard already has.

## Stack

- Next.js 16 App Router with React 19 and TypeScript
- MongoDB through the official `mongodb` driver
- Tailwind CSS 3
- Recharts for charts
- Geist, lucide-react and `@svg-maps/world`

## Transparency and data

ServAns is designed so users can see exactly what the hosted service stores. The short version:

- **No selling, renting or sharing of data for advertising.** The service is funded by the optional
  one-time Premium upgrade, not by data.
- **Server keys are hashed.** MongoDB stores only the SHA-256 hash and a short display prefix. The
  plain key is shown once when it is created or rotated.
- **Performance data** is timestamp, player count, TPS, MSPT, memory, CPU, disk, uptime, world
  snapshots, plugin inventory and online-player metadata.
- **Player IPs are off by default.** A server owner must enable IP storage. When enabled, the plugin
  sends the current address of each online player; the dashboard keeps the latest address per player
  for the country map, leaderboard and alt-account grouping. Turning the setting off removes the
  stored addresses and location history on the next sample.
- **Player history** (first/last seen and daily presence) is stored for growth, retention and profile
  charts, whether or not IP storage is on.
- **The server's upload address** is stored on the server record so staff can locate hosting. It is
  not a player address and is only shown in the admin network overview.
- **No ad networks and no analytics SDKs.** The application does not embed third-party analytics or
  session recording. External requests are limited to services the features actually need: MongoDB,
  `api.country.is` for country lookups, the GitHub API for the live roadmap, Discord OAuth and role
  sync, Polar (read-only, owner-only finance), YouTube thumbnails and an optional
  `youtube-nocookie.com` player on the landing page.
- **Sessions** are httpOnly, SameSite=Lax cookies, marked Secure over HTTPS, valid for at most 30
  days. Passwords are hashed, not stored in plain text.
- **Retention** is per server. Deleting a server removes its samples, world snapshots, plugin
  inventory, online-player records, player history and shares. There is no separate account
  self-deletion button; an administrator handles account deletion.

The privacy page at `/privacy` is the authoritative user-facing version of this policy for the
hosted instance.

## Data requests

- **Delete a server yourself** from its page in the dashboard. This removes its samples, world
  snapshots, plugin inventory, online-player records, player history, alerts and shares.
- **Request an account export, correction or deletion** from MatuMaKa through the
  [Discord server](https://discord.gg/zSnxhBAwR7) or Yapin. Include the account email and whether you
  want an export, a correction or deletion.
- We confirm receipt and respond within one month at the latest, usually sooner. Account deletion
  removes the account record and the servers owned by that account. Do not send your password; no
  support request needs it.

Privacy questions and requests use the same contact route. See `/privacy` for the full list of
rights and the exact data involved.

## Data model

Collections created automatically on first database use:

| Collection | Contents |
| --- | --- |
| `users` | Accounts, roles, plan, premium expiry, Discord link |
| `servers` | Server records, hashed keys, settings, shares, optional network link |
| `networks` | Network records owned by accounts, hashed network keys, last proxy heartbeat |
| `network_players`, `network_servers` | Latest proxy-observed player snapshot and per-server counts |
| `samples`, `world_samples` | Raw performance samples and per-world snapshots |
| `plugins`, `online_players` | Latest plugin inventory and current player snapshot |
| `players`, `player_days`, `player_sessions`, `player_locations` | Player history, presence and optional IPs |
| `server_alerts`, `server_events` | Alert state and server events |
| `server_invites` | Hashed, expiring invite links |
| `server_addons` | Per-server addon definitions with their tabs and latest block payloads |
| `applications`, `application_submissions` | Application forms and submissions |
| `roadmap_entries`, `roadmap_history` | Public roadmap and automatic changelog |
| `settings` | Site-wide announcement |

## API surface

| Area | Routes |
| --- | --- |
| Auth | `POST /api/auth/register`, `/login`, `/logout`, `/switch` |
| Account | `POST /api/account/profile`, `/api/account/password` |
| Discord | `GET /api/connections/discord/start`, `/callback`; `POST /disconnect`, `/roles` |
| Servers | `GET/POST /api/servers`; `PATCH/DELETE /api/servers/:id` |
| Server keys and settings | `POST /api/servers/:id/rotate`; `GET/PATCH /api/servers/:id/settings` |
| Sharing | `GET/POST/PATCH/DELETE /api/servers/:id/shares`; `POST/DELETE /api/servers/:id/invites`; `POST /api/invites/:token/accept` |
| Applications | `POST /api/applications/:id` (submit) |
| Networks | `GET/POST /api/networks`; `PATCH/DELETE /api/networks/:id`; `POST /api/networks/:id/rotate` |
| Plugin | `GET /api/plugin/settings` and `POST /api/ingest` (server key required); `POST /api/network/ingest` (network key required) |
| Addons | `GET/POST /api/addons`; `POST /api/addons/data`; `GET/DELETE /api/addons/:addonId` (server key required) |
| Roadmap | `GET /api/roadmap`; `GET/POST /api/roadmap/admin`; `PATCH/DELETE /api/roadmap/admin/:id` |
| Admin accounts | `POST /api/admin/users`; `POST /api/admin/users/:id/role`, `/plan`, `/profile`, `/password` |
| Admin servers and connections | `POST /api/admin/servers/:id/owner`; `POST /api/admin/connections/discord/:id/disconnect` |
| Admin applications | `POST /api/admin/applications`; `PATCH/DELETE /api/admin/applications/:id`; `GET/PATCH /api/admin/applications/settings`; `PATCH /api/admin/applications/submissions/:id` |
| Announcements | `GET/PATCH /api/admin/announcement` |

The API uses cookie sessions for the dashboard and bearer keys for plugin routes. Admin routes check
the account role on the server; the client never decides access on its own.

## Project layout

```
src/app/               Landing, auth, dashboard, admin, roadmap, applications and API routes
src/components/        Dashboard shell, charts, maps, editors, forms and shared UI
src/lib/               Auth, sessions, servers, settings, addons, alerts, insights, geo, roadmap, i18n
src/locales/           en.json, et.json and de.json
scripts/promote.mjs    Promote an account from the command line
public/assets/         Brand files copied from the assets repository
```

## Credits

The website is built on Next.js, React, MongoDB, Tailwind CSS, Recharts, lucide-react, Geist and
`@svg-maps/world`. Their source code remains under their respective licenses. The map geometry is
CC BY 4.0. The ServAns plugin in the sibling repository is MIT licensed. This repository is also MIT
licensed; see [LICENSE](LICENSE).

## Forking and self-hosting

ServAns is developed in public so people can inspect it, run it themselves and build on it. Everything
below is for forks and self-hosted instances; regular users only need an account on an existing
dashboard.

### Local setup

You need a MongoDB server. The default is `mongodb://localhost:27017/servans`.

```bash
npm install
cp .env.example .env.local
# edit .env.local, especially SESSION_SECRET, ADMIN_EMAILS and MONGODB_URI
npm run dev
```

Open `http://localhost:3000`, register an account and create a server. On first start the required
collections and indexes are created automatically.

### Environment

| Variable | Purpose |
| --- | --- |
| `APP_URL` | Public URL used in plugin snippets and displayed endpoints |
| `SESSION_SECRET` | Signing secret for login cookies; use a long random string |
| `ADMIN_EMAILS` | Comma-separated emails that automatically become instance owners |
| `MONGODB_URI` | MongoDB connection string |
| `MONGODB_DB` | Optional database name override |
| `GITHUB_TOKEN` | Optional token for the live repository roadmap |
| `DISCORD_CLIENT_ID` | Discord OAuth client ID |
| `DISCORD_CLIENT_SECRET` | Discord OAuth client secret |
| `DISCORD_PUBLIC_KEY` | Public key reserved for future Discord interactions |
| `DISCORD_REDIRECT_URI` | Optional callback override |
| `POLAR_ACCESS_TOKEN` | Optional organization access token (`orders:read`) for the owner-only Finance section |
| `POLAR_API_BASE` | Optional Polar API base override, e.g. `https://sandbox-api.polar.sh` |
| `RESEND_API_KEY` | Resend API key used only for account confirmation emails |
| `RESEND_FROM_EMAIL` | Verified Resend sender, e.g. `ServAns <no-reply@your-domain>` |
| `EMAIL_HOURLY_SEND_LIMIT` | Optional instance-wide cap on confirmation emails per hour (default 200) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID for "Continue with Google" |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | Optional callback override (defaults to `<APP_URL>/api/auth/google/callback`) |
| `DISCORD_TOKEN` | Optional bot token used by Premium role sync |
| `DISCORD_GUILD_ID` | Discord guild used by role sync |
| `DISCORD_ROLE_PREMIUM_IDS` | Comma-separated Premium role IDs; only these are managed |

For Discord connections, add `<APP_URL>/api/connections/discord/callback` under **OAuth2 →
Redirects** in the [Discord developer portal](https://discord.com/developers/applications).

### Admin bootstrap

If you lock yourself out, promote an account from the command line:

```bash
npm run promote -- you@example.com
```

`npm run promote` with no email lists accounts.

### Production

The site is designed for Vercel, but runs anywhere Node.js runs:

1. Create a MongoDB Atlas cluster or use a self-hosted MongoDB.
2. Import this directory as a Vercel project, or run `npm run build && npm start` behind HTTPS.
3. Set `APP_URL` to the stable public URL, plus `SESSION_SECRET`, `ADMIN_EMAILS` and `MONGODB_URI`.
4. Add the production OAuth callback to Discord.
5. Deploy. Collections and indexes are created on the first database request.

Notes for Vercel:

- The Mongo client is cached per serverless instance with a small pool. Keep the database in the same
  region as the deployment when possible.
- Do not set `APP_URL` to a preview URL, or plugin snippets will show the wrong endpoint.
- Disable **Vercel Authentication / Deployment Protection** for production. Otherwise the plugin
  receives an SSO redirect instead of reaching `/api/ingest`.
- There is no filesystem persistence. All state lives in MongoDB.
- To promote a user against the production database, run `MONGODB_URI='...' npm run promote -- you@example.com`
  locally.

### Docker

The image contains only the website. Run MongoDB separately or point at a managed instance.

```bash
docker build -t servans-website .
docker run -d -p 3000:3000 \
  -e APP_URL=https://servans.example.com \
  -e SESSION_SECRET=replace-me \
  -e ADMIN_EMAILS=you@example.com \
  -e MONGODB_URI=mongodb://mongo:27017/servans \
  servans-website
```

### Fork checklist

- Replace the ServAns name, logo and copy if you run a public instance.
- Review `/privacy` and `/terms`; they describe your deployment, not just the code.
- Set your own `MONGODB_URI`, `SESSION_SECRET` and `ADMIN_EMAILS`.
- If you keep the public roadmap, set `GITHUB_TOKEN` and update `src/lib/roadmap-universe.ts` to your
  own repositories.
- Keep the MIT license notice if you distribute a modified copy.
