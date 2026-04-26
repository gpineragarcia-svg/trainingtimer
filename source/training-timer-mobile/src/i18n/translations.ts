export type Locale = "en" | "es";

export const fallbackLocale: Locale = "en";

export const translations = {
  en: {
    appTitle: "Training Timer",
    history: "History",
    newSession: "New Session",
    rest: "REST",
    last: "LAST",
    current: "CURRENT",
    markLap: "Mark Lap",
    reset: "Reset"
  },
  es: {
    appTitle: "Training Timer",
    history: "Historico",
    newSession: "Nueva sesion",
    rest: "DESCANSO",
    last: "ULTIMA",
    current: "ACTUAL",
    markLap: "Marcar vuelta",
    reset: "Reiniciar"
  }
} as const;

export type TranslationKey = keyof typeof translations.en;

const supportedLocales = Object.keys(translations) as Locale[];

function isSupportedLocale(locale: string): locale is Locale {
  return supportedLocales.includes(locale as Locale);
}

export function resolveLocaleFromSystem(): Locale {
  const rawLocale = Intl.DateTimeFormat().resolvedOptions().locale ?? "";
  const normalized = rawLocale.toLowerCase().replace("_", "-");
  const baseLocale = normalized.split("-")[0];

  if (isSupportedLocale(normalized)) {
    return normalized;
  }

  if (isSupportedLocale(baseLocale)) {
    return baseLocale;
  }

  return fallbackLocale;
}

export function t(key: TranslationKey, locale: Locale): string {
  return translations[locale][key];
}
