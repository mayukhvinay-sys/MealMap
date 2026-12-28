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
