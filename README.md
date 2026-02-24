# Workout Tracker (Local-Only, SQLite)

A simple mobile workout tracker built with **Expo + React Native**.
All data is stored **locally** on-device using **SQLite** (no backend).

## Features
- Create exercises
- Start workout
- Log sets (weight/reps/RPE)
- View workout history + workout details
- Finish workout
- Analytics:
  - Weekly volume chart (all lifts)
  - PR tracking per exercise (Estimated 1RM + heaviest set)
  - Charts for PR growth + working set weight + weekly top set weight

## Setup
1. Install Node.js (LTS) and VS Code
2. In this folder:

```bash
npm install
npx expo start
```

## Run on phone
- Install **Expo Go** on your phone
- Scan the QR code in the terminal/browser

## Reset database
Delete the app from the device/emulator and reinstall (SQLite is stored with app data).
