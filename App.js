import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView, StatusBar, View, Text, ActivityIndicator, Alert } from "react-native";
import { initDB, seedDefaults } from "./src/db";
import { colors } from "./src/theme";

import HomeScreen from "./src/screens/HomeScreen";
import WorkoutScreen from "./src/screens/WorkoutScreen";
import WorkoutDetailScreen from "./src/screens/WorkoutDetailScreen";
import ExercisesScreen from "./src/screens/ExercisesScreen";
import AnalyticsScreen from "./src/screens/AnalyticsScreen";

export default function App() {
  const [ready, setReady] = useState(false);

  // Simple navigation without extra deps
  const [route, setRoute] = useState({ name: "home", params: {} });

  const nav = useMemo(() => {
    return {
      push: (name, params = {}) => setRoute({ name, params }),
      replace: (name, params = {}) => setRoute({ name, params }),
      backToHome: () => setRoute({ name: "home", params: {} }),
    };
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await initDB();
        await seedDefaults();
        setReady(true);
      } catch (e) {
        console.error(e);
        Alert.alert("DB Error", e?.message ?? "Failed to initialize database.");
      }
    })();
  }, []);

  if (!ready) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <StatusBar barStyle="light-content" />
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator />
          <Text style={{ color: colors.muted, marginTop: 12 }}>Setting up local database…</Text>
        </View>
      </SafeAreaView>
    );
  }

  let Screen = null;
  if (route.name === "home") Screen = <HomeScreen nav={nav} />;
  if (route.name === "workout") Screen = <WorkoutScreen nav={nav} workoutId={route.params.workoutId} />;
  if (route.name === "workoutDetail") Screen = <WorkoutDetailScreen nav={nav} workoutId={route.params.workoutId} />;
  if (route.name === "exercises") Screen = <ExercisesScreen nav={nav} />;
  if (route.name === "analytics") Screen = <AnalyticsScreen nav={nav} />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar barStyle="light-content" />
      {Screen}
    </SafeAreaView>
  );
}
