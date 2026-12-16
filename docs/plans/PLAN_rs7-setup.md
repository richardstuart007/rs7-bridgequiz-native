# PLAN_rs7-setup — rs7-bridgequiz-native

## Title
rs7 setup: make this folder the new rs7 Bridge Quiz app (new repo, EAS project, signing key, rs7 identity everywhere)

## Plan
- [x] 3) Git and GitHub — gh auth status; gh repo view (skip create if it exists); git init -b main; gh repo create richardstuart007/rs7-bridgequiz-native --public --source . --remote origin; git remote -v. Nothing committed until step 9.
- [x] 4a) Read-only audit: table of every non-rs7 name/package/repo/URL/path/EAS link/project reference in code, config, docs/store, .claude/CLAUDE.md — each marked change / decide. STOP if any "decide" items.
- [x] 4b) Change all to the rs7 identity: package.json, app.json (remove old projectId), src/constants.ts, scripts/releaseAndroid.mjs, app texts, comments, docs/store, .claude/CLAUDE.md rewritten (incl. no-build-script note and new Outstanding items). User 2026-12-17: remove every code comment referencing bridgeschool; give a Claude note for the rs7-dashboard changes.
- [x] 4c) "lint": "expo lint" script — user decided 2026-12-17: remove.
- [x] 4d) Check the update check fails quietly on 404 from the latest-release call — it does (no fix needed).
- [x] 4e) Update to the latest packages (user request) — latest stable Expo SDK is 58 (already used); bring every package to the newest SDK-58 version. TypeScript stays at the version Expo pins (user decided 2026-12-17). User runs:
  npx expo install expo@latest
  npx expo install --fix
- [x] 4f) STOP — user runs:
  npx eas-cli@latest init --non-interactive --force
  Then check app.json has the new projectId; record it in .claude/CLAUDE.md.
- [x] 4g) npx tsc --noEmit passes (passed after #reinstall; re-run after 4e/4f).
- [x] 5) .vscode/settings.json — add workbench.colorCustomizations (#4d7c0f title/activity bar).
- [x] 6) .gitignore — keep project-specific Expo/native patterns, add credentials.json and credentials/, drop globally-covered lines, .env* backstop header at the top. Check AGENTS.md is not staged.
- [x] 7) #reinstall (no build step; tsc is the gate) — done ahead of 4e-4g, since tsc and eas init need node_modules. Then STOP — give the PowerShell for a preview build from the new EAS project.
- [ ] 8) STOP — user tests on the phone: installs/opens with rs7 Bridge Quiz texts; subjects, questions, hands, bidding display and score correctly; no update banner or error. (Preview APK built and installed by the user; result not reported before #commit — see Testing.)
- [x] 9) Secrets check (git status --short) — report, wait for the user's #commit. Then git log --oneline -3 and git status -sb.

## Changes
### Git / GitHub (step 3)
- gh logged in as richardstuart007; repo did not exist. git init -b main; created public repo
  richardstuart007/rs7-bridgequiz-native with origin https://github.com/richardstuart007/rs7-bridgequiz-native.git.
  Nothing committed.

