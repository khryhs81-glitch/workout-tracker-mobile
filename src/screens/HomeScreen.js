import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, Alert } from "react-native";
import { colors } from "../theme";
import Card from "../components/Card";
import Button from "../components/Button";
import Field from "../components/Field";
import { createWorkout, listWorkouts, deleteWorkout } from "../db";

function fmt(ts) {
  try { return new Date(ts).toLocaleString(); } catch { return ts; }
}

export default function HomeScreen({ nav }) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [workouts, setWorkouts] = useState([]);

  async function refresh() {
    const ws = await listWorkouts();
    setWorkouts(ws);
  }

  useEffect(() => { refresh(); }, []);

  async function start() {
    try {
      const workoutId = await createWorkout({ title: title.trim() || null, notes: notes.trim() || null });
      setTitle("");
      setNotes("");
      await refresh();
      nav.push("workout", { workoutId });
    } catch (e) {
      Alert.alert("Error", e?.message ?? "Failed to start workout.");
    }
  }

  function confirmDelete(id) {
    Alert.alert("Delete workout?", "This will remove the workout and all sets.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteWorkout(id);
          refresh();
        },
      },
    ]);
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.text, fontSize: 22, fontWeight: "700" }}>Workout Tracker</Text>

        <View style={{ flexDirection: "row", gap: 6 }}>
          <Pressable onPress={() => nav.push("analytics")} style={{ padding: 10 }}>
            <Text style={{ color: colors.success, fontWeight: "800" }}>Analytics</Text>
          </Pressable>
          <Pressable onPress={() => nav.push("exercises")} style={{ padding: 10 }}>
            <Text style={{ color: colors.primary, fontWeight: "800" }}>Exercises</Text>
          </Pressable>
        </View>
      </View>

      <Card style={{ gap: 12 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "700" }}>Start a workout</Text>
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="Push Day / Pull / Legs..." />
        <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional notes" />
        <Button title="Start workout" onPress={start} variant="primary" />
      </Card>

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "700" }}>History</Text>
        <Pressable onPress={refresh} style={{ padding: 10 }}>
          <Text style={{ color: colors.muted }}>Refresh</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 20 }}>
        {workouts.length === 0 ? (
          <Text style={{ color: colors.muted }}>No workouts yet.</Text>
        ) : (
          workouts.map((w) => (
            <Card key={w.id} style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ color: colors.text, fontSize: 16, fontWeight: "700" }}>
                    {w.title || "Workout"}
                  </Text>
                  <Text style={{ color: colors.muted, marginTop: 2 }}>
                    {fmt(w.started_at)} {w.ended_at ? " • finished" : " • in progress"}
                  </Text>
                </View>

                <Pressable onPress={() => nav.push("workoutDetail", { workoutId: w.id })} style={{ padding: 10 }}>
                  <Text style={{ color: colors.primary, fontWeight: "700" }}>View</Text>
                </Pressable>
              </View>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <Button
                  title="Open"
                  onPress={() => nav.push("workout", { workoutId: w.id })}
                  variant="success"
                  style={{ flex: 1 }}
                />
                <Button
                  title="Delete"
                  onPress={() => confirmDelete(w.id)}
                  variant="danger"
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}
