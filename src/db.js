import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabase("workouts.db");

function execSql(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.transaction((tx) => {
      tx.executeSql(
        sql,
        params,
        (_, result) => resolve(result),
        (_, error) => {
          reject(error);
          return true;
        }
      );
    });
  });
}

// Normalize ISO like "2026-02-23T12:34:56.789Z" -> "2026-02-23 12:34:56"
const DT = "datetime(replace(substr(created_at,1,19),'T',' '))";

/* =======================
   DB SETUP
   ======================= */

export async function initDB() {
  // Enable FK enforcement
  await execSql("PRAGMA foreign_keys = ON;");

  await execSql(`
    CREATE TABLE IF NOT EXISTS exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      muscle_group TEXT
    );
  `);

  await execSql(`
    CREATE TABLE IF NOT EXISTS workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      title TEXT,
      notes TEXT
    );
  `);

  await execSql(`
    CREATE TABLE IF NOT EXISTS workout_sets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_id INTEGER NOT NULL,
      exercise_id INTEGER NOT NULL,
      set_number INTEGER NOT NULL,
      reps INTEGER NOT NULL,
      weight REAL NOT NULL,
      rpe REAL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE,
      FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE RESTRICT
    );
  `);

  await execSql(`CREATE INDEX IF NOT EXISTS idx_sets_workout_id ON workout_sets(workout_id);`);
  await execSql(`CREATE INDEX IF NOT EXISTS idx_sets_exercise_id ON workout_sets(exercise_id);`);
  await execSql(`CREATE INDEX IF NOT EXISTS idx_sets_created_at ON workout_sets(created_at);`);
}

export async function seedDefaults() {
  const existing = await execSql("SELECT id FROM exercises LIMIT 1;");
  if (existing.rows.length > 0) return;

  const defaults = [
    ["Bench Press", "Chest"],
    ["Squat", "Legs"],
    ["Deadlift", "Back"],
    ["Overhead Press", "Shoulders"],
    ["Barbell Row", "Back"],
    ["Pull-up", "Back"],
    ["Incline DB Press", "Chest"],
  ];

  for (const [name, group] of defaults) {
    await execSql("INSERT OR IGNORE INTO exercises(name, muscle_group) VALUES (?, ?);", [name, group]);
  }
}

/* =======================
   CRUD
   ======================= */

export async function listExercises() {
  const r = await execSql("SELECT * FROM exercises ORDER BY name ASC;");
  return r.rows._array;
}

export async function addExercise(name, muscleGroup = null) {
  const trimmed = (name || "").trim();
  if (!trimmed) throw new Error("Exercise name required.");
  await execSql("INSERT INTO exercises(name, muscle_group) VALUES (?, ?);", [trimmed, muscleGroup]);
}

export async function deleteExercise(exerciseId) {
  // RESTRICT if referenced by sets (we surface that error in UI)
  await execSql("DELETE FROM exercises WHERE id = ?;", [exerciseId]);
}

export async function createWorkout({ title = null, notes = null }) {
  const startedAt = new Date().toISOString();
  const r = await execSql("INSERT INTO workouts(started_at, title, notes) VALUES (?, ?, ?);", [
    startedAt,
    title,
    notes,
  ]);
  return r.insertId;
}

export async function finishWorkout(workoutId) {
  const endedAt = new Date().toISOString();
  await execSql("UPDATE workouts SET ended_at = ? WHERE id = ?;", [endedAt, workoutId]);
}

export async function listWorkouts() {
  const r = await execSql("SELECT * FROM workouts ORDER BY datetime(started_at) DESC;");
  return r.rows._array;
}

export async function getWorkout(workoutId) {
  const r = await execSql("SELECT * FROM workouts WHERE id = ? LIMIT 1;", [workoutId]);
  return r.rows._array[0] || null;
}

export async function listWorkoutSets(workoutId) {
  const r = await execSql(
    `
    SELECT ws.*, e.name AS exercise_name
    FROM workout_sets ws
    JOIN exercises e ON e.id = ws.exercise_id
    WHERE ws.workout_id = ?
    ORDER BY ${DT} ASC;
    `,
    [workoutId]
  );
  return r.rows._array;
}

