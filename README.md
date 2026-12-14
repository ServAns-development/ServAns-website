# ServAns Website

The central ServAns dashboard. It is hosted separately from your Minecraft servers:

- The website owns accounts, server records, API keys, per-server settings and analytics history.
- The public roadmap lives at `/roadmap`, with an admin editor at `/admin/roadmap`.
- The plugin only makes outbound HTTPS requests to `<APP_URL>/api/ingest` and `<APP_URL>/api/plugin/settings`.
- Create a server in the dashboard, copy its key, and paste it into `plugins/ServAns/config.yml`.
- Configure collection, retention, maintenance, privacy, logging and theme on each server's **Settings** page.

## Stack

- Next.js 16 (App Router, TypeScript)
- MongoDB via the official `mongodb` driver
- Tailwind CSS
- Recharts

## Local setup

You need a MongoDB server. Locally the default is `mongodb://localhost:27017/servans`.

```bash
npm install
cp .env.example .env.local
# edit .env.local, especially SESSION_SECRET, ADMIN_EMAILS and MONGODB_URI
npm run dev
```

Open http://localhost:3000, register an account, and create a server.

### Environment

| Variable | Purpose |
| --- | --- |
| `APP_URL` | Public URL used in plugin config snippets and displayed endpoints. |
| `SESSION_SECRET` | Signing secret for login cookies. Use a long random string. |
| `ADMIN_EMAILS` | Comma separated emails that automatically become admins. |
| `MONGODB_URI` | MongoDB connection string. Defaults to `mongodb://127.0.0.1:27017`. |
| `MONGODB_DB` | Optional database name override. Otherwise taken from the URI, or `servans`. |
| `GITHUB_TOKEN` | Optional GitHub token for the live repository roadmap. Without it the unauthenticated API rate limit applies. |
| `STRIPE_SECRET_KEY` | Optional Stripe secret key for the owner-only Finance section. Read-only usage. |
| `DISCORD_TOKEN` | Optional bot token used to sync the Premium Discord role. |
| `DISCORD_GUILD_ID` | Discord server where the Premium role is synced. |
| `DISCORD_ROLE_PREMIUM_IDS` | Comma separated Premium role IDs. Only these roles are managed. |

On first start the required collections and indexes are created automatically. The app creates
`users`, `servers`, `samples`, `world_samples`, `plugins`, `online_players`, `roadmap_entries`
and `roadmap_history`.

## Plans and limits

- **Free**: up to **3 servers**.
- **Premium**: **$4.99 once**, unlimited servers.
- Staff (`admin` role) can see and manage every server; the server cap does not apply to them.
- An email listed in `ADMIN_EMAILS` is the instance owner: it always signs in as staff and cannot
  be demoted. Owners are shown with an **Owner** badge on `/admin/accounts`.
- Staff can promote/demote users and grant or revoke Premium from `/admin/accounts`.
- Staff can also give a **time-limited Premium trial** (1–365 days) from the same Edit dialog.
  When it ends, the account automatically falls back to Free; no scheduled job is needed.
- Staff can create accounts from `/admin/accounts`, view/copy every account email, edit names and
  emails, and set a new password for any account. Resetting a password signs that account out of its
  existing sessions. Renaming or changing an email also updates any server shares that copied it.
- Staff can manage any server from `/admin/servers/[id]`: rotate the plugin key, reassign the owner,
  and inspect the latest raw samples.
- Staff can see every linked Discord identity on `/admin/connections` and force-unlink one.
- Staff can open `/admin/usage` for sample volume, growth, stale servers and MongoDB storage stats.
- The **instance owner** (an `ADMIN_EMAILS` address) gets an extra `/admin/finance` section with Stripe
  revenue, fees, refunds, available/pending balance, recent payments, payouts and Premium conversion.
  Regular staff do not see the link and are redirected away from the page. Set `STRIPE_SECRET_KEY`
  to load live Stripe data; without it the page still shows Premium counts from MongoDB.
- Staff can open `/admin/network` for a cross-server view of where the servers themselves are
  hosted: a zoomable world map of server counts by country, online server totals, a country
  leaderboard and a per-server hosting breakdown (owner, plan, software, players, last report).
  The location comes from the public address each server uploads from, is resolved by country
  through `api.country.is`, and does not use player IPs.
- Staff can publish one site-wide announcement from `/admin/announcements`
  (danger/info/good, landing/dashboard/both).
  It is dismissible per browser and reappears occasionally until replaced.
