import { addonDoc } from "./addon";
import { faqDoc } from "./faq";
import { setupGuideDoc } from "./setup-guide";
import type { DocCategory, DocSection, DocTab } from "./types";

export const DOC_CATEGORIES: DocCategory[] = [setupGuideDoc, addonDoc, faqDoc];

export function getDocCategory(slug: string): DocCategory | undefined {
  return DOC_CATEGORIES.find((category) => category.slug === slug);
}

export function getDocTab(category: DocCategory, tabId: string): DocTab | undefined {
  return category.tabs?.find((tab) => tab.id === tabId);
}

export function docSectionHref(
  categorySlug: string,
  sectionId: string,
  tabId?: string
): string {
  return tabId ? `/docs/${categorySlug}/${tabId}#${sectionId}` : `/docs/${categorySlug}#${sectionId}`;
}

export function findDocSection(category: DocCategory, sectionId: string): DocSection | undefined {
  return category.sections.find((section) => section.id === sectionId);
}
