import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsCategoryView } from "@/components/docs/doc-category-page";
import { DOC_CATEGORIES, getDocCategory } from "@/lib/docs";

type Params = { category: string };

export function generateStaticParams(): Params[] {
  return DOC_CATEGORIES.map((category) => ({ category: category.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { category: slug } = await params;
  const category = getDocCategory(slug);
  if (!category) {
    return { title: "Documentation" };
  }
  return {
    title: `${category.title} · Documentation`,
    description: category.description,
    openGraph: {
      title: `${category.title} · Documentation · ServAns`,
      description: category.description,
    },
  };
}

export default async function DocCategoryPage({ params }: { params: Promise<Params> }) {
  const { category: slug } = await params;
  const category = getDocCategory(slug);
  if (!category) {
    notFound();
  }
  return <DocsCategoryView category={category} />;
}