- Every account can update its display name and password from `/dashboard/settings`.
  The display name is also a sign-in name and must be unique (case-insensitive).
  Changing a password signs out every other session.
- Sign in with either the account email or the account name. If two legacy accounts share a name,
  the login asks for the email instead.
- The account menu in the dashboard sidebar remembers up to 3 signed-in accounts per browser so you
  can switch between them without signing in again. **Sign out** removes only the current account;
  other saved accounts stay available.
- Under **Settings → Connections** you can link a Discord account. This uses Discord OAuth with the
  `identify` scope, and each Discord account can be linked to one ServAns account. After linking,
  **Sync roles** adds the **Premium** Discord role for Premium accounts (staff and owners count as
  Premium-level) and removes it when Premium expires. Only IDs in `DISCORD_ROLE_PREMIUM_IDS` are
  touched, so manually assigned roles are left alone. The bot in `DISCORD_TOKEN` must be in
  `DISCORD_GUILD_ID` with **Manage Roles** and a role above the Premium role.

Stripe and PayNow are not connected yet. The `/upgrade` page tells users that checkout is unavailable
and that an administrator can grant Premium manually.

If you lock yourself out, promote from the command line:

```bash
npm run promote -- you@example.com
```

`npm run promote` with no email lists users.

## Connecting a Minecraft server

