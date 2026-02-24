import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, Alert } from "react-native";
import { colors } from "../theme";
import LineChart from "../components/LineChart";
import Card from "../components/Card";
import {
  listExercises,
  getWeeklyVolume,
  getExercisePRStats,
  getExerciseWeeklyBestE1RM,
  getExerciseWeeklyWorkingWeight,
  getExerciseWeeklyTopSetWeight,
} from "../db";

function niceWeekLabel(yearWeek) {
  // "2026-08" -> "26-W08"
  if (!yearWeek) return "";
  const [y, w] = String(yearWeek).split("-");
  return `${String(y).slice(-2)}-W${w}`;
}

function round1(x) {
  const n = Number(x || 0);
  return Math.round(n * 10) / 10;
}

export default function AnalyticsScreen({ nav }) {
  const [exercises, setExercises] = useState([]);
  const [exerciseId, setExerciseId] = useState(null);

  const [weeklyVolume, setWeeklyVolume] = useState([]);
  const [prStats, setPrStats] = useState({ maxWeight: 0, maxE1RM: 0 });
  const [prSeries, setPrSeries] = useState([]);
  const [workAvgSeries, setWorkAvgSeries] = useState([]);
  const [topSetSeries, setTopSetSeries] = useState([]);

  const selectedExercise = useMemo(
    () => exercises.find((e) => e.id === exerciseId) || null,
    [exercises, exerciseId]
  );

  async function refresh() {
    try {
      const ex = await listExercises();
      setExercises(ex);
      if (!exerciseId && ex.length) setExerciseId(ex[0].id);

      const vol = await getWeeklyVolume({ weeks: 16 });
      setWeeklyVolume(vol);

      if (exerciseId) {
        const stats = await getExercisePRStats(exerciseId);
        setPrStats(stats);

        const prs = await getExerciseWeeklyBestE1RM(exerciseId, { weeks: 24 });
        setPrSeries(prs);

        const working = await getExerciseWeeklyWorkingWeight(exerciseId, { weeks: 24, repMin: 5, repMax: 12 });
        setWorkAvgSeries(working);

        const tops = await getExerciseWeeklyTopSetWeight(exerciseId, { weeks: 24 });
        setTopSetSeries(tops);
      } else {
        setPrStats({ maxWeight: 0, maxE1RM: 0 });
        setPrSeries([]);
        setWorkAvgSeries([]);
        setTopSetSeries([]);
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Analytics error", e?.message ?? "Failed to load analytics.");
    }
  }

  useEffect(() => { refresh(); }, []);
  useEffect(() => { if (exerciseId) refresh(); }, [exerciseId]);

  const volumeLabels = weeklyVolume.map((x) => niceWeekLabel(x.key));
  const volumeData = weeklyVolume.map((x) => Math.round(x.volume));

  const prLabels = prSeries.map((x) => niceWeekLabel(x.key));
  const prData = prSeries.map((x) => round1(x.value));

  const workLabels = workAvgSeries.map((x) => niceWeekLabel(x.key));
  const workData = workAvgSeries.map((x) => round1(x.value));

  const topLabels = topSetSeries.map((x) => niceWeekLabel(x.key));
  const topData = topSetSeries.map((x) => round1(x.value));

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Pressable onPress={nav.backToHome} style={{ padding: 10 }}>
          <Text style={{ color: colors.primary, fontWeight: "800" }}>← Home</Text>
        </Pressable>
        <Pressable onPress={refresh} style={{ padding: 10 }}>
          <Text style={{ color: colors.muted }}>Refresh</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
        <LineChart
          title="Weekly Volume (All Lifts)"
          subtitle="Total (weight × reps) by week"
          data={volumeData}
          labels={volumeLabels}
          valueFormatter={(v) => String(Math.round(v))}
        />

        <Card style={{ gap: 10 }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>Exercise</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {exercises.map((e) => (
              <Pressable
                key={e.id}
                onPress={() => setExerciseId(e.id)}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: e.id === exerciseId ? colors.primary : colors.border,
                  backgroundColor: e.id === exerciseId ? "#12264b" : "#0f1016",
                }}
              >
                <Text style={{ color: colors.text, fontWeight: "700" }}>{e.name}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Estimated 1RM PR</Text>
              <Text style={{ color: colors.text, fontSize: 18, fontWeight: "900" }}>{round1(prStats.maxE1RM)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Heaviest Set</Text>
              <Text style={{ color: colors.text, fontSize: 18, fontWeight: "900" }}>{round1(prStats.maxWeight)}</Text>
            </View>
          </View>

          <Text style={{ color: colors.muted }}>
            {selectedExercise ? `Selected: ${selectedExercise.name}` : "Select an exercise"}
          </Text>
        </Card>

        <LineChart
          title="PR Growth (Estimated 1RM)"
          subtitle="Cumulative best E1RM by week"
          data={prData}
          labels={prLabels}
          valueFormatter={(v) => String(round1(v))}
        />

        <LineChart
          title="Working Set Weight Trend"
          subtitle="Weekly average weight for reps 5–12 (fallback: all reps)"
          data={workData}
          labels={workLabels}
          valueFormatter={(v) => String(round1(v))}
        />

        <LineChart
          title="Top Set Weight Trend"
          subtitle="Best (max) weight used each week"
          data={topData}
          labels={topLabels}
          valueFormatter={(v) => String(round1(v))}
        />

        <Text style={{ color: colors.muted, fontSize: 12 }}>
          PR uses Epley estimated 1RM = weight × (1 + reps/30). If you prefer a different formula (Brzycki, Lombardi, etc.),
          it’s a 1-line change in src/db.js.
        </Text>
      </ScrollView>
    </View>
  );
}
