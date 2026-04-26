import "react-native-gesture-handler";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Swipeable from "react-native-gesture-handler/Swipeable";
import Svg, { Circle, Path } from "react-native-svg";
import { resolveLocaleFromSystem, t } from "./src/i18n/translations";
import {
  deleteSession,
  initializeSessionsStorage,
  listSessions,
  loadSelectedRestSeconds,
  saveSelectedRestSeconds,
  saveSession,
  type PersistedSession,
  type PersistedSessionBlock
} from "./src/storage/sessionsDb";

const ACCENT = "#FF5C2A";
const DIAL_BASE_COLOR = "#221916";
const DIAL_REST_COLOR = "#8EDBFF";
const DIAL_BORDER_WIDTH = 3;
const DIAL_BORDER_COLOR = "#2D221E";
const REST_SWEEP_LEAD_DEG = 1.0;
const REST_SWEEP_MAX_DEG = 359.8;
const DIAL_SIZE = 300;
const DIAL_CENTER = DIAL_SIZE / 2;
const REST_BADGES = [30, 45, 60, 90, 120];
const MAX_TIMER_MS = 3_599_999_999; // 999h:59m:59s:999ms
const SESSION_TIME_ZONE = "Europe/Madrid";
type RestMode = "none" | "manual" | "auto";
type AppScreen = "timer" | "history" | "historyDetail";

type RuntimeTimerState = {
  isRunning: boolean;
  elapsedMs: number;
  selectedRestSeconds: number | null;
  lapMarks: number[];
  restElapsedMs: number;
  restMode: RestMode;
  snapshotMs: number;
  startedAtMs: number | null;
  restStartedAtMs: number | null;
  currentSessionStartedAtMs: number | null;
  currentSessionId: string | null;
  sessionBlocks: PersistedSessionBlock[];
  isMaxTimeReached: boolean;
  isSessionEnded: boolean;
  activeBlock:
    | {
        type: "training" | "rest";
        startedAtMs: number;
      }
    | null;
};

const RUNTIME_TIMER_STATE: RuntimeTimerState = {
  isRunning: false,
  elapsedMs: 0,
  selectedRestSeconds: 60,
  lapMarks: [],
  restElapsedMs: 0,
  restMode: "none",
  snapshotMs: 0,
  startedAtMs: null,
  restStartedAtMs: null,
  currentSessionStartedAtMs: null,
  currentSessionId: null,
  sessionBlocks: [],
  isMaxTimeReached: false,
  isSessionEnded: false,
  activeBlock: null
};

const SECOND_LABELS = Array.from({ length: 12 }, (_, index) => {
  const value = index * 5;
  const angleDeg = index * 30;
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  const labelRadius = 164;
  const x = DIAL_CENTER + Math.cos(angleRad) * labelRadius;
  const y = DIAL_CENTER + Math.sin(angleRad) * labelRadius;

  return {
    value,
    x,
    y,
    isQuarter: value % 15 === 0
  };
});

function splitDuration(ms: number) {
  const totalMs = Math.max(0, ms);
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const seconds = Math.floor((totalMs % 60000) / 1000);
  const milliseconds = totalMs % 1000;
  return {
    hasHours: hours > 0,
    hours: hours.toString().padStart(2, "0"),
    minutes: minutes.toString().padStart(2, "0"),
    seconds: seconds.toString().padStart(2, "0"),
    milliseconds: milliseconds.toString().padStart(3, "0")
  };
}

function formatCompact(ms: number) {
  const time = splitDuration(ms);
  if (time.hasHours) {
    return `${time.hours}h:${time.minutes}:${time.seconds}.${time.milliseconds}`;
  }
  return `${time.minutes}:${time.seconds}.${time.milliseconds}`;
}

