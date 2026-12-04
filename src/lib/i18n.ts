import en from "@/locales/en.json";
import et from "@/locales/et.json";
import de from "@/locales/de.json";

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };

/** Shape of every translation file. Adding a key to en.json requires it in all locales. */
export type Dictionary = Widen<typeof en>;

const dictionaries = { en, et, de } satisfies Record<string, Dictionary>;

export type Locale = keyof typeof dictionaries;

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "servans_locale";

export function isLocale(value: string | null | undefined): value is Locale {
  return Boolean(value && Object.prototype.hasOwnProperty.call(dictionaries, value));
}

export function normalizeLocale(value: string | null | undefined): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function getDictionary(locale: string | null | undefined): Dictionary {
  return dictionaries[normalizeLocale(locale)];
}

export type LanguageOption = {
  code: Locale;
  name: string;
  nativeName: string;
};

/** Every language registered in this file appears in the settings selector. */
export function languageOptions(): LanguageOption[] {
  return (Object.keys(dictionaries) as Locale[]).map((code) => ({
    code,
    name: dictionaries[code].meta.name,
    nativeName: dictionaries[code].meta.nativeName,
  }));
}

export type TranslationValues = Record<string, string | number>;

function lookup(dictionary: Dictionary, key: string): string | undefined {
  let current: unknown = dictionary;
  for (const segment of key.split(".")) {
    if (!current || typeof current !== "object" || !(segment in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return typeof current === "string" ? current : undefined;
}

function interpolate(value: string, values?: TranslationValues): string {
  if (!values) {
    return value;
  }
  return value.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
  );
}

/** Translate a dotted key, falling back to English and then to the key itself. */
export function translate(
  dictionary: Dictionary,
  key: string,
  values?: TranslationValues,
): string {
  const value = lookup(dictionary, key) ?? lookup(dictionaries[DEFAULT_LOCALE], key) ?? key;
  return interpolate(value, values);
}
