# PLAN_one-version-number — rs7-bridgequiz-native

## Title
One version number: app.json expo.version and package.json version kept the same

## Plan

Why (2026-12-22): until now there were two numbers — package.json version (bumped by every
#commit, only a commit counter) and app.json expo.version (bumped by hand before a release, the
real app version: footer, GitHub release v<version>, update banner). From now on they are one
number. The shared #commit skill is being changed (by the user, not from here) to set app.json
expo.version to the same newly bumped version as package.json.

Decisions (agreed 2026-12-22):
- A. Both at **1.1.0** now: package.json is raised from 1.0.5 to 1.1.0 to match app.json, not
  app.json lowered to 1.0.5. v1.1.0 is the released Latest and on the user's phone; a lower
  number (v1.0.6) would never show the update banner. The next #commit makes both 1.1.1.
- B. package-lock.json's own version (stale 1.0.3, top level and packages[""]) set to 1.1.0 too.
- C. src/appVersion.ts (reads the version at run time) and app.config.ts (no version) need no
  change.

Steps:
- [x] 1. package.json version 1.0.5 → 1.1.0; package-lock.json version 1.0.3 → 1.1.0 (lines 3
      and 9); app.json stays 1.1.0
- [x] 2. scripts/releaseAndroid.mjs: header note and the "release already exists" message no
      longer say to bump app.json by hand — each #commit gives a new version (package.json and
      app.json together); change-history entry
- [x] 3. .github/workflows/android-build.yml: header note and the "release already exists"
      message reworded the same way; change-history entry
- [x] 4. .claude/CLAUDE.md: release routine = one version, bumped by #commit (package.json and
      app.json together), no separate app.json bump; a release is #commit, then
      npm run release:android, which publishes v<that version>
- [x] 5. #commit (with the user's updated skill: both become 1.1.1)

## Changes
### package.json, package-lock.json
- package.json version 1.0.5 → 1.1.0; package-lock.json version (top level and packages[""])
  1.0.3 → 1.1.0; app.json unchanged at 1.1.0 — all three now the same

### scripts/releaseAndroid.mjs
- Notes: one version number, bumped by every #commit (package.json and app.json together); a
  release is #commit, then this script
- "Release already exists" message: "Run #commit (it bumps the version), then try again"
  (was "Bump version in app.json, commit, push"); change-history entry

### .github/workflows/android-build.yml
- Header note and "release already exists" message reworded the same way; change-history entry

### .claude/CLAUDE.md (private, not committed)
- New decision "One version number"; release routine is now #commit → optional GitHub test
  build → npm run release:android (no app.json bump)

## Testing
- [ ] package.json, package-lock.json and app.json all show 1.1.0 before #commit
- [ ] After #commit (updated skill), package.json and app.json both show 1.1.1
- [ ] At the next release, npm run release:android publishes v1.1.1, and the phone on v1.1.0
      shows the update banner
