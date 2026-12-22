# PLAN_workflow-run-name — rs7-bridgequiz-native

## Title
Android build workflow: run-name shows purpose and profile

## Plan

Why (2026-12-22): each run in the GitHub Actions list should show whether it is a test or a
release build; #nativestatus reads this title to tell a release run from a test run. Change
nothing else. Takes effect on GitHub only after #commit (it pushes).

- [x] 1. .github/workflows/android-build.yml: directly under `name: Android build` add
      run-name: Android build (${{ inputs.purpose }}, ${{ inputs.profile }})
- [x] 2. Header 3) CHANGE HISTORY, at the bottom:
      2026-12-22 — run-name shows purpose and profile in the runs list (read by #nativestatus)

## Changes
### .github/workflows/android-build.yml
- Added `run-name: Android build (${{ inputs.purpose }}, ${{ inputs.profile }})` under
  `name: Android build`, so each run's title says test/release and preview/test
- Change-history entry added; nothing else changed

## Testing
- [ ] After #commit, start a build (Run workflow, test, preview); the Actions runs list shows
      it as "Android build (test, preview)"
- [ ] #nativestatus, while that build runs, names it as a test run
