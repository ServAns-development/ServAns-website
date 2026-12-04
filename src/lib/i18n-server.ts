import { cookies } from "next/headers";
import {
  getDictionary,
  LOCALE_COOKIE,
  normalizeLocale,
  translate,
  type Dictionary,
  type Locale,
} from "./i18n";

export type Translator = {
  locale: Locale;
  dictionary: Dictionary;
  t: (key: string, values?: Record<string, string | number>) => string;
};

/** Read the language cookie in a server component or route handler. */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

/** Dictionary and translator for server-rendered pages. */
export async function getTranslator(): Promise<Translator> {
  const locale = await getLocale();
  const dictionary = getDictionary(locale);
  return {
    locale,
    dictionary,
    t: (key, values) => translate(dictionary, key, values),
  };
}
