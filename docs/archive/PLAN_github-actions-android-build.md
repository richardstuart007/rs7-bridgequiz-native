# PLAN_github-actions-android-build — rs7-bridgequiz-native

## Title
GitHub Actions Android build (copy of rs7-bridgeschool-native), profiles preview|test, drop Google Play for now

## Plan

Why (2026-12-22): Expo's free plan gives 15 Android builds a month, shared with
rs7-bridgeschool-native. `eas build --local` on a GitHub-hosted Linux runner doesn't use them,
and Actions is free for this public repo. It still signs with the key stored on Expo, so new APKs
install over existing ones.

Source copied (read only): rs7-bridgeschool-native `.github/workflows/android-build.yml`,
`scripts/releaseAndroid.mjs`, `docs/archive/PLAN_github-actions-android-build.md`. A copy with
only the names changed, plus the agreed profile difference below.

Decisions (agreed 2026-12-22):
- A. Manual "Run workflow" button only (workflow_dispatch). Inputs: purpose (test | release,
  default test) and profile (**preview | test**, default preview; this project has no
  `development` profile). A release must use preview. Timeout 60 minutes; one build at a time
  (concurrency group android-build). Permissions: contents: write.
- B. Test: delete the `test` release and tag, recreate them as a pre-release with
  --latest=false at the built commit, asset `rs7BridgeQuiz-test.apk`. Fixed test link:
  https://github.com/richardstuart007/rs7-bridgequiz-native/releases/download/test/rs7BridgeQuiz-test.apk
  The app's update check reads /releases/latest, which never returns a pre-release, so a test
  build shows no update banner.
- C. Release: GitHub release v<app.json expo.version> with `rs7BridgeQuiz.apk` (existing asset
  name and fixed link, unchanged), marked --latest.
- D. `npm run release:android` keeps its checks (gh logged in, tree clean and pushed, new tag,
  fixed-link check) and starts + watches the workflow instead of building on Expo's servers:
  gh workflow run android-build.yml --ref main -f purpose=release -f profile=preview; find the
  new run for HEAD (every 5 s, up to 12 times, createdAt compared to whole seconds); gh run watch
  --exit-status.
- E. No AAB / Google Play for now: the APK on GitHub is enough for friends. No production option
  in the workflow; eas.json `production` and `build:android:store` stay, unused.
- F. eas.json unchanged (`preview` builds an APK; `appVersionSource: "remote"` stays — local
  builds still bump Expo's stored versionCode).

Name changes from rs7-bridgeschool-native:

| rs7-bridgeschool-native | rs7-bridgequiz-native |
|---|---|
| rs7BridgeSchool.apk | rs7BridgeQuiz.apk |
| rs7BridgeSchool-test.apk | rs7BridgeQuiz-test.apk |
| tag test | tag test |
| "rs7 Bridge School …" titles | "rs7 Bridge Quiz …" |
| richardstuart007/rs7-bridgeschool-native | richardstuart007/rs7-bridgequiz-native |
| profile options preview / development | preview / test |

Steps:
- [x] 1. User creates a new Expo access token at https://expo.dev/settings/access-tokens (e.g.
      rs7-github-actions-quiz) and adds it as the repo secret EXPO_TOKEN (GitHub → this repo →
      Settings → Secrets and variables → Actions). Claude never sees or handles the token.
- [x] 2. Claude checks the secret exists (names only):
      gh secret list --repo richardstuart007/rs7-bridgequiz-native
- [x] 3. New .github/workflows/android-build.yml (decisions A–C): checkout, read expo.version
      with jq, refuse an existing release tag, Node 24 (npm cache), Java 17 (temurin),
      expo/expo-github-action@v8 (eas latest, npm, token EXPO_TOKEN), npm ci,
      eas build --local --platform android --profile <profile> --non-interactive --output
      rs7BridgeQuiz.apk, then publish per purpose
- [x] 4. scripts/releaseAndroid.mjs (decision D): remove runEasBuild / downloadApk /
      createRelease and the unused fs/os/path imports; add WORKFLOW, BRANCH,
      RUN_FIND_ATTEMPTS = 12, RUN_FIND_DELAY_MS = 5000, startWorkflow, findRun, watchRun, sleep;
      header updated with a change-history entry
