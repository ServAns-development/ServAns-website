import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { addonIcon } from "@/lib/addon-icons";
import { Copyright } from "@/components/copyright";
import { DocBlocks } from "@/components/docs/doc-content";
import { PublicHeader } from "@/components/public-header";
import { DOC_CATEGORIES } from "@/lib/docs";
import type { DocCategory, DocSection, DocTab } from "@/lib/docs/types";

export function DocsCategoryView({
  category,
  activeTab,
}: {
  category: DocCategory;
  activeTab?: DocTab;
}) {
  const tabs = category.tabs ?? [];
  const currentTab = activeTab ?? tabs[0];
  const sections: DocSection[] = currentTab?.sections ?? category.sections;
  const Icon = addonIcon(category.icon);
  const sourceFile = currentTab?.source ?? `${category.slug}.ts`;
  const sourceUrl = `https://github.com/ServAns-development/ServAns-website/blob/main/src/lib/docs/${sourceFile}`;

  return (
    <div className="min-h-screen bg-canvas">
      <PublicHeader active="docs" />

      <main className="container-page py-8 sm:py-12">
        <div className="mx-auto max-w-6xl">
          <nav aria-label="Doc categories" className="flex gap-2 overflow-x-auto pb-2 lg:hidden">
            {DOC_CATEGORIES.map((item) => (
              <Link
                key={item.slug}
                href={`/docs/${item.slug}`}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  item.slug === category.slug
                    ? "border-line/20 bg-overlay/[0.06] text-fg"
                    : "border-line/10 text-ink-400 hover:text-fg"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 lg:mt-0 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
            <aside className="hidden lg:block">
              <div className="sticky top-20 max-h-[calc(100vh-6rem)] space-y-6 overflow-y-auto pb-8 pr-2">
                <nav aria-label="Doc categories">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-500">Documentation</p>
                  <ul className="mt-2 space-y-0.5">
                    {DOC_CATEGORIES.map((item) => {
                      const ItemIcon = addonIcon(item.icon);
                      const active = item.slug === category.slug;
                      return (
                        <li key={item.slug}>
                          <Link
                            href={`/docs/${item.slug}`}
                            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                              active ? "bg-overlay/[0.06] text-fg" : "text-ink-400 hover:bg-overlay/[0.03] hover:text-fg"
                            }`}
                            aria-current={active ? "page" : undefined}
                          >
                            <ItemIcon className="h-3.5 w-3.5 shrink-0" />
                            {item.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <nav aria-label="On this page">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-500">On this page</p>
                  <ul className="mt-2 space-y-0.5 border-l border-line/10">
                    {sections.map((section) => (
                      <li key={section.id}>
                        <a
                          href={`#${section.id}`}
                          className="-ml-px block border-l border-transparent py-1 pl-3 text-[13px] leading-5 text-ink-400 transition-colors hover:border-line/30 hover:text-fg"
                        >
                          {section.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </aside>

            <article className="min-w-0 max-w-3xl">
              <Link
                href="/docs"
                className="inline-flex items-center gap-1 text-xs text-ink-400 transition-colors hover:text-fg"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Documentation
              </Link>

              <header className="mt-4 border-b border-line/[0.07] pb-8">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.035]">
                    <Icon className="h-5 w-5 text-ink-100" />
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-ink-500">ServAns documentation</p>
                    <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{category.title}</h1>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-ink-400">{category.description}</p>

                {tabs.length > 0 && (
                  <nav aria-label="Addon documentation sections" className="mt-6 overflow-x-auto">
                    <div className="flex min-w-max gap-1 border-b border-line/10">
                      {tabs.map((tab) => {
                        const TabIcon = addonIcon(tab.icon ?? "file-text");
                        const active = currentTab?.id === tab.id;
                        return (
                          <Link
                            key={tab.id}
                            href={`/docs/${category.slug}/${tab.id}`}
                            aria-current={active ? "page" : undefined}
                            className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition-colors ${
                              active
                                ? "border-[var(--accent-ink,#3291ff)] text-fg"
                                : "border-transparent text-ink-400 hover:text-fg"
                            }`}
                          >
                            <TabIcon className="h-3.5 w-3.5 shrink-0" />
                            {tab.title}
                          </Link>
                        );
                      })}
                    </div>
                  </nav>
                )}
              </header>

              <details className="mt-6 rounded-lg border border-line/10 bg-overlay/[0.02] px-4 py-3 lg:hidden">
                <summary className="cursor-pointer text-xs font-medium uppercase tracking-wider text-ink-400">
                  On this page
                </summary>
                <ul className="mt-2 space-y-1">
                  {sections.map((section) => (
                    <li key={section.id}>
                      <a href={`#${section.id}`} className="text-sm text-ink-300 hover:text-fg">
                        {section.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>

              <div className="mt-10 space-y-14">
                {sections.map((section) => (
                  <section key={section.id} id={section.id} className="scroll-mt-24">
                    <div className="group flex items-baseline gap-2">
                      <h2 className="text-lg font-semibold tracking-tight text-fg">{section.title}</h2>
                      <a
                        href={`#${section.id}`}
                        className="font-mono text-sm text-ink-600 opacity-0 transition-opacity hover:text-ink-300 group-hover:opacity-100"
                        aria-label={`Link to ${section.title}`}
                      >
                        #
                      </a>
                    </div>
                    {section.lead && (
                      <p className="mt-2 text-sm leading-7 text-ink-400">{section.lead}</p>
                    )}
                    <DocBlocks blocks={section.blocks} />
                  </section>
                ))}
              </div>

              <footer className="mt-16 border-t border-line/[0.07] pt-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Link
                    href="/docs"
                    className="inline-flex items-center gap-1 text-xs text-ink-400 transition-colors hover:text-fg"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> All documentation
                  </Link>
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-ink-400 transition-colors hover:text-fg"
                  >
                    Edit this page on GitHub <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {DOC_CATEGORIES.filter((item) => item.slug !== category.slug).map((item) => {
                    const ItemIcon = addonIcon(item.icon);
                    return (
                      <Link
                        key={item.slug}
                        href={`/docs/${item.slug}`}
                        className="card card-hover flex items-center gap-3 p-4"
                      >
                        <ItemIcon className="h-4 w-4 shrink-0 text-ink-300" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs text-ink-500">Next</span>
                          <span className="block truncate text-sm text-fg">{item.title}</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-500" />
                      </Link>
                    );
                  })}
                </div>
              </footer>
            </article>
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
