import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, Alert } from "react-native";
import { colors } from "../theme";
import Card from "../components/Card";
import Button from "../components/Button";
import Field from "../components/Field";
import { addExercise, deleteExercise, listExercises } from "../db";

export default function ExercisesScreen({ nav }) {
  const [name, setName] = useState("");
  const [group, setGroup] = useState("");
  const [exercises, setExercises] = useState([]);

  async function refresh() {
    const ex = await listExercises();
    setExercises(ex);
  }

  useEffect(() => { refresh(); }, []);

  async function create() {
    try {
      await addExercise(name, group || null);
      setName("");
      setGroup("");
      refresh();
    } catch (e) {
      Alert.alert("Error", e?.message ?? "Failed to add exercise.");
    }
  }

  async function remove(id) {
    try {
      await deleteExercise(id);
      refresh();
    } catch (e) {
      Alert.alert(
        "Can’t delete",
        e?.message ?? "This exercise may be used in a workout. Delete sets/workouts first, or keep it."
      );
    }
  }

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

      <Card style={{ gap: 12 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>Add exercise</Text>
        <Field label="Name" value={name} onChangeText={setName} placeholder="Lat Pulldown" />
        <Field label="Muscle group (optional)" value={group} onChangeText={setGroup} placeholder="Back" />
        <Button title="Add" onPress={create} variant="success" />
      </Card>

      <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>Exercises</Text>
      <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 20 }}>
        {exercises.length === 0 ? (
          <Text style={{ color: colors.muted }}>No exercises yet.</Text>
        ) : (
          exercises.map((e) => (
            <Card key={e.id} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ color: colors.text, fontWeight: "800" }}>{e.name}</Text>
                {e.muscle_group ? <Text style={{ color: colors.muted }}>{e.muscle_group}</Text> : null}
              </View>
              <Pressable onPress={() => remove(e.id)} style={{ padding: 10 }}>
                <Text style={{ color: colors.danger, fontWeight: "800" }}>Delete</Text>
              </Pressable>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}