- [x] 5. .claude/CLAUDE.md: Android release routine (releases and test builds on GitHub, fixed
      test link, Expo-server builds use the shared 15/month); eas.json profiles note; Google Play
      dropped for now (decision recorded, Play outstanding items parked)
- [x] 6. #commit (the workflow only exists on GitHub once pushed)
- [ ] 7. Test build: GitHub → Actions → Android build → Run workflow (purpose test, profile
      preview), or Claude runs it with the user's yes:
      gh workflow run android-build.yml --repo richardstuart007/rs7-bridgequiz-native -f purpose=test -f profile=preview
      APK from the fixed test link installs over the GitHub APK on the phone and runs

## Changes
### Steps 1–2 — Expo token
- User created a new Expo token and added it as the repo secret EXPO_TOKEN; gh secret list
  shows EXPO_TOKEN (2026-12-22). Claude never saw the token.

### .github/workflows/android-build.yml (new)
- Copy of rs7-bridgeschool-native's workflow with names changed (table above): manual
  workflow_dispatch; inputs purpose (test | release) and profile (preview | test); a release must
  be preview; timeout 60 min; concurrency group android-build; permissions contents: write
- Steps: checkout, read app.json version (jq), refuse an existing release tag, Node 24 (npm
  cache), Java 17 (temurin), expo/expo-github-action@v8 (eas latest, npm, EXPO_TOKEN), npm ci,
  eas build --local ... --output rs7BridgeQuiz.apk
- test: replaces pre-release `test` (tag recreated at the built commit) with
  rs7BridgeQuiz-test.apk, --prerelease --latest=false
- release: GitHub release v<version> with rs7BridgeQuiz.apk, --latest

### scripts/releaseAndroid.mjs
- Keeps the checks (gh login, clean + pushed tree, app.json version, new tag) and the fixed-link
  check; runEasBuild, downloadApk, createRelease and the fs/os/path imports they used removed
- New constants WORKFLOW, BRANCH, RUN_FIND_ATTEMPTS = 12, RUN_FIND_DELAY_MS = 5000 and functions
  startWorkflow (gh workflow run on main, purpose=release, profile=preview), findRun (run for HEAD
  created at or after the start, whole seconds), watchRun (gh run watch --exit-status), sleep;
  header steps rewritten and a change-history entry added

### .claude/CLAUDE.md (private, not committed)
- New Architecture note: Android builds on GitHub Actions (inputs, fixed test link, release,
  harmless warnings, "App not installed" fix)
- Release routine updated (GitHub test build, then npm run release:android starts the workflow)
- Decision: Google Play dropped for now; Play outstanding items and play-listing.md item marked
  parked, kept for reference

## Testing
- [ ] After #commit, GitHub → Actions shows "Android build" with a Run workflow button offering
      purpose (test / release) and profile (preview / test)
- [ ] Run workflow with purpose test, profile preview; it finishes green in about 21 minutes
      (warnings about Node 20, inotify watchers or the cache service are harmless)
- [ ] In the Build APK step's log, the Expo keystore is used and a versionCode is shown (one more
      than the last build)
- [ ] GitHub's Releases page: "test" is marked Pre-release with rs7BridgeQuiz-test.apk, and
      v1.1.0 is still Latest
- [ ] On the phone, the test link downloads the APK and it installs over the GitHub APK (if "App
      not installed": delete the download, download again, install from My Files → Downloads);
      the app opens with the green top bar, no update banner, and the quizzes work:
      https://github.com/richardstuart007/rs7-bridgequiz-native/releases/download/test/rs7BridgeQuiz-test.apk
- [ ] Optional: Run workflow with purpose test, profile test → the "rs7 Bridge Quiz (test)" app
      (dark red bar) installs alongside the real one
- [ ] Optional: Run workflow with purpose release, profile test → stops at once with "A release
      must use the preview profile."
- [ ] At the next release: bump expo.version, #commit, then npm run release:android finds and
      watches the run, and the fixed link gives the new version
