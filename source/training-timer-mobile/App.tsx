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

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />

      <View style={styles.headerRow}>
        <Text style={styles.headerText}>Stopwatch</Text>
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

      <View style={styles.dialWrap}>
        <View style={styles.outerDial}>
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
          onPress={() => {
            setIsRunning(false);
            setElapsedMs(0);
            snapshotMsRef.current = 0;
            startedAtRef.current = null;
          }}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>RESET</Text>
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
  dialWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  outerDial: {
    width: 300,
    height: 300,
    borderRadius: 150,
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
    minWidth: 140,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3C2C26",
    backgroundColor: "#241B17"
  },
  secondaryButtonText: {
    color: "#CFC8C4",
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.8
  }
});
