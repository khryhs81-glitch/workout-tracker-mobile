import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, Alert } from "react-native";
import { colors } from "../theme";
import Card from "../components/Card";
import Button from "../components/Button";
import Field from "../components/Field";
import { addWorkoutSet, finishWorkout, getWorkout, listExercises, listWorkoutSets } from "../db";

function fmt(ts) {
  try { return new Date(ts).toLocaleString(); } catch { return ts; }
}

export default function WorkoutScreen({ nav, workoutId }) {
  const [workout, setWorkout] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [sets, setSets] = useState([]);

  const [exerciseId, setExerciseId] = useState(null);
  const [setNumber, setSetNumber] = useState("1");
  const [reps, setReps] = useState("");
  const [weight, setWeight] = useState("");
  const [rpe, setRpe] = useState("");

  const isFinished = useMemo(() => !!workout?.ended_at, [workout]);

  async function refresh() {
    const w = await getWorkout(workoutId);
    if (!w) return;
    setWorkout(w);

    const ex = await listExercises();
    setExercises(ex);
    if (!exerciseId && ex.length) setExerciseId(ex[0].id);

    const s = await listWorkoutSets(workoutId);
    setSets(s);

    if (exerciseId) {
      const lastForEx = s.filter(x => x.exercise_id === exerciseId).slice(-1)[0];
      setSetNumber(String(lastForEx ? lastForEx.set_number + 1 : 1));
    }
  }

  useEffect(() => { refresh(); }, [workoutId]);

  useEffect(() => {
    (async () => {
      if (!exerciseId) return;
      const s = await listWorkoutSets(workoutId);
      const lastForEx = s.filter(x => x.exercise_id === exerciseId).slice(-1)[0];
      setSetNumber(String(lastForEx ? lastForEx.set_number + 1 : 1));
    })();
  }, [exerciseId]);

  async function addSet() {
    try {
      await addWorkoutSet(workoutId, { exerciseId, setNumber, reps, weight, rpe });
      setReps("");
      setWeight("");
      setRpe("");
      await refresh();
    } catch (e) {
      Alert.alert("Couldn’t log set", e?.message ?? "Unknown error");
    }
  }

  async function finish() {
    try {
      await finishWorkout(workoutId);
      await refresh();
      Alert.alert("Done", "Workout finished.");
    } catch (e) {
      Alert.alert("Error", e?.message ?? "Failed to finish workout.");
    }
  }

  if (!workout) {
    return (
      <View style={{ flex: 1, padding: 16, justifyContent: "center" }}>
        <Text style={{ color: colors.muted }}>Workout not found.</Text>
        <Button title="Back" onPress={nav.backToHome} style={{ marginTop: 12 }} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Pressable onPress={nav.backToHome} style={{ padding: 10 }}>
          <Text style={{ color: colors.primary, fontWeight: "800" }}>← Home</Text>
        </Pressable>
        <Pressable onPress={() => nav.push("workoutDetail", { workoutId })} style={{ padding: 10 }}>
          <Text style={{ color: colors.muted }}>Details</Text>
        </Pressable>
      </View>

      <Card style={{ gap: 6 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: "800" }}>
          {workout.title || "Workout"}
        </Text>
        <Text style={{ color: colors.muted }}>{fmt(workout.started_at)}</Text>
        {workout.notes ? <Text style={{ color: colors.muted, marginTop: 6 }}>{workout.notes}</Text> : null}
        {workout.ended_at ? <Text style={{ color: colors.muted, marginTop: 6 }}>Finished: {fmt(workout.ended_at)}</Text> : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>Log a set</Text>

        <View style={{ gap: 8 }}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Exercise</Text>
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
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label="Set #" value={String(setNumber)} onChangeText={setSetNumber} placeholder="1" keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Reps" value={String(reps)} onChangeText={setReps} placeholder="8" keyboardType="numeric" />
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label="Weight" value={String(weight)} onChangeText={setWeight} placeholder="135" keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="RPE (0–10)" value={String(rpe)} onChangeText={setRpe} placeholder="8.5" keyboardType="numeric" />
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button title="Add set" onPress={addSet} variant="success" style={{ flex: 1 }} disabled={isFinished} />
          <Button title="Finish" onPress={finish} variant="primary" style={{ flex: 1 }} disabled={isFinished} />
        </View>

        {isFinished ? <Text style={{ color: colors.muted, marginTop: 4 }}>Workout is finished (logging disabled).</Text> : null}
      </Card>

      <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>Sets</Text>
      <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 20 }}>
        {sets.length === 0 ? (
          <Text style={{ color: colors.muted }}>No sets logged yet.</Text>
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
