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
    reset: "Reset",
    confirmNewSessionTitle: "New session",
    confirmNewSessionMessage: "Save current session before starting a new one?",
    cancel: "Cancel",
    saveSession: "Save",
    discardSession: "Don't save",
    backToTimer: "Back to timer",
    noSessions: "No saved sessions yet",
    totalTime: "Total",
    laps: "Laps",
    backToHistory: "Back to history",
    sessionDetail: "Session detail",
    pieChartByLaps: "Pie chart by laps",
    pieChartByBlocks: "Training and rest chart",
    noChartData: "No chart data available",
    lap: "Lap",
    finalBlock: "Final block",
    sessionTotal: "Session total",
    trainingSegment: "Training",
    restSegment: "Rest",
    trainingBetweenRests: "Training between rests",
    noTrainingBlocks: "No training blocks available"
  },
  es: {
    appTitle: "Training Timer",
    history: "Historico",
    newSession: "Nueva sesion",
    rest: "DESCANSO",
    last: "ULTIMA",
    current: "ACTUAL",
    markLap: "Marcar vuelta",
    reset: "Reiniciar",
    confirmNewSessionTitle: "Nueva sesion",
    confirmNewSessionMessage:
      "Quieres guardar la sesion actual antes de empezar una nueva?",
    cancel: "Cancelar",
    saveSession: "Guardar",
    discardSession: "No guardar",
    backToTimer: "Volver al cronometro",
    noSessions: "Aun no hay sesiones guardadas",
    totalTime: "Total",
    laps: "Vueltas",
    backToHistory: "Volver al historico",
    sessionDetail: "Detalle sesion",
    pieChartByLaps: "Grafico de tartas por vueltas",
    pieChartByBlocks: "Grafico de entrenos y descansos",
    noChartData: "No hay datos para mostrar el grafico",
    lap: "Vuelta",
    finalBlock: "Bloque final",
    sessionTotal: "Total sesion",
    trainingSegment: "Entreno",
    restSegment: "Descanso",
    trainingBetweenRests: "Entreno entre descansos",
    noTrainingBlocks: "No hay bloques de entreno"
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
