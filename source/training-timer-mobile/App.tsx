import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View
} from "react-native";

const ACCENT = "#FF5C2A";
const DIAL_SIZE = 300;
const DIAL_CENTER = DIAL_SIZE / 2;
const REST_BADGES = [30, 45, 60, 90, 120];

const SECOND_MARKERS = Array.from({ length: 60 }, (_, second) => {
  const angleDeg = second * 6;
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  const isMajor = second % 5 === 0;
  const outerRadius = 142;
  const innerRadius = isMajor ? 118 : 128;
  const markerLength = outerRadius - innerRadius;
  const markerRadius = innerRadius + markerLength / 2;
  const x = DIAL_CENTER + Math.cos(angleRad) * markerRadius;
  const y = DIAL_CENTER + Math.sin(angleRad) * markerRadius;

  return {
    second,
    x,
    y,
    rotation: angleDeg + 90,
    isMajor,
    markerLength
  };
});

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

export default function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [selectedRestSeconds, setSelectedRestSeconds] = useState(60);
  const startedAtRef = useRef<number | null>(null);
  const snapshotMsRef = useRef(0);

  const toggleRunning = () => {
    setIsRunning((prev) => {
      if (prev) {
        snapshotMsRef.current = elapsedMs;
        startedAtRef.current = null;
        return false;
      }
      startedAtRef.current = Date.now();
      return true;
    });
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

  const time = formatElapsed(elapsedMs);
  const handRotation = ((elapsedMs % 60000) / 60000) * 360;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />

      <View style={styles.headerRow}>
        <Text style={styles.headerText}>Stopwatch</Text>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityLabel="Nueva sesion"
            style={styles.headerActionButton}
          >
            <Text style={styles.iconGlyph}>＋</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Historico"
            style={styles.headerActionButton}
          >
            <Text style={styles.iconGlyph}>◷</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.timeRow}>
        <Text style={styles.timeMain}>{time.minutes}</Text>
        <Text style={styles.timeAccent}>:{time.seconds}</Text>
        <Text style={styles.timeMs}>.{time.milliseconds}</Text>
      </View>

      <View style={styles.subTimeRow}>
        <Text style={styles.subTime}>00:00.000</Text>
        <Text style={styles.subTime}>00:00.000</Text>
      </View>

      <View style={styles.restBadgesRow}>
        {REST_BADGES.map((seconds) => {
          const isSelected = seconds === selectedRestSeconds;
          return (
            <Pressable
              key={seconds}
              onPress={() => setSelectedRestSeconds(seconds)}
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

      <View style={styles.dialWrap}>
        <View style={styles.outerDial}>
          {SECOND_MARKERS.map((marker) => (
            <View
              key={marker.second}
              style={[
                styles.tickMark,
                marker.isMajor ? styles.tickMajor : styles.tickMinor,
                {
                  left: marker.x - (marker.isMajor ? 1.5 : 0.75),
                  top: marker.y - marker.markerLength / 2,
                  height: marker.markerLength,
                  transform: [{ rotate: `${marker.rotation}deg` }]
                }
              ]}
            />
          ))}

          {SECOND_LABELS.map((label) => (
            <Text
              key={label.value}
              style={[
                styles.secondLabel,
                label.isQuarter && styles.secondLabelQuarter,
                {
                  left: label.x - 14,
                  top: label.y - 10
                }
              ]}
            >
              {label.value}
            </Text>
          ))}

          <View
            pointerEvents="none"
            style={[
              styles.handLayer,
              { transform: [{ rotate: `${handRotation}deg` }] }
            ]}
          >
            <View style={styles.hand} />
          </View>

          <View style={styles.innerDial}>
            <Pressable
              onPress={toggleRunning}
              style={styles.playButton}
            >
              <Text style={styles.playButtonText}>
                {isRunning ? "PAUSE" : "PLAY"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          accessibilityLabel="Reset"
          onPress={() => {
            setIsRunning(false);
            setElapsedMs(0);
            snapshotMsRef.current = 0;
            startedAtRef.current = null;
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.iconGlyph}>↺</Text>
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
    paddingTop: 12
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
  subTimeRow: {
    marginTop: 4,
    flexDirection: "row",
    justifyContent: "space-evenly"
  },
  subTime: {
    color: "#5E5957",
    fontSize: 24
  },
  restBadgesRow: {
    marginTop: 18,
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
  tickMark: {
    position: "absolute",
    borderRadius: 2
  },
  tickMajor: {
    width: 3,
    backgroundColor: "#9A9694"
  },
  tickMinor: {
    width: 1.5,
    backgroundColor: "#4C4642"
  },
  secondLabel: {
    position: "absolute",
    width: 28,
    textAlign: "center",
    color: "#B3AEAA",
    fontSize: 13,
    fontWeight: "500"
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
    top: 44,
    width: 3,
    height: DIAL_CENTER - 44,
    borderRadius: 2,
    backgroundColor: ACCENT
  },
  innerDial: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 2,
    borderColor: "#332722",
    alignItems: "center",
    justifyContent: "center"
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
  playButtonText: {
    color: "#E5E3E2",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 1
  },
  actionsRow: {
    paddingBottom: 24,
    alignItems: "center"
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
