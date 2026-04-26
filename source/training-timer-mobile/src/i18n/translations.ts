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
    endSession: "End session",
    sessionNotStarted: "Training not started",
    confirmNewSessionTitle: "New session",
    confirmNewSessionMessage: "Do you want to start a new training session?",
    confirmResetTitle: "Reset session",
    confirmResetMessage: "This will reset the full session. Continue?",
    yes: "Yes",
    no: "No",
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
    timelineByBlocks: "Training/rest timeline",
    sessionBlocks: "Session blocks",
    noChartData: "No chart data available",
    lap: "Lap",
    finalBlock: "Final block",
    sessionTotal: "Session total",
    trainingSegment: "Training",
    restSegment: "Rest",
    trainingBetweenRests: "Training between rests",
    noTrainingBlocks: "No training blocks available",
    trainingNamePlaceholder: "Training name",
    delete: "Delete",
    deleteSessionTitle: "Delete session",
    deleteSessionMessage: "Do you want to delete this session?"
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
    endSession: "Terminar sesion",
    sessionNotStarted: "Entrenamiento no comenzado",
    confirmNewSessionTitle: "Nueva sesion",
    confirmNewSessionMessage: "Quieres comenzar una nueva sesion de entrenamiento?",
    confirmResetTitle: "Reiniciar sesion",
    confirmResetMessage:
      "Esto reiniciará toda la sesión de entrenamiento, ¿Quieres continuar?",
    yes: "Si",
    no: "No",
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
    timelineByBlocks: "Timeline de entreno/descanso",
    sessionBlocks: "Bloques de sesion",
    noChartData: "No hay datos para mostrar el grafico",
    lap: "Vuelta",
    finalBlock: "Bloque final",
    sessionTotal: "Total sesion",
    trainingSegment: "Entreno",
    restSegment: "Descanso",
    trainingBetweenRests: "Entreno entre descansos",
    noTrainingBlocks: "No hay bloques de entreno",
    trainingNamePlaceholder: "Nombre del entreno",
    delete: "Eliminar",
    deleteSessionTitle: "Eliminar sesion",
    deleteSessionMessage: "Quieres eliminar esta sesion?"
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
