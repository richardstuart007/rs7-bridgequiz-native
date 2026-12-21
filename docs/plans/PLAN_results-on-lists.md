# PLAN_results-on-lists — rs7-bridgequiz-native

## Title
Show the saved quiz results on the Subjects and References pages

## Plan

Page names: **Subjects page** = the first screen (`src/app/index.tsx`); **References page** = one
subject's quizzes (`src/app/subject/[sb_sbid].tsx`).

Agreed layout, the same on both pages (name on its own line; score on the line below, at the right):

```
Subjects page
│ Lebensohl                          │
│ 5 quizzes · 25 questions  18/22 82%│

References page (Lebensohl)
│ Part 1                             │
│ 34 questions              28/34 82%│
│ Part 3                             │
│ 12 questions                       │   <- never played: no score
```

Agreed rules:
- Score = number correct / number answered, then the percentage of those answered; no brackets.
- A subject's score adds up the saved results of all its references.
- Green / amber / red as now (existing `scoreColor` bands, no new values).
- No dates, no "answered" text, and "2/5 done" is removed.
- What is saved on the phone does not change, so existing results show straight away.

Steps:
- [x] 1. `src/components/ListRow.tsx`: show the result after the detail text, at the right-hand end
      of the detail line (now: before it). The white badge behind the score stays.
- [x] 2. `src/quizData.ts`: new `resultBadge(correctCount, answeredCount)` gives the score text
      ("28/34 82%") and its colour, or nothing when none are answered. It replaces `rowResult` in
      the References page, so both pages share one function.
- [x] 3. `src/quizData.ts`: new `subjectResult(subject, results)` adds up the saved results of the
      subject's references and returns their badge, or nothing when none are played.
- [x] 4. `src/quizData.ts`: `subjectDetail` drops "2/5 done" and its `results` parameter.
- [x] 5. `src/app/index.tsx`: subject rows pass `subjectResult` to `ListRow`.
- [x] 6. `src/app/subject/[sb_sbid].tsx`: reference rows use `resultBadge`; `rowResult` removed.
- [x] 7. Test build only: the top bar on every page is dark red `#8B1E1E` (new constant
      `APP_BAR_TEST_COLOR`; none existed for this) and reads "rs7 Bridge Quiz (test)". The Play and
      GitHub builds keep the green bar and plain name. `src/constants.ts`, `src/app/_layout.tsx`,
      `src/components/AppBar.tsx`.
- [x] 8. Update the headers (description, change history) of the files changed, and
      `.claude/CLAUDE.md` (last result per quiz; test build).
- [x] 9. `npx tsc --noEmit` passes. **Prettier not run:** it is not installed in this project.
- [x] 10. `src/constants.ts`: `TEST_BUILD` is also true when running locally (`__DEV__`), so local
      always has the red bar and "(test)". Side effect, agreed: no update banner locally.
- [x] 11. `src/quizResultStore.ts`: on web, save results in the browser's localStorage (key
      `rs7_bq_results`), as there is no file storage there and every answer gave an error. Phones
      still use the file.
- [x] 12. `package.json`: remove the unused scripts `start`, `android`, `build:android` and
      `submit:android`. Kept (user, 2026-12-21): `web`, `build:android:test`, `build:android:store`,
      `release:android` (GitHub releases not dropped) and the iOS scripts (Apple will come).

## Changes
### src/components/ListRow.tsx
- The result badge follows the detail text, at the right-hand end of the line (was before it).
### src/quizData.ts
- `resultBadge` (score text and colour, shared by both pages) and `subjectResult` (a subject's
  saved results added up) added; `subjectDetail` has no "2/5 done" and no `results` parameter.
### src/app/index.tsx
- Subject rows show the subject's score so far.
### src/app/subject/[sb_sbid].tsx
- Reference rows use `resultBadge` ("28/34 82%", no brackets); local `rowResult` removed.
### src/constants.ts, src/components/AppBar.tsx, src/app/_layout.tsx
- Test build only: top bar dark red (`APP_BAR_TEST_COLOR`), name "rs7 Bridge Quiz (test)".
### .claude/CLAUDE.md
- Results-on-lists and test-build notes updated.
### src/constants.ts
- `TEST_BUILD` is also true when running locally from the PC.
### src/quizResultStore.ts
- On web, results are read from and written to localStorage; phones unchanged.
### package.json
- Scripts `start`, `android`, `build:android` and `submit:android` removed (unused). Nothing else
  called them: `scripts/releaseAndroid.mjs` runs EAS itself, and the project notes don't name them.

## Testing
- [ ] In the browser: answer a question, no "Quiz result not saved" error; refresh the page and the
      score is still there
- [ ] On the phone (next test build): scores are still there after closing and reopening the app
- [ ] Run locally in a new terminal with no flag set: the top bar is dark red and reads "(test)"
- [ ] Subjects page: a subject with a played reference shows its score at the right of the
      questions line, e.g. "18/22 82%", and no "2/5 done"
- [ ] Subjects page: the score equals that subject's reference scores added together
- [ ] References page: each played reference shows its score at the right of the questions line,
      without brackets; one never played shows no score
- [ ] Answer a question, go back: the score has changed on both pages
- [ ] Scores are green from 80%, amber from 50%, red below 50%
- [ ] Next test build: the top bar is dark red and reads "rs7 Bridge Quiz (test)" on every page
- [ ] Next Play build: the top bar is still green and reads "rs7 Bridge Quiz"
- [ ] npm run web, npm run build:android:test and npm run build:android:store still start as before
