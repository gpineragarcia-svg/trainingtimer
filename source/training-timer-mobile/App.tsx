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
  View
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { resolveLocaleFromSystem, t } from "./src/i18n/translations";
import {
  initializeSessionsStorage,
  listSessions,
  saveSession,
  type PersistedSession,
  type PersistedSessionBlock
} from "./src/storage/sessionsDb";

const ACCENT = "#FF5C2A";
const DIAL_SIZE = 300;
const DIAL_CENTER = DIAL_SIZE / 2;
const REST_BADGES = [30, 45, 60, 90, 120];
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
  sessionBlocks: PersistedSessionBlock[];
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
  sessionBlocks: [],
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

function formatElapsed(ms: number) {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = ms % 1000;
  return {
    minutes: minutes.toString().padStart(2, "0"),
    seconds: seconds.toString().padStart(2, "0"),
    milliseconds: milliseconds.toString().padStart(3, "0")
  };
}

function formatCompact(ms: number) {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = ms % 1000;
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}.${milliseconds.toString().padStart(3, "0")}`;
}

function formatSessionName(startedAtMs: number) {
  const date = new Date(startedAtMs);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");
  const seconds = `${date.getSeconds()}`.padStart(2, "0");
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
  const [sessionBlocks, setSessionBlocks] = useState<PersistedSessionBlock[]>([
    ...RUNTIME_TIMER_STATE.sessionBlocks
  ]);
  const [currentSessionStartedAtMs, setCurrentSessionStartedAtMs] = useState<
    number | null
  >(RUNTIME_TIMER_STATE.currentSessionStartedAtMs);

  const startedAtRef = useRef<number | null>(RUNTIME_TIMER_STATE.startedAtMs);
  const snapshotMsRef = useRef(RUNTIME_TIMER_STATE.snapshotMs);
  const restStartedAtRef = useRef<number | null>(RUNTIME_TIMER_STATE.restStartedAtMs);
  const activeBlockRef = useRef<RuntimeTimerState["activeBlock"]>(
    RUNTIME_TIMER_STATE.activeBlock
  );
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
    setSessionBlocks((previous) => {
      const next = [...previous, block];
      sessionBlocksRef.current = next;
      return next;
    });
  };

  const closeActiveBlock = (endedAtMs: number) => {
    const activeBlock = activeBlockRef.current;
    if (!activeBlock) {
      return;
    }

    const durationMs = Math.max(0, endedAtMs - activeBlock.startedAtMs);
    appendSessionBlock({
      type: activeBlock.type,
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
          startedAtMs: activeBlock.startedAtMs,
          endedAtMs: now,
          durationMs
        });
      }
    }
    return blocks;
  };

  const hasCurrentSessionData = (sessionElapsedMs: number) =>
    sessionElapsedMs > 0 ||
    lapMarks.length > 0 ||
    sessionBlocksRef.current.length > 0 ||
    activeBlockRef.current !== null;

  const saveCurrentSession = async () => {
    const now = Date.now();
    const blocks = buildBlocksForSave(now);
    const totalDurationMs = blocks.reduce(
      (sum, block) => sum + block.durationMs,
      0
    );
    if (!hasCurrentSessionData(totalDurationMs)) {
      return;
    }

    const startedAtMs =
      currentSessionStartedAtMs ?? blocks[0]?.startedAtMs ?? now - totalDurationMs;
    const nextSession: PersistedSession = {
      id: `${now}`,
      name: formatSessionName(startedAtMs),
      startedAtMs,
      endedAtMs: now,
      totalDurationMs,
      lapMarks: [...lapMarks],
      blocks
    };

    await initializeSessionsStorage();
    await saveSession(nextSession);
    setSavedSessions((previous) =>
      [nextSession, ...previous].sort((a, b) => b.startedAtMs - a.startedAtMs)
    );
  };

  const beginNewSession = () => {
    snapshotMsRef.current = 0;
    startedAtRef.current = null;
    restStartedAtRef.current = null;
    activeBlockRef.current = null;
    sessionBlocksRef.current = [];
    setIsRunning(false);
    setElapsedMs(0);
    setLapMarks([]);
    setSessionBlocks([]);
    setRestElapsedMs(0);
    setRestMode("none");
    setCurrentSessionStartedAtMs(null);
  };

  const resumeTraining = () => {
    const now = Date.now();
    if (currentSessionStartedAtMs === null) {
      setCurrentSessionStartedAtMs(now);
    }
    closeActiveBlock(now);
    startActiveBlock("training", now);
    startedAtRef.current = now;
    restStartedAtRef.current = null;
    setRestElapsedMs(0);
    setRestMode("none");
    setIsRunning(true);
  };

  const pauseForRest = () => {
    const now = Date.now();
    closeActiveBlock(now);
    startActiveBlock("rest", now);
    snapshotMsRef.current = elapsedMs;
    startedAtRef.current = null;
    restStartedAtRef.current = now;
    setRestElapsedMs(0);
    setRestMode(selectedRestSeconds === null ? "manual" : "auto");
    setIsRunning(false);
  };

  const reconcileTimerState = (now: number) => {
    if (isRunning) {
      const startedAt = startedAtRef.current ?? now;
      const nextElapsed = snapshotMsRef.current + (now - startedAt);
      setElapsedMs(nextElapsed);
      return;
    }

    const isRestRunning = restMode !== "none" && snapshotMsRef.current > 0;
    if (!isRestRunning) {
      return;
    }

    const restStartedAt = restStartedAtRef.current ?? now;
    const nextRestElapsed = now - restStartedAt;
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
        setRestElapsedMs(0);
        setRestMode("none");
        setIsRunning(true);
      }
    }
  };

  const handleCenterAction = () => {
    if (isRunning) {
      pauseForRest();
      return;
    }
    resumeTraining();
  };

  const handleNewSessionPress = () => {
    Alert.alert(
      t("confirmNewSessionTitle", locale),
      t("confirmNewSessionMessage", locale),
      [
        {
          text: t("cancel", locale),
          style: "cancel"
        },
        {
          text: t("discardSession", locale),
          style: "destructive",
          onPress: () => {
            beginNewSession();
          }
        },
        {
          text: t("saveSession", locale),
          onPress: () => {
            void (async () => {
              try {
                await saveCurrentSession();
                beginNewSession();
              } catch (error) {
                console.error("Failed to save session", error);
              }
            })();
          }
        }
      ]
    );
  };

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      try {
        await initializeSessionsStorage();
        const storedSessions = await listSessions();
        if (isMounted) {
          setSavedSessions(storedSessions);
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
  }, [isRunning, restMode, selectedRestSeconds]);

  useEffect(() => {
    const isInRest = !isRunning && restMode !== "none";
    if (isInRest && restMode === "auto" && selectedRestSeconds === null) {
      setRestMode("manual");
    }
  }, [isRunning, restMode, selectedRestSeconds]);

  useEffect(() => {
    if (isRunning && currentSessionStartedAtMs === null) {
      setCurrentSessionStartedAtMs(startedAtRef.current ?? Date.now());
    }
  }, [isRunning, currentSessionStartedAtMs]);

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
          setRestElapsedMs(0);
          setRestMode("none");
          setIsRunning(true);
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
  }, [restMode, elapsedMs, selectedRestSeconds]);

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
  }, [isRunning, restMode, selectedRestSeconds]);

  useEffect(() => {
    RUNTIME_TIMER_STATE.isRunning = isRunning;
    RUNTIME_TIMER_STATE.elapsedMs = elapsedMs;
    RUNTIME_TIMER_STATE.selectedRestSeconds = selectedRestSeconds;
    RUNTIME_TIMER_STATE.lapMarks = [...lapMarks];
    RUNTIME_TIMER_STATE.restElapsedMs = restElapsedMs;
    RUNTIME_TIMER_STATE.restMode = restMode;
    RUNTIME_TIMER_STATE.snapshotMs = snapshotMsRef.current;
    RUNTIME_TIMER_STATE.startedAtMs = startedAtRef.current;
    RUNTIME_TIMER_STATE.restStartedAtMs = restStartedAtRef.current;
    RUNTIME_TIMER_STATE.currentSessionStartedAtMs = currentSessionStartedAtMs;
    RUNTIME_TIMER_STATE.sessionBlocks = [...sessionBlocksRef.current];
    RUNTIME_TIMER_STATE.activeBlock = activeBlockRef.current;
  }, [
    isRunning,
    elapsedMs,
    selectedRestSeconds,
    lapMarks,
    sessionBlocks,
    restElapsedMs,
    restMode,
    currentSessionStartedAtMs
  ]);

  const time = formatElapsed(elapsedMs);
  const handRotation = ((elapsedMs % 60000) / 60000) * 360;
  const restTimeText = formatCompact(restElapsedMs);
  const isAutoResting = restMode === "auto" && !isRunning;
  const restTargetMs = (selectedRestSeconds ?? 0) * 1000;
  const autoRestRemainingRatio =
    isAutoResting && restTargetMs > 0
      ? Math.max(0, Math.min(1, (restTargetMs - restElapsedMs) / restTargetMs))
      : 0;
  const autoRestFillHeight = 120 * autoRestRemainingRatio;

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
    const blocks = selectedHistorySession.blocks.filter(
      (block) => block.durationMs > 0
    );

    const pieSlices: Array<{
      key: string;
      label: string;
      valueMs: number;
      color: string;
    }> = [];

    let trainingIndex = 0;
    let restIndex = 0;
    blocks.forEach((block, blockIndex) => {
      if (block.type === "training") {
        trainingIndex += 1;
        pieSlices.push({
          key: `training-${blockIndex}`,
          label: `${t("trainingSegment", locale)} ${trainingIndex}`,
          valueMs: block.durationMs,
          color: trainingIndex % 2 === 0 ? "#FFA45B" : "#FF8C42"
        });
      } else {
        restIndex += 1;
        pieSlices.push({
          key: `rest-${blockIndex}`,
          label: `${t("restSegment", locale)} ${restIndex}`,
          valueMs: block.durationMs,
          color: restIndex % 2 === 0 ? "#57C785" : "#2FBF71"
        });
      }
    });

    const totalPieMs = pieSlices.reduce((sum, item) => sum + item.valueMs, 0);
    const trainingBlocks = blocks.filter((block) => block.type === "training");
    const pieSize = 220;
    const pieRadius = 92;
    const pieCenter = pieSize / 2;

    let runningAngle = -90;

    return (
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
            <Text style={styles.sessionName}>{selectedHistorySession.name}</Text>
            <Text style={styles.sessionMeta}>
              {t("totalTime", locale)}:{" "}
              {formatCompact(selectedHistorySession.totalDurationMs)}
            </Text>
            <Text style={styles.sessionMeta}>
              {t("laps", locale)}: {selectedHistorySession.lapMarks.length}
            </Text>
          </View>

          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>{t("pieChartByBlocks", locale)}</Text>

            {pieSlices.length === 0 || totalPieMs <= 0 ? (
              <Text style={styles.emptyHistoryText}>{t("noChartData", locale)}</Text>
            ) : (
              <View style={styles.chartBlock}>
                <Svg width={pieSize} height={pieSize}>
                  {pieSlices.length === 1 ? (
                    <Circle
                      cx={pieCenter}
                      cy={pieCenter}
                      r={pieRadius}
                      fill={pieSlices[0].color}
                    />
                  ) : (
                    pieSlices.map((slice) => {
                      const sweepAngle = (slice.valueMs / totalPieMs) * 360;
                      const startAngle = runningAngle;
                      const endAngle = runningAngle + sweepAngle;
                      runningAngle = endAngle;

                      return (
                        <Path
                          key={slice.key}
                          d={buildPieSlicePath(
                            pieCenter,
                            pieCenter,
                            pieRadius,
                            startAngle,
                            endAngle
                          )}
                          fill={slice.color}
                        />
                      );
                    })
                  )}
                  <Circle
                    cx={pieCenter}
                    cy={pieCenter}
                    r={52}
                    fill="#191310"
                    stroke="#3A302B"
                    strokeWidth={2}
                  />
                </Svg>

                <View style={styles.legendList}>
                  {pieSlices.map((slice) => {
                    const percentage =
                      totalPieMs > 0
                        ? Math.round((slice.valueMs / totalPieMs) * 100)
                        : 0;
                    return (
                      <View key={`legend-${slice.key}`} style={styles.legendRow}>
                        <View
                          style={[
                            styles.legendColorDot,
                            { backgroundColor: slice.color }
                          ]}
                        />
                        <View style={styles.legendTextWrap}>
                          <Text style={styles.legendLabel}>{slice.label}</Text>
                          <Text style={styles.legendValue}>
                            {formatCompact(slice.valueMs)} ({percentage}%)
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </View>

          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>
              {t("trainingBetweenRests", locale)}
            </Text>
            {trainingBlocks.length === 0 ? (
              <Text style={styles.emptyHistoryText}>
                {t("noTrainingBlocks", locale)}
              </Text>
            ) : (
              <View style={styles.trainingSummaryList}>
                {trainingBlocks.map((block, index) => (
                  <View
                    key={`training-summary-${index}`}
                    style={styles.trainingSummaryRow}
                  >
                    <Text style={styles.trainingSummaryLabel}>
                      {t("trainingSegment", locale)} {index + 1}
                    </Text>
                    <Text style={styles.trainingSummaryValue}>
                      {formatCompact(block.durationMs)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (activeScreen === "history") {
    return (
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
              <Pressable
                key={session.id}
                onPress={() => {
                  setSelectedHistorySession(session);
                  setActiveScreen("historyDetail");
                }}
                style={styles.sessionCard}
              >
                <Text style={styles.sessionName}>{session.name}</Text>
                <Text style={styles.sessionMeta}>
                  {t("totalTime", locale)}: {formatCompact(session.totalDurationMs)}
                </Text>
                <Text style={styles.sessionMeta}>
                  {t("laps", locale)}: {session.lapMarks.length}
                </Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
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
        <Text style={styles.timeMain}>{time.minutes}</Text>
        <Text style={styles.timeAccent}>:{time.seconds}</Text>
        <Text style={styles.timeMs}>.{time.milliseconds}</Text>
      </View>

      <View style={styles.restCounterRow}>
        <Text style={styles.restCounterText}>{restTimeText}</Text>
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
                onPress={() =>
                  setSelectedRestSeconds((prev) =>
                    prev === seconds ? null : seconds
                  )
                }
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
        <View style={styles.outerDial}>
          {SECOND_LABELS.map((label) => {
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

          <View
            pointerEvents="none"
            style={[
              styles.handLayer,
              { transform: [{ rotate: `${handRotation}deg` }] }
            ]}
          >
            <View style={styles.hand} />
          </View>

          <Pressable
            onPress={isAutoResting ? undefined : handleCenterAction}
            style={styles.playButton}
          >
            {isAutoResting && (
              <View
                pointerEvents="none"
                style={[
                  styles.autoRestFill,
                  {
                    height: autoRestFillHeight
                  }
                ]}
              />
            )}
            {!isAutoResting &&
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
        <Pressable
          accessibilityLabel={t("markLap", locale)}
          onPress={() => {
            if (!isRunning) {
              return;
            }
            setLapMarks((prev) => [...prev, elapsedMs]);
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.iconGlyph}>{"\u2691"}</Text>
        </Pressable>

        <Pressable
          accessibilityLabel={t("reset", locale)}
          onPress={() => {
            setIsRunning(false);
            setElapsedMs(0);
            setLapMarks([]);
            setSessionBlocks([]);
            setRestElapsedMs(0);
            setRestMode("none");
            setCurrentSessionStartedAtMs(null);
            snapshotMsRef.current = 0;
            startedAtRef.current = null;
            restStartedAtRef.current = null;
            activeBlockRef.current = null;
            sessionBlocksRef.current = [];
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.iconGlyph}>{"\u21BA"}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: "#221916",
    borderWidth: 3,
    borderColor: "#2D221E",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10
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
  handLayer: {
    ...StyleSheet.absoluteFillObject
  },
  hand: {
    position: "absolute",
    left: DIAL_CENTER - 1.5,
    top: 8,
    width: 3,
    height: DIAL_CENTER - 8,
    borderRadius: 2,
    backgroundColor: ACCENT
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
  autoRestFill: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#2E8B57"
  },
  playButtonIcon: {
    color: "#E5E3E2",
    fontSize: 34,
    fontWeight: "700",
    lineHeight: 34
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