1. Sign in and open **Add server**.
2. Download the latest plugin from
   [GitHub releases](https://github.com/ServAns-development/ServAns/releases) and put the jar in the
   server's `plugins` folder.
3. Copy the generated key and config block.
4. Put it in `plugins/ServAns/config.yml`:

```yaml
cloud:
  enabled: true
  url: 'https://your-dashboard.example'
  key: 'svk_...'
  timeout-seconds: 10
```

5. Restart the Minecraft server.
6. Samples appear within about a minute.

The plugin sends samples to `POST /api/ingest` with `Authorization: Bearer <key>`.
It fetches settings from `GET /api/plugin/settings` with the same header, at startup and
every five minutes. Only a SHA-256 hash of each key is stored. If a key is lost, rotate it
from the server page.

## Per-server settings

Open a server and click **Settings**. Changes are stored in MongoDB and applied by the plugin
on its next settings refresh (within five minutes). Available settings:

- **Collection** — sample interval, world stats, online players, plugin inventory and plugin scan interval.
- **Retention** — raw sample, minute rollup and hour rollup retention for the plugin's local database.
- **Maintenance** — how often the plugin rolls up samples and applies retention.
- **Privacy & diagnostics** — opt-in player IP collection and debug logging. When enabled, the plugin
  sends the current address of each online player; anyone with access to the Players or Geolocations
  tab can see them, the last address per player is kept for the country map and alt-account grouping,
  and player first/last seen plus daily presence is stored for growth, retention and profile charts.
- **Alerts & storage** — thresholds for low TPS, offline detection, restart notices, a disk limit,
  memory-leak trends, disk-full forecasts, sustained CPU and player-count anomalies, plus an optional
  Discord webhook (Premium-only). Alerts appear on the overview and are delivered on state changes.
  The plugin also reports disk used and total, which is charted in History.
- **Theme** — title, accent color and logo URL. The settings page previews changes live, and the
  saved theme brands the server's dashboard pages and is delivered to the plugin.

The dashboard also prunes its own raw samples per server using the server's `rawDays` retention.

### Lag detective

The server overview includes a **Lag detective** panel. Each raw sample stores a small per-world
snapshot (chunks, entities, players, tick time and in-game time) alongside the usual TPS/MSPT.
The panel groups TPS/MSPT dips into episodes and, for each one, compares the world load before the
drop with the load during it. It highlights the world whose entities or chunks rose the most, ties
in player joins and join timing, reports the hour-of-day baseline from the previous week and shows
the in-game time. It is insight-only; existing TPS, memory and CPU alerts are unchanged.

## Sharing a server

Open a server and click **Access**. Enter the email address of an existing ServAns account and tick
the sections they may see:

- **Overview** — live players, TPS, memory, CPU, disk and uptime, plus health and alert status.
- **History** — charts for TPS, players, memory, CPU, disk and MSPT over time.
- **Worlds** — loaded worlds with chunks, entities and players.
- **Players** — online player names, worlds, ping and current IPs when the server collects them, with
  sub-views for a player directory and profiles (first/last seen, days active, session length,
  playtime), new-vs-returning growth, daily-cohort retention and (Premium, with IP storage on)
  suspected alt accounts that share an address.
- **Geolocations** — a theme-coloured world map and country leaderboard built from stored player IPs.
  Country lookups use `api.country.is` (country code only) and are cached in MongoDB. The map zooms with
  the scroll wheel (or the +/− controls) and pans by dragging. Map geometry comes
  from [`@svg-maps/world`](https://github.com/VictorCazanave/svg-maps) under CC BY 4.0.
- **Plugins** — installed plugins, versions and metadata.

Shared accounts see the server in their own dashboard with a **Shared** badge. They are view-only:
keys, settings, key rotation, renaming and deletion stay with the server owner. Owners and staff can
change or remove a person's access at any time, and removing access hides the server immediately.
Shares are stored on the server document in `shares` and checked on every page and API request.

Owners can also create **invite links** from the Access page. Pick the sections first, then share the
generated URL. Each link is single-use, valid for **24 hours**, and can be revoked before it is used.
A server can have at most **4 active links** at a time. Only a SHA-256 hash of the token is stored; the
URL itself is shown once when it is created. Opening a link shows the server name and the sections it
grants, then adds the signed-in account as a share.

The Free plan can invite **2 people per server**. Premium accounts and staff have **unlimited
invites** per server. The limit is enforced by the API and shown on the Access page.

## Production

### Vercel

The website is designed to run on Vercel:

1. Create a MongoDB Atlas cluster (free tier is enough) and copy its connection string.
2. In Atlas, allow access from Vercel. Atlas cannot use fixed Vercel IPs on the free plan, so add
   `0.0.0.0/0` to the IP access list (or use Atlas's Vercel integration).
3. Import the `ServAns-website` directory as a Vercel project.
4. Add these environment variables in **Project → Settings → Environment Variables**:

| Variable | Value |
| --- | --- |
| `APP_URL` | Your production URL, e.g. `https://servans.example.com` |
| `SESSION_SECRET` | A long random string |
| `ADMIN_EMAILS` | Your admin email(s), comma separated |
| `MONGODB_URI` | The Atlas connection string, e.g. `mongodb+srv://user:pass@cluster.mongodb.net/servans` |
| `MONGODB_DB` | Optional database name override |
| `GITHUB_TOKEN` | Optional: raises the GitHub API limit used by the live repository roadmap |
| `DISCORD_CLIENT_ID` | Client ID from the Discord developer portal |
| `DISCORD_CLIENT_SECRET` | Client secret from the Discord developer portal |
| `DISCORD_PUBLIC_KEY` | Public key (used for future Discord interactions) |
| `DISCORD_REDIRECT_URI` | Optional callback override; defaults to `<APP_URL>/api/connections/discord/callback` |
| `STRIPE_SECRET_KEY` | Optional: enables the owner-only Finance section |
| `DISCORD_TOKEN` | Optional: bot token used by Sync roles |
| `DISCORD_GUILD_ID` | Optional: guild used by Sync roles |
| `DISCORD_ROLE_PREMIUM_IDS` | Optional: comma separated Premium role IDs |

5. Deploy. Collections and indexes are created on the first database request.

For Discord connections, add `<APP_URL>/api/connections/discord/callback` under **OAuth2 → Redirects**
in the [Discord developer portal](https://discord.com/developers/applications). The local default is
`http://localhost:3000/api/connections/discord/callback`.

Notes for Vercel:

- The Mongo client is cached per serverless instance and uses a small connection pool, so it is safe
  with serverless functions. Keep the Atlas cluster in the same region as the Vercel project if possible.
- Do not set `APP_URL` to a preview deployment URL. Use the stable production domain; otherwise the
  plugin config snippets show the wrong endpoint.
- Add the custom domain under **Project → Settings → Domains**. If the domain returns Vercel's plain
  `404 NOT_FOUND`, it is not attached to a running production deployment.
- Disable **Vercel Authentication / Deployment Protection** for Production. Otherwise the plugin gets
  an SSO redirect instead of reaching `/api/ingest` and `/api/plugin/settings`.
- There is no filesystem persistence and no SQLite file to mount. All state is in MongoDB.
- To promote a user against the production database, run this locally with the production URI:
  ```bash
  MONGODB_URI='mongodb+srv://...' npm run promote -- you@example.com
  ```

### Self-hosted

```bash
npm run build
npm start
```

The server listens on port 3000 by default. Put it behind a reverse proxy with HTTPS; the
plugin should connect to the HTTPS URL.

Recommended reverse proxy notes:

- Forward `Host` and `X-Forwarded-Proto` headers.
- Set `APP_URL` to the public HTTPS URL.
- Point `MONGODB_URI` at a persistent MongoDB instance (self-hosted or managed).

### Docker

The image only contains the website. Run MongoDB separately (or point at a managed instance).

```bash
docker build -t servans-website .
docker run -d -p 3000:3000 \
  -e APP_URL=https://servans.example.com \
  -e SESSION_SECRET=replace-me \
  -e ADMIN_EMAILS=you@example.com \
  -e MONGODB_URI=mongodb://mongo:27017/servans \
  servans-website
```

## Roadmap

`/roadmap` is the public roadmap. It groups published features by status and lets visitors
filter by status, category and tag, search titles and descriptions, and sort by recent
update or priority. The feature counts, overall completion and last-updated time are
calculated from the published entries, and the changelog is generated from stored history.

`/admin/roadmap` is the protected editor for admins. Entries have a title, description,
optional details, status, category, tags, priority, optional progress and estimated release
date, plus public/private visibility. Deleting an entry requires confirmation.

Roadmap data lives in the `roadmap_entries` and `roadmap_history` MongoDB collections.
Private entries, and history for features that are not currently public, never appear in
the public page or API. Changelog events are written automatically when an entry is
created, updated, completed, published, hidden or deleted; they are never seeded or
hand-written.

### Repository universe

`/roadmap` is the interactive repository roadmap. It maps the five ServAns-development
repositories as a solar system: `ServAns-website` is the central star; `ServAns`,
`ServAns-discord-bot`, `assets` and `.github` orbit around it. Selecting a body opens a
cross-section grouped into three plain stages: **Foundations** in the centre (setup and
scaffolding), **Main features** in the middle, and **Polish & fixes** on the outer ring
(smaller tweaks and cleanup). The diagram and the layer cards use the same names, and every
layer lists its real commits with the hash, author, date and message, linking to the commit
on GitHub.

The feature list and the repository universe share the single `/roadmap` page. The old
`/roadmap/features` and `/roadmap/universe` URLs redirect there.

The commit history is read live from the public GitHub API, so the roadmap follows the
repositories instead of a checked-in snapshot. `src/lib/roadmap-universe.ts` lists the
repositories, colours and taglines; `src/lib/roadmap-universe-live.ts` fetches their
commits and groups them into the three stages. The result is cached for 15 minutes and
falls back to an "unavailable" message per repository if GitHub cannot be reached.

Classification is automatic: the oldest commits of each repository form the foundations,
subjects that start like a fix, docs or cleanup change go to polish and fixes, and
everything else is a main feature. Set `GITHUB_TOKEN` to raise the unauthenticated GitHub
API rate limit.

## API

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `POST /api/account/profile`
- `POST /api/account/password`
- `POST /api/connections/discord/roles` (signed in; syncs the account's Discord roles)
- `GET|POST /api/servers`
- `PATCH|DELETE /api/servers/:id`
- `POST /api/servers/:id/rotate`
- `GET|PATCH /api/servers/:id/settings`
- `GET /api/plugin/settings` (plugin key required)
- `POST /api/ingest` (plugin key required)
- `GET /api/roadmap` (public)
- `GET|POST /api/roadmap/admin` (admin only)
- `PATCH|DELETE /api/roadmap/admin/:id` (admin only)
- `POST /api/admin/users` (admin only)
- `POST /api/admin/users/:id/role` (admin only)
- `POST /api/admin/users/:id/profile` (admin only; updates name and email)
- `POST /api/admin/users/:id/plan` (admin only; accepts `{ plan, days? }` for a trial)
- `POST /api/admin/users/:id/password` (admin only)
- `POST /api/admin/servers/:id/owner` (admin only; reassigns the server owner)
- `POST /api/admin/connections/discord/:id/disconnect` (admin only; removes the local link)
- `GET /api/admin/announcement` (admin only)
- `PATCH /api/admin/announcement` (admin only)

## Storage

MongoDB collections: `users`, `servers`, `samples`, `world_samples`, `plugins`, `online_players`,
`roadmap_entries`, `roadmap_history`.
Per-server settings are embedded in the server document. History is pruned automatically
according to each server's retention settings.
