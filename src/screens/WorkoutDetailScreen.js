import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { colors } from "../theme";
import Card from "../components/Card";
import Button from "../components/Button";
import { getWorkout, listWorkoutSets } from "../db";

function fmt(ts) {
  try { return new Date(ts).toLocaleString(); } catch { return ts; }
}

export default function WorkoutDetailScreen({ nav, workoutId }) {
  const [workout, setWorkout] = useState(null);
  const [sets, setSets] = useState([]);

  useEffect(() => {
    (async () => {
      const w = await getWorkout(workoutId);
      setWorkout(w);
      const s = await listWorkoutSets(workoutId);
      setSets(s);
    })();
  }, [workoutId]);

  if (!workout) {
    return (
      <View style={{ flex: 1, padding: 16, justifyContent: "center" }}>
        <Text style={{ color: colors.muted }}>Workout not found.</Text>
        <Button title="Home" onPress={nav.backToHome} style={{ marginTop: 12 }} />
      </View>
    );
  }

  const totalSets = sets.length;
  const totalVolume = sets.reduce((acc, s) => acc + (Number(s.weight) * Number(s.reps)), 0);

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Pressable onPress={nav.backToHome} style={{ padding: 10 }}>
          <Text style={{ color: colors.primary, fontWeight: "800" }}>← Home</Text>
        </Pressable>
        <Pressable onPress={() => nav.push("workout", { workoutId })} style={{ padding: 10 }}>
          <Text style={{ color: colors.muted }}>Open</Text>
        </Pressable>
      </View>

      <Card style={{ gap: 6 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: "900" }}>
          {workout.title || "Workout"}
        </Text>
        <Text style={{ color: colors.muted }}>Started: {fmt(workout.started_at)}</Text>
        <Text style={{ color: colors.muted }}>Ended: {workout.ended_at ? fmt(workout.ended_at) : "—"}</Text>
        {workout.notes ? <Text style={{ color: colors.muted, marginTop: 6 }}>{workout.notes}</Text> : null}
      </Card>

      <Card style={{ gap: 6 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>Summary</Text>
        <Text style={{ color: colors.muted }}>Total sets: {totalSets}</Text>
        <Text style={{ color: colors.muted }}>Total volume (weight×reps): {Math.round(totalVolume)}</Text>
      </Card>

      <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>Sets</Text>
      <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 20 }}>
        {sets.length === 0 ? (
          <Text style={{ color: colors.muted }}>No sets logged.</Text>
        ) : (
          sets.map((s) => (
            <Card key={s.id} style={{ gap: 4 }}>
              <Text style={{ color: colors.text, fontWeight: "800" }}>
                {s.exercise_name} • set {s.set_number}
              </Text>
              <Text style={{ color: colors.muted }}>
                {s.weight} × {s.reps}{s.rpe !== null && s.rpe !== undefined ? ` • RPE ${s.rpe}` : ""}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{fmt(s.created_at)}</Text>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}
