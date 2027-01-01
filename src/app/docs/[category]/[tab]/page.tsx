import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsCategoryView } from "@/components/docs/doc-category-page";
import { DOC_CATEGORIES, getDocCategory, getDocTab } from "@/lib/docs";

type Params = { category: string; tab: string };

export function generateStaticParams(): Params[] {
  return DOC_CATEGORIES.flatMap((category) =>
    (category.tabs ?? []).map((tab) => ({ category: category.slug, tab: tab.id }))
  );
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { category: slug, tab: tabId } = await params;
  const category = getDocCategory(slug);
  const tab = category ? getDocTab(category, tabId) : undefined;
  if (!category || !tab) {
    return { title: "Documentation" };
  }
  const description = tab.description ?? category.description;
  return {
    title: `${tab.title} · ${category.title} · Documentation`,
    description,
    openGraph: {
      title: `${tab.title} · ${category.title} · Documentation · ServAns`,
      description,
    },
  };
}

export default async function DocTabPage({ params }: { params: Promise<Params> }) {
  const { category: slug, tab: tabId } = await params;
  const category = getDocCategory(slug);
  const tab = category ? getDocTab(category, tabId) : undefined;
  if (!category || !tab) {
    notFound();
  }
  return <DocsCategoryView category={category} activeTab={tab} />;
}
