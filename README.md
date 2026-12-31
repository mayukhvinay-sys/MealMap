# MealMap

MealMap helps you plan what to eat around what you already have. Keep a virtual pantry, watch expiry dates, build a weekly meal plan, and turn the plan into a grocery list that stays within budget.

## Current app

The React web dashboard includes a weekly meal calendar, pantry search and item entry, expiry indicators, grocery list check-offs, estimated grocery spend, food-saving progress, and pantry-friendly meal suggestions. The dashboard currently uses sample data held in the browser session; it is a front-end prototype.

## Run locally

```sh
cd frontend
npm install
npm start
```

The existing Express/MongoDB API in `backend` supports the original recipe and account prototype. The planned product stack is React Native, FastAPI, PostgreSQL, OR-Tools, and recommendation algorithms; those services are not implemented in this repository yet.

## Build an Android APK

The React app is wrapped with Capacitor. Install Node.js 22+, Android Studio, Android SDK Platform 36, and JDK 21. From a terminal in `frontend`, run:

```sh
npm install
npm run android:init   # only needed the first time
npm run android:apk
```

The shareable debug APK is created at `frontend/android/app/build/outputs/apk/debug/app-debug.apk`. You can send it directly to Android users for testing; their device may ask them to allow installation from that file source. A Play Store or production release needs a separate release signing key.