function formatMinutesSeconds(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

function formatSessionName(startedAtMs: number) {
  const date = new Date(startedAtMs);
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: SESSION_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).formatToParts(date);
  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  const year = getPart("year");
  const month = getPart("month");
  const day = getPart("day");
  const hours = getPart("hour");
  const minutes = getPart("minute");
  const seconds = getPart("second");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function polarToCartesian(
  centerX: number,
  centerY: number,
  radius: number,
  angleDeg: number
) {
  const angleRad = (Math.PI / 180) * angleDeg;
  return {
    x: centerX + radius * Math.cos(angleRad),
    y: centerY + radius * Math.sin(angleRad)
  };
}

function buildPieSlicePath(
  centerX: number,
  centerY: number,
  radius: number,
  startAngleDeg: number,
  endAngleDeg: number
) {
  const startPoint = polarToCartesian(centerX, centerY, radius, startAngleDeg);
  const endPoint = polarToCartesian(centerX, centerY, radius, endAngleDeg);
  const largeArcFlag = endAngleDeg - startAngleDeg > 180 ? 1 : 0;

  return [
    `M ${centerX} ${centerY}`,
    `L ${startPoint.x} ${startPoint.y}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endPoint.x} ${endPoint.y}`,
    "Z"
  ].join(" ");
}

function buildArcPath(
  centerX: number,
  centerY: number,
  radius: number,
  startAngleDeg: number,
  endAngleDeg: number
) {
  const startPoint = polarToCartesian(centerX, centerY, radius, startAngleDeg);
  const endPoint = polarToCartesian(centerX, centerY, radius, endAngleDeg);
  const largeArcFlag = endAngleDeg - startAngleDeg > 180 ? 1 : 0;
  return `M ${startPoint.x} ${startPoint.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endPoint.x} ${endPoint.y}`;
}

function buildRadialLinePath(
  centerX: number,
  centerY: number,
  radius: number,
  angleDeg: number
) {
  const endPoint = polarToCartesian(centerX, centerY, radius, angleDeg);
  return `M ${centerX} ${centerY} L ${endPoint.x} ${endPoint.y}`;
}

export default function App() {
  const locale = resolveLocaleFromSystem();
  const [activeScreen, setActiveScreen] = useState<AppScreen>("timer");
  const [isRunning, setIsRunning] = useState(RUNTIME_TIMER_STATE.isRunning);
  const [elapsedMs, setElapsedMs] = useState(RUNTIME_TIMER_STATE.elapsedMs);
  const [selectedRestSeconds, setSelectedRestSeconds] = useState<number | null>(
    RUNTIME_TIMER_STATE.selectedRestSeconds
  );
  const [lapMarks, setLapMarks] = useState<number[]>([
    ...RUNTIME_TIMER_STATE.lapMarks
  ]);
  const [restElapsedMs, setRestElapsedMs] = useState(RUNTIME_TIMER_STATE.restElapsedMs);
  const [restMode, setRestMode] = useState<RestMode>(RUNTIME_TIMER_STATE.restMode);
  const [savedSessions, setSavedSessions] = useState<PersistedSession[]>([]);
  const [selectedHistorySession, setSelectedHistorySession] =
    useState<PersistedSession | null>(null);
  const [trainingNameDrafts, setTrainingNameDrafts] = useState<
    Record<string, string>
  >({});
  const [sessionBlocks, setSessionBlocks] = useState<PersistedSessionBlock[]>([
    ...RUNTIME_TIMER_STATE.sessionBlocks
  ]);
  const [isMaxTimeReached, setIsMaxTimeReached] = useState(
    RUNTIME_TIMER_STATE.isMaxTimeReached
  );
  const [isSessionEnded, setIsSessionEnded] = useState(
    RUNTIME_TIMER_STATE.isSessionEnded
  );
  const [currentSessionStartedAtMs, setCurrentSessionStartedAtMs] = useState<
    number | null
  >(RUNTIME_TIMER_STATE.currentSessionStartedAtMs);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(
    RUNTIME_TIMER_STATE.currentSessionId
  );

  const startedAtRef = useRef<number | null>(RUNTIME_TIMER_STATE.startedAtMs);
  const snapshotMsRef = useRef(RUNTIME_TIMER_STATE.snapshotMs);
  const restStartedAtRef = useRef<number | null>(RUNTIME_TIMER_STATE.restStartedAtMs);
  const currentSessionStartedAtRef = useRef<number | null>(
    RUNTIME_TIMER_STATE.currentSessionStartedAtMs
  );
  const currentSessionIdRef = useRef<string | null>(RUNTIME_TIMER_STATE.currentSessionId);
  const restStartHandRotationRef = useRef(0);
  const autoRestProgressRef = useRef(0);
  const activeBlockRef = useRef<RuntimeTimerState["activeBlock"]>(
    RUNTIME_TIMER_STATE.activeBlock
  );
  const lapMarksRef = useRef<number[]>([...RUNTIME_TIMER_STATE.lapMarks]);
  const sessionBlocksRef = useRef<PersistedSessionBlock[]>([
    ...RUNTIME_TIMER_STATE.sessionBlocks
  ]);

  const getCurrentSessionElapsedMs = (now: number) => {
    if (isRunning) {
      const startedAt = startedAtRef.current ?? now;
      return snapshotMsRef.current + (now - startedAt);
    }
    return elapsedMs;
  };

  const appendSessionBlock = (block: PersistedSessionBlock) => {
    if (block.durationMs <= 0) {
      return;
    }
    const nextBlocks = [...sessionBlocksRef.current, block];
    sessionBlocksRef.current = nextBlocks;
    setSessionBlocks(nextBlocks);
  };

  const closeActiveBlock = (endedAtMs: number) => {
    const activeBlock = activeBlockRef.current;
    if (!activeBlock) {
      return;
    }

    const durationMs = Math.max(0, endedAtMs - activeBlock.startedAtMs);
    appendSessionBlock({
      type: activeBlock.type,
      name: null,
      startedAtMs: activeBlock.startedAtMs,
      endedAtMs,
      durationMs
    });
    activeBlockRef.current = null;
  };

  const startActiveBlock = (type: "training" | "rest", startedAtMs: number) => {
    activeBlockRef.current = {
      type,
      startedAtMs
    };
  };

  const buildBlocksForSave = (now: number) => {
    const blocks = [...sessionBlocksRef.current];
    const activeBlock = activeBlockRef.current;
    if (activeBlock) {
      const durationMs = Math.max(0, now - activeBlock.startedAtMs);
      if (durationMs > 0) {
        blocks.push({
          type: activeBlock.type,
          name: null,
          startedAtMs: activeBlock.startedAtMs,
          endedAtMs: now,
          durationMs
        });
      }
    }
    return blocks;
  };

  const upsertSavedSession = (session: PersistedSession) => {
    setSavedSessions((previous) =>
      [session, ...previous.filter((item) => item.id !== session.id)].sort(
        (a, b) => b.startedAtMs - a.startedAtMs
      )
    );
  };

  const getOrCreateSessionIdentity = (now: number) => {
    let startedAtMs = currentSessionStartedAtRef.current;
    if (startedAtMs === null) {
      startedAtMs = now;
      currentSessionStartedAtRef.current = startedAtMs;
      setCurrentSessionStartedAtMs(startedAtMs);
    }

    let sessionId = currentSessionIdRef.current;
    if (sessionId === null) {
      sessionId = `session-${startedAtMs}`;
      currentSessionIdRef.current = sessionId;
      setCurrentSessionId(sessionId);
    }

    return {
      startedAtMs,
      sessionId
    };
  };

  const lockSessionAtMax = (maxElapsedMs: number, maxRestElapsedMs: number) => {
    const now = Date.now();
    closeActiveBlock(now);
    snapshotMsRef.current = MAX_TIMER_MS;
    startedAtRef.current = null;
    restStartedAtRef.current = null;
    activeBlockRef.current = null;
    setElapsedMs(Math.min(MAX_TIMER_MS, maxElapsedMs));
    setRestElapsedMs(Math.min(MAX_TIMER_MS, maxRestElapsedMs));
    setRestMode("none");
    setIsRunning(false);
    setIsMaxTimeReached(true);
  };

  const hasCurrentSessionData = (sessionElapsedMs: number) =>
    sessionElapsedMs > 0 ||
    lapMarksRef.current.length > 0 ||
    sessionBlocksRef.current.length > 0 ||
    activeBlockRef.current !== null;

  const buildSessionSnapshot = (now: number, allowEmpty: boolean) => {
    const existingStartedAtMs = currentSessionStartedAtRef.current;
    const existingSessionId = currentSessionIdRef.current;
    if (!allowEmpty && (existingStartedAtMs === null || existingSessionId === null)) {
      return null;
    }

    const { startedAtMs, sessionId } =
      existingStartedAtMs !== null && existingSessionId !== null
        ? {
            startedAtMs: existingStartedAtMs,
            sessionId: existingSessionId
          }
        : getOrCreateSessionIdentity(now);

    const blocks = buildBlocksForSave(now);
    const totalDurationMs = blocks.reduce(
      (sum, block) => sum + block.durationMs,
      0
    );
    if (!allowEmpty && !hasCurrentSessionData(totalDurationMs)) {
      return null;
    }

    return {
      id: sessionId,
      name: formatSessionName(startedAtMs),
      startedAtMs,
      endedAtMs: now,
      totalDurationMs,
      lapMarks: [...lapMarksRef.current],
      blocks
    };
  };

  const persistCurrentSession = async (allowEmpty = false) => {
    const now = Date.now();
    const nextSession = buildSessionSnapshot(now, allowEmpty);
    if (!nextSession) {
      return;
    }

    await initializeSessionsStorage();
    await saveSession(nextSession);
    upsertSavedSession(nextSession);
  };

  const beginNewSession = () => {
    snapshotMsRef.current = 0;
    restStartHandRotationRef.current = 0;
    startedAtRef.current = null;
    restStartedAtRef.current = null;
    activeBlockRef.current = null;
    currentSessionStartedAtRef.current = null;
    currentSessionIdRef.current = null;
    sessionBlocksRef.current = [];
    lapMarksRef.current = [];
    setIsRunning(false);
    setElapsedMs(0);
    setLapMarks([]);
    setSessionBlocks([]);
    setRestElapsedMs(0);
    setRestMode("none");
    setIsMaxTimeReached(false);
    setIsSessionEnded(false);
    setCurrentSessionStartedAtMs(null);
    setCurrentSessionId(null);
  };

  const resetCurrentSession = async () => {
    const currentSessionId = currentSessionIdRef.current;
    if (currentSessionId) {
      await initializeSessionsStorage();
      await deleteSession(currentSessionId);
      setSavedSessions((previous) =>
        previous.filter((session) => session.id !== currentSessionId)
      );
    }
    beginNewSession();
  };

  const resumeTraining = () => {
    if (isMaxTimeReached || isSessionEnded) {
      return;
    }
    const now = Date.now();
    if (currentSessionStartedAtMs === null) {
      getOrCreateSessionIdentity(now);
    }
    closeActiveBlock(now);
    startActiveBlock("training", now);
    startedAtRef.current = now;
    restStartedAtRef.current = null;
    setRestElapsedMs(0);
    setRestMode("none");
    setIsRunning(true);
    void persistCurrentSession(currentSessionIdRef.current === null);
  };

  const pauseForRest = () => {
    if (isMaxTimeReached) {
      return;
    }
    const now = Date.now();
    const trainingStartedAt = startedAtRef.current ?? now;
    const capturedElapsedMs = snapshotMsRef.current + (now - trainingStartedAt);
    const capturedHandRotation = ((capturedElapsedMs % 60000) / 60000) * 360;
    closeActiveBlock(now);
    startActiveBlock("rest", now);
    snapshotMsRef.current = capturedElapsedMs;
    restStartHandRotationRef.current = capturedHandRotation;
    startedAtRef.current = null;
    restStartedAtRef.current = now;
    setElapsedMs(capturedElapsedMs);
    if (capturedElapsedMs >= MAX_TIMER_MS) {
      lockSessionAtMax(MAX_TIMER_MS, 0);
      return;
    }
    setRestElapsedMs(0);
    setRestMode(selectedRestSeconds === null ? "manual" : "auto");
    setIsRunning(false);
    void persistCurrentSession();
  };

  const reconcileTimerState = (now: number) => {
    if (isMaxTimeReached) {
      return;
    }
    if (isRunning) {
      const startedAt = startedAtRef.current ?? now;
      const nextElapsed = snapshotMsRef.current + (now - startedAt);
      if (nextElapsed >= MAX_TIMER_MS) {
        lockSessionAtMax(MAX_TIMER_MS, 0);
        return;
      }
      setElapsedMs(nextElapsed);
      return;
    }

    const isRestRunning = restMode !== "none" && snapshotMsRef.current > 0;
    if (!isRestRunning) {
      return;
    }

    const restStartedAt = restStartedAtRef.current ?? now;
    const nextRestElapsed = now - restStartedAt;
    if (nextRestElapsed >= MAX_TIMER_MS) {
      lockSessionAtMax(elapsedMs, MAX_TIMER_MS);
      return;
    }
    setRestElapsedMs(nextRestElapsed);

    if (restMode === "auto" && selectedRestSeconds !== null) {
      const restTargetMs = selectedRestSeconds * 1000;
      if (nextRestElapsed >= restTargetMs) {
        const overrunMs = nextRestElapsed - restTargetMs;
        const resumedElapsed = snapshotMsRef.current + overrunMs;
        closeActiveBlock(now);
        startActiveBlock("training", now);
        snapshotMsRef.current = resumedElapsed;
        startedAtRef.current = now;
        restStartedAtRef.current = null;
        setElapsedMs(resumedElapsed);
        setRestMode("none");
        setIsRunning(true);
        void persistCurrentSession();
      }
    }
  };

  const handleCenterAction = () => {
    if (isMaxTimeReached || isSessionEnded) {
      return;
    }
    if (isRunning) {
      pauseForRest();
      return;
    }
    resumeTraining();
  };

  const persistSelectedRestPreference = async (nextSelection: number | null) => {
    try {
      await initializeSessionsStorage();
      await saveSelectedRestSeconds(nextSelection);
    } catch (error) {
      console.error("Failed to save rest badge selection", error);
    }
  };

  const handleRestBadgePress = (seconds: number) => {
    const nextSelection = selectedRestSeconds === seconds ? null : seconds;
    setSelectedRestSeconds(nextSelection);
    void persistSelectedRestPreference(nextSelection);
  };

  const handleNewSessionPress = () => {
    Alert.alert(
      t("confirmNewSessionTitle", locale),
      t("confirmNewSessionMessage", locale),
      [
        {
          text: t("no", locale),
          style: "cancel"
        },
        {
          text: t("yes", locale),
          onPress: () => {
            void (async () => {
              try {
                await persistCurrentSession();
                beginNewSession();
              } catch (error) {
                console.error("Failed to persist current session before new session", error);
              }
            })();
          }
        }
      ]
    );
  };

  const handleEndSessionPress = async () => {
    if (isSessionEnded || currentSessionStartedAtMs === null) {
      return;
    }

    const now = Date.now();
    if (isRunning) {
      const trainingStartedAt = startedAtRef.current ?? now;
      const capturedElapsedMs = snapshotMsRef.current + (now - trainingStartedAt);
      snapshotMsRef.current = Math.min(capturedElapsedMs, MAX_TIMER_MS);
      setElapsedMs(Math.min(capturedElapsedMs, MAX_TIMER_MS));
    }

    if (!isRunning && restMode !== "none") {
      const restStartedAt = restStartedAtRef.current ?? now;
      const capturedRestElapsedMs = now - restStartedAt;
      setRestElapsedMs(Math.min(capturedRestElapsedMs, MAX_TIMER_MS));
    }

    closeActiveBlock(now);
    startedAtRef.current = null;
    restStartedAtRef.current = null;
    activeBlockRef.current = null;
    setIsRunning(false);
    setRestMode("none");

    await persistCurrentSession();
    setIsSessionEnded(true);
  };

  const handleDeleteSessionPress = (session: PersistedSession) => {
    Alert.alert(
      t("deleteSessionTitle", locale),
      t("deleteSessionMessage", locale),
      [
        {
          text: t("no", locale),
          style: "cancel"
        },
        {
          text: t("delete", locale),
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await initializeSessionsStorage();
                await deleteSession(session.id);
                setSavedSessions((previous) =>
                  previous.filter((item) => item.id !== session.id)
                );
                if (selectedHistorySession?.id === session.id) {
                  setSelectedHistorySession(null);
                }
              } catch (error) {
                console.error("Failed to delete session", error);
              }
            })();
          }
        }
      ]
    );
  };

  const handleSaveTrainingBlockName = async (
    sessionId: string,
    blockIndex: number,
    blockName: string
  ) => {
    const targetSession =
      selectedHistorySession?.id === sessionId
        ? selectedHistorySession
        : savedSessions.find((session) => session.id === sessionId);
    if (!targetSession) {
      return;
    }

    if (targetSession.blocks[blockIndex]?.type !== "training") {
      return;
    }

    const normalizedName = blockName.trim();
    const persistedName = normalizedName.length > 0 ? normalizedName : null;
    const currentName = targetSession.blocks[blockIndex].name ?? null;
    if (persistedName === currentName) {
      return;
    }

    const updatedBlocks = targetSession.blocks.map((block, index) =>
      index === blockIndex ? { ...block, name: persistedName } : block
    );
    const updatedSession: PersistedSession = {
      ...targetSession,
      blocks: updatedBlocks
    };

    await initializeSessionsStorage();
    await saveSession(updatedSession);
    setSavedSessions((previous) =>
      previous.map((session) =>
        session.id === updatedSession.id ? updatedSession : session
      )
    );
    if (selectedHistorySession?.id === updatedSession.id) {
      setSelectedHistorySession(updatedSession);
    }
  };

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      try {
        await initializeSessionsStorage();
        const storedSessions = await listSessions();
        const storedSelectedRestSeconds = await loadSelectedRestSeconds();
        if (isMounted) {
          setSavedSessions(storedSessions);
          if (storedSelectedRestSeconds !== undefined) {
            setSelectedRestSeconds(storedSelectedRestSeconds);
          }
        }
      } catch (error) {
        console.error("Failed to initialize sessions storage", error);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;

    if (isRunning) {
      intervalId = setInterval(() => {
        reconcileTimerState(Date.now());
      }, 16);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isRunning, restMode, selectedRestSeconds, isMaxTimeReached]);

  useEffect(() => {
    const isInRest = !isRunning && restMode !== "none";
    if (isInRest && restMode === "auto" && selectedRestSeconds === null) {
      setRestMode("manual");
    }
  }, [isRunning, restMode, selectedRestSeconds, isMaxTimeReached]);

  useEffect(() => {
    if (isRunning && restMode === "none" && restElapsedMs !== 0) {
      setRestElapsedMs(0);
    }
  }, [isRunning, restMode, restElapsedMs]);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const isRestRunning = restMode !== "none" && elapsedMs > 0;
    const isAutoRest = restMode === "auto";
    const restTargetMs = (selectedRestSeconds ?? 0) * 1000;

    if (isRestRunning) {
      if (!restStartedAtRef.current) {
        restStartedAtRef.current = Date.now();
      }

      intervalId = setInterval(() => {
        const startedAt = restStartedAtRef.current ?? Date.now();
        const newElapsed = Date.now() - startedAt;
        if (newElapsed >= MAX_TIMER_MS) {
          lockSessionAtMax(elapsedMs, MAX_TIMER_MS);
          return;
        }
        setRestElapsedMs(newElapsed);

        if (isAutoRest && restTargetMs > 0 && newElapsed >= restTargetMs) {
          const overrunMs = newElapsed - restTargetMs;
          const resumedElapsed = snapshotMsRef.current + overrunMs;
          const now = Date.now();
          closeActiveBlock(now);
          startActiveBlock("training", now);
          snapshotMsRef.current = resumedElapsed;
          startedAtRef.current = now;
          restStartedAtRef.current = null;
          setElapsedMs(resumedElapsed);
          setRestMode("none");
          setIsRunning(true);
          void persistCurrentSession();
        }
      }, 16);
    } else {
      restStartedAtRef.current = null;
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [restMode, elapsedMs, selectedRestSeconds, isMaxTimeReached]);

  useEffect(() => {
    reconcileTimerState(Date.now());
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        reconcileTimerState(Date.now());
      }
    });

    return () => {
      subscription.remove();
    };
  }, [isRunning, restMode, selectedRestSeconds, isMaxTimeReached]);

  useEffect(() => {
    RUNTIME_TIMER_STATE.isRunning = isRunning;
    RUNTIME_TIMER_STATE.elapsedMs = elapsedMs;
    RUNTIME_TIMER_STATE.selectedRestSeconds = selectedRestSeconds;
    RUNTIME_TIMER_STATE.lapMarks = [...lapMarks];
    lapMarksRef.current = [...lapMarks];
    RUNTIME_TIMER_STATE.restElapsedMs = restElapsedMs;
    RUNTIME_TIMER_STATE.restMode = restMode;
    RUNTIME_TIMER_STATE.snapshotMs = snapshotMsRef.current;
    RUNTIME_TIMER_STATE.startedAtMs = startedAtRef.current;
    RUNTIME_TIMER_STATE.restStartedAtMs = restStartedAtRef.current;
    RUNTIME_TIMER_STATE.currentSessionStartedAtMs = currentSessionStartedAtMs;
    currentSessionStartedAtRef.current = currentSessionStartedAtMs;
    RUNTIME_TIMER_STATE.currentSessionId = currentSessionId;
    currentSessionIdRef.current = currentSessionId;
    RUNTIME_TIMER_STATE.sessionBlocks = [...sessionBlocksRef.current];
    RUNTIME_TIMER_STATE.isMaxTimeReached = isMaxTimeReached;
    RUNTIME_TIMER_STATE.isSessionEnded = isSessionEnded;
    RUNTIME_TIMER_STATE.activeBlock = activeBlockRef.current;
  }, [
    isRunning,
    elapsedMs,
    selectedRestSeconds,
    lapMarks,
    sessionBlocks,
    isMaxTimeReached,
    isSessionEnded,
    restElapsedMs,
    restMode,
    currentSessionStartedAtMs,
    currentSessionId
  ]);

  const time = splitDuration(elapsedMs);
  const handRotation = ((elapsedMs % 60000) / 60000) * 360;
  const restTimeText = formatCompact(restElapsedMs);
  const currentSessionNameText =
    currentSessionStartedAtMs === null
      ? t("sessionNotStarted", locale)
      : formatSessionName(currentSessionStartedAtMs);
  const isResting = !isRunning && restMode !== "none";
  const isAutoResting = restMode === "auto" && !isRunning;
  const restTargetMs = (selectedRestSeconds ?? 0) * 1000;
  const restStartHandRotation = restStartHandRotationRef.current;
  const autoRestRemainingRatio =
    isAutoResting && restTargetMs > 0
      ? Math.max(0, Math.min(1, (restTargetMs - restElapsedMs) / restTargetMs))
      : 0;
  const autoRestProgressRatioRaw = 1 - autoRestRemainingRatio;
  if (isAutoResting) {
    autoRestProgressRef.current = Math.max(
      autoRestProgressRef.current,
      autoRestProgressRatioRaw
    );
  } else if (autoRestProgressRef.current !== 0) {
    autoRestProgressRef.current = 0;
  }
  const autoRestProgressRatio = isAutoResting
    ? autoRestProgressRef.current
    : autoRestProgressRatioRaw;
  const autoRestRemainingMs = Math.max(
    0,
    Math.round((1 - autoRestProgressRatio) * restTargetMs)
  );
  const autoRestRemainingText = formatMinutesSeconds(autoRestRemainingMs);
  const restHandRotation = restStartHandRotation + autoRestProgressRatio * 360;
  const restHandAngleSvg = -90 + restHandRotation;
  const restSweepProgress = Math.max(0, Math.min(1, autoRestProgressRatio));
  const restRevealStartAngle = -90 + restStartHandRotation;
  const restLeadDeg =
    restSweepProgress > 0 && restSweepProgress < 0.995 ? REST_SWEEP_LEAD_DEG : 0;
  const restRevealSweepDeg = Math.min(
    REST_SWEEP_MAX_DEG,
    restSweepProgress * 360 + restLeadDeg
  );
  const restRevealEndAngle = restRevealStartAngle + restRevealSweepDeg;
  const showCenterControl = !isAutoResting && !isMaxTimeReached && !isSessionEnded;
  const canEndSession = currentSessionStartedAtMs !== null && !isSessionEnded;

  const completedLapDurations = lapMarks.map((mark, index) =>
    index === 0 ? mark : mark - lapMarks[index - 1]
  );
  const lastLapText =
    completedLapDurations.length > 0
      ? formatCompact(completedLapDurations[completedLapDurations.length - 1])
      : "00:00.000";
  const currentLapText = formatCompact(
    elapsedMs - (lapMarks[lapMarks.length - 1] ?? 0)
  );

  if (activeScreen === "historyDetail" && selectedHistorySession) {
    const blocks = selectedHistorySession.blocks
      .map((block, index) => ({
        ...block,
        index
      }))
      .filter((block) => block.durationMs > 0);

    const totalTimelineMs = blocks.reduce((sum, block) => sum + block.durationMs, 0);
    const firstTrainingBlockIndex = blocks.find(
      (block) => block.type === "training"
    )?.index;
    let trainingIndex = 0;
    let restIndex = 0;

    return (
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaView style={styles.screen}>
        <ExpoStatusBar style="light" />

        <View style={styles.historyHeaderRow}>
          <Pressable
            accessibilityLabel={t("backToHistory", locale)}
            onPress={() => setActiveScreen("history")}
            style={styles.headerActionButton}
          >
            <Text style={styles.iconGlyph}>{"\u2039"}</Text>
          </Pressable>
          <Text style={styles.headerText}>{t("sessionDetail", locale)}</Text>
          <View style={styles.headerActionPlaceholder} />
        </View>

        <ScrollView
          contentContainerStyle={styles.historyScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sessionCard}>
            <Text style={styles.sessionName}>
              {formatSessionName(selectedHistorySession.startedAtMs)}
            </Text>
            <Text style={styles.sessionMeta}>
              {t("totalTime", locale)}:{" "}
              {formatCompact(selectedHistorySession.totalDurationMs)}
            </Text>
            <Text style={styles.sessionMeta}>
              {t("laps", locale)}: {selectedHistorySession.lapMarks.length}
            </Text>
          </View>

          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>{t("timelineByBlocks", locale)}</Text>

            {blocks.length === 0 || totalTimelineMs <= 0 ? (
              <Text style={styles.emptyHistoryText}>{t("noChartData", locale)}</Text>
            ) : (
              <View>
                <View style={styles.timelineBarTrack}>
                  {blocks.map((block) => {
                    if (block.type === "training") {
                      trainingIndex += 1;
                    } else {
                      restIndex += 1;
                    }
                    const color =
                      block.type === "training"
                        ? trainingIndex % 2 === 0
                          ? "#FFA45B"
                          : "#FF8C42"
                        : restIndex % 2 === 0
                          ? "#57C785"
                          : "#2FBF71";
                    const widthPercentage = (block.durationMs / totalTimelineMs) * 100;

                    return (
                      <View
                        key={`timeline-segment-${block.index}`}
                        style={[
                          styles.timelineSegment,
                          {
                            width: `${Math.max(widthPercentage, 1)}%`,
                            backgroundColor: color
                          }
                        ]}
                      />
                    );
                  })}
                </View>
              </View>
            )}
          </View>

          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>
              {t("sessionBlocks", locale)}
            </Text>
            {blocks.length === 0 ? (
              <Text style={styles.emptyHistoryText}>
                {t("noTrainingBlocks", locale)}
              </Text>
            ) : (
              <View style={styles.blocksList}>
                {(() => {
                  let trainingCounter = 0;
                  let restCounter = 0;
                  return blocks.map((block) => {
                    if (block.type === "training") {
                      trainingCounter += 1;
                    } else {
                      restCounter += 1;
                    }
                    const defaultTrainingLabel = `${t(
                      "trainingSegment",
                      locale
                    )} ${trainingCounter}`;
                    const blockLabel =
                      block.type === "training"
                        ? `${t("trainingSegment", locale)} ${trainingCounter}`
                        : `${t("restSegment", locale)} ${restCounter}`;
                    const draftKey = `${selectedHistorySession.id}-${block.index}`;
                    const trainingName =
                      trainingNameDrafts[draftKey] ??
                      block.name ??
                      defaultTrainingLabel;
                    const isFirstTrainingBlock =
                      block.type === "training" &&
                      block.index === firstTrainingBlockIndex;

                    return (
                      <View
                        key={`session-block-${block.index}`}
                        style={styles.blockRowCard}
                      >
                        <Text style={styles.blockLabel}>{blockLabel}</Text>
                        {block.type === "training" ? (
                          <TextInput
                            placeholder={t("trainingNamePlaceholder", locale)}
                            placeholderTextColor="#7D746F"
                            value={trainingName}
                            onChangeText={(nextValue) =>
                              setTrainingNameDrafts((previous) => ({
                                ...previous,
                                [draftKey]: nextValue
                              }))
                            }
                            onEndEditing={(event) => {
                              void handleSaveTrainingBlockName(
                                selectedHistorySession.id,
                                block.index,
                                event.nativeEvent.text
                              );
                            }}
                            style={styles.blockNameInput}
                          />
                        ) : (
                          <Text style={styles.blockNameStatic}>
                            {t("restSegment", locale)}
                          </Text>
                        )}
                        <Text style={styles.blockDuration}>
                          {formatCompact(block.durationMs)}
                        </Text>
                        {isFirstTrainingBlock &&
                          selectedHistorySession.lapMarks.length > 0 && (
                            <View style={styles.lapsInFirstBlockWrap}>
                              {selectedHistorySession.lapMarks.map((mark, lapIndex) => {
                                const lapDuration =
                                  lapIndex === 0
                                    ? mark
                                    : mark -
                                      selectedHistorySession.lapMarks[lapIndex - 1];
                                return (
                                  <Text
                                    key={`first-block-lap-${lapIndex}`}
                                    style={styles.lapInBlockText}
                                  >
                                    {t("lap", locale)} {lapIndex + 1}:{" "}
                                    {formatCompact(lapDuration)}
                                  </Text>
                                );
                              })}
                            </View>
                          )}
                      </View>
                    );
                  });
                })()}
              </View>
            )}
          </View>
        </ScrollView>
        </SafeAreaView>
      </GestureHandlerRootView>
    );
  }

  if (activeScreen === "history") {
    return (
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaView style={styles.screen}>
        <ExpoStatusBar style="light" />

        <View style={styles.historyHeaderRow}>
          <Pressable
            accessibilityLabel={t("backToTimer", locale)}
            onPress={() => setActiveScreen("timer")}
            style={styles.headerActionButton}
          >
            <Text style={styles.iconGlyph}>{"\u2039"}</Text>
          </Pressable>
          <Text style={styles.headerText}>{t("history", locale)}</Text>
          <View style={styles.headerActionPlaceholder} />
        </View>

        <ScrollView
          contentContainerStyle={styles.historyScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {savedSessions.length === 0 ? (
            <View style={styles.emptyHistoryCard}>
              <Text style={styles.emptyHistoryText}>{t("noSessions", locale)}</Text>
            </View>
          ) : (
            savedSessions.map((session) => (
              <Swipeable
                key={session.id}
                overshootRight={false}
                renderRightActions={() => (
                  <Pressable
                    accessibilityLabel={t("delete", locale)}
                    onPress={() => handleDeleteSessionPress(session)}
                    style={styles.deleteSessionAction}
                  >
                    <Text style={styles.deleteSessionActionText}>
                      {t("delete", locale)}
                    </Text>
                  </Pressable>
                )}
              >
                <Pressable
                  onPress={() => {
                    setSelectedHistorySession(session);
                    setActiveScreen("historyDetail");
                  }}
                  style={styles.sessionCard}
                >
                  <Text style={styles.sessionName}>
                    {formatSessionName(session.startedAtMs)}
                  </Text>
                  <Text style={styles.sessionMeta}>
                    {t("totalTime", locale)}: {formatCompact(session.totalDurationMs)}
                  </Text>
                  <Text style={styles.sessionMeta}>
                    {t("laps", locale)}: {session.lapMarks.length}
                  </Text>
                </Pressable>
              </Swipeable>
            ))
          )}
        </ScrollView>
        </SafeAreaView>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaView style={styles.screen}>
      <ExpoStatusBar style="light" />

      <View style={styles.headerRow}>
        <Text style={styles.headerText}>{t("appTitle", locale)}</Text>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityLabel={t("history", locale)}
            onPress={() => setActiveScreen("history")}
            style={styles.headerActionButton}
          >
            <Text style={styles.iconGlyph}>{"\u25F7"}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel={t("newSession", locale)}
            onPress={handleNewSessionPress}
            style={styles.headerActionButton}
          >
            <Text style={styles.iconGlyph}>{"\uFF0B"}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.timeRow}>
        {time.hasHours && <Text style={styles.timeHours}>{time.hours}h</Text>}
        <Text style={styles.timeMain}>
          {time.hasHours ? `:${time.minutes}` : time.minutes}
        </Text>
        <Text style={styles.timeAccent}>:{time.seconds}</Text>
        <Text style={styles.timeMs}>.{time.milliseconds}</Text>
      </View>

      <View style={styles.restCounterRow}>
        <Text style={styles.restCounterText}>{restTimeText}</Text>
      </View>
      <View style={styles.sessionNameRow}>
        <Text style={styles.sessionNameInlineText}>{currentSessionNameText}</Text>
        {canEndSession && (
          <Pressable
            accessibilityLabel={t("endSession", locale)}
            onPress={() => {
              void (async () => {
                try {
                  await handleEndSessionPress();
                } catch (error) {
                  console.error("Failed to end session", error);
                }
              })();
            }}
            style={styles.endSessionButton}
          >
            <Text style={styles.endSessionIcon}>{"\u25A0"}</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.restPanel}>
        <View style={styles.restPanelHeader}>
          <Text style={styles.restPanelIcon}>{"\u23F1"}</Text>
          <Text style={styles.restPanelTitle}>{t("rest", locale)}</Text>
        </View>
        <View style={styles.restBadgesRow}>
          {REST_BADGES.map((seconds) => {
            const isSelected = seconds === selectedRestSeconds;
            return (
              <Pressable
                key={seconds}
                onPress={() => handleRestBadgePress(seconds)}
                style={[
                  styles.restBadge,
                  isSelected && styles.restBadgeSelected
                ]}
              >
                <Text
                  style={[
                    styles.restBadgeText,
                    isSelected && styles.restBadgeTextSelected
                  ]}
                >
                  {seconds}s
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.lapsRow}>
        <View style={styles.lapCard}>
          <Text style={styles.lapLabel}>{t("last", locale)}</Text>
          <Text style={styles.lapValue}>{lastLapText}</Text>
        </View>
        <View style={styles.lapCard}>
          <Text style={styles.lapLabel}>{t("current", locale)}</Text>
          <Text style={styles.lapValue}>{currentLapText}</Text>
        </View>
      </View>

      <View style={styles.dialWrap}>
        <View style={[styles.outerDial, isAutoResting && styles.outerDialResting]}>
          {isAutoResting && (
            <View pointerEvents="none" style={styles.restDialLayer}>
              <Svg width={DIAL_SIZE} height={DIAL_SIZE}>
                <Circle
                  cx={DIAL_CENTER}
                  cy={DIAL_CENTER}
                  r={DIAL_CENTER - DIAL_BORDER_WIDTH / 2}
                  fill={DIAL_REST_COLOR}
                  stroke={DIAL_REST_COLOR}
                  strokeWidth={DIAL_BORDER_WIDTH}
                />
                {restSweepProgress >= 1 ? (
                  <Circle
                    cx={DIAL_CENTER}
                    cy={DIAL_CENTER}
                    r={DIAL_CENTER}
                    fill={DIAL_BASE_COLOR}
                  />
                ) : (
                  <>
                    <Circle
                      cx={DIAL_CENTER}
                      cy={DIAL_CENTER}
                      r={DIAL_CENTER}
                      fill={DIAL_REST_COLOR}
                    />
                    {restSweepProgress > 0 && (
                      <Path
                        d={buildPieSlicePath(
                          DIAL_CENTER,
                          DIAL_CENTER,
                          DIAL_CENTER,
                          restRevealStartAngle,
                          restRevealEndAngle
                        )}
                        fill={DIAL_BASE_COLOR}
                      />
                    )}
                    {restSweepProgress > 0 && (
                      <Path
                        d={buildArcPath(
                          DIAL_CENTER,
                          DIAL_CENTER,
                          DIAL_CENTER - DIAL_BORDER_WIDTH / 2,
                          restRevealStartAngle,
                          restRevealEndAngle
                        )}
                        stroke={DIAL_BORDER_COLOR}
                        strokeWidth={DIAL_BORDER_WIDTH}
                        strokeLinecap="butt"
                        fill="none"
                      />
                    )}
                  </>
                )}
              </Svg>
            </View>
          )}

          {!isResting &&
            SECOND_LABELS.map((label) => {
              const labelWidth = label.isQuarter ? 40 : 28;
              const labelHeight = label.isQuarter ? 24 : 20;
              const xBias = -2;
              const yBias = -1;

              return (
                <View
                  key={label.value}
                  style={[
                    styles.secondLabelSlot,
                    {
                      width: labelWidth,
                      height: labelHeight,
                      left: label.x - labelWidth / 2 + xBias,
                      top: label.y - labelHeight / 2 + yBias
                    }
                  ]}
                >
                  <Text
                    style={[
                      styles.secondLabel,
                      label.isQuarter && styles.secondLabelQuarter
                    ]}
                  >
                    {label.value}
                  </Text>
                </View>
              );
            })}

          <View pointerEvents="none" style={styles.handsSvgLayer}>
            <Svg width={DIAL_SIZE} height={DIAL_SIZE}>
              <Path
                d={buildRadialLinePath(
                  DIAL_CENTER,
                  DIAL_CENTER,
                  DIAL_CENTER - DIAL_BORDER_WIDTH / 2,
                  -90 + handRotation
                )}
                stroke={ACCENT}
                strokeWidth={3}
                strokeLinecap="round"
                fill="none"
              />
              {isAutoResting && (
                <Path
                  d={buildRadialLinePath(
                    DIAL_CENTER,
                    DIAL_CENTER,
                    DIAL_CENTER - DIAL_BORDER_WIDTH / 2,
                    restHandAngleSvg
                  )}
                  stroke="#2FBF71"
                  strokeWidth={2}
                  strokeLinecap="round"
                  fill="none"
                />
              )}
            </Svg>
          </View>

          <Pressable
            onPress={showCenterControl ? handleCenterAction : undefined}
            style={styles.playButton}
          >
            {isAutoResting && (
              <Text style={styles.restRemainingText}>{autoRestRemainingText}</Text>
            )}
            {showCenterControl &&
              (isRunning ? (
                <View style={styles.pauseIconWrap}>
                  <View style={styles.pauseBar} />
                  <View style={styles.pauseBar} />
                </View>
              ) : (
                <Text style={styles.playButtonIcon}>{"\u25B6"}</Text>
              ))}
          </Pressable>
        </View>
      </View>

      <View style={styles.actionsRow}>
        {isRunning && (
          <Pressable
            accessibilityLabel={t("markLap", locale)}
            onPress={() => {
              const nextLapMarks = [...lapMarksRef.current, elapsedMs];
              lapMarksRef.current = nextLapMarks;
              setLapMarks(nextLapMarks);
              void persistCurrentSession();
            }}
            style={styles.secondaryButton}
          >
            <Text style={styles.iconGlyph}>{"\u2691"}</Text>
          </Pressable>
        )}

        <Pressable
          accessibilityLabel={t("reset", locale)}
          onPress={() => {
            Alert.alert(
              t("confirmResetTitle", locale),
              t("confirmResetMessage", locale),
              [
                {
                  text: t("no", locale),
                  style: "cancel"
                },
                {
                  text: t("yes", locale),
                  style: "destructive",
                  onPress: () => {
                    void (async () => {
                      try {
                        await resetCurrentSession();
                      } catch (error) {
                        console.error("Failed to reset current session", error);
                      }
                    })();
                  }
                }
              ]
            );
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.iconGlyph}>{"\u21BA"}</Text>
        </Pressable>
      </View>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1
  },
  screen: {
    flex: 1,
    backgroundColor: "#191310",
    paddingHorizontal: 20,
    paddingTop: (StatusBar.currentHeight ?? 0) + 10
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  headerText: {
    color: "#ECEAEA",
    fontSize: 40 / 1.8,
    fontWeight: "600"
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  headerActionPlaceholder: {
    width: 36,
    height: 36
  },
  headerActionButton: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderColor: "#3C2F29",
    backgroundColor: "#261D19",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  iconGlyph: {
    color: "#DDD7D3",
    fontSize: 19,
    fontWeight: "700",
    lineHeight: 19
  },
  timeRow: {
    marginTop: 32,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center"
  },
  timeMain: {
    color: "#E8E8E8",
    fontSize: 72,
    lineHeight: 78
  },
  timeHours: {
    color: "#E8E8E8",
    fontSize: 42,
    lineHeight: 56,
    marginBottom: 8,
    marginRight: 4,
    fontWeight: "600"
  },
  timeAccent: {
    color: ACCENT,
    fontSize: 100,
    lineHeight: 98,
    fontWeight: "700"
  },
  timeMs: {
    color: ACCENT,
    fontSize: 48,
    marginBottom: 12
  },
  restCounterRow: {
    marginTop: 4,
    alignItems: "center"
  },
  restCounterText: {
    color: "#8B837E",
    fontSize: 28,
    fontWeight: "500"
  },
  sessionNameRow: {
    marginTop: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  sessionNameInlineText: {
    color: "#A49A93",
    fontSize: 14,
    fontWeight: "500"
  },
  endSessionButton: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#6D2E28",
    backgroundColor: "#3A1D1A",
    alignItems: "center",
    justifyContent: "center"
  },
  endSessionIcon: {
    color: "#F0E9E6",
    fontSize: 9,
    lineHeight: 9
  },
  restPanel: {
    marginTop: 16,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#3A302A",
    backgroundColor: "#201815"
  },
  restPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: 10
  },
  restPanelIcon: {
    color: "#9D948E",
    fontSize: 12
  },
  restPanelTitle: {
    color: "#9D948E",
    fontSize: 11,
    letterSpacing: 1.1,
    fontWeight: "700"
  },
  restBadgesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  restBadge: {
    minWidth: 56,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#3F332D",
    backgroundColor: "#251C18",
    alignItems: "center"
  },
  restBadgeSelected: {
    borderColor: "#A77A1F",
    backgroundColor: "#3A2B10"
  },
  restBadgeText: {
    color: "#B6ACA6",
    fontSize: 14,
    fontWeight: "600"
  },
  restBadgeTextSelected: {
    color: "#FFD24A"
  },
  lapsRow: {
    marginTop: 18,
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
    gap: 10
  },
  lapCard: {
    minWidth: 148,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3A302B",
    backgroundColor: "#221A16",
    alignItems: "center"
  },
  lapLabel: {
    color: "#7A726D",
    fontSize: 11,
    letterSpacing: 0.8,
    fontWeight: "700"
  },
  lapValue: {
    marginTop: 2,
    color: "#B7AEA9",
    fontSize: 22,
    fontWeight: "500"
  },
  dialWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  outerDial: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    borderRadius: DIAL_CENTER,
    backgroundColor: DIAL_BASE_COLOR,
    borderWidth: DIAL_BORDER_WIDTH,
    borderColor: DIAL_BORDER_COLOR,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10
  },
  outerDialResting: {
    borderColor: "transparent"
  },
  restDialLayer: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: DIAL_CENTER,
    overflow: "hidden"
  },
  secondLabelSlot: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center"
  },
  secondLabel: {
    textAlign: "center",
    color: "#B3AEAA",
    fontSize: 13,
    fontWeight: "500",
    includeFontPadding: false,
    textAlignVertical: "center",
    fontFamily: "monospace"
  },
  secondLabelQuarter: {
    color: "#FFD24A",
    fontSize: 18,
    fontWeight: "700"
  },
  handsSvgLayer: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: DIAL_CENTER,
    overflow: "hidden"
  },
  playButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2C221D",
    borderWidth: 2,
    borderColor: "#3C2C26"
  },
  playButtonIcon: {
    color: "#E5E3E2",
    fontSize: 34,
    fontWeight: "700",
    lineHeight: 34
  },
  restRemainingText: {
    color: "#E5E3E2",
    fontSize: 30,
    fontWeight: "700"
  },
  pauseIconWrap: {
    width: 30,
    height: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  pauseBar: {
    width: 6,
    height: 24,
    borderRadius: 2,
    backgroundColor: "#E5E3E2"
  },
  actionsRow: {
    paddingBottom: 24,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10
  },
  secondaryButton: {
    width: 56,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3C2C26",
    backgroundColor: "#241B17"
  },
  historyHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  historyScrollContent: {
    paddingTop: 18,
    paddingBottom: 24,
    gap: 10
  },
  sessionCard: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3A302B",
    backgroundColor: "#221A16"
  },
  sessionName: {
    color: "#E8E1DC",
    fontSize: 16,
    fontWeight: "700"
  },
  sessionMeta: {
    marginTop: 4,
    color: "#A79F9A",
    fontSize: 14,
    fontWeight: "500"
  },
  deleteSessionAction: {
    marginLeft: 10,
    marginBottom: 10,
    width: 96,
    borderRadius: 12,
    backgroundColor: "#7E231C",
    alignItems: "center",
    justifyContent: "center"
  },
  deleteSessionActionText: {
    color: "#F7EDEA",
    fontSize: 14,
    fontWeight: "700"
  },
  chartCard: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3A302B",
    backgroundColor: "#221A16"
  },
  chartTitle: {
    color: "#E8E1DC",
    fontSize: 16,
    fontWeight: "700"
  },
  chartBlock: {
    marginTop: 10,
    alignItems: "center"
  },
  timelineBarTrack: {
    marginTop: 10,
    height: 26,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#4A3A33",
    overflow: "hidden",
    flexDirection: "row",
    backgroundColor: "#1C1512"
  },
  timelineSegment: {
    height: "100%"
  },
  blocksList: {
    marginTop: 10,
    gap: 8
  },
  blockRowCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3B302A",
    backgroundColor: "#1F1714",
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  blockLabel: {
    color: "#C7BBB5",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6
  },
  blockNameInput: {
    color: "#E8E1DC",
    borderWidth: 1,
    borderColor: "#4B3B34",
    backgroundColor: "#261D19",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 14
  },
  blockNameStatic: {
    color: "#A79F9A",
    fontSize: 14
  },
  blockDuration: {
    marginTop: 6,
    color: "#BFB4AE",
    fontSize: 14,
    fontWeight: "600"
  },
  lapsInFirstBlockWrap: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#3F332D",
    paddingTop: 6,
    gap: 4
  },
  lapInBlockText: {
    color: "#AFA59F",
    fontSize: 12
  },
  legendList: {
    marginTop: 12,
    width: "100%",
    gap: 8
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center"
  },
  legendColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8
  },
  legendTextWrap: {
    flex: 1
  },
  legendLabel: {
    color: "#E8E1DC",
    fontSize: 13,
    fontWeight: "600"
  },
  legendValue: {
    color: "#A79F9A",
    fontSize: 12,
    marginTop: 2
  },
  trainingSummaryList: {
    marginTop: 10,
    gap: 8
  },
  trainingSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4
  },
  trainingSummaryLabel: {
    color: "#E8E1DC",
    fontSize: 14,
    fontWeight: "600"
  },
  trainingSummaryValue: {
    color: "#A79F9A",
    fontSize: 14,
    fontWeight: "600"
  },
  emptyHistoryCard: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3A302B",
    backgroundColor: "#221A16",
    alignItems: "center"
  },
  emptyHistoryText: {
    color: "#A79F9A",
    fontSize: 15,
    fontWeight: "500"
  }
});
