import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from "react-native";
import { resolveLocaleFromSystem, t } from "./src/i18n/translations";

const ACCENT = "#FF5C2A";
const DIAL_SIZE = 300;
const DIAL_CENTER = DIAL_SIZE / 2;
const REST_BADGES = [30, 45, 60, 90, 120];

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

export default function App() {
  const locale = resolveLocaleFromSystem();
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [selectedRestSeconds, setSelectedRestSeconds] = useState<number | null>(60);
  const [lapMarks, setLapMarks] = useState<number[]>([]);
  const [restElapsedMs, setRestElapsedMs] = useState(0);
  const [restMode, setRestMode] = useState<"none" | "manual" | "auto">("none");

  const startedAtRef = useRef<number | null>(null);
  const snapshotMsRef = useRef(0);
  const restStartedAtRef = useRef<number | null>(null);

  const resumeTraining = () => {
    startedAtRef.current = Date.now();
    restStartedAtRef.current = null;
    setRestElapsedMs(0);
    setRestMode("none");
    setIsRunning(true);
  };

  const pauseForRest = () => {
    snapshotMsRef.current = elapsedMs;
    startedAtRef.current = null;
    restStartedAtRef.current = Date.now();
    setRestElapsedMs(0);
    setRestMode(selectedRestSeconds === null ? "manual" : "auto");
    setIsRunning(false);
  };

  const handleCenterAction = () => {
    if (isRunning) {
      pauseForRest();
      return;
    }
    resumeTraining();
  };

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;

    if (isRunning) {
      intervalId = setInterval(() => {
        const startedAt = startedAtRef.current ?? Date.now();
        const delta = Date.now() - startedAt;
        setElapsedMs(snapshotMsRef.current + delta);
      }, 16);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isRunning]);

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
          resumeTraining();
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

  const time = formatElapsed(elapsedMs);
  const handRotation = ((elapsedMs % 60000) / 60000) * 360;
  const restTimeText = formatCompact(restElapsedMs);
  const isAutoResting = restMode === "auto" && !isRunning;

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

  return (
    <SafeAreaView style={styles.screen}>
      <ExpoStatusBar style="light" />

      <View style={styles.headerRow}>
        <Text style={styles.headerText}>{t("appTitle", locale)}</Text>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityLabel={t("history", locale)}
            style={styles.headerActionButton}
          >
            <Text style={styles.iconGlyph}>{"\u25F7"}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel={t("newSession", locale)}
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

          {!isAutoResting && (
            <Pressable
              onPress={handleCenterAction}
              style={styles.playButton}
            >
              {isRunning ? (
                <View style={styles.pauseIconWrap}>
                  <View style={styles.pauseBar} />
                  <View style={styles.pauseBar} />
                </View>
              ) : (
                <Text style={styles.playButtonIcon}>{"\u25B6"}</Text>
              )}
            </Pressable>
          )}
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
            setRestElapsedMs(0);
            setRestMode("none");
            snapshotMsRef.current = 0;
            startedAtRef.current = null;
            restStartedAtRef.current = null;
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
  }
});
