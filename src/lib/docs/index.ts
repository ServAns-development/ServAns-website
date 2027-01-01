import { exampleAddonDoc } from "./addon";
import { addonsDoc } from "./addons";
import { blocksDoc } from "./blocks";
import { faqDoc } from "./faq";
import { httpApiDoc } from "./http-api";
import { pluginApiDoc } from "./plugin-api";
import { setupGuideDoc } from "./setup-guide";
import type { DocCategory, DocSection } from "./types";

export const DOC_GETTING_STARTED: DocCategory[] = [setupGuideDoc, exampleAddonDoc, faqDoc];

export const DOC_REFERENCE: DocCategory[] = [addonsDoc, pluginApiDoc, httpApiDoc, blocksDoc];

export const DOC_CATEGORIES: DocCategory[] = [...DOC_GETTING_STARTED, ...DOC_REFERENCE];

export function getDocCategory(slug: string): DocCategory | undefined {
  return DOC_CATEGORIES.find((category) => category.slug === slug);
}

export function docSectionHref(categorySlug: string, sectionId: string): string {
  return `/docs/${categorySlug}#${sectionId}`;
}

export function findDocSection(category: DocCategory, sectionId: string): DocSection | undefined {
  return category.sections.find((section) => section.id === sectionId);
}