export async function addWorkoutSet(workoutId, { exerciseId, setNumber, reps, weight, rpe }) {
  if (!workoutId) throw new Error("No active workout.");
  if (!exerciseId) throw new Error("Pick an exercise.");

  const sn = Number(setNumber);
  const rp = Number(reps);
  const wt = Number(weight);
  const rpev = rpe === "" || rpe === null || rpe === undefined ? null : Number(rpe);

  if (!Number.isFinite(sn) || sn <= 0) throw new Error("Set # must be >= 1.");
  if (!Number.isFinite(rp) || rp <= 0) throw new Error("Reps must be >= 1.");
  if (!Number.isFinite(wt) || wt < 0) throw new Error("Weight must be >= 0.");
  if (rpev !== null && (!Number.isFinite(rpev) || rpev < 0 || rpev > 10)) throw new Error("RPE must be 0–10.");

  const createdAt = new Date().toISOString();
  await execSql(
    `
    INSERT INTO workout_sets(workout_id, exercise_id, set_number, reps, weight, rpe, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?);
    `,
    [workoutId, exerciseId, sn, rp, wt, rpev, createdAt]
  );
}

export async function deleteWorkout(workoutId) {
  await execSql("DELETE FROM workouts WHERE id = ?;", [workoutId]);
}

/* =======================
   ANALYTICS
   ======================= */

// Estimated 1RM (Epley): 1RM = weight * (1 + reps/30)
const E1RM = "(weight * (1.0 + (reps / 30.0)))";

export async function getWeeklyVolume({ weeks = 16 } = {}) {
  const r = await execSql(
    `
    SELECT
      strftime('%Y-%W', ${DT}) AS year_week,
      SUM(weight * reps) AS volume
    FROM workout_sets
    GROUP BY year_week
    ORDER BY year_week ASC;
    `
  );

  const rows = r.rows._array.map((x) => ({
    key: x.year_week,
    volume: Number(x.volume || 0),
  }));

  return rows.slice(Math.max(0, rows.length - weeks));
}

export async function getExercisePRStats(exerciseId) {
  const r = await execSql(
    `
    SELECT
      MAX(weight) AS max_weight,
      MAX(${E1RM}) AS max_e1rm
    FROM workout_sets
    WHERE exercise_id = ?;
    `,
    [exerciseId]
  );

  const row = r.rows._array[0] || {};
  return {
    maxWeight: Number(row.max_weight || 0),
    maxE1RM: Number(row.max_e1rm || 0),
  };
}

export async function getExerciseWeeklyBestE1RM(exerciseId, { weeks = 24 } = {}) {
  const r = await execSql(
    `
    SELECT
      strftime('%Y-%W', ${DT}) AS year_week,
      MAX(${E1RM}) AS best_e1rm
    FROM workout_sets
    WHERE exercise_id = ?
    GROUP BY year_week
    ORDER BY year_week ASC;
    `,
    [exerciseId]
  );

  const rows = r.rows._array.map((x) => ({
    key: x.year_week,
    best: Number(x.best_e1rm || 0),
  }));

  const sliced = rows.slice(Math.max(0, rows.length - weeks));

  // Cumulative max => PR growth curve
  let running = 0;
  return sliced.map((x) => {
    running = Math.max(running, x.best);
    return { key: x.key, value: running };
  });
}

export async function getExerciseWeeklyWorkingWeight(exerciseId, { weeks = 24, repMin = 5, repMax = 12 } = {}) {
  const r = await execSql(
    `
    SELECT
      strftime('%Y-%W', ${DT}) AS year_week,
      AVG(weight) AS avg_weight
    FROM workout_sets
    WHERE exercise_id = ?
      AND reps BETWEEN ? AND ?
    GROUP BY year_week
    ORDER BY year_week ASC;
    `,
    [exerciseId, repMin, repMax]
  );

  let rows = r.rows._array.map((x) => ({
    key: x.year_week,
    value: Number(x.avg_weight || 0),
  }));

  // fallback: if no "working range" sets exist yet, use all sets
  if (rows.length === 0) {
    const r2 = await execSql(
      `
      SELECT
        strftime('%Y-%W', ${DT}) AS year_week,
        AVG(weight) AS avg_weight
      FROM workout_sets
      WHERE exercise_id = ?
      GROUP BY year_week
      ORDER BY year_week ASC;
      `,
      [exerciseId]
    );
    rows = r2.rows._array.map((x) => ({
      key: x.year_week,
      value: Number(x.avg_weight || 0),
    }));
  }

  return rows.slice(Math.max(0, rows.length - weeks));
}

export async function getExerciseWeeklyTopSetWeight(exerciseId, { weeks = 24 } = {}) {
  const r = await execSql(
    `
    SELECT
      strftime('%Y-%W', ${DT}) AS year_week,
      MAX(weight) AS top_weight
    FROM workout_sets
    WHERE exercise_id = ?
    GROUP BY year_week
    ORDER BY year_week ASC;
    `,
    [exerciseId]
  );

  const rows = r.rows._array.map((x) => ({
    key: x.year_week,
    value: Number(x.top_weight || 0),
  }));

  return rows.slice(Math.max(0, rows.length - weeks));
}
