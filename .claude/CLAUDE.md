# rs7-bridgequiz-native — project instructions (rs7 Bridge Quiz)

## What this project is

**rs7 Bridge Quiz** — a native mobile app (Expo / React Native, TypeScript; Android now, iOS
later): the quiz section of rs7-bridgeschool (`C:\claude\rs7\rs7-bridgeschool`, Next.js), with
no database. A new app identity set up 2026-12-17: new repo, new EAS project, new signing key,
new store listings — nothing from any earlier app identity is kept.

Each question is shown, and as soon as it is answered the app shows whether the answer was
right, the correct answer and the help text. Results are **never stored**: the score lives in
memory for the current quiz only.

Out of scope: videos (not at this stage), login, users, sessions, history, any writes. The app
has **no database**, holds **no credentials**, and does **no DB access**.

Related rs7 projects: rs7-bridgeschool (`C:\claude\rs7\rs7-bridgeschool`, its `/owner` route
exports quiz.json), rs7-bridgeschool-native, rs7-dashboard (download card, privacy policy page).

## rs7 identity

- GitHub repo: richardstuart007/rs7-bridgequiz-native (public, created 2026-12-17)
- package.json name: rs7-bridgequiz-native
- app.json: name "rs7 Bridge Quiz", slug rs7-bridgequiz-native, scheme rs7bridgequiznative,
  android.package and ios.bundleIdentifier com.richardstuart007.rs7bridgequiznative,
  owner richardstuart007-team
- EAS project: richardstuart007-team/rs7-bridgequiz-native, ID
  `9c65b138-363f-4c2d-a4c6-ce875e31534f` (created by `eas init` 2026-12-17, in app.json
  `extra.eas.projectId`), with its own signing key
- Release APK: rs7BridgeQuiz.apk on the repo's GitHub releases —
  https://github.com/richardstuart007/rs7-bridgequiz-native/releases/latest/download/rs7BridgeQuiz.apk
- In-app and release texts: "rs7 Bridge Quiz"
- Build files: `C:\claude\builds\rs7-bridgequiz-native`

## Source data (lives in rs7-bridgeschool's Postgres DB — read-only reference)

- **Subjects** — `tsb_subject`: `sb_sbid`, `sb_owner`, `sb_subject`, `sb_title`, `sb_level`.
- **Videos** — `trf_reference`: `rf_rfid`, `rf_sbid`, `rf_desc`.
- **Questions** — `tqq_questions`: `qq_qqid`, `qq_sbid`, `qq_rfid`, `qq_seq`, `qq_detail`
  (question text), `qq_ans` (answers — **`qq_ans[0]` is always the correct one**), `qq_rounds`
  (bidding, rows of N/E/S/W), `qq_north`/`qq_east`/`qq_south`/`qq_west` (hands, one string per
  suit S/H/D/C; `'n'`/`'N'` = empty), `qq_help` (help text, often empty). `qq_points` is not
  used — scoring is simple "x out of y correct".
- Bid codes are parsed as the web quiz does: `P` = Pass, `X`, `?`, `' '`/`n`/`N` = blank,
  `xN` = no-trump.

## Architecture

- Expo / React Native, TypeScript, Expo Router.
- **Data delivery: static, bundled in the app** — `src/data/quiz.json`, imported as a data file.
  Works offline from install. Changing questions = new app release.
- **Producing the JSON:** rs7-bridgeschool's `/owner` route — the owner selects which subjects
  to export and it writes the export file. The user copies it into `src/data/quiz.json` here
  (or asks Claude to — reading the other project and writing here is within project isolation).
  Then bump `expo.version` and release.
- **JSON contract v2:** `{ exported_at, subjects: [sb_sbid, sb_owner, sb_subject, sb_title,
  sb_level], references: [rf_rfid, rf_sbid, rf_desc], questions: [qq_qqid, qq_sbid, qq_rfid,
  qq_seq, qq_detail, qq_ans, qq_rounds, qq_north, qq_east, qq_south, qq_west, qq_help] }`;
  `npx tsc --noEmit` fails on a file not matching it. Questions sorted `qq_sbid, qq_seq`, values
  exactly as stored, DB column names kept exactly (no aliases).
- **Update banner (GitHub APK only):** on Android the home screen reads the repo's latest GitHub
  release; a newer version shows a banner to the Update screen. Any failure (offline, 404 when
  there is no release yet) means no banner and no error. Store builds (`STORE_BUILD`, eas.json
  `production` profile sets `EXPO_PUBLIC_DISTRIBUTION='store'`) skip the check entirely — they
  make no network call.
- eas.json profiles: `preview` (APK, GitHub release) and `production` (AAB, stores) + `submit`.

