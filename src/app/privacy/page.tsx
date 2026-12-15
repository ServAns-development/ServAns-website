import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata = {
  title: "Privacy policy",
  description:
    "What ServAns stores, why it stores it, which providers are involved, and how to exercise your privacy rights.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="November 29, 2026"
      intro={
        <>
          ServAns is a dashboard for Minecraft server analytics at servans.matumaka.com. It runs separately
          from your Minecraft server: a plugin on your server sends samples out to the dashboard. This page
          explains what the dashboard actually stores, why, and what it does not do. It covers the website and
          its database, not data that stays inside your own Minecraft server.
        </>
      }
    >
      <h2>Who is responsible</h2>
      <p>
        The operator of ServAns is MatuMaKa, based in Germany. MatuMaKa is the controller for the personal
        data described on this page. Privacy questions and requests can be sent through the contact section
        at the end.
      </p>

      <h2>What we collect and why</h2>

      <h3>Account details</h3>
      <ul>
        <li>
          <strong>Display name</strong> (required): shown in the dashboard, on the admin accounts page, and
          next to the servers you own. You can change it yourself in your account settings.
        </li>
        <li>
          <strong>Email address</strong> (required): used as your sign-in identifier and to let administrators
          identify accounts. It is visible to administrators. It cannot currently be changed in your account
          settings; contact an administrator if it needs to change.
        </li>
        <li>
          <strong>Password hash</strong>: when you set a password, the site stores a salted hash made with
          scrypt. Your plain password is never stored and is never sent back to the browser. Because the hash
          is one-way, we cannot recover your password. An administrator can set a new one for you.
        </li>
        <li>
          <strong>Account metadata</strong>: your role (member, administrator or instance owner), your plan
          (free or premium), your account creation time, and the time your password last changed. The
          password-change time is used to invalidate older sign-in sessions.
        </li>
      </ul>

      <h3>Server records and settings</h3>
      <ul>
        <li>
          <strong>Server details</strong>: the name you give a server, the account that owns it, its creation
          and last-seen times, its software and version, its maximum player count, and its latest metrics.
        </li>
        <li>
          <strong>Server key</strong>: the dashboard stores only a SHA-256 hash of the key and a short display
          prefix. The full key is shown once when it is created or rotated and is not stored afterwards.
        </li>
        <li>
          <strong>Per-server settings</strong>: collection interval, retention, maintenance, privacy, logging
          and alert options, plus the plugin theme (title, accent colour and logo URL) that you configure.
          These are stored on the dashboard and sent to your plugin; alert settings stay on the dashboard.
        </li>
      </ul>

      <h3>Analytics sent by the plugin</h3>
      <p>
        What the plugin sends depends on the collection settings for each server. In the default configuration
        it includes:
      </p>
      <ul>
        <li>
          <strong>Performance samples</strong>: timestamp, player count, TPS (1, 5 and 15 minute averages),
          MSPT, RAM used and maximum, CPU load, disk used and total, uptime, and join/leave counts.
        </li>
        <li>
          <strong>World snapshots</strong>: world name, chunk count, entity count and player count.
        </li>
        <li>
          <strong>Plugin inventory</strong>: the name, version, author, website and description of installed
          plugins.
        </li>
        <li>
          <strong>Online players</strong>: Minecraft username, Minecraft UUID, current world, ping, and
          — only if the server owner turns on <em>Store player IPs</em> — the player&apos;s current IP address.
          The last address seen for each player is kept to build the country map, leaderboard and alt-account
          view.
        </li>
        <li>
          <strong>Player history</strong>: the first and last time each player was seen on the server, which
          days they were online, and approximate play sessions inferred from consecutive samples. This powers
          new-versus-returning, retention, playtime and profile statistics and works whether or not IP storage
          is enabled.
        </li>
        <li>
          <strong>Server upload address</strong>: the public address the plugin connects from, stored on the
          server record so staff can see which country hosts the server. This is the hosting machine&apos;s
          address, not a player&apos;s, and it is visible only in the admin network overview.
        </li>
      </ul>
      <p>
        Player IPs are <strong>off by default</strong>. When a server owner enables IP storage, the plugin
        includes each currently online player&apos;s address with the latest sample. The dashboard keeps the
        current snapshot and also remembers the last address seen for each distinct player so the
        geolocations view can keep a country leaderboard after players disconnect, and so premium servers can
        group players who share an address in the alt-accounts view. Addresses are visible to anyone with
        access to that server&apos;s Players or Geolocations tab, including accounts the server is shared
        with, and to staff accounts through the admin network overview. Turning the setting off stops future
        collection and removes the stored addresses and location history with the next sample. Player
        identity and daily presence history is kept until the server is deleted.
      </p>
      <p>
        The geolocations view resolves addresses to an approximate country using
        <strong> api.country.is</strong>. Only the country code is requested and returned; no city, ISP or
        browsing data is involved. Results are cached in the ServAns database so each address is looked up
        only occasionally, and private-network addresses are not resolved.
      </p>
      <p>
        If a server owner on Premium adds a Discord webhook for alerts, the dashboard posts short messages
        to it when thresholds are crossed or resolved: the server name, the alert title and the metric
        involved. Players, addresses and account details are not included. The webhook URL is stored as a
        server setting, is only used while the owning account is on Premium, and can be removed at any time.
      </p>

      <p>
        Server owners can share a server through an <strong>invite link</strong>. We store the sections the
        link grants, who created it, its creation and expiry time, and which account accepted it. Only a
        hashed form of the link token is kept, so the link itself cannot be recovered later. Links are
        single-use and expire automatically after one day.
      </p>

      <h2>What we do not do</h2>
      <ul>
        <li>No analytics, trackers, advertising or profiling.</li>
        <li>No third-party cookies.</li>
        <li>No selling, renting or sharing of your data for advertising.</li>
        <li>No email is sent by the site at all: no marketing, no verification and no password-reset email.</li>
        <li>No plaintext passwords are stored or logged.</li>
        <li>
          No payment details are collected. Checkout is not connected, so Premium is currently granted
          manually by an administrator and the site never handles card data.
        </li>
      </ul>

      <h2>Cookies and local storage</h2>
      <p>
        Exactly one cookie is used: <strong>servans_session</strong>. It is set when you sign in and is
        essential for the site to work. It is an httpOnly cookie (scripts cannot read it), uses SameSite=Lax,
        is marked Secure when the site is served over HTTPS, is valid for at most 30 days, and is deleted when
        you sign out. It contains an HMAC-SHA256 signed token with your account ID, your password-change
        marker and an expiry time — not your password or other profile details.
      </p>
      <p>
        Your browser&apos;s local storage is used for one thing: remembering which site-wide announcement you
        dismissed, so it does not reappear in the same browser. Nothing else is written there, and no tracking
        technology is used.
      </p>

      <h2>Hosting and third parties</h2>
      <p>Two providers are involved in running the site:</p>
      <ul>
        <li>
          <strong>Vercel</strong> — hosting and serverless functions. The current deployment is served by
          Vercel, so Vercel processes every request to the site. Like most hosts, Vercel keeps standard
          operational logs (which may include IP addresses, request paths, timestamps and user agents) for
          security and abuse prevention. The application itself does not write visitor IP addresses to its
          database; the only address it stores automatically is the server upload address described above.
          Those provider log copies are managed by Vercel, not by the application.
        </li>
        <li>
          <strong>MongoDB</strong> — database hosting. Accounts, servers, settings, samples, world snapshots,
          plugin inventories and online-player records are stored in a MongoDB database. In the standard
          hosted setup this is a MongoDB Atlas cluster; it may also be another MongoDB instance operated for
          the site. Connections between the app and the database are encrypted in transit (TLS), and access is
          restricted to the application&apos;s database user.
        </li>
      </ul>
      <p>
        No other third-party service is loaded by the site. Fonts are bundled with the site (Geist,
        self-hosted), and no external scripts, analytics services or embedded media are loaded.
      </p>

      <h2>International transfers</h2>
      <p>
        The operator is based in Germany, but the hosting and database may process data outside the EU/EEA.
        Requests to the current deployment are handled by Vercel in its iad1 region in the United States, and
        the MongoDB database may be hosted in another region chosen by the operator. Your data may therefore
        be transferred to and processed in countries outside the EU/EEA, including the United States. Where
        this happens, the hosting and database providers apply their own data-processing terms and transfer
        safeguards.
      </p>

      <h2>Retention and deletion</h2>

      <h3>Analytics history</h3>
      <p>
        Raw performance samples are kept according to each server&apos;s retention setting, which defaults to
        7 days and can be configured between 1 and 3,650 days. Older samples are pruned automatically. World,
        plugin and online-player snapshots are replaced whenever fresh data arrives, so only the current
        state is kept for those. Account and server records are kept until they are deleted.
      </p>

      <h3>Deleting a server</h3>
      <p>
        You can delete a server you own from its page in the dashboard at any time. Deleting a server
        immediately removes its server record, performance samples, world snapshots, plugin inventory and
        online-player records from the database. The application does not keep separate backup copies of that
        data.
      </p>

      <h3>Deleting your account</h3>
      <p>
        There is currently no self-service “delete my account” button. Contact the site administrator to have
        your account removed. When the account record is deleted, your display name, email address, password
        hash, role, plan and account timestamps are removed.
      </p>
      <p>
        Account deletion does not automatically cascade to servers. Servers owned by the account are separate
        records and stay in the database until they are deleted. Delete the servers you want removed from the
        dashboard first, or ask the administrator to remove them together with your account.
      </p>
      <p>
        A sign-in cookie already stored in your browser stops working after the account record is gone,
        because every request looks up the account again. The cookie then expires on its own or can be cleared
        in your browser. Vercel&apos;s operational request logs rotate on the provider&apos;s own schedule and
        are not controlled by the application.
      </p>

      <h2>Your GDPR rights</h2>
      <p>
        If you are in the EU/EEA, you have rights over your personal data under the GDPR. Here is how they
        apply to ServAns:
      </p>
      <ul>
        <li>
          <strong>Access (Art. 15)</strong>: most of what is stored about you is visible in the dashboard —
          your name, email, plan and the servers you can access. You can ask the administrator for a complete
          copy of your account data.
        </li>
        <li>
          <strong>Rectification (Art. 16)</strong>: change your display name yourself in account settings. Ask
          the administrator to correct your email address or other account details.
        </li>
        <li>
          <strong>Erasure (Art. 17)</strong>: delete servers you own yourself, and ask the administrator to
          remove your account. See “Retention and deletion” above for exactly what is removed.
        </li>
        <li>
          <strong>Data portability (Art. 20)</strong>: ask the administrator for an export of your account
          data in a structured format. There is no self-service export yet.
        </li>
        <li>
          <strong>Restriction and objection (Art. 18 and 21)</strong>: the site has no marketing, profiling or
          analytics, so there is generally nothing to object to. You can still ask for processing to be
          restricted instead of data being deleted.
        </li>
      </ul>
      <p>
        To exercise any of these rights, contact the site administrator. Requests are handled without undue
        delay.
      </p>
      <h3>How to make a request</h3>
      <ol>
        <li>
          Delete any server you own from its page in the dashboard. This removes that server&apos;s samples,
          player history, alerts and shares immediately.
        </li>
        <li>
          For an account export, correction or deletion, contact MatuMaKa on{" "}
          <Link href="/discord">Discord</Link> or Yapin. Include the account email and state whether you
          want an export, a correction or deletion.
        </li>
        <li>
          We confirm receipt and respond within one month at the latest, usually sooner. Account deletion
          removes the account record and the servers owned by that account. Never send your password; no
          privacy request needs it.
        </li>
      </ol>

      <h2>Complaints</h2>
      <p>
        If you are not satisfied with how a request is handled, or you believe the processing of your personal
        data is unlawful, you can lodge a complaint with a supervisory authority. Because the operator is
        based in Germany, this is normally the German data protection authority for the operator&apos;s state.
        You can also complain to the authority in the EU country where you live or work. A list of EU
        authorities is available at{" "}
        <a href="https://www.edpb.europa.eu/about-edpb/about-edpb/members_en">
          edpb.europa.eu/about-edpb/about-edpb/members_en
        </a>
        .
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If this policy changes, the date at the top will be updated. Material changes will be announced on
        the site.
      </p>

      <h2>Contact</h2>
      <p>
        For privacy questions or requests, contact the site administrator, MatuMaKa, on Discord or Yapin. See
        also the <Link href="/terms">terms of service</Link>.
      </p>
    </LegalPage>
  );
}
