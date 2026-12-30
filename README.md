# Meal Planner (Jídelníček)

[![Playwright tests](https://github.com/Veronika181/jidelnicek/actions/workflows/tests.yml/badge.svg)](https://github.com/Veronika181/jidelnicek/actions/workflows/tests.yml)

A weekly meal planner that works on phones and computers, can be installed like an app and runs offline. Vanilla JavaScript, no framework, no backend. The user interface is in Czech.

**[Live demo](https://veronika181.github.io/jidelnicek/)**

## What it does

- **Meal plan:** four built-in weeks with grams, calories and macros, plus a generator that builds a new week from the recipes. Small extras (coffee with milk, a spoon of oil) are logged with one tap. The plan can be paused for illness or holidays: paused days are not rated and a mostly skipped week is repeated.
- **Shopping list:** calculated from the plan for two people, grouped by department, with a price estimate, items you already have at home and discounts.
- **Progress:** weigh-ins, measurements, charts of weight, eating and movement, and a PDF report. After about four weeks it compares the calorie estimate with real weight change and suggests a new target. A checklist guides the preparation before the first week.
- **Workouts:** two gym plans, five home workouts, six timed treadmill walks and a walk-to-run plan, all with a step-by-step guide. Personal records are tracked automatically and a lighter week is suggested after six weeks in a row.
- **Learning:** 40 one-minute lessons with quiz and read-aloud, plus a study course for the Czech nutrition adviser qualification (12 topics, 132 questions, mock exam, practice client calculations), a muscle map showing what was trained this week, and a 16-week exam plan: 18 written criteria, a timed 75-question mock test, 32 oral questions, 10 worked client cases and spaced repetition. Study notes can be played aloud and there is a timed oral mock exam.
- **Weekly meat prep:** what to season, vacuum and freeze for the whole week, sous-vide times and an evening reminder of which bag to thaw.
- **Print:** the week with recipes and separate portions for two people.
- **Recipes:** portions for one or two people, for one or two days. Leftover ingredients can be matched to recipes, and a missed cooking day can be replaced by a meal ready in 10 minutes with the same calories.

## Privacy

There is no account and no server. Everything you enter stays in your browser, and in Chrome or Edge also in a file you choose yourself.

## Tests

Playwright + TypeScript, run in GitHub Actions on every push in Chromium (desktop, Pixel 7), Firefox and WebKit (desktop Safari, iPhone 14).

| Area | What is checked |
|---|---|
| Data | every ingredient exists, each day has 5 meals and a sensible calorie total, no duplicates |
| Meal plan | calorie target, checking off meals, water, generating a new week, data kept after reload |
| Shopping list | checking items, "at home" items, discounts and their expiry, importing a weekly deals file, HTML in user input shown as text |
| Progress | saving a weigh-in, weekly change chart |
| Calorie target | pace matches the 1,400 kcal floor, target suggested from real weigh-ins and logged meals, undo, weekly walking goal |
| Pause | skipped weeks shift the plan, paused days left out of statistics, streaks and shopping, merging between devices |
| Data safety | merging data from phone and computer: nothing lost or doubled, deleted entries stay deleted, re-entered ones stay, broken files rejected, undo |
| Voice input | Czech sentences turned into foods and grams (inflection, number words, units), microphone errors, consent before first use |
| Report, photos, gym | numbers in the printed report, photos resized and kept on the device only, workout log, walks, gym and walk days |
| Home and treadmill workouts | every exercise has instructions, workouts saved under their name, timer survives closing the app, unfinished walks not counted |
| Reliability | two open windows do not overwrite each other, the app loads offline |
| Accessibility | WCAG A/AA checks with axe on every tab, contrast in all colour themes, no horizontal overflow |

Tests use a fixed date and made-up data. Any JavaScript error in the page fails the test.

## Run it locally

```
npm ci
npm start                          # http://localhost:4174
npx playwright install chromium firefox webkit
npm test
```

Foods and weekly plans are in `data.js`, more recipes in `recepty.js` and `recepty2.js`, sous-vide recipes with temperatures and times in `sousvide.js`, air-fryer recipes and times in `friteza.js`, direct Rohlik.cz product links in `rohlik.js`, reading Apple Health text from an iPhone Shortcut and meal estimates in `hodinky.js`, weekend treat meals in `svatek.js`. Nutrition values are approximate averages per 100 g.

Built with the help of an AI assistant (Claude).