## Workspace rule exceptions for this project

The global `~/.claude/CLAUDE.md` assumes Next.js and a shared package. **This project is
neither** — no Next.js, no rs7-shared, no database, no .env files, no Vercel.

- Does **not** apply: Next.js-specific rules (router hooks, `'use client'`/`'use server'`,
  App Router), shared-package rules (component lists, `table_*` functions, `write_Logging`,
  shared components, Versions tab), DB/SQL rules.
- **Still applies** — all general rules: plan before code (`#plan`/`#code`), explicit choices,
  naming matches the DD source, function headers, inline comment format, one constants file,
  `function` declarations, `await` not `.then()`, no calculation in JSX, ES `import` only
  (never `require()`), reusable components, approval before installs.
- **Checks: Prettier and `npx tsc --noEmit`.** ESLint is not used in rs7 (no `lint` script).
- **No build script (Expo):** wherever `#reinstall` or `#commit` would run `npm run build`,
  skip it — `npx tsc --noEmit` is the gate. The EAS build is the real build.
- Package installs need approval — use the `safe-install` skill. Prefer `npx expo install` for
  Expo packages; `npx expo install --fix` aligns versions with the Expo SDK (TypeScript stays at
  the version Expo pins, decided 2026-12-17).
- **The user runs scripts (npm, EAS, release) themselves** — Claude gives the PowerShell, each
  command on its own line. Claude may run git and gh.
- Error logging: `console.error` with the `'Consequence: ' + message` format.

## Decisions

- **Quiz only** — no videos at this stage.
- **One quiz per video (`qq_rfid`)**, so Lebensohl's 5 parts are separate quizzes. List order
  `RFID_ORDER`, names `rf_desc`.
- **Question order is never shuffled** — order matters. Sort column (`qq_seq` vs `qq_qqid`) —
  user reviewing; the JSON carries both.
- **Answer options are always shuffled** for display; correctness is tracked by original index 0.
- **Max questions per quiz = 50** (`QUIZ_MAXQUESTIONS`).
- **Scoring:** simple "7 out of 10".
- **Feedback per question:** right/wrong + correct answer + `qq_help` immediately after answering.
- **Results not stored** anywhere.
- Play store listing name stays "RS7 Bridge Quiz" (capitals), though the app itself says
  "rs7 Bridge Quiz" (user, 2026-12-18) — don't suggest changing it again.
- Release routine: bump app.json `expo.version` → `#commit` → user runs
  `npm run release:android`.

## Outstanding items

- Google Play (com.richardstuart007.rs7bridgequiznative), from docs/store. Store builds use the
  `production` profile (`npm run build:android:store`); the .aab is uploaded by hand in Play
  Console (internal → closed → production).
  - Done 2026-12-17: app "rs7 Bridge Quiz" created (Free, App); internal testing release
    4 (1.0.0) rolled out to the "Me" list (2 testers). Testers see a temporary name until the
    listing is complete and reviewed. AAB saved in `C:\claude\builds\rs7-bridgequiz-native`.
    Play Console app: https://play.google.com/console/u/0/developers/6489232578702396229/app/4973408710253164829
    (internal testers tab: .../tracks/internal-testing?tab=testers). Store page (testers only
    until production): https://play.google.com/store/apps/details?id=com.richardstuart007.rs7bridgequiznative
  - 2026-12-17: richardstuart007@gmail.com joined the internal test; after propagation the
    app installed from the Play Store and works on the user's phone.
  - Next: main store listing; app content (privacy policy URL waits on rs7-dashboard);
    graphics; closed test with 12+ testers for 14 days; apply for production.
  - The old Bridge Quiz Play app (com.richardstuart007.bridgequiz, internal-test only) was
    deleted 2026-12-17 (Advanced settings › App availability › Delete app; needs the developer
    registration-fee transaction ID from pay.google.com › Activity). Recoverable for 7 days,
    then permanent; its package name stays reserved and can't be reused.
- Apple: public App Store or TestFlight only — to decide.
- Real app icon (still Expo's placeholder) before production.
- Privacy policy to host on rs7-dashboard.
- Done 2026-12-17: first GitHub release v1.0.0 (versionCode 3) with rs7BridgeQuiz.apk; the
  fixed download link answers 200.
- rs7-dashboard: add an "rs7 Bridge Quiz" Android download card (→ rs7BridgeQuiz.apk link) and
  the privacy policy page — done from a Claude session opened in rs7-dashboard (note handed to
  the user 2026-12-17).
- Shared green "panel" style repeated in QuizBidding/QuizHands/QuizChoices — candidate for a
  shared component (not agreed).
