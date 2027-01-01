import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { addonIcon } from "@/lib/addon-icons";
import { Copyright } from "@/components/copyright";
import { PublicHeader } from "@/components/public-header";
import { DOC_GETTING_STARTED, DOC_REFERENCE } from "@/lib/docs";
import type { DocCategory } from "@/lib/docs/types";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "ServAns addon documentation: build custom dashboard tabs for your Minecraft server with the Java plugin API or the HTTP API.",
  openGraph: {
    title: "Documentation · ServAns",
    description:
      "Build custom ServAns dashboard tabs for your Minecraft server with the Java plugin API or the HTTP API.",
  },
};

export default function DocsIndexPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <PublicHeader active="docs" />

      <main className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-5xl">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Documentation</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">Build addons for ServAns</h1>
            <p className="mt-4 text-sm leading-6 text-ink-400">
              Addons let third-party plugins add their own tabs to a server&apos;s dashboard. Declare tabs, fill them
              with typed blocks and publish them outbound over HTTPS — with the Java plugin API or from any language
              using the HTTP API.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/docs/plugin-api#quick-start" className="btn-primary h-9 px-4 text-xs">
                Java quick start <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/docs/http-api#authentication" className="btn-secondary h-9 px-4 text-xs">
                HTTP API
              </Link>
              <Link
                href="https://github.com/ServAns-development/example-addon"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost h-9 px-4 text-xs"
              >
                Example addon <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <section className="mt-12">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Getting started</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {DOC_GETTING_STARTED.map((category) => (
                <DocCard key={category.slug} category={category} />
              ))}
            </div>
          </section>

          <section className="mt-10">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Reference</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {DOC_REFERENCE.map((category) => (
                <DocCard key={category.slug} category={category} />
              ))}
            </div>
          </section>

          <div className="mt-12 rounded-lg border border-line/10 bg-overlay/[0.02] p-5">
            <h2 className="text-sm font-medium text-fg">How publishing works</h2>
            <p className="mt-2 text-sm leading-6 text-ink-400">
              Everything is a push from your plugin or script to the dashboard using the server key from{" "}
              <code className="rounded border border-line/10 bg-ink-900 px-1 py-0.5 font-mono text-[12px] text-ink-200">
                plugins/ServAns/config.yml
              </code>
              . Nothing connects to your Minecraft server, and the dashboard never polls it. Tabs respect the
              server&apos;s normal sharing permissions, and{" "}
              <code className="rounded border border-line/10 bg-ink-900 px-1 py-0.5 font-mono text-[12px] text-ink-200">
                manageOnly
              </code>{" "}
              tabs are hidden from shared users.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-line/[0.07]">
        <div className="container-page py-8">
          <Copyright className="text-center sm:text-left" />
        </div>
      </footer>
    </div>
  );
}

function DocCard({ category }: { category: DocCategory }) {
  const Icon = addonIcon(category.icon);
  return (
    <article className="card card-hover flex flex-col p-5">
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.035]">
          <Icon className="h-4 w-4 text-ink-100" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-fg">
            <Link
              href={`/docs/${category.slug}`}
              className="hover:underline hover:decoration-line/30 hover:underline-offset-4"
            >
              {category.title}
            </Link>
          </h2>
          <p className="mt-1 text-sm leading-6 text-ink-400">{category.description}</p>
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-1.5">
        {category.sections.map((section) => (
          <li key={section.id}>
            <Link
              href={`/docs/${category.slug}#${section.id}`}
              className="badge transition-colors hover:border-line/20 hover:text-fg"
            >
              {section.title}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex-1" />
      <Link
        href={`/docs/${category.slug}`}
        className="inline-flex items-center gap-1 text-xs text-ink-400 transition-colors hover:text-fg"
      >
        Read {category.label} <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </article>
  );
}
