import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Check,
  Cpu,
  Crown,
  Download,
  Gauge,
  KeyRound,
  Lock,
  PlugZap,
  Server,
  Shield,
  Users,
  Zap,
} from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { announcementFor, getAnnouncement } from "@/lib/announcements";
import { AnnouncementBanner } from "@/components/announcement-banner";
import { Copyright } from "@/components/copyright";
import { Logo } from "@/components/logo";
import { VideoShowcase } from "@/components/video-showcase";
import { YoutubeIcon } from "@/components/youtube-icon";

export const dynamic = "force-dynamic";

const YOUTUBE_CHANNEL = "https://www.youtube.com/@ServAns-development";
const VIDEOS = [
  { id: "kFp711p_wzA", title: "ServAns Teaser 1" },
  { id: "NyrAe-x-7us", title: "ServAns Teaser 2" },
  { id: "LCEEUS6u_4I", title: "ServAns Teaser 3" },
  { id: "OWjPH3UPexA", title: "ServAns Teaser 4" },
];

export default async function HomePage() {
  const [user, announcement] = await Promise.all([getCurrentUser(), getAnnouncement()]);
  const banner = announcementFor(announcement, "landing");

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line/[0.07] bg-canvas/70 backdrop-blur-xl">
        <div className="container-page flex h-14 items-center justify-between">
          <div className="flex items-center gap-8">
            <Logo />
            <nav className="hidden items-center gap-6 text-sm text-ink-400 md:flex">
              <a href="#features" className="transition-colors hover:text-fg">
                Features
              </a>
              <a href="#how-it-works" className="transition-colors hover:text-fg">
                How it works
              </a>
              <a href="#pricing" className="transition-colors hover:text-fg">
                Pricing
              </a>
              <Link href="/apply" className="transition-colors hover:text-fg">
                Apply
              </Link>
              <Link href="/roadmap" className="transition-colors hover:text-fg">
                Roadmap
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/download/plugin"
              className="btn-secondary h-8 px-3 text-xs"
              aria-label="Download plugin"
              title="Download the latest ServAns plugin jar"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download plugin</span>
            </a>
            {user ? (
              <Link href="/dashboard" className="btn-primary h-8 px-3 text-xs">
                Dashboard <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-ghost h-8 px-3 text-xs">
                  Sign in
                </Link>
                <Link href="/register" className="btn-primary h-8 px-3 text-xs">
                  Start free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {banner && (
          <div className="container-page pt-5">
            <AnnouncementBanner announcement={banner} />
          </div>
        )}
        <section className="relative overflow-hidden border-b border-line/[0.07]">
          <div className="hero-glow pointer-events-none absolute inset-0" />
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-70" />
          <div className="container-page relative pb-16 pt-20 sm:pb-24 sm:pt-28">
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="animate-fade-up text-balance text-5xl font-semibold leading-[1.02] tracking-[-0.04em] text-fg sm:text-6xl lg:text-7xl">
                Minecraft analytics,
                <br className="hidden sm:block" /> without the server.
              </h1>
              <p className="animate-fade-up mx-auto mt-6 max-w-xl text-balance text-base leading-7 text-ink-400 sm:text-lg">
                ServAns runs separately from your Minecraft server. Create a server, paste its key into
                the plugin, and get TPS, players, memory and plugin health in one fast dashboard.
              </p>
              <div className="animate-fade-up mt-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                <Link href={user ? "/dashboard" : "/register"} className="btn-primary h-11 w-full px-5 sm:w-auto">
                  {user ? "Open dashboard" : "Start free"} <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="/download/plugin" className="btn-secondary h-11 w-full px-5 sm:w-auto">
                  <Download className="h-4 w-4" /> Download plugin
                </a>
                <a href="#how-it-works" className="btn-ghost h-11 w-full px-4 text-sm sm:w-auto">
                  See how it connects
                </a>
              </div>
              <p className="mt-4 text-xs text-ink-500">Free for 3 servers · Premium €4.99 once · no ports to open</p>
            </div>

            <DemoPanel />
          </div>
        </section>

        <section className="border-b border-line/[0.07] py-8">
          <div className="container-page flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-xs uppercase tracking-widest text-ink-500">Works with the servers you already run</p>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-ink-300">
              {["Paper", "Purpur", "Folia", "MongoDB", "Docker"].map((item) => (
                <span key={item} className="rounded-md border border-line/10 bg-overlay/[0.025] px-2.5 py-1">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="border-b border-line/[0.07] py-20 sm:py-28">
          <div className="container-page">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Built for operators</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
                The important numbers, already in the browser.
              </h2>
              <p className="mt-4 text-sm leading-6 text-ink-400">
                No Grafana to babysit, no database on the game server, no exposed dashboard port. The
                plugin sends samples out; the dashboard does the rest.
              </p>
            </div>

            <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Feature
                icon={PlugZap}
                title="Push instead of poll"
                text="The plugin opens a normal outbound HTTPS request. Works behind NAT, firewalls and hosting panels."
              />
              <Feature
                icon={KeyRound}
                title="Key-based pairing"
                text="Create a server on the dashboard, copy the key, paste it in config.yml. Rotate or revoke instantly."
              />
              <Feature
                icon={Gauge}
                title="TPS, MSPT and load"
                text="Tick health, players, memory, CPU, uptime and join/leave counts with history you can actually read."
              />
              <Feature
                icon={Server}
                title="Worlds and players"
                text="Per-world chunk and entity counts, plus who is online, where they are and their ping."
              />
              <Feature
                icon={Lock}
                title="Nothing public on your server"
                text="No inbound web server, no extra port. Only hashed keys are stored on the dashboard."
              />
              <Feature
                icon={Shield}
                title="Free to start"
                text="Three servers are free forever. Premium unlocks unlimited servers for a one-time €4.99."
              />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-b border-line/[0.07] py-20 sm:py-28">
          <div className="container-page">
            <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Connection</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
                  Two minutes from jar to dashboard.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-6 text-ink-400">
                  The plugin still collects locally, so a dashboard outage never affects gameplay. When
                  the connection is up, samples arrive every minute.
                </p>

                <ol className="mt-8 space-y-5">
                  <Step
                    number="1"
                    title="Create a server on the site"
                    text="Give it a name. You get a one-time key and a ready-to-paste config block."
                  />
                  <Step
                    number="2"
                    title="Paste the key into config.yml"
                    text="Add the cloud block to plugins/ServAns/config.yml. Collection and retention are managed from the dashboard."
                  />
                  <Step
                    number="3"
                    title="Watch it populate"
                    text="The first sample lands within a minute. History builds automatically and retention follows the settings for each server."
                  />
                </ol>
              </div>

              <div className="relative">
                <div className="absolute -inset-6 rounded-3xl bg-accent/[0.04] blur-2xl" />
                <div className="card relative overflow-hidden">
                  <div className="flex items-center gap-2 border-b border-line/[0.07] px-4 py-3">
                    <span className="h-2 w-2 rounded-full bg-overlay/20" />
                    <span className="h-2 w-2 rounded-full bg-overlay/20" />
                    <span className="h-2 w-2 rounded-full bg-overlay/20" />
                    <span className="ml-2 font-mono text-[11px] text-ink-500">plugins/ServAns/config.yml</span>
                  </div>
                  <pre className="overflow-x-auto p-5 font-mono text-[12.5px] leading-6 text-ink-300">
                    <span className="text-ink-500">server:</span>
                    {"\n  "}
                    <span className="text-ink-400">id:</span> <span className="text-emerald-300">&apos;survival-main&apos;</span>
                    {"\n  "}
                    <span className="text-ink-400">name:</span> <span className="text-emerald-300">&apos;Survival SMP&apos;</span>
                    {"\n\n"}
                    <span className="text-ink-500">cloud:</span>
                    {"\n  "}
                    <span className="text-ink-400">enabled:</span> <span className="text-accent">true</span>
                    {"\n  "}
                    <span className="text-ink-400">url:</span> <span className="text-emerald-300">&apos;https://servans.matumaka.com&apos;</span>
                    {"\n  "}
                    <span className="text-ink-400">key:</span> <span className="text-emerald-300">&apos;svk_…&apos;</span>
                    {"\n  "}
                    <span className="text-ink-400">timeout-seconds:</span> <span className="text-accent">10</span>
                    {"\n\n"}
                    <span className="text-ink-500">database:</span>
                    {"\n  "}
                    <span className="text-ink-400">type:</span> <span className="text-accent">sqlite</span>
                  </pre>
                </div>
                <div className="mt-3 flex items-center gap-2 text-[11px] text-ink-500">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Outbound only. No inbound port and no website running inside Minecraft.
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="videos" className="border-b border-line/[0.07] py-16 sm:py-20">
          <div className="container-page">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">On YouTube</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
                  Check out some of our videos.
                </h2>
                <p className="mt-4 text-sm leading-6 text-ink-400">
                  A rotating look at the analytics you get from a single plugin key. Play one and the
                  lineup stays put.
                </p>
              </div>
              <a
                href={YOUTUBE_CHANNEL}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary h-10 shrink-0 self-start px-4 sm:self-auto"
              >
                <YoutubeIcon className="h-4 w-4" />
                Visit the channel
              </a>
            </div>

            <VideoShowcase videos={VIDEOS} channelUrl={YOUTUBE_CHANNEL} />
          </div>
        </section>

        <section id="pricing" className="border-b border-line/[0.07] py-20 sm:py-28">
          <div className="container-page">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Pricing</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
                Free for three servers. Premium for unlimited.
              </h2>
              <p className="mt-4 text-sm leading-6 text-ink-400">
                Start on the free plan. When you outgrow it, Premium is a one-time €4.99 upgrade and
                unlocks unlimited servers.
              </p>
            </div>

            <div className="mx-auto mt-12 grid max-w-4xl gap-3 md:grid-cols-2">
              <div className="card relative p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-fg">Free</h3>
                  <span className="badge">Default</span>
                </div>
                <p className="mt-4 font-mono text-4xl tracking-tight text-fg">$0</p>
                <p className="mt-1 text-xs text-ink-500">forever</p>
                <ul className="mt-6 space-y-2.5 text-sm text-ink-300">
                  {[
                    "Up to 3 Minecraft servers",
                    "2 invites per server",
                    "1 minute sample interval",
                    "History retention managed per server",
                    "World, player and plugin views",
                    "Key rotation and deletion",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link href={user ? "/dashboard" : "/register"} className="btn-primary mt-7 w-full">
                  {user ? "Open dashboard" : "Create free account"}
                </Link>
                <p className="mt-3 text-center text-[11px] text-ink-500">No credit card required.</p>
              </div>

              <div className="card relative overflow-hidden border-line/20 p-6">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/[0.09] via-transparent to-transparent" />
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-fg">Premium</h3>
                    <span className="badge border-accent/20 bg-accent/10 text-accent">
                      <Crown className="h-3 w-3" /> Unlimited
                    </span>
                  </div>
                  <p className="mt-4 font-mono text-4xl tracking-tight text-fg">€4.99</p>
                  <p className="mt-1 text-xs text-ink-500">one-time payment · forever</p>
                  <ul className="mt-6 space-y-2.5 text-sm text-ink-300">
                    {[
                      "Unlimited Minecraft servers",
                      "Unlimited server invites",
                      "Everything in Free",
                      "All future updates included",
                      "No subscription or renewal",
                      "One payment for the lifetime of your account",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Link href="/upgrade" className="btn-primary mt-7 w-full">
                    <Crown className="h-4 w-4" /> Upgrade to Premium
                  </Link>
                  <p className="mt-3 text-center text-[11px] text-ink-500">
                    Checkout is not open yet. An admin can grant Premium now.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden py-20 sm:py-28">
          <div className="hero-glow pointer-events-none absolute inset-0 opacity-70" />
          <div className="container-page relative text-center">
            <Activity className="mx-auto h-7 w-7 text-ink-500" />
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
              Your server deserves a better dashboard.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-ink-400">
              Create an account, add a server and paste one key. That is the whole setup.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <Link href={user ? "/dashboard" : "/register"} className="btn-primary h-11 px-5">
                {user ? "Open dashboard" : "Start free"} <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="/download/plugin" className="btn-secondary h-11 px-5">
                <Download className="h-4 w-4" /> Download plugin
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/[0.07]">
        <div className="container-page py-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <Logo />
              <span className="text-xs text-ink-600">/</span>
              <span className="text-xs text-ink-500">Minecraft analytics</span>
            </div>
            <div className="flex items-center gap-5 text-xs text-ink-500">
              <a href="#features" className="hover:text-fg">
                Features
              </a>
              <a href="#videos" className="hover:text-fg">
                Videos
              </a>
              <a href="#pricing" className="hover:text-fg">
                Pricing
              </a>
              <a href="/download/plugin" className="text-accent hover:text-fg">
                Download plugin
              </a>
              <Link href="/privacy" className="hover:text-fg">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-fg">
                Terms
              </Link>
              <Link href="/docs" className="hover:text-fg">
                Docs
              </Link>
              <Link href="/roadmap" className="hover:text-fg">
                Roadmap
              </Link>
              <Link href="/login" className="hover:text-fg">
                Sign in
              </Link>
            </div>
          </div>
          <Copyright className="mt-6 border-t border-line/[0.06] pt-5 text-center sm:text-left" />
        </div>
      </footer>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Zap;
  title: string;
  text: string;
}) {
  return (
    <div className="card card-hover p-5">
      <div className="grid h-9 w-9 place-items-center rounded-md border border-line/10 bg-overlay/[0.035]">
        <Icon className="h-4 w-4 text-ink-100" />
      </div>
      <h3 className="mt-4 text-sm font-medium text-fg">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-ink-400">{text}</p>
    </div>
  );
}

function Step({ number, title, text }: { number: string; title: string; text: string }) {
  return (
    <li className="flex gap-4">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line/10 bg-overlay/[0.04] font-mono text-xs text-ink-300">
        {number}
      </span>
      <div>
        <p className="text-sm font-medium text-fg">{title}</p>
        <p className="mt-1 text-sm leading-6 text-ink-400">{text}</p>
      </div>
    </li>
  );
}

function DemoPanel() {
  const bars = [42, 55, 48, 62, 58, 70, 66, 74, 71, 80, 77, 86, 82, 91, 88, 95];
  return (
    <div className="animate-fade-up relative mx-auto mt-16 max-w-4xl">
      <div className="absolute -inset-x-10 -top-8 h-40 rounded-full bg-accent/[0.07] blur-3xl" />
      <div className="card relative overflow-hidden shadow-glow">
        <div className="flex items-center gap-2 border-b border-line/[0.07] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-overlay/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-overlay/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-overlay/15" />
          <span className="mx-auto rounded-md border border-line/10 bg-canvas/40 px-3 py-1 font-mono text-[10px] text-ink-500">
            servans / survival-main
          </span>
        </div>

        <div className="grid md:grid-cols-[150px_1fr]">
          <div className="hidden border-r border-line/[0.07] p-3 md:block">
            <div className="flex items-center gap-2 rounded-md bg-overlay/[0.06] px-2.5 py-1.5 text-[11px] text-fg">
              <Activity className="h-3.5 w-3.5" /> Overview
            </div>
            {[
              { icon: Server, label: "Servers" },
              { icon: Users, label: "Players" },
              { icon: Cpu, label: "System" },
            ].map((item) => (
              <div key={item.label} className="mt-1 flex items-center gap-2 px-2.5 py-1.5 text-[11px] text-ink-500">
                <item.icon className="h-3.5 w-3.5" /> {item.label}
              </div>
            ))}
            <div className="mt-6 rounded-md border border-line/[0.07] bg-overlay/[0.02] p-2.5">
              <p className="text-[9px] uppercase tracking-wider text-ink-500">Free plan</p>
              <p className="mt-1 text-[11px] text-ink-300">2 of 3 servers</p>
              <div className="mt-2 h-1 rounded-full bg-overlay/10">
                <div className="h-full w-2/3 rounded-full bg-fg" />
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-ink-500">Server</p>
                <p className="mt-0.5 flex items-center gap-2 text-sm font-medium text-fg">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Survival SMP
                </p>
              </div>
              <span className="rounded-md border border-line/10 px-2 py-1 text-[10px] text-ink-400">Paper 1.21</span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <DemoMetric label="Players" value="37" hint="of 100" />
              <DemoMetric label="TPS" value="19.94" hint="1m average" />
              <DemoMetric label="MSPT" value="7.2" hint="avg tick" />
            </div>

            <div className="mt-3 rounded-lg border border-line/[0.07] bg-canvas/30 p-3">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-ink-400">Players · last 24h</span>
                <span className="text-ink-500">peak 92</span>
              </div>
              <div className="mt-3 flex h-24 items-end gap-1">
                {bars.map((height, index) => (
                  <div
                    key={index}
                    className="flex-1 rounded-sm bg-gradient-to-t from-overlay/10 to-overlay/60"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-line/[0.07] p-2.5">
                <p className="text-[10px] text-ink-500">Memory</p>
                <div className="mt-2 h-1.5 rounded-full bg-overlay/10">
                  <div className="h-full w-[62%] rounded-full bg-blue-400/80" />
                </div>
                <p className="mt-1.5 font-mono text-[10px] text-ink-400">5.0 / 8.0 GB</p>
              </div>
              <div className="rounded-lg border border-line/[0.07] p-2.5">
                <p className="text-[10px] text-ink-500">Worlds</p>
                <p className="mt-1.5 text-[11px] text-ink-300">world · nether · end</p>
                <p className="mt-0.5 font-mono text-[10px] text-ink-500">18.4k chunks</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DemoMetric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-line/[0.07] bg-overlay/[0.015] p-2.5">
      <p className="text-[9px] uppercase tracking-wider text-ink-500">{label}</p>
      <p className="mt-1 font-mono text-lg leading-none text-fg">{value}</p>
      <p className="mt-1 text-[9px] text-ink-500">{hint}</p>
    </div>
  );
}