### Audit (step 4a)
- Done 2026-12-17; decide items: lint script (→ remove), TypeScript version (→ Expo's pinned version).
- Update check on a 404: appVersion.ts latestReleaseVersion returns null when !response.ok (no log,
  no throw); index.tsx shows the banner only when a version is returned → quiet, no fix needed.
- Latest Expo SDK is 58 (expo@latest 58.1.4; 59 is only "next"), which this project already uses.

### package.json
- name → rs7-bridgequiz-native, version → 1.0.0; "lint": "expo lint" removed (ESLint not used in rs7).

### app.json
- name "rs7 Bridge Quiz", slug rs7-bridgequiz-native, scheme rs7bridgequiznative, version 1.0.0,
  android.package / ios.bundleIdentifier com.richardstuart007.rs7bridgequiznative; old
  extra.eas.projectId removed (eas init adds the new one).

### src/constants.ts
- ANDROID_APK_URL → rs7 repo + rs7BridgeQuiz.apk; GITHUB_LATEST_RELEASE_URL → rs7 repo;
  bridgeschool reference removed from the RFID_ORDER comment.

### scripts/releaseAndroid.mjs
- REPO, ASSET_NAME, header comments (rs7-dashboard), expo.dev build link, console messages,
  release title "rs7 Bridge Quiz vX", temp folder prefix → rs7.

### src/app/_layout.tsx, src/app/index.tsx, src/app/update.tsx
- Screen titles, version footer and update steps → "rs7 Bridge Quiz" / rs7BridgeQuiz.apk;
  bridgeschool comment removed.

### src/components/QuizBidding.tsx, QuizHands.tsx, ReferenceRow.tsx, SuitSymbol.tsx, src/quizData.ts, src/types.ts
- Comments referencing next-bridgeschool / bridgeschool-native removed or reworded ("the web quiz",
  "table tqq_questions").

### docs/store/go-live-checklist.md, play-listing.md, privacy-policy.md
- Rewritten for rs7 Bridge Quiz: new name/package, rs7-dashboard, rs7 build path; old app's Play
  ticks reset (only the developer account stays done); dead PLAN_app-stores link removed.

### .claude/CLAUDE.md
- Rewritten for rs7 Bridge Quiz: identity, rs7 paths, no-build-script note, Prettier + tsc only,
  user runs scripts, new Outstanding items (incl. rs7-dashboard note). EAS project ID pending.

### .vscode/settings.json
- Added workbench.colorCustomizations (#4d7c0f title bar / activity bar).

### .gitignore
- .env* backstop header at the top; kept Expo/native patterns; added credentials.json and
  credentials/; dropped node_modules/, .DS_Store, npm/yarn logs, *.tsbuildinfo, .env*.local (covered
  globally / by .env*) and the stray "example" line. AGENTS.md confirmed ignored (global file).

### #reinstall (step 7)
- Nothing to delete (fresh folder). npm install --legacy-peer-deps: 610 packages, new
  package-lock.json (3 moderate audit warnings, not acted on). No shared package. npx tsc --noEmit
  passed. npm run build skipped (no build script).

### Package update + EAS project (steps 4e-4g)
- User ran expo install expo@latest and expo install --fix: expo ^58.1.4, expo-router ~58.1.1,
  react/react-dom 19.3.0, react-native 0.88.2, safe-area-context ~5.11.1, screens ~4.31.0,
  worklets 0.13.3; TypeScript stays ~6.0.3.
- User ran eas init: app.json extra.eas.projectId = 9c65b138-363f-4c2d-a4c6-ce875e31534f, recorded
  in .claude/CLAUDE.md. npx tsc --noEmit passes.

### Preview build (step 7)
- User ran npx eas-cli@latest build --profile preview --platform android (new keystore generated
  in the EAS cloud) and installed the APK from the QR link.

### Secrets check / commit (step 9)
- git add -A --dry-run: 41 files, no keystore/.jks/.p12/.p8/.key/.pem, no credentials, no .env*,
  no AGENTS.md, no node_modules. .npmrc holds only save-exact/legacy-peer-deps. tsc passed;
  no build script. package.json patch bump 1.0.0 → 1.0.1 (app.json expo.version stays 1.0.0).

## Testing
- [ ] rs7 Bridge Quiz installs and opens; launcher name, home title and footer "rs7 Bridge Quiz v1.0.0"
- [ ] Quiz list shows every quiz (Lebensohl as 5 parts); questions, hands and bidding display correctly
- [ ] Answering shows right/wrong + correct answer; the final score is correct
- [ ] No update banner and no error (the rs7 repo has no release yet)
- [ ] After npm run release:android: the fixed link .../releases/latest/download/rs7BridgeQuiz.apk downloads
